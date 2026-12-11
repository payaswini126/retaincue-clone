import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncT } from 'node:sqlite';
import { DEFAULT_RULES, DEMO_SLUG, DETAILS, PLANS, REASONS, rng, seedCustomers } from './seed.js';

// Loaded via require so bundlers keep the `node:` prefix of this builtin.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');
let db: DatabaseSyncT | null = null;
const DAY = 86400000;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS projects (slug TEXT PRIMARY KEY, name TEXT NOT NULL, mode TEXT NOT NULL DEFAULT 'sandbox', cooldown_days INTEGER NOT NULL DEFAULT 90,
    brand_color TEXT NOT NULL DEFAULT '#FF8A3D', created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, project TEXT NOT NULL, name TEXT NOT NULL, interval TEXT NOT NULL, amount INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS customers (id TEXT PRIMARY KEY, project TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, plan_id TEXT NOT NULL,
    status TEXT NOT NULL, period_end TEXT NOT NULL, discount_pct INTEGER NOT NULL DEFAULT 0, discount_cycles INTEGER NOT NULL DEFAULT 0,
    free_cycles INTEGER NOT NULL DEFAULT 0, pause_until TEXT, cancel_at TEXT, last_offer_at TEXT);
  CREATE TABLE IF NOT EXISTS rules (project TEXT NOT NULL, reason TEXT NOT NULL, offer TEXT NOT NULL, value INTEGER NOT NULL, cycles INTEGER NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (project, reason));
  CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, project TEXT NOT NULL, customer_id TEXT NOT NULL, created_at TEXT NOT NULL, reason TEXT, detail TEXT,
    offer TEXT, offer_value INTEGER, offer_cycles INTEGER, status TEXT NOT NULL, note TEXT, mrr_cents INTEGER NOT NULL DEFAULT 0, saved_cents INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, at TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL DEFAULT '');
  CREATE INDEX IF NOT EXISTS sess_proj ON sessions (project, created_at);
  CREATE INDEX IF NOT EXISTS ev_sess ON events (session_id, id);
`;

export const monthly = (amount: number, interval: string) => (interval === 'year' ? Math.round(amount / 12) : amount);

export function seed(d: DatabaseSyncT) {
  const now = Date.now();
  d.prepare('INSERT INTO projects (slug, name, created_at) VALUES (?, ?, ?)').run(DEMO_SLUG, 'Plotline Analytics', new Date(now - 120 * DAY).toISOString());
  for (const p of PLANS) d.prepare('INSERT INTO plans (id, project, name, interval, amount) VALUES (?, ?, ?, ?, ?)').run(p.id, DEMO_SLUG, p.name, p.interval, p.amount);
  for (const r of DEFAULT_RULES) d.prepare('INSERT INTO rules (project, reason, offer, value, cycles, enabled) VALUES (?, ?, ?, ?, ?, ?)').run(DEMO_SLUG, r.reason, r.offer, r.value, r.cycles, r.enabled ? 1 : 0);
  const custs = seedCustomers();
  const insC = d.prepare('INSERT INTO customers (id, project, name, email, plan_id, status, period_end) VALUES (?, ?, ?, ?, ?, ?, ?)');
  for (const c of custs) insC.run(c.id, DEMO_SLUG, c.name, c.email, c.plan, c.status, new Date(now + c.periodEndDays * DAY).toISOString());
  // 30 days of SYNTHETIC history from "former" customers (not the live demo customers)
  const r = rng(7);
  const insS = d.prepare('INSERT INTO sessions (id, project, customer_id, created_at, reason, detail, offer, offer_value, offer_cycles, status, note, mrr_cents, saved_cents) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insE = d.prepare('INSERT INTO events (session_id, at, status, note) VALUES (?, ?, ?, ?)');
  const weights = [0.31, 0.22, 0.14, 0.1, 0.1, 0.08, 0.05];
  const acceptP: Record<string, number> = { discount: 0.42, free_cycle: 0.36, pause: 0.48, support: 0.3, none: 0 };
  for (let i = 0; i < 148; i++) {
    let x = r(), k = 0; while (k < weights.length - 1 && x > weights[k]) { x -= weights[k]; k++; }
    const reason = REASONS[k].key; const rule = DEFAULT_RULES.find((q) => q.reason === reason)!;
    const plan = PLANS[Math.floor(r() * 3)]; const mrr = monthly(plan.amount, plan.interval);
    const t = now - Math.floor(r() * 30 * DAY) - 3600000;
    const id = `ses_h${i.toString(36).padStart(3, '0')}`;
    const detailArr = DETAILS[reason]; const detail = r() < 0.75 ? detailArr[Math.floor(r() * detailArr.length)] : '';
    let status = 'cancelled', note = 'Continued cancelling', saved = 0;
    const accepted = rule.offer !== 'none' && r() < acceptP[rule.offer];
    if (rule.offer === 'none') { status = 'feedback_only'; note = 'No offer for this reason; feedback recorded'; }
    else if (accepted) {
      if (r() < 0.06) { status = 'failed'; note = 'Billing provider declined: payment method needs attention'; }
      else if (rule.offer === 'support') { status = 'applied'; note = 'Handed to support; customer kept the plan'; saved = mrr; }
      else { status = 'applied'; note = 'Offer applied to the subscription'; saved = mrr; }
    }
    insS.run(id, DEMO_SLUG, `cus_hist${i}`, new Date(t).toISOString(), reason, detail, rule.offer, rule.value, rule.cycles, status, note, mrr, saved);
    const steps = rule.offer === 'none' ? ['started', 'feedback_only'] : accepted ? ['started', 'displayed', 'accepted', 'processing', status] : ['started', 'displayed', 'cancelled'];
    steps.forEach((s, j) => insE.run(id, new Date(t + j * 9000).toISOString(), s, j === steps.length - 1 ? note : ''));
  }
}

/** Node's built-in SQLite in /tmp (writable on Vercel), seeded with the SYNTHETIC demo project on first use. */
export function getDb(): DatabaseSyncT {
  if (db) return db;
  db = new DatabaseSync(process.env.SQLITE_FILE || '/tmp/tarry.db');
  db.exec(SCHEMA);
  if (!db.prepare('SELECT 1 FROM projects WHERE slug = ?').get(DEMO_SLUG)) seed(db);
  return db;
}

export function resetDemo() {
  const d = getDb();
  d.exec('BEGIN');
  for (const t of ['events', 'sessions', 'customers', 'rules', 'plans', 'projects']) {
    if (t === 'events') d.prepare(`DELETE FROM events WHERE session_id IN (SELECT id FROM sessions WHERE project = ?)`).run(DEMO_SLUG);
    else d.prepare(`DELETE FROM ${t} WHERE ${t === 'projects' ? 'slug' : 'project'} = ?`).run(DEMO_SLUG);
  }
  seed(d);
  d.exec('COMMIT');
}
