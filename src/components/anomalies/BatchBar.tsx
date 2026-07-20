/**
 * BatchBar — bottom action bar that slides up when ≥1 card is checked
 * (anomalies.md §5): `N SELECTED` + ADD ALL TO REPORT · EXPORT SELECTED ·
 * COMPARE SIGNATURES. Compare opens a modal with the selected candidates'
 * spectral anomaly lines stacked (gold/cyan/teal) plus delta readouts.
 */
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useMemo } from 'react';
import type { Candidate } from '@/components/anomalies/data';
import { tierOf, TIER_LABEL } from '@/components/anomalies/data';
import { cn } from '@/lib/utils';

const COMPARE_COLORS = ['#D9B45B', '#37E6FF', '#17D4C0'];

/* ── single anomaly-band line used in the compare stack ─────────────────── */
function SingleSpectral({ samples, color, delay }: { samples: number[]; color: string; delay: number }) {
  const d = useMemo(() => {
    const W = 140;
    const H = 40;
    const step = W / (samples.length - 1);
    return samples
      .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${(H - 2 - v * (H - 6)).toFixed(1)}`)
      .join(' ');
  }, [samples]);
  return (
    <svg viewBox="0 0 140 40" className="h-10 w-full" preserveAspectRatio="none" aria-hidden>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={140 * f} y1="0" x2={140 * f} y2="40" stroke="var(--gt-dim)" strokeWidth="0.4" opacity="0.35" />
      ))}
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="1.3"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

/* ── compare modal ──────────────────────────────────────────────────────── */
interface CompareModalProps {
  candidates: Candidate[];
  onClose: () => void;
}

export function CompareModal({ candidates, onClose }: CompareModalProps) {
  const base = candidates[0];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-gt-void/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-label="compare signatures"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.97, opacity: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="clip-notch w-[min(92vw,540px)] border border-gt-line bg-gt-graphite/95 backdrop-blur-md"
      >
        <div className="flex items-center justify-between border-b border-gt-line px-5 py-3">
          <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
            {'// COMPARE SIGNATURES'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="close compare"
            className="text-gt-dim transition-colors duration-micro hover:text-gt-platinum"
          >
            <X size={14} />
          </button>
        </div>
        <div className="flex flex-col gap-4 px-5 py-4">
          {candidates.map((c, i) => {
            const color = COMPARE_COLORS[i % COMPARE_COLORS.length];
            const dConf = c.confidence - base.confidence;
            const dDepth = c.depthM - base.depthM;
            const dVol = c.volumeM3 - base.volumeM3;
            return (
              <div key={c.id} className="border border-gt-line/70 bg-gt-abyss/50 px-3 py-2.5">
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="font-mono text-[11px] font-medium tracking-[0.12em]" style={{ color }}>
                    {c.designation}
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-gt-dim">
                    {TIER_LABEL[tierOf(c)]}
                  </span>
                </div>
                <SingleSpectral samples={c.spectral.sar} color={color} delay={0.15 + i * 0.15} />
                {i > 0 && (
                  <div className="mt-1.5 flex items-center gap-4 font-mono text-[9px] tracking-[0.14em] text-gt-mist">
                    <span>
                      <span className="text-gt-dim">Δ CONF </span>
                      {dConf >= 0 ? '+' : ''}{dConf.toFixed(1)}
                    </span>
                    <span>
                      <span className="text-gt-dim">Δ DEPTH </span>
                      {dDepth >= 0 ? '+' : '−'}{Math.abs(dDepth)} M
                    </span>
                    <span>
                      <span className="text-gt-dim">Δ VOL </span>
                      {dVol >= 0 ? '+' : '−'}{Math.abs(dVol)} M³
                    </span>
                    <span className="ml-auto text-gt-dim">vs {base.designation}</span>
                  </div>
                )}
                {i === 0 && (
                  <div className="mt-1.5 font-mono text-[9px] tracking-[0.14em] text-gt-dim">
                    REFERENCE BASELINE
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── batch action bar ───────────────────────────────────────────────────── */
interface BatchBarProps {
  count: number;
  onAddAll: () => void;
  onExport: () => void;
  onCompare: () => void;
  onClear: () => void;
}

export default function BatchBar({ count, onAddAll, onExport, onCompare, onClear }: BatchBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none absolute inset-x-0 bottom-4 z-30 flex justify-center"
    >
      <div className="clip-notch pointer-events-auto flex items-center gap-4 border border-gt-line bg-gt-graphite/95 px-4 py-2.5 shadow-holo-glow backdrop-blur-md">
        <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-gt-gold">
          {count} SELECTED
        </span>
        <span className="h-4 w-px bg-gt-line" />
        <button
          type="button"
          onClick={onAddAll}
          className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-gt-mist transition-colors duration-micro hover:text-gt-gold"
        >
          ADD ALL TO REPORT
        </button>
        <button
          type="button"
          onClick={onExport}
          className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-gt-mist transition-colors duration-micro hover:text-gt-cyan"
        >
          EXPORT SELECTED
        </button>
        <button
          type="button"
          onClick={onCompare}
          disabled={count < 2}
          className={cn(
            'font-mono text-[10px] font-medium uppercase tracking-[0.16em] transition-colors duration-micro',
            count >= 2 ? 'text-gt-cyan hover:text-gt-platinum' : 'cursor-not-allowed text-gt-dim',
          )}
        >
          COMPARE SIGNATURES
        </button>
        <button
          type="button"
          onClick={onClear}
          aria-label="clear selection"
          className="text-gt-dim transition-colors duration-micro hover:text-gt-platinum"
        >
          <X size={13} />
        </button>
      </div>
    </motion.div>
  );
}
