import { createPortal } from 'react-dom';
import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { BadgeCheck, ChevronRight, Cpu, Fingerprint, Landmark, Plug, ShieldCheck } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Skills, Verification } from '../data/types';
import { tierOf } from '../lib/rating';

export const ease = [0.22, 0.8, 0.12, 1] as const;

/* ---------- Stagger reveal ---------- */
export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
export const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } } };

export function Stagger({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'ul' | 'section' }) {
  const C = motion[as];
  return <C className={className} variants={stagger} initial="hidden" animate="show">{children}</C>;
}
export function Rise({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'li' | 'section' }) {
  const C = motion[as];
  return <C className={className} variants={rise}>{children}</C>;
}

/* ---------- CountUp ---------- */
export function CountUp({ to, from = 0, duration = 1.2, prefix = '', suffix = '', decimals = 0 }: { to: number; from?: number; duration?: number; prefix?: string; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!inView || !ref.current) return;
    const el = ref.current;
    if (reduce) { el.textContent = prefix + to.toFixed(decimals) + suffix; return; }
    const c = animate(from, to, { duration, ease, onUpdate: (v) => (el.textContent = prefix + v.toFixed(decimals) + suffix) });
    return () => c.stop();
  }, [inView, to, from, duration, prefix, suffix, decimals, reduce]);
  return <span ref={ref} className="tnum">{prefix}{from.toFixed(decimals)}{suffix}</span>;
}

/* ---------- Avatar (monogram + blade: the app never needs a face to know you) ---------- */
export function Avatar({ name, size = 44, ring = false, src }: { name: string; size?: number; ring?: boolean; src?: string }) {
  const ini = name.replace('Coach ', '').split(' ').map((s) => s[0]).slice(0, 2).join('');
  return <div className={`avatar${ring ? ' ring' : ''}`} style={{ width: size, height: size, fontSize: size * 0.38, flex: 'none' }} aria-hidden="true">{src ? <img src={src} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : <span>{ini}</span>}</div>;
}

/* ---------- Tier + verification ---------- */
export function TierTag({ rating }: { rating: number }) {
  const t = tierOf(rating);
  return <span className="tag" style={{ borderColor: t.color + '66', color: t.color }}>{t.name}</span>;
}

const VER: Record<Verification, { label: string; Icon: typeof BadgeCheck }> = {
  identity: { label: 'ID verified', Icon: Fingerprint },
  academy: { label: 'Academy verified', Icon: ShieldCheck },
  registered: { label: 'Registered', Icon: Landmark },
  'ai-tracked': { label: 'AI-tracked stats', Icon: Cpu },
};
export function Verifications({ list, compact = false }: { list: Verification[]; compact?: boolean }) {
  return (
    <div className="row wrap-row" style={{ gap: 6 }}>
      {list.map((v) => {
        const { label, Icon } = VER[v];
        return <span key={v} className="tag win" title={label}><Icon size={12} aria-hidden="true" />{compact ? null : label}{compact && <span className="sr-only">{label}</span>}</span>;
      })}
    </div>
  );
}

/* ---------- Rating ring: draws itself ---------- */
export function RatingRing({ rating, size = 150, label = '1v1 rating' }: { rating: number; size?: number; label?: string }) {
  const t = tierOf(rating);
  const pct = Math.min(1, (rating - 900) / 1200);
  const r = size / 2 - 10;
  const C = 2 * Math.PI * r;
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div style={{ position: 'relative', width: size, height: size }} role="img" aria-label={`${label} ${rating}, ${t.name}`}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff3b4b" /><stop offset="1" stopColor="#7a0a14" /></linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(233,233,238,.08)" strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={r + 6} fill="none" stroke="rgba(233,233,238,.12)" strokeWidth="1" strokeDasharray="2 6" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct) }} transition={{ duration: 1.6, ease, delay: 0.2 }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div>
          <div className="display chrome-text" style={{ fontSize: size * 0.26 }}><CountUp to={rating} from={Math.max(0, rating - 300)} duration={1.6} /></div>
          <div className="mono" style={{ color: t.color, marginTop: 4, fontSize: Math.max(10, size * 0.07) }}>{t.name}</div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Sparkline / progress chart ---------- */
export function Sparkline({ data, w = 600, h = 80, labels, showDots = false }: { data: number[]; w?: number; h?: number; labels?: string[]; showDots?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const min = Math.min(...data) - 20, max = Math.max(...data) + 20;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - ((v - min) / (max - min)) * h] as const);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  return (
    <div>
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" role="img" aria-label={`Rating trend from ${data[0]} to ${data[data.length - 1]}`} style={{ overflow: 'visible' }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(227,24,44,.35)" /><stop offset="1" stopColor="rgba(227,24,44,0)" /></linearGradient></defs>
      <motion.path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.6 }} />
      <motion.path d={d} fill="none" stroke="#ff3b4b" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease }} />
      {showDots && pts.map((p, i) => <motion.circle key={i} cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 4 : 2} fill={i === pts.length - 1 ? '#fff' : '#ff3b4b'} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1 * i + 0.4 }} />)}
    </svg>
    {labels && <div className="row between mono muted" style={{ marginTop: 6, fontSize: '.62rem' }} aria-hidden="true">{labels.map((l, i) => <span key={i}>{l}</span>)}</div>}
    </div>
  );
}

/* ---------- Skill radar ---------- */
const AX: (keyof Skills)[] = ['scoring', 'handles', 'shooting', 'defense', 'athleticism', 'iq'];
const AXL: Record<keyof Skills, string> = { scoring: 'SCR', handles: 'HND', shooting: 'SHT', defense: 'DEF', athleticism: 'ATH', iq: 'IQ' };
export function Radar({ skills, compare, size = 240 }: { skills: Skills; compare?: Skills; size?: number }) {
  const c = size / 2, R = size / 2 - 40;
  const pt = (i: number, v: number) => { const a = (Math.PI * 2 * i) / AX.length - Math.PI / 2; return [c + Math.cos(a) * R * (v / 100), c + Math.sin(a) * R * (v / 100)]; };
  const poly = (s: Skills) => AX.map((k, i) => pt(i, s[k]).join(',')).join(' ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size }} role="img" aria-label={`Skills: ${AX.map((k) => `${k} ${skills[k]}`).join(', ')}`}>
      {[25, 50, 75, 100].map((g) => <polygon key={g} points={AX.map((_, i) => pt(i, g).join(',')).join(' ')} fill="none" stroke="rgba(233,233,238,.09)" />)}
      {AX.map((_, i) => { const [x, y] = pt(i, 100); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="rgba(233,233,238,.09)" />; })}
      {compare && <motion.polygon points={poly(compare)} fill="rgba(233,233,238,.08)" stroke="#c4c5cc" strokeDasharray="4 4" strokeWidth="1.5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />}
      <motion.polygon points={poly(skills)} fill="rgba(227,24,44,.28)" stroke="#ff3b4b" strokeWidth="2" style={{ transformOrigin: `${c}px ${c}px` }}
        initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease, delay: 0.2 }} />
      {AX.map((k, i) => { const [x, y] = pt(i, 124); return (
        <g key={k}>
          <text x={x} y={y - 4} textAnchor="middle" fontSize="10" fill="#9a9ba5" fontFamily="JetBrains Mono">{AXL[k]}</text>
          <text x={x} y={y + 10} textAnchor="middle" fontSize="12" fill="#e9e9ee" fontWeight="700" fontFamily="Archivo Variable">{skills[k]}</text>
        </g>
      ); })}
    </svg>
  );
}

/* ---------- Skill bars ---------- */
export function SkillBar({ label, value, prev }: { label: string; value: number; prev?: number }) {
  return (
    <div>
      <div className="row between" style={{ fontSize: '.85rem', marginBottom: 6 }}>
        <span style={{ textTransform: 'capitalize' }}>{label}</span>
        <span className="tnum" style={{ fontWeight: 700 }}>{value}{prev !== undefined && prev !== value && <span className={value > prev ? 'win-c' : 'blade-c'} style={{ fontSize: '.75rem', marginInlineStart: 6 }}>{value > prev ? '+' : ''}{value - prev}</span>}</span>
      </div>
      <div className="bar-track"><motion.div className="bar-fill" initial={{ scaleX: 0 }} whileInView={{ scaleX: value / 100 }} viewport={{ once: true }} transition={{ duration: 1, ease }} /></div>
    </div>
  );
}

/* ---------- Segmented control with sliding highlight ---------- */
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; label: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} role="tab" aria-selected={value === o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)}>
          {value === o.v && <motion.span layoutId={`seg-${id}`} className="seg-hl" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          {o.l}
        </button>
      ))}
    </div>
  );
}

/* ---------- Bottom sheet / modal ---------- */
export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  const isDesk = typeof window !== 'undefined' && window.matchMedia('(min-width: 720px)').matches;
  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div className="sheet" role="dialog" aria-modal="true" aria-label={label}
            initial={isDesk ? { opacity: 0, scale: 0.94 } : { y: '100%' }} animate={isDesk ? { opacity: 1, scale: 1 } : { y: 0 }} exit={isDesk ? { opacity: 0, scale: 0.96 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            drag={isDesk ? false : 'y'} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => i.offset.y > 120 && onClose()}>
            <div className="grab" />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------- Bits ---------- */
export function SectionHead({ title, to, more = 'See all', kicker }: { title: string; to?: string; more?: string; kicker?: string }) {
  return (
    <div className="section-head">
      <div>{kicker && <div className="mono kicker" style={{ marginBottom: 6 }}>{kicker}</div>}<h2 className="display">{title}</h2></div>
      {to && <Link to={to} className="link-more">{more}<ChevronRight size={16} aria-hidden="true" /></Link>}
    </div>
  );
}

export function PageHead({ kicker, title, accent, sub, right }: { kicker: string; title: string; accent?: string; sub?: string; right?: ReactNode }) {
  return (
    <motion.header className="page-head" initial="hidden" animate="show" variants={stagger}>
      <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <motion.div variants={rise} className="mono kicker">{kicker}</motion.div>
          <motion.h1 variants={rise} className="display h1" style={{ marginTop: 10 }}>{title}{accent && <> <span className="serif blade-c" style={{ fontSize: '0.8em' }}>{accent}</span></>}</motion.h1>
        </div>
        {right}
      </div>
      {sub && <motion.p variants={rise} className="muted">{sub}</motion.p>}
    </motion.header>
  );
}


export function Integration({ children }: { children: ReactNode }) {
  return <div className="integration"><Plug size={16} aria-hidden="true" /><div>{children}</div></div>;
}

/* ---------- 3D tilt (pointer-driven, springy) ---------- */
export function Tilt({ children, className, max = 10 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0.5), y = useMotionValue(0.5);
  const rx = useTransform(y, [0, 1], [max, -max]);
  const ry = useTransform(x, [0, 1], [-max, max]);
  const gx = useTransform(x, [0, 1], ['0%', '100%']);
  const [hover, setHover] = useState(false);
  return (
    <motion.div className={className} style={{ perspective: 1000 }}
      onPointerMove={(e) => { if (reduce) return; const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left) / r.width); y.set((e.clientY - r.top) / r.height); }}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => { setHover(false); x.set(0.5); y.set(0.5); }}>
      <motion.div style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d', position: 'relative' }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}>
        {children}
        <motion.div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'overlay', opacity: hover ? 1 : 0, transition: 'opacity .3s',
          background: useTransform(gx, (g) => `linear-gradient(115deg, transparent 20%, rgba(255,255,255,.55) ${g}, transparent 80%)`) }} />
      </motion.div>
    </motion.div>
  );
}

/* ---------- States: empty, loading, error ---------- */
export function Empty({ Icon, title, text, action }: { Icon?: typeof Plug; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty card" style={{ borderStyle: 'dashed' }}>
      {Icon && <Icon size={28} aria-hidden="true" style={{ margin: '0 auto 10px', color: 'var(--steel)' }} />}
      <div style={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}>{title}</div>
      {text && <p style={{ maxWidth: 420, margin: '0 auto', fontSize: '.88rem' }}>{text}</p>}
      {action && <div style={{ marginTop: 14, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>{action}</div>}
    </div>
  );
}
export function Loading({ rows = 3, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="col" style={{ gap: 10 }}>
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="card skel" style={{ height: 72, animationDelay: `${i * 0.12}s` }} />)}
    </div>
  );
}
export function ErrorNote({ msg, retry }: { msg: string; retry?: () => void }) {
  return (
    <div className="card" role="alert" style={{ borderColor: 'var(--blade)' }}>
      <strong className="blade-c">Something went wrong</strong>
      <p className="muted" style={{ margin: '6px 0 10px', fontSize: '.88rem' }}>{msg}</p>
      {retry && <button className="btn btn-ghost btn-sm" onClick={retry}>Try again</button>}
    </div>
  );
}
/** Shows "Provisional" until a player has enough confirmed games for the rating to mean something. */
export function Provisional({ games }: { games: number }) {
  if (games >= 5) return null;
  return <span className="tag" title="Ratings settle after 5 confirmed games">Provisional · {games}/5</span>;
}
