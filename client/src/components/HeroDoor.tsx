import { motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';
import { prefersReducedMotion } from '../motion';

const CHIPS = [
  { t: '30% off · 3 cycles', c: 'var(--lime)', dx: -150, dy: -70, k: 120 },
  { t: 'Pause 60 days', c: 'var(--pink)', dx: 110, dy: -95, k: 90 },
  { t: '1 free month', c: 'var(--mint)', dx: -120, dy: 85, k: 70 },
  { t: 'Talk to support', c: 'var(--sky)', dx: 130, dy: 70, k: 55 },
];
const PICKS = [
  { r: 'Too expensive', o: '30% off for 3 cycles: $34.30 next invoice' },
  { r: 'Need a break', o: 'Pause billing for 60 days, then back to $49' },
  { r: 'Not using it', o: 'Next month free while the team gets set up' },
];

function Chip({ x, y, chip, i, f }: { x: MotionValue<number>; y: MotionValue<number>; chip: (typeof CHIPS)[number]; i: number; f: number }) {
  const sx = useSpring(useTransform(x, (v) => v + chip.dx * f), { stiffness: chip.k, damping: 14, mass: 0.6 + i * 0.15 });
  const sy = useSpring(useTransform(y, (v) => v + chip.dy * f), { stiffness: chip.k, damping: 14, mass: 0.6 + i * 0.15 });
  return <motion.span className="hchip" style={{ x: sx, y: sy, background: chip.c, rotate: (i % 2 ? 1 : -1) * (4 + i) }} aria-hidden="true">{chip.t}</motion.span>;
}

/** Interactive hero: offer chips chase the cursor, drag the cancel button into the exit, scroll to close the door. */
export function HeroDoor({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const door = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const reduce = prefersReducedMotion();
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const small = vw < 760; const f = small ? 0.55 : 1;
  const mx = useMotionValue(small ? vw * 0.42 : Math.min(vw * 0.66, 900)); const my = useMotionValue(small ? 720 : 330);
  const [hud, setHud] = useState('X 0560 · Y 0300');
  const [caught, setCaught] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start start', 'end start'] });
  const close = useTransform(scrollYProgress, [0, 0.55], [0.18, 1]);
  const [pct, setPct] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setPct(Math.min(100, Math.round((v / 0.55) * 100))));
  useMotionValueEvent(mx, 'change', () => setHud(`X ${String(Math.round(mx.get())).padStart(4, '0')} · Y ${String(Math.round(my.get())).padStart(4, '0')}`));

  const move = (e: React.PointerEvent) => {
    if (reduce || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    mx.set(e.clientX - r.left); my.set(small ? Math.max(660, e.clientY - r.top) : e.clientY - r.top); // keep chips off the copy on phones
  };
  const dropped = () => {
    const a = pill.current?.getBoundingClientRect(); const b = door.current?.getBoundingClientRect();
    if (a && b && a.right > b.left + 20 && a.left < b.right && a.bottom > b.top && a.top < b.bottom) setCaught(true);
  };

  return (
    <div className="hero__stage" ref={stage} onPointerMove={move}>
      <div className="hero__grid" aria-hidden="true" />
      <p className="hud hud--tl mono" aria-hidden="true">CANCEL FLOW · V1<br />{hud}<br />DOOR CLOSED {String(pct).padStart(3, '0')}%</p>
      <div className="hero__copy">{children}</div>
      <div className="hero__chips" aria-hidden="true">{CHIPS.map((c, i) => <Chip key={c.t} chip={c} i={i} f={f} x={mx} y={my} />)}</div>
      <div className="door" ref={door} aria-hidden="true">
        <span className="door__sign mono">Exit</span>
        <motion.span className="door__panel" style={{ scaleX: reduce ? 0.6 : close }} />
        <span className="door__knob" />
      </div>
      <motion.button
        ref={pill}
        className="hero__cancel"
        drag={!reduce && !caught}
        dragConstraints={stage}
        dragElastic={0.15}
        dragMomentum={false}
        whileDrag={{ scale: 1.08, rotate: -4 }}
        onDragEnd={dropped}
        onClick={() => setCaught(true)}
        aria-describedby="hero-directions"
      >
        Cancel subscription <span aria-hidden="true">→</span>
      </motion.button>
      {caught && (
        <motion.div className="bubble" initial={reduce ? false : { opacity: 0, scale: 0.8, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} role="dialog" aria-label="Why are you leaving?">
          <p className="bubble__q">Wait, why are you leaving?</p>
          <div className="bubble__opts">
            {PICKS.map((p, i) => <button key={p.r} className={`pill ${pick === i ? 'is-on' : ''}`} onClick={() => setPick(i)} aria-pressed={pick === i}>{p.r}</button>)}
          </div>
          {pick !== null && <p className="bubble__a"><b>Offer shown:</b> {PICKS[pick].o}</p>}
          <button className="bubble__x mono" onClick={() => { setCaught(false); setPick(null); }}>Reset</button>
        </motion.div>
      )}
      <p className="hud hud--bl mono" id="hero-directions">Directions: 1. Move to herd the offers 2. Drag the cancel button into the exit (or press it) 3. Scroll to close the door</p>
      <div className="hud hud--br mono scroll-cue" aria-hidden="true">Scroll to continue<i /></div>
    </div>
  );
}
