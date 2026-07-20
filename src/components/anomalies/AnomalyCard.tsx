/**
 * AnomalyCard — holographic anomaly card, 104px tall (design.md §7.8 +
 * anomalies.md §3). Notched panel: rank numeral (Michroma, scramble-updates
 * on re-sort), mono gold designation, type, liquid confidence meter,
 * depth/volume row, sparkline signature. 2px tier accent bar on the left.
 * FLIP-glides on re-sort via framer-motion layout. Corner node-checkbox
 * appears on hover for batch selection.
 */
import { motion } from 'framer-motion';
import LiquidConfidenceMeter from '@/components/LiquidConfidenceMeter';
import Scramble from '@/components/anomalies/Scramble';
import Sparkline from '@/components/anomalies/Sparkline';
import type { Candidate } from '@/components/anomalies/data';
import { tierOf, TIER_HEX } from '@/components/anomalies/data';
import { cn } from '@/lib/utils';

interface AnomalyCardProps {
  candidate: Candidate;
  /** 1-based rank in the current visible order. */
  rank: number;
  active: boolean;
  hovered: boolean;
  checked: boolean;
  /** Entry stagger index. */
  index: number;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onToggleCheck: (id: string) => void;
}

export default function AnomalyCard({
  candidate: c,
  rank,
  active,
  hovered,
  checked,
  index,
  onHover,
  onSelect,
  onToggleCheck,
}: AnomalyCardProps) {
  const tier = tierOf(c);
  const hex = TIER_HEX[tier];

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.5,
        delay: Math.min(index, 8) * 0.07,
        ease: [0.16, 1, 0.3, 1],
        layout: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
      }}
      className="relative"
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={`candidate ${c.designation} dossier`}
        onClick={() => onSelect(c.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSelect(c.id);
        }}
        onMouseEnter={() => onHover(c.id)}
        onMouseLeave={() => onHover(null)}
        className={cn(
          'clip-notch group relative flex h-[104px] items-stretch gap-3 border bg-gt-graphite/85 py-3 pl-4 pr-3 text-left transition-[border-color,box-shadow,transform] duration-micro',
          active
            ? 'border-gt-cyan/80 shadow-cyan-glow'
            : hovered
              ? '-translate-y-1 border-gt-line-glow shadow-holo-glow'
              : 'border-gt-line hover:border-gt-line-glow',
        )}
      >
        {/* tier accent bar */}
        <span aria-hidden className="absolute bottom-0 left-0 top-0 w-0.5" style={{ background: hex }} />

        {/* rank numeral */}
        <div className="flex w-7 shrink-0 items-start justify-center pt-0.5">
          <span className="font-display text-[20px] leading-none tracking-[0.06em] text-gt-platinum/35">
            <Scramble text={String(rank).padStart(2, '0')} duration={450} />
          </span>
        </div>

        {/* main column */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[12px] font-medium tracking-[0.12em] text-gt-gold">
              {c.designation}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">{c.type}</span>
          </div>
          <LiquidConfidenceMeter value={c.confidence} />
          <div className="flex items-center gap-3 font-mono text-[9px] tracking-[0.14em] text-gt-mist">
            <span>
              <span className="text-gt-dim">DEPTH </span>
              {c.depthM} M
            </span>
            <span>
              <span className="text-gt-dim">VOL </span>
              {c.volumeM3} M³
            </span>
          </div>
        </div>

        {/* sparkline signature */}
        <div className="hidden w-[72px] shrink-0 items-center sm:flex">
          <Sparkline samples={c.signature} color={hex} active={hovered} width={72} height={28} />
        </div>

        {/* corner node-checkbox (revealed on hover / when checked) */}
        <button
          type="button"
          aria-label={checked ? `deselect ${c.designation}` : `select ${c.designation}`}
          aria-pressed={checked}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCheck(c.id);
          }}
          className={cn(
            'absolute right-2 top-2 flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border transition-all duration-micro',
            checked
              ? 'border-gt-gold bg-gt-gold/20 opacity-100'
              : 'border-gt-dim opacity-0 hover:border-gt-cyan group-hover:opacity-100',
          )}
        >
          <span className={cn('block h-1.5 w-1.5 rounded-[1px]', checked ? 'bg-gt-gold shadow-gold-glow' : 'bg-transparent')} />
        </button>
      </div>
    </motion.div>
  );
}
