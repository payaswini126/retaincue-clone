export const SLUG = 'plotline-analytics';

export async function api<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { Accept: 'application/json', ...(init?.json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `HTTP ${res.status}`);
  return data as T;
}

export type OfferType = 'discount' | 'free_cycle' | 'pause' | 'support' | 'none';
export type Reason = { key: string; label: string };
export type Rule = { reason: string; label: string; offer: OfferType; value: number; cycles: number; enabled: boolean };
export type Quote = { offer: OfferType; value: number; cycles: number; plan: string; interval: string; amount: number; headline: string; nextInvoice: number; after: number; resumes?: string };
export type Customer = { id: string; name: string; status: string; plan: string; interval: string; amount: number; cancelAt: string | null; pauseUntil: string | null; discountPct: number; discountCycles: number; freeCycles: number; lastOfferAt: string | null };
export type Session = { id: string; customer: string; createdAt: string; reason: string; reasonLabel: string; detail: string; offer: OfferType | null; offerValue: number | null; offerCycles: number | null; status: string; note: string; mrr: number; saved: number };
export type Dashboard = {
  project: { slug: string; name: string; mode: 'sandbox' | 'feedback'; cooldownDays: number; reasons: Reason[] };
  totals: { sessions: number; applied: number; cancelled: number; failed: number; feedbackOnly: number; displayed: number; saveRate: number; mrrSaved: number; withDetail: number };
  reasons: { reason: string; label: string; count: number; shown: number; saved: number }[];
  days: { day: string; applied: number; cancelled: number; other: number }[];
  sessions: Session[];
};

export const money = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const OFFER_LABEL: Record<OfferType, string> = { discount: 'Percentage discount', free_cycle: 'Free billing cycle', pause: 'Payment pause', support: 'Support handoff', none: 'Feedback only' };
export const STATUS_LABEL: Record<string, string> = { started: 'Started', displayed: 'Offer displayed', accepted: 'Accepted', processing: 'Processing', applied: 'Applied', failed: 'Failed', cancelled: 'Continued cancelling', feedback_only: 'Feedback only' };
