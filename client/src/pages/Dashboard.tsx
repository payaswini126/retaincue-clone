import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, OFFER_LABEL, SLUG, STATUS_LABEL, type Dashboard as D } from '../api';
import { CountUp, Reveal, withViewTransition } from '../motion';

type Ev = { at: string; status: string; note: string };
const FILTERS = ['all', 'applied', 'cancelled', 'failed', 'feedback_only'] as const;

export function Dashboard() {
  const [d, setD] = useState<D | null>(null);
  const [err, setErr] = useState('');
  const [f, setF] = useState<(typeof FILTERS)[number]>('all');
  const [open, setOpen] = useState<{ id: string; events: Ev[] } | null>(null);
  useEffect(() => {
    document.title = 'Dashboard · Tarry cancel-flow analytics';
    api<D>(`/api/projects/${SLUG}/dashboard`).then(setD).catch((e) => setErr(e.message));
  }, []);
  const show = async (id: string) => { const r = await api<{ events: Ev[] }>(`/api/sessions/${id}`); withViewTransition(() => setOpen({ id, events: r.events })); };
  if (!d) return <main id="main" className="app"><div className="wrap"><h1 className="app__h">Overview</h1><p>{err || 'Loading…'}</p></div></main>;
  const t = d.totals;
  const max = Math.max(...d.days.map((x) => x.applied + x.cancelled + x.other), 1);
  const rows = d.sessions.filter((s) => f === 'all' || s.status === f);
  const maxR = Math.max(...d.reasons.map((r) => r.count), 1);
  return (
    <main id="main" className="app">
      <div className="wrap">
        <div className="app__top">
          <div><p className="mono">{d.project.name} · {d.project.mode === 'sandbox' ? 'Sandbox billing connected' : 'Feedback-only mode'}</p><h1 className="app__h">Who stayed, and <span className="serif">why.</span></h1></div>
          <Link className="btn" to={`/c/${SLUG}`}>Play a customer →</Link>
        </div>
        <div className="kpis">
          <Reveal className="kpi" style={{ background: 'var(--lime)' }}><p className="mono">Save rate</p><p className="kpi__n"><CountUp to={t.saveRate} decimals={1} suffix="%" /></p><p>applied ÷ (applied + cancelled + failed)</p></Reveal>
          <Reveal className="kpi" delay={80} style={{ background: 'var(--tang)' }}><p className="mono">MRR kept</p><p className="kpi__n">{money(t.mrrSaved)}</p><p>monthly value of applied offers</p></Reveal>
          <Reveal className="kpi" delay={160} style={{ background: 'var(--pink)' }}><p className="mono">Sessions · 30 days</p><p className="kpi__n"><CountUp to={t.sessions} /></p><p>{t.withDetail} left a note in their own words</p></Reveal>
          <Reveal className="kpi" delay={240} style={{ background: 'var(--sky)' }}><p className="mono">Failed at billing</p><p className="kpi__n"><CountUp to={t.failed} /></p><p>accepted but not applied, never counted as saves</p></Reveal>
        </div>

        <div className="app__grid">
          <Reveal className="card">
            <h2 className="h3">Last 30 days</h2>
            <div className="days" role="img" aria-label={`Daily sessions over 30 days: ${t.applied} applied, ${t.cancelled} cancelled`}>
              {d.days.map((x) => (
                <div key={x.day} className="days__col" title={`${x.day}: ${x.applied} applied, ${x.cancelled} cancelled, ${x.other} other`}>
                  <span style={{ height: `${(x.other / max) * 100}%`, background: 'var(--lilac)' }} />
                  <span style={{ height: `${(x.cancelled / max) * 100}%`, background: 'var(--coral)' }} />
                  <span style={{ height: `${(x.applied / max) * 100}%`, background: 'var(--lime)' }} />
                </div>
              ))}
            </div>
            <p className="legend"><span className="pill"><i style={{ background: 'var(--lime)' }} />Applied</span><span className="pill"><i style={{ background: 'var(--coral)' }} />Cancelled</span><span className="pill"><i style={{ background: 'var(--lilac)' }} />Feedback / failed / open</span></p>
          </Reveal>
          <Reveal className="card" delay={100}>
            <h2 className="h3">Reasons and saves</h2>
            <ul className="rbars">
              {d.reasons.map((r) => (
                <li key={r.reason}>
                  <span>{r.label}</span>
                  <span className="rbars__t" role="img" aria-label={`${r.label}: ${r.count} sessions, ${r.saved} saved`}><i style={{ width: `${(r.count / maxR) * 100}%` }} /><b style={{ width: `${(r.saved / maxR) * 100}%` }} /></span>
                  <span className="mono">{r.saved}/{r.count}</span>
                </li>
              ))}
            </ul>
            <p className="note">Dark fill = saved. Reasons with no offer go to the feedback path.</p>
          </Reveal>
        </div>

        <Reveal className="card sessions">
          <div className="sessions__top">
            <h2 className="h3">Sessions</h2>
            <div className="seg seg--small" role="group" aria-label="Filter sessions">
              {FILTERS.map((x) => <button key={x} className={`seg__b ${f === x ? 'is-on' : ''}`} aria-pressed={f === x} onClick={() => withViewTransition(() => setF(x))}>{x === 'all' ? 'All' : STATUS_LABEL[x]}</button>)}
            </div>
          </div>
          <div className="tablewrap">
            <table>
              <caption className="sr">Recent cancellation sessions</caption>
              <thead><tr><th scope="col">When</th><th scope="col">Customer</th><th scope="col">Reason</th><th scope="col">Offer</th><th scope="col">Outcome</th><th scope="col">MRR</th><th scope="col"><span className="sr">Timeline</span></th></tr></thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="mono">{new Date(s.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                    <td>{s.customer}{s.detail && <small>“{s.detail}”</small>}</td>
                    <td>{s.reasonLabel}</td>
                    <td>{s.offer ? OFFER_LABEL[s.offer] : '—'}</td>
                    <td><span className={`status status--${s.status}`}>{STATUS_LABEL[s.status] ?? s.status}</span></td>
                    <td className="mono">{money(s.mrr)}</td>
                    <td><button className="linkbtn" onClick={() => show(s.id)} aria-label={`Show timeline for ${s.customer}`}>Timeline</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
      {open && (
        <div className="drawer" role="dialog" aria-modal="true" aria-label="Session timeline" style={{ viewTransitionName: 'drawer' }}>
          <div className="drawer__in">
            <p className="mono">{open.id}</p>
            <h2 className="h3">Session timeline</h2>
            <ol className="timeline">{open.events.map((e, i) => <li key={i} className={`tl tl--${e.status}`}><b>{STATUS_LABEL[e.status] ?? e.status}</b><span className="mono">{new Date(e.at).toLocaleString()}</span>{e.note && <span>{e.note}</span>}</li>)}</ol>
            <button className="btn btn--ghost" onClick={() => setOpen(null)} autoFocus>Close</button>
          </div>
        </div>
      )}
    </main>
  );
}
