import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, SLUG } from '../api';
import { Reveal } from '../motion';

type P = { slug: string; name: string; mode: 'sandbox' | 'feedback'; cooldownDays: number };

export function Setup() {
  const [p, setP] = useState<P | null>(null);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => { document.title = 'Setup · Tarry'; api<P>(`/api/projects/${SLUG}`).then(setP).catch((e) => setMsg(e.message)); }, []);
  const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/c/${SLUG}`;
  const patch = async (b: Partial<P>) => { try { setP(await api<P>(`/api/projects/${SLUG}/settings`, { method: 'PATCH', json: b })); setMsg('Saved.'); } catch (e) { setMsg((e as Error).message); } };
  const reset = async () => { const r = await api<{ message: string }>('/api/demo/reset', { method: 'POST' }); setMsg(r.message); setP(await api<P>(`/api/projects/${SLUG}`)); };
  const snippet = `<!-- before -->\n<a href="/settings/billing">Cancel plan</a>\n\n<!-- after: one link swap -->\n<a href="${url}?customer={{customer.id}}">Cancel plan</a>`;
  return (
    <main id="main" className="app">
      <div className="wrap">
        <div className="app__top"><div><p className="mono">Plotline Analytics · setup</p><h1 className="app__h">One link <span className="serif">swap.</span></h1></div><Link className="btn" to={`/c/${SLUG}`}>Open hosted page</Link></div>
        <div className="app__grid">
          <Reveal className="card">
            <h2 className="h3">Where your cancel button points</h2>
            <pre className="code"><code>{snippet}</code></pre>
            <button className="btn btn--ghost" onClick={() => { navigator.clipboard?.writeText(snippet); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? 'Copied ✓' : 'Copy snippet'}</button>
          </Reveal>
          <Reveal className="card" delay={100} style={{ background: 'var(--mint)' }}>
            <h2 className="h3">Billing connection</h2>
            <div className="seg" role="group" aria-label="Billing mode">
              <button className={`seg__b ${p?.mode === 'sandbox' ? 'is-on' : ''}`} aria-pressed={p?.mode === 'sandbox'} onClick={() => patch({ mode: 'sandbox' })}>Sandbox billing<small>offers are applied</small></button>
              <button className={`seg__b ${p?.mode === 'feedback' ? 'is-on' : ''}`} aria-pressed={p?.mode === 'feedback'} onClick={() => patch({ mode: 'feedback' })}>Feedback only<small>no billing changes</small></button>
            </div>
            <label className="field">Offer cooldown (days)
              <input type="number" min={0} max={365} value={p?.cooldownDays ?? 90} onChange={(e) => setP((x) => x && { ...x, cooldownDays: Number(e.target.value) })} onBlur={(e) => patch({ cooldownDays: Number(e.target.value) })} />
            </label>
            <p className="note">The live product connects a real billing account; this clone uses a sandbox that edits SYNTHETIC subscriptions in SQLite.</p>
          </Reveal>
        </div>
        <Reveal className="card" style={{ background: 'var(--yellow)' }}>
          <h2 className="h3">Shared demo</h2>
          <p>Everyone who visits plays with the same demo project. Reset it to the seeded state at any time.</p>
          <button className="btn btn--ink" onClick={reset}>Reset demo data</button>
        </Reveal>
        <p role="status" className="note">{msg}</p>
      </div>
    </main>
  );
}
