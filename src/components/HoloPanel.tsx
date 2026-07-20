/**
 * HoloPanel — base holographic container (design.md §7.4).
 * Notched-corner (signature geometry) or standard 6px radius variant.
 * Header row: `// TITLE` label + optional right metric, hairline divider with
 * 24px cyan lead segment. Optional 9s scan-shimmer. Panel-emergence entrance
 * (opacity / translateY 18px / clip reveal, 600ms ease-out-expo).
 *
 * NOTE: framer-motion entrance — do NOT nest inside GSAP-driven trees
 * (pass entrance={false} and drive it with GSAP instead).
 */
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface HoloPanelProps {
  /** Header label rendered as `// TITLE` (uppercase mono). Omit for a bare panel. */
  title?: string;
  /** Optional right-aligned header metric (mono). */
  metric?: ReactNode;
  /** Notched 14px corner cut (hero/primary panels). Default false → 6px radius. */
  notched?: boolean;
  /** Glass surface for panels floating over the 3D stage. Default true. */
  glass?: boolean;
  /** 1px vertical light sweep every 9s. Default false. */
  shimmer?: boolean;
  /** Mount entrance animation (framer-motion). Default true. */
  entrance?: boolean;
  /** Stagger delay for sibling emergence (ms). */
  delay?: number;
  className?: string;
  bodyClassName?: string;
  children?: ReactNode;
}

export default function HoloPanel({
  title,
  metric,
  notched = false,
  glass = true,
  shimmer = false,
  entrance = true,
  delay = 0,
  className,
  bodyClassName,
  children,
}: HoloPanelProps) {
  const inner = (
    <>
      {shimmer && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-px animate-shimmer-sweep bg-gt-cyan"
        />
      )}
      {(title || metric) && (
        <div className="flex items-center justify-between gap-4 px-5 pt-4">
          <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
            {'// '}{title}
          </span>
          {metric && (
            <span className="font-mono text-[11px] tracking-wider text-gt-platinum/80">{metric}</span>
          )}
        </div>
      )}
      {(title || metric) && (
        <div className="relative mx-5 mb-1 mt-3 h-px bg-gt-line">
          <span className="absolute left-0 top-0 h-px w-6 bg-gt-cyan/80" />
        </div>
      )}
      <div className={cn('px-5 py-4', bodyClassName)}>{children}</div>
    </>
  );

  return (
    <motion.div
      initial={entrance ? { opacity: 0, y: 18, clipPath: 'inset(0 0 100% 0)' } : false}
      animate={entrance ? { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' } : undefined}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: delay / 1000 }}
      className={cn(
        'relative overflow-hidden transition-[border-color,box-shadow] duration-300',
        glass ? 'holo-surface' : 'holo-surface-solid',
        notched ? 'clip-notch' : 'rounded-panel',
        'hover:border-gt-line-glow hover:shadow-holo-glow',
        className,
      )}
    >
      {inner}
    </motion.div>
  );
}
