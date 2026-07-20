/**
 * IntegritySeal — 48-tick gold ring with center hash fragment (design.md §7.10).
 * verified  → segments gold, ring slowly rotates (20s)
 * verifying → segments cascade-fill clockwise in cyan
 * compromised → alert red (never in demo)
 * Mini variant (size ≤ 24) hides the hash; used in the System Strip & report headers.
 */
import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

interface IntegritySealProps {
  /** Diameter in px. Default 64; ≤24 renders the mini variant. */
  size?: number;
  state?: 'verified' | 'verifying' | 'compromised';
  /** Center hash fragment (hidden on mini). */
  hashFragment?: string;
  className?: string;
}

const SEGMENTS = 48;

export default function IntegritySeal({
  size = 64,
  state = 'verified',
  hashFragment = '0x8F3A…C21D',
  className,
}: IntegritySealProps) {
  const mini = size <= 24;
  const [cascade, setCascade] = useState(0);

  // verifying: cascade-fill clockwise, then hold full cyan briefly and restart
  useEffect(() => {
    if (state !== 'verifying') return;
    const id = window.setInterval(() => {
      setCascade((c) => (c >= SEGMENTS + 8 ? 0 : c + 1));
    }, 40);
    return () => window.clearInterval(id);
  }, [state]);

  const ticks = useMemo(() => {
    const r1 = 44; // % of radius basis (viewBox 100)
    const r2 = 50;
    const cx = 50; const cy = 50;
    return Array.from({ length: SEGMENTS }, (_, i) => {
      const a = (i / SEGMENTS) * Math.PI * 2 - Math.PI / 2;
      return {
        x1: cx + Math.cos(a) * r1,
        y1: cy + Math.sin(a) * r1,
        x2: cx + Math.cos(a) * r2,
        y2: cy + Math.sin(a) * r2,
      };
    });
  }, []);

  const colorFor = (i: number) => {
    if (state === 'compromised') return 'var(--gt-alert)';
    if (state === 'verifying') return i < Math.min(cascade, SEGMENTS) ? 'var(--gt-cyan)' : 'var(--gt-dim)';
    return 'var(--gt-gold)';
  };

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`integrity ${state}`}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className={state === 'verified' ? 'animate-orbit-rotate-slow' : undefined}
      >
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={colorFor(i)}
            strokeWidth={3}
            strokeLinecap="round"
            style={{ transition: 'stroke 300ms' }}
          />
        ))}
        {mini && <circle cx="50" cy="50" r="16" fill="none" stroke={colorFor(0)} strokeWidth="4" opacity="0.6" />}
      </svg>
      {!mini && (
        <span className="absolute font-mono text-[9px] tracking-wider" style={{ color: colorFor(0) }}>
          {hashFragment}
        </span>
      )}
    </div>
  );
}
