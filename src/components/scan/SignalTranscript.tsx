/**
 * SignalTranscript — /scan bottom feed, 160px collapsing to 48px (scan.md §5).
 * Not a terminal — a refined event feed: timestamped mono lines color-coded
 * by class (platinum / cyan / teal / gold with a gold left bar + arrival
 * glow pulse). Auto-scroll keeps the latest line visible (300ms smooth);
 * PAUSE halts auto-scroll (label becomes `HELD`); chevron collapses the
 * panel to 48px showing only the latest line.
 */
import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Pause } from 'lucide-react';
import { formatStamp } from '@/components/scan/scanData';
import type { TranscriptLine } from '@/components/scan/scanData';
import { cn } from '@/lib/utils';

export interface TranscriptEntry extends TranscriptLine {
  key: number;
}

const CLS_COLOR: Record<TranscriptLine['cls'], string> = {
  plat: 'text-gt-platinum/85',
  cyan: 'text-gt-cyan',
  teal: 'text-gt-teal',
  gold: 'text-gt-gold',
};

function Line({ entry, animate = true }: { entry: TranscriptEntry; animate?: boolean }) {
  const gold = entry.cls === 'gold';
  return (
    <motion.div
      initial={animate ? { opacity: 0, x: -8 } : false}
      animate={
        animate
          ? {
              opacity: 1,
              x: 0,
              textShadow: gold
                ? ['0 0 16px rgba(217,180,91,0.9)', '0 0 0px rgba(217,180,91,0)']
                : '0 0 0px rgba(0,0,0,0)',
            }
          : undefined
      }
      transition={{
        opacity: { duration: 0.25, ease: 'easeOut' },
        x: { duration: 0.25, ease: 'easeOut' },
        textShadow: { duration: 1.4, ease: 'easeOut' },
      }}
      className={cn('flex items-baseline gap-3 py-[3px] font-mono text-[12px] leading-[1.7]', gold && 'border-l-2 border-gt-gold/60 pl-2')}
    >
      <span className="shrink-0 tabular-nums text-gt-dim">[{formatStamp(entry.t)}]</span>
      <span className={CLS_COLOR[entry.cls]}>{entry.text}</span>
    </motion.div>
  );
}

interface SignalTranscriptProps {
  lines: TranscriptEntry[];
  paused: boolean;
  onTogglePaused: () => void;
  expanded: boolean;
  onToggleExpanded: () => void;
}

export default function SignalTranscript({
  lines,
  paused,
  onTogglePaused,
  expanded,
  onToggleExpanded,
}: SignalTranscriptProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // auto-scroll keeps the latest line visible (smooth 300ms)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || paused || !expanded) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [lines, paused, expanded]);

  const latest = lines[lines.length - 1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
      className="holo-surface relative mx-4 mb-4 flex shrink-0 flex-col overflow-hidden lg:mx-6"
      style={{ height: expanded ? 160 : 48, transition: 'height 400ms cubic-bezier(0.16,1,0.3,1)' }}
    >
      {/* header */}
      <div className="flex h-[26px] shrink-0 items-center justify-between px-4 pt-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          {'// SIGNAL TRANSCRIPT'}
          {paused && <span className="ml-3 text-gt-gold">HELD</span>}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePaused}
            className={cn(
              'flex items-center gap-1.5 rounded-chip border px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-label transition-colors duration-micro',
              paused
                ? 'border-gt-gold/60 text-gt-gold'
                : 'border-gt-line text-gt-mist hover:border-gt-line-glow hover:text-gt-cyan',
            )}
          >
            <Pause size={9} />
            {paused ? 'RESUME' : 'PAUSE'}
          </button>
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-label={expanded ? 'Collapse transcript' : 'Expand transcript'}
            className="flex h-5 w-5 items-center justify-center rounded-chip border border-gt-line text-gt-mist transition-colors duration-micro hover:border-gt-line-glow hover:text-gt-cyan"
          >
            {expanded ? <ChevronDown size={11} /> : <ChevronUp size={11} />}
          </button>
        </div>
      </div>
      <div className="mx-4 mt-1.5 h-px shrink-0 bg-gt-line/70" />

      {/* body */}
      {expanded ? (
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-1.5">
          {lines.map((l) => (
            <Line key={l.key} entry={l} />
          ))}
          {lines.length === 0 && (
            <div className="py-2 font-mono text-[11px] text-gt-dim">▸ awaiting signal…</div>
          )}
        </div>
      ) : (
        <div className="min-w-0 flex-1 overflow-hidden px-4 pt-0.5">
          {latest ? (
            <Line entry={latest} animate={false} />
          ) : (
            <div className="font-mono text-[11px] text-gt-dim">▸ awaiting signal…</div>
          )}
        </div>
      )}
    </motion.div>
  );
}
