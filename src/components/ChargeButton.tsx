/**
 * ChargeButton — primary hold-to-charge action (design.md §7.12).
 * Notched rect, 1px cyan border, mono uppercase label. Hold 800ms: border
 * fills clockwise with the confidence gradient + internal hum pulses.
 * Release early → charge decays. Full charge → pulse flash → onCharge() or
 * route navigation via `to`. `idleDash` adds a 3s traveling border dash.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface ChargeButtonProps {
  label: string;
  /** Route to navigate to on full charge (uses react-router). */
  to?: string;
  /** Called on full charge (before navigation if both given). */
  onCharge?: () => void;
  /** Charge duration in ms. Default 800. */
  duration?: number;
  /** Idle traveling cyan dash on the border (3s loop, home.md §7 finale). */
  idleDash?: boolean;
  size?: 'md' | 'lg';
  className?: string;
}

const HOLD_MS_DEFAULT = 800;

export default function ChargeButton({
  label,
  to,
  onCharge,
  duration = HOLD_MS_DEFAULT,
  idleDash = false,
  size = 'md',
  className,
}: ChargeButtonProps) {
  const navigate = useNavigate();
  const [charge, setCharge] = useState(0);
  const [flash, setFlash] = useState(false);
  const holdingRef = useRef(false);
  const rafRef = useRef(0);
  const chargeRef = useRef(0);
  const firedRef = useRef(false);

  const runAnimation = useCallback(
    (startedAt: number) => {
      function frame(now: number, last: number) {
        const dt = now - last;
        const rate = holdingRef.current ? 1 / duration : -1 / (duration * 0.4);
        chargeRef.current = Math.min(1, Math.max(0, chargeRef.current + rate * dt));
        setCharge(chargeRef.current);
        if (chargeRef.current >= 1 && !firedRef.current) {
          firedRef.current = true;
          setFlash(true);
          window.setTimeout(() => {
            onCharge?.();
            if (to) navigate(to);
          }, 320);
          return;
        }
        if (chargeRef.current > 0 || holdingRef.current) {
          rafRef.current = requestAnimationFrame((next) => frame(next, now));
        }
      }
      frame(startedAt, startedAt);
    },
    [duration, navigate, onCharge, to],
  );

  const start = () => {
    if (firedRef.current) return;
    holdingRef.current = true;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(runAnimation);
  };
  const stop = () => {
    holdingRef.current = false;
  };

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const h = size === 'lg' ? 'h-14 px-10 text-[13px]' : 'h-11 px-7 text-[11px]';

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') start(); }}
      onKeyUp={stop}
      className={cn(
        'clip-notch group relative inline-flex select-none items-center justify-center gap-3 overflow-hidden',
        'border border-gt-cyan/70 font-mono font-medium uppercase tracking-label text-gt-cyan',
        'transition-colors duration-micro hover:text-gt-platinum',
        h,
        className,
      )}
      style={{ touchAction: 'none' }}
    >
      {/* perimeter charge fill (clockwise gradient) */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="gt-charge-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#17D4C0" />
            <stop offset="0.6" stopColor="#37E6FF" />
            <stop offset="1" stopColor="#D9B45B" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="calc(100% - 2px)"
          height="calc(100% - 2px)"
          fill="none"
          stroke="url(#gt-charge-grad)"
          strokeWidth="2"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={100 - charge * 100}
          style={{ transition: charge === 0 ? 'stroke-dashoffset 300ms' : undefined }}
        />
        {/* idle traveling cyan dash (3s loop) */}
        {idleDash && charge === 0 && (
          <rect
            x="1"
            y="1"
            width="calc(100% - 2px)"
            height="calc(100% - 2px)"
            fill="none"
            stroke="rgba(55,230,255,0.75)"
            strokeWidth="1.5"
            strokeDasharray="8 16"
            className="animate-dash-flow [animation-duration:3s]"
          />
        )}
      </svg>
      {/* internal hum of pulses while charging */}
      {charge > 0 && charge < 1 && (
        <span
          aria-hidden
          className="absolute inset-0 animate-node-breathe bg-gt-cyan/10 [animation-duration:0.8s]"
          style={{ opacity: 0.3 + charge * 0.7 }}
        />
      )}
      {/* full-charge pulse flash */}
      {flash && <span aria-hidden className="absolute inset-0 animate-ping bg-gt-cyan/40" />}
      <span className="relative z-10 flex items-center gap-2">
        <span
          aria-hidden
          className={cn(
            'inline-block h-1.5 w-1.5 rotate-45 border border-current transition-colors',
            charge > 0 && 'border-gt-gold bg-gt-gold/40',
          )}
        />
        {label}
        {charge > 0 && charge < 1 && (
          <span className="text-gt-gold/90">{String(Math.round(charge * 100)).padStart(3, '0')}</span>
        )}
      </span>
    </button>
  );
}
