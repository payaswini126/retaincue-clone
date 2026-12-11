import { randomBytes } from 'node:crypto';
import { getDb, monthly } from './db.js';
import { REASONS, type OfferType, type ReasonKey } from './seed.js';

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
const DAY = 86400000;
type Row = Record<string, any>;
const one = (sql: string, ...a: any[]) => getDb().prepare(sql).get(...a) as Row | undefined;
const all = (sql: string, ...a: any[]) => getDb().prepare(sql).all(...a) as Row[];
const run = (sql: string, ...a: any[]) => getDb().prepare(sql).run(...a);
const iso = (t = Date.now()) => new Date(t).toISOString();
const reasonLabel = (k: string) => REASONS.find((r) => r.key === k)?.label ?? k;

export function project(slug: string) {
  const p = one('SELECT * FROM projects WHERE slug = ?', slug);
  if (!p) throw new HttpError(404, `No project "${slug}"`);
  return p;
}

function customer(slug: string, id: string) {
  const c = one('SELECT c.*, p.name AS plan_name, p.interval, p.amount FROM customers c JOIN plans p ON p.id = c.plan_id WHERE c.id = ? AND c.project = ?', id, slug);
  if (!c) throw new HttpError(404, 'Customer not found');
  return c;
}

export function rules(slug: string) {
  project(slug);
  const rs = all('SELECT reason, offer, value, cycles, enabled FROM rules WHERE project = ?', slug);
  return REASONS.map((r) => {
    const x = rs.find((q) => q.reason === r.key) ?? { offer: 'none', value: 0, cycles: 0, enabled: 1 };
    return { reason: r.key, label: r.label, offer: x.offer as OfferType, value: x.value, cycles: x.cycles, enabled: !!x.enabled };
  });
}

export function updateRules(slug: string, list: { reason: ReasonKey; offer: OfferType; value: number; cycles: number; enabled: boolean }[]) {
  project(slug);
  for (const r of list) {
    if (r.offer === 'discount' && (r.value < 5 || r.value > 90 || r.cycles < 1 || r.cycles > 12)) throw new HttpError(400, `${reasonLabel(r.reason)}: discount must be 5-90% for 1-12 cycles`);
    if (r.offer === 'pause' && (r.value < 7 || r.value > 180)) throw new HttpError(400, `${reasonLabel(r.reason)}: pause must be 7-180 days`);
    if (r.offer === 'free_cycle' && (r.value < 1 || r.value > 3)) throw new HttpError(400, `${reasonLabel(r.reason)}: 1-3 free cycles`);
    run('INSERT INTO rules (project, reason, offer, value, cycles, enabled) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(project, reason) DO UPDATE SET offer = excluded.offer, value = excluded.value, cycles = excluded.cycles, enabled = excluded.enabled',
      slug, r.reason, r.offer, r.value, r.cycles, r.enabled ? 1 : 0);
  }
  return rules(slug);
}

export function updateSettings(slug: string, s: { mode?: 'sandbox' | 'feedback'; cooldownDays?: number }) {
  project(slug);
  if (s.mode) run('UPDATE projects SET mode = ? WHERE slug = ?', s.mode, slug);
  if (s.cooldownDays !== undefined) run('UPDATE projects SET cooldown_days = ? WHERE slug = ?', s.cooldownDays, slug);
  return publicProject(slug);
}

export function publicProject(slug: string) {
  const p = project(slug);
  return { slug: p.slug, name: p.name, mode: p.mode, cooldownDays: p.cooldown_days, brandColor: p.brand_color, reasons: REASONS };
}

export function demoCustomers(slug: string) {
  project(slug);
  return all('SELECT c.id, c.name, c.status, c.cancel_at, c.pause_until, c.discount_pct, c.discount_cycles, c.free_cycles, c.last_offer_at, p.name AS plan, p.interval, p.amount FROM customers c JOIN plans p ON p.id = c.plan_id WHERE c.project = ? ORDER BY c.rowid', slug)
    .map((c) => ({ id: c.id, name: c.name, status: c.status, plan: c.plan, interval: c.interval, amount: c.amount, cancelAt: c.cancel_at, pauseUntil: c.pause_until,
      discountPct: c.discount_pct, discountCycles: c.discount_cycles, freeCycles: c.free_cycles, lastOfferAt: c.last_offer_at }));
}

function event(id: string, status: string, note = '') { run('INSERT INTO events (session_id, at, status, note) VALUES (?, ?, ?, ?)', id, iso(), status, note); }

/** The offer a customer is shown, with the exact price math for the next invoice. */
export function quote(c: Row, offer: OfferType, value: number, cycles: number) {
  const amount = c.amount as number;
  const base = { offer, value, cycles, plan: c.plan_name, interval: c.interval, amount };
  switch (offer) {
    case 'discount': return { ...base, headline: `${value}% off for the next ${cycles} billing cycle${cycles > 1 ? 's' : ''}`, nextInvoice: Math.round(amount * (100 - value) / 100), after: amount };
    case 'free_cycle': return { ...base, headline: `Your next ${value > 1 ? `${value} ${c.interval}s are` : c.interval + ' is'} on us`, nextInvoice: 0, after: amount };
    case 'pause': return { ...base, headline: `Pause billing for ${value} days`, nextInvoice: 0, after: amount, resumes: iso(Date.now() + value * DAY) };
    case 'support': return { ...base, headline: 'Let a human fix it first', nextInvoice: amount, after: amount };
    default: return null;
  }
}

export function startSession(slug: string, customerId: string) {
  const p = project(slug); const c = customer(slug, customerId);
  const id = 'ses_' + randomBytes(6).toString('hex');
  let eligible = true, why = '';
  if (c.status === 'canceling' || c.status === 'canceled') { eligible = false; why = 'This subscription is already set to cancel.'; }
  else if (c.last_offer_at && Date.now() - Date.parse(c.last_offer_at) < p.cooldown_days * DAY) { eligible = false; why = `Already received an offer in the last ${p.cooldown_days} days`; }
  else if (p.mode === 'feedback') { eligible = false; why = 'Feedback-only mode (no billing connection)'; }
  run('INSERT INTO sessions (id, project, customer_id, created_at, status, mrr_cents, note) VALUES (?, ?, ?, ?, ?, ?, ?)', id, slug, c.id, iso(), 'started', monthly(c.amount, c.interval), eligible ? '' : why);
  event(id, 'started', eligible ? 'Customer opened the cancel page' : why);
  return { id, customer: { id: c.id, name: c.name, plan: c.plan_name, interval: c.interval, amount: c.amount, status: c.status }, eligible, why };
}

function session(id: string) {
  const s = one('SELECT * FROM sessions WHERE id = ?', id);
  if (!s) throw new HttpError(404, 'Session not found');
  return s;
}

export function submitReason(id: string, reason: ReasonKey, detail: string) {
  const s = session(id);
  if (s.status !== 'started') throw new HttpError(409, `Session is already ${s.status}`);
  const c = customer(s.project, s.customer_id); const p = project(s.project);
  const rule = rules(s.project).find((r) => r.reason === reason)!;
  const ineligible = !!s.note; // set at start when not eligible
  const offerType: OfferType = !ineligible && rule.enabled && p.mode === 'sandbox' ? rule.offer : 'none';
  const q = quote(c, offerType, rule.value, rule.cycles);
  if (!q) {
    run('UPDATE sessions SET reason = ?, detail = ?, offer = ?, status = ? WHERE id = ?', reason, detail, 'none', 'feedback_only', id);
    event(id, 'feedback_only', ineligible ? s.note : `No offer configured for “${reasonLabel(reason)}”; feedback recorded`);
    return { id, status: 'feedback_only', offer: null, reason, note: ineligible ? s.note : 'No offer for this reason' };
  }
  run('UPDATE sessions SET reason = ?, detail = ?, offer = ?, offer_value = ?, offer_cycles = ?, status = ? WHERE id = ?', reason, detail, q.offer, q.value, q.cycles, 'displayed', id);
  event(id, 'displayed', `Rule matched: ${reasonLabel(reason)} → ${q.headline}`);
  return { id, status: 'displayed', offer: q, reason };
}

/** Accept: displayed -> accepted -> processing -> applied | failed. The sandbox billing provider really changes the subscription row. */
export function accept(id: string) {
  const s = session(id);
  if (s.status !== 'displayed') throw new HttpError(409, `Only a displayed offer can be accepted (session is ${s.status})`);
  const c = customer(s.project, s.customer_id);
  run('UPDATE sessions SET status = ? WHERE id = ?', 'accepted', id); event(id, 'accepted', 'Customer chose to stay');
  run('UPDATE sessions SET status = ? WHERE id = ?', 'processing', id); event(id, 'processing', 'Sending change to billing provider (sandbox)');
  let fail = '';
  if (c.status === 'past_due') fail = 'Billing provider declined: subscription is past due, so its price cannot change';
  else if (s.offer === 'pause' && c.interval === 'year') fail = 'Billing provider declined: yearly plans cannot be paused';
  if (fail) {
    run('UPDATE sessions SET status = ?, note = ? WHERE id = ?', 'failed', fail, id); event(id, 'failed', fail);
    return { id, status: 'failed', note: fail };
  }
  const now = iso();
  if (s.offer === 'discount') run('UPDATE customers SET discount_pct = ?, discount_cycles = ?, last_offer_at = ? WHERE id = ?', s.offer_value, s.offer_cycles, now, c.id);
  if (s.offer === 'free_cycle') run('UPDATE customers SET free_cycles = free_cycles + ?, last_offer_at = ? WHERE id = ?', s.offer_value, now, c.id);
  if (s.offer === 'pause') run('UPDATE customers SET status = ?, pause_until = ?, last_offer_at = ? WHERE id = ?', 'paused', iso(Date.now() + s.offer_value * DAY), now, c.id);
  if (s.offer === 'support') run('UPDATE customers SET last_offer_at = ? WHERE id = ?', now, c.id);
  const note = s.offer === 'support' ? 'Support ticket opened; subscription kept' : 'Offer applied to the subscription';
  run('UPDATE sessions SET status = ?, note = ?, saved_cents = mrr_cents WHERE id = ?', 'applied', note, id); event(id, 'applied', note);
  return { id, status: 'applied', note, customer: demoCustomers(s.project).find((x) => x.id === c.id) };
}

/** Continue cancelling: the subscription is set to cancel at period end (nothing changes before the customer confirms). */
export function decline(id: string) {
  const s = session(id);
  if (!['displayed', 'failed', 'feedback_only', 'started'].includes(s.status)) throw new HttpError(409, `Session is already ${s.status}`);
  const c = customer(s.project, s.customer_id);
  run('UPDATE customers SET status = ?, cancel_at = ? WHERE id = ?', 'canceling', c.period_end, c.id);
  const note = `Cancels at period end (${c.period_end.slice(0, 10)})`;
  if (s.status === 'feedback_only') { event(id, 'cancelled', note); run('UPDATE sessions SET note = ? WHERE id = ?', note, id); }
  else { run('UPDATE sessions SET status = ?, note = ? WHERE id = ?', 'cancelled', note, id); event(id, 'cancelled', note); }
  return { id, status: s.status === 'feedback_only' ? 'feedback_only' : 'cancelled', note };
}

export function sessionDetail(id: string) {
  const s = session(id);
  const c = one('SELECT name FROM customers WHERE id = ?', s.customer_id);
  return { ...fmtSession(s, c?.name), events: all('SELECT at, status, note FROM events WHERE session_id = ? ORDER BY id', id) };
}

const fmtSession = (s: Row, name?: string) => ({ id: s.id, customer: name ?? `Former customer ${s.customer_id.replace('cus_hist', '#')}`, createdAt: s.created_at, reason: s.reason, reasonLabel: s.reason ? reasonLabel(s.reason) : '—',
  detail: s.detail ?? '', offer: s.offer, offerValue: s.offer_value, offerCycles: s.offer_cycles, status: s.status, note: s.note ?? '', mrr: s.mrr_cents, saved: s.saved_cents });

export function dashboard(slug: string) {
  const p = publicProject(slug);
  const ss = all('SELECT s.*, c.name AS cname FROM sessions s LEFT JOIN customers c ON c.id = s.customer_id WHERE s.project = ? ORDER BY s.created_at DESC', slug);
  const done = ss.filter((s) => ['applied', 'cancelled', 'failed'].includes(s.status));
  const applied = ss.filter((s) => s.status === 'applied');
  const by = (st: string) => ss.filter((s) => s.status === st).length;
  const reasons = REASONS.map((r) => {
    const rs = ss.filter((s) => s.reason === r.key);
    const shown = rs.filter((s) => s.offer && s.offer !== 'none' && s.status !== 'started');
    return { reason: r.key, label: r.label, count: rs.length, shown: shown.length, saved: rs.filter((s) => s.status === 'applied').length };
  });
  const days: { day: string; applied: number; cancelled: number; other: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = iso(Date.now() - i * DAY).slice(0, 10);
    const ds = ss.filter((s) => s.created_at.slice(0, 10) === d);
    days.push({ day: d, applied: ds.filter((s) => s.status === 'applied').length, cancelled: ds.filter((s) => s.status === 'cancelled').length, other: ds.filter((s) => !['applied', 'cancelled'].includes(s.status)).length });
  }
  return {
    project: p,
    totals: { sessions: ss.length, applied: applied.length, cancelled: by('cancelled'), failed: by('failed'), feedbackOnly: by('feedback_only'), displayed: by('displayed'),
      saveRate: done.length ? Math.round((1000 * applied.length) / done.length) / 10 : 0, mrrSaved: applied.reduce((a, s) => a + s.saved_cents, 0),
      withDetail: ss.filter((s) => s.detail).length },
    reasons, days,
    sessions: ss.slice(0, 60).map((s) => fmtSession(s, s.cname)),
  };
}
