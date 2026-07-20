/**
 * PhaseRail — /scan top rail, 72px (scan.md §1).
 * Left: `// ANALYSIS CHAMBER — GT-OP-XXXX`. Center: SynapticProgressLine
 * over the 6 engine phases (INGEST→COMPILE), fractional progress flowing
 * within the current phase. Right: live elapsed clock T+MM:SS + overall %.
 * Entry: rail draws left→right over 900ms.
 */
import { motion } from 'framer-motion';
import SynapticProgressLine from '@/components/SynapticProgressLine';
import { ANALYSIS_PHASE_LABELS, ANALYSIS_PHASE_RANGES, formatElapsed } from '@/components/scan/scanData';

interface PhaseRailProps {
  progress: number;
  phase: number; // 0–9
  elapsed: number;
  missionId: string;
}

export default function PhaseRail({ progress, phase, elapsed, missionId }: PhaseRailProps) {
  const current = Math.min(phase, ANALYSIS_PHASE_LABELS.length - 1);
  const [a, b] = ANALYSIS_PHASE_RANGES[current];
  const within = progress >= 1 ? 1 : Math.min(1, Math.max(0, (progress - a) / (b - a)));
  const pct = Math.round(progress * 100);

  return (
    <div className="flex h-[72px] shrink-0 items-center gap-6 border-b border-gt-line/60 px-4 lg:px-6">
      <span className="hidden shrink-0 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist md:inline">
        {'// ANALYSIS CHAMBER — '}
        <span className="text-gt-gold">{missionId}</span>
      </span>
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'left center' }}
        className="min-w-0 flex-1 pb-1 pt-2 md:pt-3"
      >
        <span className="mb-3 block truncate font-mono text-[9px] font-medium uppercase tracking-label text-gt-cyan md:hidden">
          {String(current + 1).padStart(2, '0')} / {String(ANALYSIS_PHASE_LABELS.length).padStart(2, '0')} · {ANALYSIS_PHASE_LABELS[current]}
        </span>
        <SynapticProgressLine
          phases={ANALYSIS_PHASE_LABELS}
          current={current}
          progress={within}
          labelsClassName="hidden md:block"
        />
      </motion.div>
      <div className="flex shrink-0 items-baseline gap-4 font-mono">
        <span className="text-[11px] tabular-nums tracking-wider text-gt-mist">{formatElapsed(elapsed)}</span>
        <span className="text-[13px] font-medium tabular-nums text-gt-cyan">{pct}%</span>
      </div>
    </div>
  );
}
