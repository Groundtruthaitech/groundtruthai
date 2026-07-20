/**
 * FilterRail — 56px control bar over the constellation (anomalies.md §1).
 * `// ANOMALY CONSTELLATION — GT-OP-7741` + multi-toggle type chips +
 * confidence threshold slider (gold readout) + segmented sort toggle.
 * Slides down 16px on entry (500ms).
 */
import { useRef } from 'react';
import { motion } from 'framer-motion';
import type { CandidateType } from '@/components/anomalies/data';
import { cn } from '@/lib/utils';

export type SortKey = 'confidence' | 'depth' | 'volume';

const TYPE_CHIPS: (CandidateType | 'ALL')[] = ['ALL', 'TUNNEL', 'CHAMBER', 'CISTERN', 'STRUCTURE', 'CAVITY'];
const SORTS: { key: SortKey; label: string }[] = [
  { key: 'confidence', label: 'CONFIDENCE' },
  { key: 'depth', label: 'DEPTH' },
  { key: 'volume', label: 'VOLUME' },
];

interface FilterRailProps {
  missionId: string;
  activeTypes: Set<CandidateType>;
  onToggleType: (t: CandidateType | 'ALL') => void;
  threshold: number;
  onThreshold: (v: number) => void;
  sort: SortKey;
  onSort: (s: SortKey) => void;
  className?: string;
}

export default function FilterRail({
  missionId,
  activeTypes,
  onToggleType,
  threshold,
  onThreshold,
  sort,
  onSort,
  className,
}: FilterRailProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const setFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const v = Math.round(((clientX - r.left) / r.width) * 100);
    onThreshold(Math.min(100, Math.max(0, v)));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'flex min-h-14 flex-wrap items-center gap-x-5 gap-y-2 border-b border-gt-line bg-gt-abyss/70 px-4 py-2 backdrop-blur-sm',
        className,
      )}
    >
      <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
        {'// ANOMALY CONSTELLATION — '}
        <span className="text-gt-gold">{missionId}</span>
      </span>

      {/* type filter chips (multi-toggle) */}
      <div className="flex items-center gap-1.5">
        {TYPE_CHIPS.map((t) => {
          const active = t === 'ALL' ? activeTypes.size === 0 : activeTypes.has(t);
          return (
            <button
              key={t}
              type="button"
              onClick={() => onToggleType(t)}
              aria-pressed={active}
              className={cn(
                'flex items-center gap-1.5 rounded-chip border px-2 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.18em] transition-all duration-micro',
                active
                  ? 'border-gt-cyan/70 bg-gt-cyan/[0.08] text-gt-cyan'
                  : 'border-gt-line text-gt-mist hover:border-gt-line-glow hover:text-gt-platinum',
              )}
            >
              <span
                className={cn(
                  'block h-1 w-1 rounded-full transition-colors duration-micro',
                  active ? 'bg-gt-cyan shadow-cyan-glow' : 'bg-gt-dim',
                )}
              />
              {t}
            </button>
          );
        })}
      </div>

      {/* confidence threshold slider */}
      <div className="flex items-center gap-2">
        <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">CONF</span>
        <div
          ref={trackRef}
          role="slider"
          aria-label="confidence threshold"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={threshold}
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) setFromClientX(e.clientX);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') onThreshold(Math.max(0, threshold - 5));
            if (e.key === 'ArrowRight') onThreshold(Math.min(100, threshold + 5));
          }}
          className="relative h-4 w-24 touch-none"
        >
          <div className="absolute top-1/2 h-0.5 w-full -translate-y-1/2 rounded-full bg-gt-graphite" />
          <div
            className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-gt-gold/80"
            style={{ width: `${threshold}%` }}
          />
          <div
            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gt-gold bg-gt-void shadow-gold-glow"
            style={{ left: `${threshold}%` }}
          />
        </div>
        <span className="font-mono text-[11px] tabular-nums text-gt-gold">≥ {threshold}%</span>
      </div>

      {/* sort segmented toggle */}
      <div className="ml-auto flex items-center rounded-chip border border-gt-line p-0.5">
        {SORTS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => onSort(s.key)}
            aria-pressed={sort === s.key}
            className={cn(
              'rounded-[2px] px-2 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.18em] transition-all duration-micro',
              sort === s.key ? 'bg-gt-cyan/[0.1] text-gt-cyan' : 'text-gt-dim hover:text-gt-mist',
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
