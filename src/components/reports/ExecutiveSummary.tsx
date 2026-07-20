/**
 * ExecutiveSummary — 3 summary paragraphs + key-findings stat row
 * (reports.md §2). Paragraphs slide up 20px with clip reveal, stagger 120ms
 * (25% viewport trigger). Stats count up 900ms stagger 100ms; hairline
 * dividers draw scaleY 600ms.
 */
import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import type { RefObject } from 'react';
import { useCountUp } from '@/components/anomalies/useCountUp';
import { cn } from '@/lib/utils';

const PARAGRAPHS = [
  'DEMO MODE: the interface simulates 14 spectral layers across a synthetic sector. No satellite or model processing was executed.',
  'Four subsurface candidates exceed the Tier-1/Tier-2 evidence threshold, including a 24 m linear void consistent with a bored or cut tunnel at −18 m, and a 384 m³ rectilinear chamber at −24 m whose thermal inertia signature implies deliberate enclosure.',
  'Two further candidates were evaluated and dismissed with documented rationale. All artifacts referenced herein are hash-sealed and reproducible from the attached audit ledger.',
];

interface Stat {
  target: number;
  label: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  gold?: boolean;
}

const STATS: Stat[] = [
  { target: 4, label: 'CANDIDATES', gold: true },
  { target: 86.9, label: 'MEAN CONFIDENCE', suffix: '%', decimals: 1 },
  { target: 34, label: 'DEEPEST STRUCTURE', prefix: '−', suffix: ' M' },
  { target: 2, label: 'DISMISSED W/ CAUSE' },
];

function StatCell({ stat, start, index }: { stat: Stat; start: boolean; index: number }) {
  const v = useCountUp(stat.target, 900, start, index * 100);
  const text = stat.decimals
    ? v.toFixed(stat.decimals)
    : String(Math.round(v)).padStart(2, '0');
  return (
    <div className="flex flex-1 flex-col items-start gap-1 px-4 first:pl-0">
      <span
        className={cn(
          'font-mono text-[22px] font-medium tabular-nums leading-none',
          stat.gold ? 'text-gt-gold text-glow-gold' : 'text-gt-platinum',
        )}
      >
        {stat.prefix}
        {text}
        {stat.suffix}
      </span>
      <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">{stat.label}</span>
    </div>
  );
}

export default function ExecutiveSummary({ scrollRef }: { scrollRef: RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { root: scrollRef, amount: 0.25, once: true });

  return (
    <section ref={ref} className="mt-10">
      <div className="mb-4 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
        {'// EXECUTIVE SUMMARY'}
      </div>
      <div className="flex flex-col gap-4">
        {PARAGRAPHS.map((p, i) => (
          <div key={i} className="overflow-hidden">
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.6, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-[68ch] text-[15px] leading-[1.65] text-gt-mist"
            >
              {p}
            </motion.p>
          </div>
        ))}
      </div>

      {/* key-findings stat row */}
      <div className="mt-7 flex flex-wrap items-stretch gap-y-4 border-y border-gt-line py-5">
        {STATS.map((s, i) => (
          <div key={s.label} className="flex min-w-[140px] flex-1 items-stretch">
            {i > 0 && (
              <motion.span
                aria-hidden
                className="w-px origin-top bg-gt-line"
                initial={{ scaleY: 0 }}
                animate={inView ? { scaleY: 1 } : undefined}
                transition={{ duration: 0.6, delay: 0.2 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
            <StatCell stat={s} start={inView} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}
