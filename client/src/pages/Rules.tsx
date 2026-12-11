import { useEffect, useState } from 'react';
import { api, OFFER_LABEL, SLUG, type OfferType, type Rule } from '../api';
import { Reveal } from '../motion';

const OFFERS: OfferType[] = ['discount', 'free_cycle', 'pause', 'support', 'none'];
const describe = (r: Rule) => !r.enabled || r.offer === 'none' ? 'Feedback only, no offer' : r.offer === 'discount' ? `${r.value}% off for ${r.cycles} cycle${r.cycles > 1 ? 's' : ''}` : r.offer === 'free_cycle' ? `${r.value} free cycle${r.value > 1 ? 's' : ''}` : r.offer === 'pause' ? `Pause billing ${r.value} days` : 'Hand to support';
const defaults: Record<OfferType, { value: number; cycles: number }> = { discount: { value: 20, cycles: 2 }, free_cycle: { value: 1, cycles: 1 }, pause: { value: 30, cycles: 0 }, support: { value: 0, cycles: 0 }, none: { value: 0, cycles: 0 } };

export function Rules() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Offer rules · Tarry'; api<Rule[]>(`/api/projects/${SLUG}/rules`).then(setRules).catch((e) => setMsg(e.message)); }, []);
  const set = (i: number, p: Partial<Rule>) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const save = async () => {
    setBusy(true); setMsg('');
    try { setRules(await api<Rule[]>(`/api/projects/${SLUG}/rules`, { method: 'PUT', json: rules.map(({ label: _l, ...r }) => r) })); setMsg('Saved. The hosted page uses these rules right away.'); }
    catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  return (
    <main id="main" className="app">
      <div className="wrap">
        <div className="app__top"><div><p className="mono">Plotline Analytics · rules</p><h1 className="app__h">Offer <span className="serif">rules.</span></h1></div><button className="btn" onClick={save} disabled={busy}>Save rules</button></div>
        <p className="lede">Each reason gets one answer. Reasons with no offer fall through to the feedback path. Customers who took an offer in the cooldown window only see feedback.</p>
        <p role="status" className="note">{msg}</p>
        <div className="rules">
          {rules.map((r, i) => (
            <Reveal key={r.reason} className={`rule ${r.enabled && r.offer !== 'none' ? '' : 'rule--off'}`} delay={i * 50}>
              <div className="rule__head">
                <h2 className="h3">{r.label}</h2>
                <label className="switch"><input type="checkbox" checked={r.enabled} onChange={(e) => set(i, { enabled: e.target.checked })} /><span aria-hidden="true" /> Enabled</label>
              </div>
              <div className="rule__row">
                <label>Offer
                  <select value={r.offer} onChange={(e) => { const o = e.target.value as OfferType; set(i, { offer: o, ...defaults[o] }); }}>
                    {OFFERS.map((o) => <option key={o} value={o}>{OFFER_LABEL[o]}</option>)}
                  </select>
                </label>
                {r.offer === 'discount' && <><label>Percent off<input type="number" min={5} max={90} value={r.value} onChange={(e) => set(i, { value: Number(e.target.value) })} /></label><label>Cycles<input type="number" min={1} max={12} value={r.cycles} onChange={(e) => set(i, { cycles: Number(e.target.value) })} /></label></>}
                {r.offer === 'free_cycle' && <label>Free cycles<input type="number" min={1} max={3} value={r.value} onChange={(e) => set(i, { value: Number(e.target.value) })} /></label>}
                {r.offer === 'pause' && <label>Pause days<input type="number" min={7} max={180} value={r.value} onChange={(e) => set(i, { value: Number(e.target.value) })} /></label>}
              </div>
              <p className="rule__out"><span className="mono">Customer sees →</span> {describe(r)}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </main>
  );
}
