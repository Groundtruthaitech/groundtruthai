/**
 * LiquidConfidenceMeter — 4px track, confidence-gradient fill with a slow
 * liquid wave (SVG turbulence, 5s loop) and a glowing tip (design.md §7.5).
 * Value renders in mono gold; updates animate 900ms ease-out-expo with +2% overshoot.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface LiquidConfidenceMeterProps {
  /** Confidence 0–100. */
  value: number;
  /** Show mono gold value label to the right. Default true. */
  showValue?: boolean;
  className?: string;
}

export default function LiquidConfidenceMeter({
  value,
  showValue = true,
  className,
}: LiquidConfidenceMeterProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const [display, setDisplay] = useState(clamped);
  const rafRef = useRef(0);
  const filterId = useId().replace(/[:]/g, '');

  // 900ms ease-out-expo with +2% overshoot then settle
  useEffect(() => {
    const from = display;
    const overshoot = Math.min(100, clamped + 2);
    const start = performance.now();
    const animate = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      const ease = 1 - Math.pow(2, -10 * t);
      let v: number;
      if (t < 0.7) {
        v = from + (overshoot - from) * (ease / (1 - Math.pow(2, -7)));
      } else {
        const s = (t - 0.7) / 0.3;
        v = overshoot + (clamped - overshoot) * (1 - Math.pow(1 - s, 3));
      }
      setDisplay(v);
      if (t < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clamped]);

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="relative h-1 flex-1 overflow-visible rounded-full bg-gt-graphite">
        <svg className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none">
          <defs>
            <filter id={filterId} x="-5%" y="-300%" width="110%" height="700%">
              <feTurbulence type="fractalNoise" baseFrequency="0.012 0.9" numOctaves="1" seed="7" result="n">
                <animate
                  attributeName="baseFrequency"
                  dur="5s"
                  values="0.012 0.9;0.02 1.4;0.012 0.9"
                  repeatCount="indefinite"
                />
              </feTurbulence>
              <feDisplacementMap in="SourceGraphic" in2="n" scale="3" />
              <linearGradient id={`${filterId}-g`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#17D4C0" />
                <stop offset="0.6" stopColor="#37E6FF" />
                <stop offset="1" stopColor="#D9B45B" />
              </linearGradient>
            </filter>
          </defs>
          <rect
            x="0"
            y="0"
            width={`${display}%`}
            height="100%"
            fill={`url(#${filterId}-g)`}
            filter={`url(#${filterId})`}
          />
        </svg>
        {/* glowing tip */}
        <span
          className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-gt-cyan shadow-cyan-glow"
          style={{ left: `calc(${display}% - 4px)`, transition: 'left 120ms linear' }}
        />
      </div>
      {showValue && (
        <span className="font-mono text-[13px] font-medium tabular-nums text-gt-gold">
          {display.toFixed(1)}
        </span>
      )}
    </div>
  );
}
