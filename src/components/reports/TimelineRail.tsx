/**
 * TimelineRail — horizontal mission timeline (reports.md §4). The synaptic
 * line draws left→right scrubbed 1:1 by scroll (≈60vh of scroll distance);
 * nodes pop with a pulse as the line reaches them (cyan process, gold
 * milestones). Hover reveals a transcript excerpt.
 */
import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import type { RefObject } from 'react';
import { cn } from '@/lib/utils';

interface TimelineEvent {
  time: string;
  label: string;
  milestone?: boolean;
  excerpt: string;
}

const EVENTS: TimelineEvent[] = [
  { time: '04:12', label: 'INGEST LOCK', excerpt: 'ingest: 14 spectral layers locked to AOI grid' },
  { time: '04:19', label: 'CALIBRATION σ0.021', excerpt: 'calibration: sensor drift σ 0.021 within envelope' },
  { time: '04:26', label: 'FUSION 99.1%', excerpt: 'fusion: optical/SAR/thermal stack fused at 99.1%' },
  { time: '04:31', label: 'FIRST VOID SIGNATURE', milestone: true, excerpt: 'infer: first void signature at −18 m, conf 0.84' },
  { time: '04:38', label: '4 CANDIDATES RANKED', excerpt: 'rank: 4 candidates above evidence threshold' },
  { time: '04:45', label: 'EVIDENCE COMPILED', excerpt: 'evidence: dossier artifacts compiled + hashed' },
  { time: '04:53', label: 'SEALED 0x8F3A…', milestone: true, excerpt: 'seal: sha-256 chain sealed 0x8F3A…C21D' },
];

function TimelineNode({
  ev,
  index,
  total,
  progress,
}: {
  ev: TimelineEvent;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const t = index / (total - 1);
  const lo = Math.max(0, t - 0.02);
  const hi = Math.min(1, t + 0.02);
  const scale = useTransform(progress, [lo, hi], [0.3, 1]);
  const opacity = useTransform(progress, [lo, hi], [0.25, 1]);
  const ringScale = useTransform(progress, [lo, hi], [0.6, 1.9]);
  const ringOpacity = useTransform(progress, [lo, hi], [0.7, 0]);
  const above = index % 2 === 0;
  const color = ev.milestone ? 'var(--gt-gold)' : 'var(--gt-cyan)';

  return (
    <div className="group absolute top-1/2 -translate-x-1/2" style={{ left: `${t * 100}%` }}>
      {/* label above/below, alternating */}
      <div
        className={cn(
          'absolute left-1/2 w-max -translate-x-1/2 text-center',
          above ? 'bottom-3' : 'top-3',
        )}
      >
        <motion.div style={{ opacity }} className="flex flex-col gap-0.5">
          <span className="font-mono text-[9px] tabular-nums tracking-[0.14em] text-gt-mist">{ev.time}</span>
          <span
            className="max-w-[110px] font-mono text-[9px] uppercase leading-tight tracking-[0.12em]"
            style={{ color: ev.milestone ? 'var(--gt-gold)' : 'var(--gt-dim)' }}
          >
            {ev.label}
          </span>
        </motion.div>
      </div>
      {/* pulse burst as the line reaches the node */}
      <motion.span
        aria-hidden
        className="absolute left-0 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border"
        style={{ borderColor: color, scale: ringScale, opacity: ringOpacity }}
      />
      {/* node dot */}
      <motion.span
        className={cn('relative block h-2 w-2 -translate-y-1/2 rounded-full', ev.milestone ? 'shadow-gold-glow' : 'shadow-cyan-glow')}
        style={{ background: color, scale, opacity }}
      />
      {/* transcript tooltip */}
      <div className="pointer-events-none absolute left-1/2 top-4 z-10 w-max max-w-[200px] -translate-x-1/2 translate-y-1 whitespace-normal rounded-chip border border-gt-line bg-gt-void/95 px-2 py-1 font-mono text-[9px] leading-snug tracking-[0.06em] text-gt-dim opacity-0 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100">
        {ev.excerpt}
      </div>
    </div>
  );
}

export default function TimelineRail({ scrollRef }: { scrollRef: RefObject<HTMLDivElement | null> }) {
  const railRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    container: scrollRef,
    target: railRef,
    offset: ['start 0.9', 'start 0.3'],
  });

  return (
    <section className="mt-12">
      <div className="mb-4 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
        {'// MISSION TIMELINE'}
      </div>
      <div ref={railRef} className="overflow-x-auto pb-2 pt-1">
        <div className="relative h-28 min-w-[560px]">
          {/* track */}
          <div className="absolute left-0 right-0 top-1/2 h-px bg-gt-dim/50" />
          {/* scroll-scrubbed draw */}
          <motion.div
            aria-hidden
            className="absolute left-0 right-0 top-1/2 h-px origin-left bg-[image:var(--gt-grad-filament)]"
            style={{ scaleX: scrollYProgress }}
          />
          {EVENTS.map((ev, i) => (
            <TimelineNode key={ev.time} ev={ev} index={i} total={EVENTS.length} progress={scrollYProgress} />
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between font-mono text-[9px] tracking-[0.14em] text-gt-dim">
        <span>SCAN WINDOW 41 MIN</span>
        <span>UTC 2025-07-18</span>
      </div>
    </section>
  );
}
