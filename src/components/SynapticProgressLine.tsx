/**
 * SynapticProgressLine — horizontal 1px track with a node dot per phase
 * (design.md §7.6). Progress flows as a gradient dash between nodes;
 * completed nodes gold, current pulses cyan (1.6s), upcoming dim.
 * Phase label beneath each node.
 */
import { cn } from '@/lib/utils';

interface SynapticProgressLineProps {
  /** Phase labels, e.g. ['LINK','CALIBRATE','AWAKE'] or SCAN_PHASES. */
  phases: readonly string[];
  /** Index of the current phase (0-based). Nodes before it render complete. */
  current: number;
  /** Fractional progress within the current phase, 0–1. Default 0. */
  progress?: number;
  /** Fixed pixel width; otherwise fills container. */
  width?: number;
  className?: string;
  labelsClassName?: string;
}

export default function SynapticProgressLine({
  phases,
  current,
  progress = 0,
  width,
  className,
  labelsClassName,
}: SynapticProgressLineProps) {
  const n = phases.length;
  const filled = Math.min(n - 1, current + progress) / (n - 1); // 0..1 along track

  return (
    <div className={cn('relative', className)} style={width ? { width } : undefined}>
      {/* track */}
      <div className="relative h-px w-full bg-gt-dim/50">
        {/* gradient fill with flowing dash */}
        <div
          className="absolute inset-y-0 left-0 overflow-hidden"
          style={{ width: `${filled * 100}%`, transition: 'width 450ms cubic-bezier(0.16,1,0.3,1)' }}
        >
          <div className="h-px w-full animate-dash-flow bg-[image:var(--gt-grad-filament)] bg-[length:24px_1px]" />
        </div>
        {/* nodes */}
        {phases.map((label, i) => {
          const left = n === 1 ? '0%' : `${(i / (n - 1)) * 100}%`;
          const state = i < current ? 'done' : i === current ? 'current' : 'next';
          return (
            <div key={label} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left }}>
              <span
                className={cn(
                  'block h-[7px] w-[7px] rounded-full transition-colors duration-300',
                  state === 'done' && 'bg-gt-gold shadow-gold-glow',
                  state === 'current' && 'animate-node-breathe bg-gt-cyan shadow-cyan-glow [animation-duration:1.6s]',
                  state === 'next' && 'border border-gt-dim bg-transparent',
                )}
              />
            </div>
          );
        })}
      </div>
      {/* labels */}
      <div className={cn('relative mt-2.5 h-4', labelsClassName)}>
        {phases.map((label, i) => {
          const left = n === 1 ? '0%' : `${(i / (n - 1)) * 100}%`;
          const state = i < current ? 'done' : i === current ? 'current' : 'next';
          return (
            <span
              key={label}
              className={cn(
                'absolute -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-label',
                state === 'done' && 'text-gt-gold/80',
                state === 'current' && 'text-gt-cyan',
                state === 'next' && 'text-gt-dim',
              )}
              style={{ left }}
            >
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
