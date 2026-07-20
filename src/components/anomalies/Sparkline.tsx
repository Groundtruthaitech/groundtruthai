/**
 * Sparkline — compact signature polyline for holographic anomaly cards
 * (design.md §7.8). Draws on (stroke animation) when `active`.
 */
import { motion } from 'framer-motion';
import { useMemo } from 'react';

interface SparklineProps {
  samples: number[];
  /** Stroke color (tier hex). */
  color: string;
  /** Trigger draw-on animation (card hover / mount). */
  active?: boolean;
  width?: number;
  height?: number;
  className?: string;
}

export default function Sparkline({
  samples,
  color,
  active = false,
  width = 88,
  height = 30,
  className,
}: SparklineProps) {
  const d = useMemo(() => {
    const step = width / (samples.length - 1);
    return samples
      .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${(height - 3 - v * (height - 6)).toFixed(1)}`)
      .join(' ');
  }, [samples, width, height]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      aria-hidden
    >
      {/* baseline */}
      <line x1="0" y1={height - 2} x2={width} y2={height - 2} stroke="var(--gt-dim)" strokeWidth="0.5" opacity="0.5" />
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="1.2"
        strokeLinejoin="round"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0.35 }}
        animate={active ? { pathLength: 1, opacity: 1 } : { pathLength: 1, opacity: 0.55 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}
