import { motion } from 'motion/react';

/* "Trial by Rim" wordmark. A brand name, so it is never translated. */
export function Wordmark({ size = 18, animate = false, className = '' }: { size?: number; animate?: boolean; className?: string }) {
  const parts = [
    { t: 'Trial', c: 'wm-trial' },
    { t: 'by', c: 'wm-by' },
    { t: 'Rim', c: 'wm-rim' },
  ];
  return (
    <span className={`wordmark ${className}`} style={{ fontSize: size }} data-no-tr aria-label="Trial by Rim" lang="en" dir="ltr">
      {parts.map((p, i) => animate ? (
        <motion.span key={p.t} className={p.c} aria-hidden="true" initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.55 + i * 0.16, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>{p.t}</motion.span>
      ) : <span key={p.t} className={p.c} aria-hidden="true">{p.t}</span>)}
    </span>
  );
}
