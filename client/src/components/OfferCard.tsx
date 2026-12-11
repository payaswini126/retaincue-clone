import { money, type Quote } from '../api';

/** The offer a customer sees, with the exact next-invoice math. Shared by the landing demo and the hosted page. */
export function OfferCard({ quote, reasonLabel, said }: { quote: Quote; reasonLabel?: string; said?: string }) {
  const per = quote.interval === 'year' ? 'yr' : 'mo';
  const offerLine = quote.offer === 'discount' ? `${quote.value}% off · ${quote.cycles} cycle${quote.cycles > 1 ? 's' : ''}`
    : quote.offer === 'free_cycle' ? `${quote.value} free ${quote.interval}${quote.value > 1 ? 's' : ''}`
    : quote.offer === 'pause' ? `Pause · ${quote.value} days` : 'Priority support call';
  return (
    <div className={`offer offer--${quote.offer}`} style={{ viewTransitionName: 'offer' }}>
      {reasonLabel && <p className="mono offer__said">They said: {reasonLabel}{said ? ` · “${said}”` : ''}</p>}
      <p className="offer__headline">{quote.headline}</p>
      <dl className="offer__math">
        <div><dt>Plan</dt><dd>{quote.plan} · {money(quote.amount)}/{per}</dd></div>
        <div><dt>Offer</dt><dd>{offerLine}</dd></div>
        <div><dt>Next invoice</dt><dd className="offer__next">{quote.offer === 'support' ? `${money(quote.nextInvoice)} (unchanged)` : money(quote.nextInvoice)}</dd></div>
        <div><dt>{quote.offer === 'pause' ? 'Billing resumes' : 'After the offer'}</dt><dd>{quote.offer === 'pause' && quote.resumes ? `${new Date(quote.resumes).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} at ${money(quote.after)}` : `Back to ${money(quote.after)}`}</dd></div>
      </dl>
      <p className="offer__fine">Nothing changes until the customer accepts. They can still cancel at any time.</p>
    </div>
  );
}

/** Client-side quote for the landing page demo (same math as the server). */
export function demoQuote(offer: Quote['offer'], value: number, cycles: number): Quote {
  const amount = 4900;
  const base = { offer, value, cycles, plan: 'Growth Monthly', interval: 'month', amount, after: amount };
  if (offer === 'discount') return { ...base, headline: `${value}% off for the next ${cycles} billing cycles`, nextInvoice: Math.round(amount * (100 - value) / 100) };
  if (offer === 'free_cycle') return { ...base, headline: 'Your next month is on us', nextInvoice: 0 };
  if (offer === 'pause') return { ...base, headline: `Pause billing for ${value} days`, nextInvoice: 0, resumes: new Date(Date.now() + value * 86400000).toISOString() };
  return { ...base, headline: 'Let a human fix it first', nextInvoice: amount };
}
