/**
 * LaunchBar — console bottom bar, 72px (console.md §5).
 * Full-width notched holo bar: live mission summary cluster (scramble-
 * updates on change, unset items `--`), 5 data-source readiness glyphs
 * (OPT SAR THM ELV TMP), scan estimate, and the hold-to-charge
 * `INITIATE SCAN ▸` button (idle orbiting dash when valid). Disabled until
 * AOI + ≥1 target + mode → `AWAITING PARAMETERS` dim state.
 */
import { motion } from 'framer-motion';
import ChargeButton from '@/components/ChargeButton';
import ScrambleText from '@/components/console/ScrambleText';
import { cn } from '@/lib/utils';
import type { ConsoleAOI } from '@/components/console/aois';
import type { ConsoleMode } from '@/components/console/DetectionModes';

const SOURCES = ['OPT', 'SAR', 'THM', 'ELV', 'TMP'] as const;

interface LaunchBarProps {
  aoi: ConsoleAOI | null;
  targetCount: number;
  depth: number;
  mode: ConsoleMode | null;
  valid: boolean;
  onLaunch: () => void;
  /** Wrapper ref around the charge button (synaptic-fire target). */
  buttonRef?: React.RefObject<HTMLDivElement | null>;
}

function SummaryItem({ label, value, set }: { label: string; value: string; set: boolean }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="font-mono text-[9px] font-medium uppercase tracking-label text-gt-dim">{label}</span>
      {set ? (
        <ScrambleText
          text={value}
          duration={200}
          stagger={10}
          className="font-mono text-[11px] font-medium uppercase tracking-wider text-gt-platinum"
        />
      ) : (
        <span className="font-mono text-[11px] uppercase tracking-wider text-gt-dim">--</span>
      )}
    </span>
  );
}

export default function LaunchBar({ aoi, targetCount, depth, mode, valid, onLaunch, buttonRef }: LaunchBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
      className="clip-notch holo-surface relative flex h-[72px] items-center justify-between gap-6 px-5"
    >
      {/* mission summary cluster */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-1">
        <SummaryItem label="AOI" value={aoi ? aoi.short : ''} set={!!aoi} />
        <SummaryItem label="TARGETS" value={targetCount > 0 ? String(targetCount) : ''} set={targetCount > 0} />
        <SummaryItem label="DEPTH" value={`${depth}M`} set />
        <SummaryItem label="MODE" value={mode ? mode.short : ''} set={!!mode} />
      </div>

      {/* data sources */}
      <div className="hidden items-center gap-4 md:flex">
        {SOURCES.map((s) => (
          <span key={s} className="flex flex-col items-center gap-1">
            <span className="flex h-5 w-5 items-center justify-center border border-gt-line bg-gt-graphite/60">
              <span className="h-1 w-1 rounded-full bg-gt-teal shadow-teal-glow" />
            </span>
            <span className="font-mono text-[8px] tracking-label text-gt-mist">{s}</span>
          </span>
        ))}
        <span className="ml-1 hidden font-mono text-[9px] uppercase tracking-label text-gt-teal lg:inline">
          READY
        </span>
      </div>

      {/* estimate */}
      <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-label text-gt-dim xl:inline">
        EST. SCAN <span className="text-gt-mist">06:40 MIN</span>
      </span>

      {/* charge button / disabled state */}
      <div ref={buttonRef} className="shrink-0">
        {valid ? (
          <ChargeButton label="INITIATE SCAN ▸" size="lg" idleDash onCharge={onLaunch} />
        ) : (
          <div
            className={cn(
              'clip-notch inline-flex h-14 select-none items-center justify-center px-10',
              'border border-gt-dim/50 font-mono text-[13px] font-medium uppercase tracking-label text-gt-dim',
            )}
            aria-disabled
          >
            AWAITING PARAMETERS
          </div>
        )}
      </div>
    </motion.div>
  );
}
