import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, money, STATUS_LABEL, type Customer, type Quote, type Reason } from '../api';
import { OfferCard } from '../components/OfferCard';
import { withViewTransition } from '../motion';

type Project = { slug: string; name: string; mode: string; cooldownDays: number; reasons: Reason[] };
type Start = { id: string; eligible: boolean; why: string; customer: { name: string; plan: string; amount: number; interval: string; status: string } };
type Ev = { at: string; status: string; note: string };

export function CancelFlow() {
  const { slug = '' } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cid, setCid] = useState('');
  const [step, setStep] = useState<'confirm' | 'reason' | 'offer' | 'done'>('confirm');
  const [session, setSession] = useState<Start | null>(null);
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [result, setResult] = useState<{ status: string; note: string } | null>(null);
  const [events, setEvents] = useState<Ev[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = async () => {
    const [p, cs] = await Promise.all([api<Project>(`/api/projects/${slug}`), api<Customer[]>(`/api/projects/${slug}/customers`)]);
    setProject(p); setCustomers(cs);
    setCid((c) => c || cs.find((x) => x.status === 'active' && !x.lastOfferAt)?.id || cs[0]?.id || '');
  };
  useEffect(() => { document.title = 'Cancel your plan · Tarry hosted page demo'; load().catch((e) => setErr(e.message)); }, [slug]);
  const cust = useMemo(() => customers.find((c) => c.id === cid), [customers, cid]);
  const go = (s: typeof step) => withViewTransition(() => setStep(s));
  const reasonLabel = project?.reasons.find((r) => r.key === reason)?.label ?? '';

  const restart = () => { setSession(null); setReason(''); setDetail(''); setQuote(null); setResult(null); setEvents([]); setErr(''); go('confirm'); load(); };
  const begin = async () => {
    setBusy(true); setErr('');
    try { setSession(await api<Start>(`/api/c/${slug}/sessions`, { method: 'POST', json: { customerId: cid } })); go('reason'); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const finish = async (r: { status: string; note: string }) => {
    setResult(r);
    if (session) setEvents((await api<{ events: Ev[] }>(`/api/sessions/${session.id}`)).events);
    go('done'); load();
  };
  const sendReason = async () => {
    if (!session || !reason) return;
    setBusy(true); setErr('');
    try {
      const r = await api<{ status: string; offer: Quote | null; note?: string }>(`/api/sessions/${session.id}/reason`, { method: 'POST', json: { reason, detail } });
      setQuote(r.offer); go('offer');
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const act = async (kind: 'accept' | 'decline') => {
    if (!session) return;
    setBusy(true); setErr('');
    try { await finish(await api<{ status: string; note: string }>(`/api/sessions/${session.id}/${kind}`, { method: 'POST' })); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  if (!project) return <main id="main" className="hosted"><div className="hosted__card"><h1 className="hosted__h">Loading cancel page…</h1>{err && <p role="alert" className="err">{err}</p>}</div></main>;
  return (
    <main id="main" className="hosted">
      <div className="demo-bar">
        <span className="mono">Demo · play a customer of {project.name}</span>
        <label htmlFor="cust" className="sr">Customer</label>
        <select id="cust" value={cid} onChange={(e) => { setCid(e.target.value); restart(); }} disabled={step !== 'confirm'}>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.plan} · {c.status}</option>)}
        </select>
        <Link to="/" className="mono demo-bar__back">← Tarry</Link>
      </div>
      <div className="hosted__card" style={{ viewTransitionName: 'hosted' }}>
        <div className="hosted__brand"><span className="hosted__logo" aria-hidden="true">P</span><b>{project.name}</b><span className="mono hosted__step">{{ confirm: 'Step 1 of 3', reason: 'Step 2 of 3', offer: 'Step 3 of 3', done: 'Done' }[step]}</span></div>

        {step === 'confirm' && cust && (
          <>
            <h1 className="hosted__h">Cancel your {cust.plan} plan?</h1>
            <p>You pay {money(cust.amount)} per {cust.interval}. {cust.status === 'canceling' ? `This plan is already set to cancel on ${cust.cancelAt?.slice(0, 10)}.` : cust.status === 'paused' ? `Billing is paused until ${cust.pauseUntil?.slice(0, 10)}.` : 'Before you go, two quick questions.'}</p>
            {cust.discountPct > 0 && <p className="pill">Active offer: {cust.discountPct}% off · {cust.discountCycles} cycles</p>}
            <div className="hosted__btns"><button className="btn btn--ink" onClick={begin} disabled={busy}>Continue</button><Link className="btn btn--ghost" to="/app">Keep my plan</Link></div>
          </>
        )}

        {step === 'reason' && session && (
          <>
            <h1 className="hosted__h">Why are you leaving?</h1>
            {!session.eligible && <p className="pill pill--warn">{session.why}: you will see the feedback path</p>}
            <fieldset className="reasons-pick">
              <legend className="sr">Cancellation reason</legend>
              {project.reasons.map((r) => (
                <label key={r.key} className={`rchip ${reason === r.key ? 'is-on' : ''}`}><input type="radio" name="reason" value={r.key} checked={reason === r.key} onChange={() => setReason(r.key)} />{r.label}</label>
              ))}
            </fieldset>
            <label htmlFor="detail" className="mono">In your words (optional)</label>
            <textarea id="detail" value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={500} rows={3} placeholder="Good product. The price stopped working for us this quarter." />
            <div className="hosted__btns"><button className="btn btn--ink" onClick={sendReason} disabled={!reason || busy}>Next</button></div>
          </>
        )}

        {step === 'offer' && (
          quote ? (
            <>
              <h1 className="hosted__h">Before you go, would this help?</h1>
              <OfferCard quote={quote} reasonLabel={reasonLabel} said={detail} />
              <div className="hosted__btns"><button className="btn" onClick={() => act('accept')} disabled={busy}>Keep my subscription</button><button className="btn btn--ghost" onClick={() => act('decline')} disabled={busy}>Continue cancelling</button></div>
            </>
          ) : (
            <>
              <h1 className="hosted__h">Thanks for telling us.</h1>
              <p>Your reason is recorded{detail ? ' with your note' : ''}. There is no offer for “{reasonLabel}”, so you can confirm the cancellation.</p>
              <div className="hosted__btns"><button className="btn btn--ink" onClick={() => act('decline')} disabled={busy}>Confirm cancellation</button></div>
            </>
          )
        )}

        {step === 'done' && result && (
          <>
            <h1 className="hosted__h">{result.status === 'applied' ? 'You are all set, welcome back.' : result.status === 'failed' ? 'That offer could not be applied.' : 'Your plan will cancel at period end.'}</h1>
            <p>{result.note}</p>
            {result.status === 'failed' && <div className="hosted__btns"><button className="btn btn--ghost" onClick={() => act('decline')} disabled={busy}>Continue cancelling</button></div>}
            <ol className="timeline" aria-label="Session timeline">
              {events.map((e, i) => <li key={i} className={`tl tl--${e.status}`}><b>{STATUS_LABEL[e.status] ?? e.status}</b><span className="mono">{new Date(e.at).toLocaleTimeString()}</span>{e.note && <span>{e.note}</span>}</li>)}
            </ol>
            <div className="hosted__btns"><Link className="btn" to="/app">See it in the dashboard →</Link><button className="btn btn--ghost" onClick={restart}>Play again</button></div>
          </>
        )}
        {err && <p role="alert" className="err">{err}</p>}
      </div>
      <p className="hosted__foot mono">Hosted by Tarry · an educational RetainCue clone · sandbox billing, SYNTHETIC customers</p>
    </main>
  );
}
