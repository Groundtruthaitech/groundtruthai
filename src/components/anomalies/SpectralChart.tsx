/**
 * SpectralChart — 3-line mini spectral signature chart (anomalies.md §4):
 * SAR / optical / thermal intensity vs depth. Gold = anomaly band, dim
 * lines = background reference. Lines draw on with 150ms stagger.
 * Used by the dossier drawer, compare modal and reports evidence grid.
 */
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import type { Candidate } from '@/components/anomalies/data';
import { cn } from '@/lib/utils';

interface SpectralChartProps {
  candidate: Candidate;
  /** Re-render key driver — changing restarts the draw-on. */
  drawKey?: string | number;
  /** Draw lines on mount. Default true. */
  animate?: boolean;
  height?: number;
  /** Show mono 9px legend row. Default true. */
  legend?: boolean;
  className?: string;
}

const W = 140;
const H = 56;

function toPath(samples: number[], w: number, h: number): string {
  const step = w / (samples.length - 1);
  return samples
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${(h - 2 - v * (h - 6)).toFixed(1)}`)
    .join(' ');
}

export default function SpectralChart({
  candidate,
  drawKey,
  animate = true,
  height = 64,
  legend = true,
  className,
}: SpectralChartProps) {
  const paths = useMemo(
    () => ({
      sar: toPath(candidate.spectral.sar, W, H),
      optical: toPath(candidate.spectral.optical, W, H),
      thermal: toPath(candidate.spectral.thermal, W, H),
    }),
    [candidate],
  );

  const lines = [
    { d: paths.optical, stroke: 'rgba(55,230,255,0.42)', width: 0.9, delay: 0.15 },
    { d: paths.thermal, stroke: 'rgba(23,212,192,0.42)', width: 0.9, delay: 0.3 },
    { d: paths.sar, stroke: '#D9B45B', width: 1.4, delay: 0 },
  ];

  return (
    <div className={className}>
      <svg
        key={drawKey}
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height }}
        preserveAspectRatio="none"
        aria-hidden
      >
        {/* faint depth gridlines */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={W * f}
            y1="0"
            x2={W * f}
            y2={H}
            stroke="var(--gt-dim)"
            strokeWidth="0.4"
            opacity="0.35"
          />
        ))}
        {lines.map((l, i) => (
          <motion.path
            key={i}
            d={l.d}
            fill="none"
            stroke={l.stroke}
            strokeWidth={l.width}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={animate ? { pathLength: 0 } : { pathLength: 1 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, delay: l.delay, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </svg>
      {legend && (
        <div className="mt-1.5 flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.18em]">
          <span className="flex items-center gap-1 text-gt-gold/90">
            <i className="block h-px w-2.5 bg-gt-gold" /> SAR
          </span>
          <span className="flex items-center gap-1 text-gt-cyan/60">
            <i className="block h-px w-2.5 bg-gt-cyan/60" /> OPTICAL
          </span>
          <span className="flex items-center gap-1 text-gt-teal/60">
            <i className="block h-px w-2.5 bg-gt-teal/60" /> THERMAL
          </span>
          <span className={cn('ml-auto text-gt-dim')}>INTENSITY / DEPTH</span>
        </div>
      )}
    </div>
  );
}
