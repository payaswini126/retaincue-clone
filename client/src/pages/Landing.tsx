import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroDoor } from '../components/HeroDoor';
import { OfferCard, demoQuote } from '../components/OfferCard';
import { Footer } from '../components/Footer';
import { Marquee, Reveal, TextEffect, Tilt, useMagnetic, withViewTransition } from '../motion';
import { SLUG, type OfferType } from '../api';

const DEMO: { reason: string; offer: OfferType; value: number; cycles: number; tag: string; said: string }[] = [
  { reason: 'Too expensive', offer: 'discount', value: 30, cycles: 3, tag: 'Percentage discount', said: 'The price stopped working for us this quarter.' },
  { reason: 'Need a break', offer: 'pause', value: 60, cycles: 0, tag: 'Payment pause', said: 'Client work is on hold until spring.' },
  { reason: 'Not using it', offer: 'free_cycle', value: 1, cycles: 1, tag: 'Free billing cycle', said: 'The team never really got set up.' },
  { reason: 'Technical issue', offer: 'support', value: 0, cycles: 0, tag: 'Support handoff', said: 'CSV export keeps timing out.' },
];
const STEPS = [
  { n: '01', t: 'Connect billing', d: 'Connect the billing account your subscriptions run on. Skip it and the page runs in feedback-only mode.', c: 'var(--lime)', k: 'acct_live · sandbox ready' },
  { n: '02', t: 'Write offer rules', d: 'Choose the discount, free cycle, pause or support handoff each reason gets, and a cooldown so nobody farms offers.', c: 'var(--pink)', k: 'Too expensive → 30% · 3 cycles' },
  { n: '03', t: 'Swap one link', d: 'Point your cancel button at your hosted Tarry page. No SDK, no frontend work, no billing changes.', c: 'var(--sky)', k: '/settings/billing → /c/your-app' },
  { n: '04', t: 'Read real outcomes', d: 'Every session is tracked from displayed to accepted, processing, applied or failed, plus the reason in their words.', c: 'var(--yellow)', k: 'Applied · $49/mo kept' },
];
const STATES = [
  { s: 'Displayed', d: 'The matching offer was shown', c: 'var(--sky)' },
  { s: 'Accepted', d: 'The customer chose to stay', c: 'var(--mint)' },
  { s: 'Processing', d: 'Change sent to billing', c: 'var(--yellow)' },
  { s: 'Applied', d: 'Billing confirmed the change', c: 'var(--lime)' },
  { s: 'Failed', d: 'Billing said no, and why', c: 'var(--coral)' },
];
const FAQ = [
  ['Does Tarry change my billing without asking?', 'No. Nothing changes until the customer presses “Keep my subscription”. Then the change is sent to billing and Tarry records whether it was really applied.'],
  ['What if I don’t connect billing?', 'The page still runs in feedback-only mode: customers give a structured reason and their own words, then continue cancelling.'],
  ['Can customers farm discounts?', 'Each project has a cooldown (90 days by default). A customer who already took an offer only sees the feedback path.'],
  ['Is this the real RetainCue?', 'No. Tarry is an educational clone built from scratch for a portfolio. Billing here is a sandbox simulation with SYNTHETIC customers.'],
];

export function Landing() {
  const [pick, setPick] = useState(0);
  const cta = useMagnetic<HTMLAnchorElement>(0.2);
  useEffect(() => { document.title = 'Tarry: Reason-Based Cancel Flows (RetainCue Clone)'; }, []);
  const d = DEMO[pick];
  return (
    <main id="main">
      <section className="hero" aria-label="Introduction">
        <HeroDoor>
          <span className="kicker mono">Retention flows for subscription apps</span>
          <h1 className="hero__h1"><TextEffect text="Every cancel click deserves a" /> <span className="serif hero__em">better answer.</span></h1>
          <p className="hero__lede">Tarry asks why someone is leaving, offers the discount, free cycle or pause that fits the answer, and records whether billing really applied it.</p>
          <div className="hero__btns">
            <Link ref={cta} className="btn" to={`/c/${SLUG}`}>Try the cancel page →</Link>
            <Link className="btn btn--ghost" to="/app">See the dashboard</Link>
          </div>
        </HeroDoor>
      </section>

      <Marquee items={['Too expensive → 30% off', 'Need a break → pause 60 days', 'Not using it → a free month', 'Technical issue → a human first', 'Displayed · Accepted · Processing · Applied · Failed', 'One link swap, no SDK']} />

      <section className="sec" id="gap">
        <div className="wrap">
          <Reveal><span className="eyebrow mono">The gap</span></Reveal>
          <Reveal><h2 className="h2">Most cancel buttons end the <span className="serif">conversation</span> too early.</h2></Reveal>
          <div className="gap">
            <Reveal className="gap__col gap__col--plain" variant="wipe">
              <p className="mono">A plain cancel button</p>
              <ol><li>Customer clicks Cancel</li><li>Subscription ends. Nothing asked, nothing offered</li><li>You find out from the MRR chart</li></ol>
              <p className="gap__end">Ends with a churned subscription and a guess about why.</p>
            </Reveal>
            <Reveal className="gap__col gap__col--tarry" variant="wipe" delay={150}>
              <p className="mono">The same click, through Tarry</p>
              <ol><li>Customer lands on your hosted Tarry page</li><li>“Why are you leaving?” A reason plus their own words</li><li>An option that fits the answer: discount, free cycle, pause or support</li><li>Outcome recorded either way: applied, failed or cancelled</li></ol>
              <p className="gap__end">Ends with a reason on record, and often a subscription that is still running.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="sec sec--tint" id="reasons">
        <div className="wrap reasons">
          <div>
            <Reveal><span className="eyebrow mono">Reason-based offers</span></Reveal>
            <Reveal><h2 className="h2">Different reasons deserve <span className="serif">different</span> answers.</h2></Reveal>
            <Reveal><p className="lede">Someone leaving over price and someone leaving over a broken export need two different replies. Pick a reason to see the page a customer lands on.</p></Reveal>
            <div className="seg" role="group" aria-label="Cancellation reason">
              {DEMO.map((x, i) => (
                <button key={x.reason} className={`seg__b ${pick === i ? 'is-on' : ''}`} aria-pressed={pick === i} onClick={() => withViewTransition(() => setPick(i))}>
                  {x.reason}<small>{x.tag}</small>
                </button>
              ))}
            </div>
          </div>
          <Tilt className="reasons__card" max={5}>
            <div className="browser"><span /><span /><span /><p className="mono">tarry.app/c/plotline-analytics</p></div>
            <OfferCard quote={demoQuote(d.offer, d.value, d.cycles)} reasonLabel={d.reason} said={d.said} />
            <p className="mono note">Sample data. The live demo applies offers to a sandbox subscription.</p>
          </Tilt>
        </div>
      </section>

      <section className="sec" id="how">
        <div className="wrap">
          <Reveal><span className="eyebrow mono">Setup</span></Reveal>
          <Reveal><h2 className="h2">Four steps, then it runs <span className="serif">on its own.</span></h2></Reveal>
          <div className="steps">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} className="step" delay={i * 90} style={{ background: s.c }}>
                <span className="step__n">{s.n}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
                <code className="step__k">{s.k}</code>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="sec sec--ink" id="outcomes">
        <div className="wrap">
          <Reveal><span className="eyebrow eyebrow--lime mono">Confirmed outcomes</span></Reveal>
          <Reveal><h2 className="h2">“Accepted” is not the same as <span className="serif">applied.</span></h2></Reveal>
          <Reveal><p className="lede lede--light">Tarry stores every state separately, so a discount the billing system rejected never shows up as a save.</p></Reveal>
          <ol className="states">
            {STATES.map((s, i) => (
              <Reveal as="li" key={s.s} className="state" delay={i * 80}><span className="state__dot" style={{ background: s.c }} /><b>{s.s}</b><span>{s.d}</span></Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec" id="pricing">
        <div className="wrap">
          <Reveal><span className="eyebrow mono">Pricing</span></Reveal>
          <Reveal><h2 className="h2">Priced like it should <span className="serif">pay for itself.</span></h2></Reveal>
          <div className="prices">
            {[
              { n: 'Feedback', p: '$0', d: 'Reason capture and exit survey, no billing connection', f: ['Hosted cancel page', 'Reasons + written detail', 'CSV export'], c: '#fff' },
              { n: 'Save', p: '$29', d: 'Reason-based offers applied to real subscriptions', f: ['Everything in Feedback', 'Discount, free cycle, pause, support', 'Outcome tracking'], c: 'var(--tang)', hot: true },
              { n: 'Scale', p: '$79', d: 'For teams with several products', f: ['Everything in Save', '5 projects', 'Test + live modes'], c: 'var(--lilac)' },
            ].map((t, i) => (
              <Reveal key={t.n} className={`price ${t.hot ? 'price--hot' : ''}`} delay={i * 100} style={{ background: t.c }}>
                {t.hot && <span className="sticker">Most picked</span>}
                <h3>{t.n}</h3>
                <p className="price__p">{t.p}<small>/month</small></p>
                <p>{t.d}</p>
                <ul>{t.f.map((f) => <li key={f}>{f}</li>)}</ul>
              </Reveal>
            ))}
          </div>
          <p className="note mono">Illustrative prices for this clone, not the original’s.</p>
        </div>
      </section>

      <section className="sec sec--tint" id="faq">
        <div className="wrap faq">
          <Reveal><h2 className="h2">Questions, <span className="serif">answered.</span></h2></Reveal>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q} className="faq__item"><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="sec cta">
        <div className="wrap">
          <Reveal variant="pop" className="cta__card">
            <h2 className="h2">Give customers a reason to <span className="serif">stay.</span></h2>
            <p className="lede">Play the customer on the hosted page, then watch the outcome land in the dashboard.</p>
            <div className="hero__btns"><Link className="btn" to={`/c/${SLUG}`}>Open the cancel page</Link><Link className="btn btn--ghost" to="/app">Open the dashboard</Link></div>
          </Reveal>
        </div>
      </section>
      <Footer />
    </main>
  );
}
