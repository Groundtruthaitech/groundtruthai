/**
 * NeuralStatusPanel — /scan right panel, 280px (scan.md §4).
 * Holo panel `// NEURAL CORE — GT-NEXUS v4.2.1`: 96px core-load ring
 * (neural-gradient arc, spring-lagged; oscillates 78–96% during INFER),
 * 8×6 mini neural activation map (random-walk waves, 300ms steps, density
 * scales with phase), stat rows (CANDIDATES 0→4 during RANK, MEAN
 * CONFIDENCE — → 86.9%, UNCERTAINTY ±14.2m → ±2.8m, THROUGHPUT 41.2 TFLOPS
 * flickering) and the calibration-drift line.
 */
import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import HoloPanel from '@/components/HoloPanel';
import ScrambleText from '@/components/console/ScrambleText';
import { MEAN_CONFIDENCE } from '@/components/scan/scanData';
import { cn } from '@/lib/utils';
import type { ScanClock } from '@/components/three/TerrainChamber';

const CELLS = 48; // 8×6

function targetLoad(phase: number, progress: number): number {
  switch (phase) {
    case 0:
      return 24 + progress * 40;
    case 1:
      return 38;
    case 2:
      return 62;
    case 3:
      return 78 + Math.random() * 18; // organic jitter 78–96
    case 4:
      return 88;
    case 5:
      return 97;
    default:
      return 100;
  }
}

export default function NeuralStatusPanel({ clockRef }: { clockRef: MutableRefObject<ScanClock> }) {
  const [load, setLoad] = useState(0);
  const [cells, setCells] = useState<number[]>(() => Array.from({ length: CELLS }, () => 0));
  const [stats, setStats] = useState({ candidates: 0, uncertainty: 14.2, tflops: 41.2, ranked: false });
  const displayLoad = useRef(0);

  // ring value updates (spring lag handled by CSS transition) at 200ms
  useEffect(() => {
    const id = window.setInterval(() => {
      const { phase, progress } = clockRef.current;
      const target = targetLoad(phase, progress);
      displayLoad.current += (target - displayLoad.current) * 0.35;
      setLoad(displayLoad.current);
      const rankK = Math.min(1, Math.max(0, (progress - 0.8) / 0.1));
      const uncK = Math.min(1, Math.max(0, (progress - 0.55) / 0.4));
      setStats({
        candidates: Math.round(rankK * 4),
        uncertainty: 14.2 + (2.8 - 14.2) * uncK,
        tflops: 41.2 * (1 + (Math.random() - 0.5) * 0.08),
        ranked: progress >= 0.8,
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [clockRef]);

  // activation map random-walk, 300ms steps, density scales with phase
  useEffect(() => {
    const id = window.setInterval(() => {
      const { phase } = clockRef.current;
      const density = Math.min(1, 0.25 + phase * 0.16);
      setCells((prev) =>
        prev.map((v, i) => {
          const drift = (Math.random() - 0.48) * 0.5;
          const wave = Math.sin(i * 0.9 + performance.now() / 900) * 0.25;
          return Math.min(1, Math.max(0, (v + drift + wave) * density + Math.random() * 0.25));
        }),
      );
    }, 300);
    return () => window.clearInterval(id);
  }, [clockRef]);

  // ring geometry (96px, r=40)
  const R = 40;
  const C = 2 * Math.PI * R;

  return (
    <HoloPanel
      title="NEURAL CORE — GT-NEXUS v4.2.1"
      notched
      shimmer
      delay={200}
      className="flex h-full flex-col"
      bodyClassName="flex flex-1 flex-col gap-4 overflow-y-auto"
    >
      {/* core load ring */}
      <div className="flex items-center gap-4">
        <div className="relative h-24 w-24 shrink-0">
          <svg width="96" height="96" viewBox="0 0 96 96">
            <defs>
              <linearGradient id="gt-load-grad" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#17D4C0" />
                <stop offset="1" stopColor="#37E6FF" />
              </linearGradient>
            </defs>
            <circle cx="48" cy="48" r={R} fill="none" stroke="rgba(69,86,108,0.35)" strokeWidth="4" />
            <circle
              cx="48"
              cy="48"
              r={R}
              fill="none"
              stroke="url(#gt-load-grad)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - load / 100)}
              transform="rotate(-90 48 48)"
              style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.34,1.2,0.44,1)' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-[13px] font-medium tabular-nums text-gt-platinum">
              {Math.round(load)}%
            </span>
            <span className="font-mono text-[7px] uppercase tracking-label text-gt-dim">CORE LOAD</span>
          </div>
        </div>
        {/* mini neural activation map 8×6 */}
        <div className="grid flex-1 grid-cols-8 gap-[3px]">
          {cells.map((v, i) => (
            <span
              key={i}
              className="h-2 rounded-[1px]"
              style={{
                background: 'var(--gt-teal)',
                opacity: 0.08 + v * 0.85,
                boxShadow: v > 0.7 ? '0 0 5px rgba(23,212,192,0.6)' : undefined,
                transition: 'opacity 300ms',
              }}
            />
          ))}
        </div>
      </div>

      {/* stat rows */}
      <div className="flex flex-col gap-2.5 border-t border-gt-line/60 pt-3">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[9px] uppercase tracking-label text-gt-mist">CANDIDATES</span>
          <span className={cn('font-mono text-[13px] font-medium tabular-nums', stats.candidates > 0 ? 'text-gt-gold' : 'text-gt-dim')}>
            {stats.candidates}
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[9px] uppercase tracking-label text-gt-mist">MEAN CONFIDENCE</span>
          {stats.ranked ? (
            <ScrambleText
              text={`${MEAN_CONFIDENCE.toFixed(1)}%`}
              duration={150}
              stagger={12}
              className="font-mono text-[13px] font-medium tabular-nums text-gt-gold"
            />
          ) : (
            <span className="font-mono text-[13px] text-gt-dim">—</span>
          )}
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[9px] uppercase tracking-label text-gt-mist">UNCERTAINTY</span>
          <span className="font-mono text-[13px] font-medium tabular-nums text-gt-cyan">
            ±{stats.uncertainty.toFixed(1)}m
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[9px] uppercase tracking-label text-gt-mist">THROUGHPUT</span>
          <span className="font-mono text-[13px] font-medium tabular-nums text-gt-platinum">
            {stats.tflops.toFixed(1)} <span className="text-[9px] text-gt-dim">TFLOPS</span>
          </span>
        </div>
      </div>

      <p className="mt-auto font-mono text-[9px] text-gt-dim">calibration drift 0.003 — within tolerance</p>
    </HoloPanel>
  );
}
