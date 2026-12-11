/** SYNTHETIC demo data: a fictional SaaS ("Plotline Analytics") with plans, customers and 30 days of cancellation sessions. */
export const DEMO_SLUG = 'plotline-analytics';

export const REASONS = [
  { key: 'too_expensive', label: 'Too expensive' },
  { key: 'not_using', label: 'Not using it enough' },
  { key: 'need_break', label: 'Need a break' },
  { key: 'technical', label: 'Technical issue' },
  { key: 'missing_feature', label: 'Missing a feature' },
  { key: 'switching', label: 'Switching to another tool' },
  { key: 'other', label: 'Something else' },
] as const;
export type ReasonKey = (typeof REASONS)[number]['key'];
export type OfferType = 'discount' | 'free_cycle' | 'pause' | 'support' | 'none';

export const PLANS = [
  { id: 'plan_starter_m', name: 'Starter Monthly', interval: 'month', amount: 1900 },
  { id: 'plan_growth_m', name: 'Growth Monthly', interval: 'month', amount: 4900 },
  { id: 'plan_scale_m', name: 'Scale Monthly', interval: 'month', amount: 12900 },
  { id: 'plan_growth_y', name: 'Growth Yearly', interval: 'year', amount: 49000 },
] as const;

export const DEFAULT_RULES: { reason: ReasonKey; offer: OfferType; value: number; cycles: number; enabled: boolean }[] = [
  { reason: 'too_expensive', offer: 'discount', value: 30, cycles: 3, enabled: true },
  { reason: 'not_using', offer: 'free_cycle', value: 1, cycles: 1, enabled: true },
  { reason: 'need_break', offer: 'pause', value: 60, cycles: 0, enabled: true },
  { reason: 'technical', offer: 'support', value: 0, cycles: 0, enabled: true },
  { reason: 'missing_feature', offer: 'discount', value: 20, cycles: 2, enabled: true },
  { reason: 'switching', offer: 'none', value: 0, cycles: 0, enabled: true },
  { reason: 'other', offer: 'none', value: 0, cycles: 0, enabled: true },
];

const FIRST = ['Aarav', 'Maya', 'Leo', 'Zara', 'Kabir', 'Ines', 'Noah', 'Priya', 'Omar', 'Ella', 'Arjun', 'Sofia', 'Ravi', 'Hana', 'Theo', 'Isha', 'Lucas', 'Anya', 'Dev', 'Mila', 'Sam', 'Tara', 'Felix', 'Nia', 'Jonah', 'Rhea', 'Ivo', 'Lena', 'Kiran', 'Ada', 'Milo', 'Asha', 'Eli', 'Yuki', 'Rohan', 'Clara', 'Neel', 'Iris', 'Vik', 'Ruby'];
const CO = ['Brightdesk', 'Fernway', 'Kitebox', 'Lumen Labs', 'Mossworks', 'Northpeak', 'Orbitly', 'Pebble HQ', 'Quillstack', 'Riverlane', 'Saltbox', 'Tidepool', 'Umber', 'Vantage Co', 'Willow Data', 'Yarrow', 'Zestful', 'Arcfield', 'Beacon Row', 'Cobalt Mill'];
export const DETAILS: Record<ReasonKey, string[]> = {
  too_expensive: ['Budget got cut this quarter.', 'Great product, the price stopped working for us.', 'We are a two-person team now.'],
  not_using: ['We only open it at month end.', 'The team never really adopted it.', 'Busy season is over.'],
  need_break: ['Pausing the project until spring.', 'Taking a few months off.', 'Client work is on hold.'],
  technical: ['CSV export keeps timing out.', 'The Slack sync stopped working.', 'Dashboards load slowly for us.'],
  missing_feature: ['We need a Looker connector.', 'No SSO yet.', 'Need scheduled PDF reports.'],
  switching: ['Moving to an all-in-one suite.', 'Our parent company uses another tool.'],
  other: ['Closing the company.', 'Just tidying up subscriptions.'],
};

/** Small seeded PRNG so the demo looks the same on every cold start. */
export function rng(seed = 1211) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

export function seedCustomers() {
  const r = rng(42);
  return FIRST.map((f, i) => {
    const plan = PLANS[i % 7 === 3 ? 3 : i % 5 === 0 ? 2 : i % 2 ? 1 : 0];
    return {
      id: `cus_${(1000 + i * 37).toString(36)}${i}`,
      name: `${f} · ${CO[i % CO.length]}`,
      email: `${f.toLowerCase()}@${CO[i % CO.length].toLowerCase().replace(/[^a-z]/g, '')}.example`,
      plan: plan.id,
      status: i === 5 ? 'past_due' : 'active',
      periodEndDays: 3 + Math.floor(r() * 26),
    };
  });
}
