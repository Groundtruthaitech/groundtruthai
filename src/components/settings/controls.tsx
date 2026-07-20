/**
 * controls.tsx — custom System Control inputs (settings.md: "All controls are
 * custom — dials, rail sliders, toggle nodes — with neural feedback").
 * RailSlider · SegmentedControl · ToggleNode · RotaryDial · GhostButton ·
 * SynapticFlash (the 300ms dash fired to the panel header on every change).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent, KeyboardEvent as RKeyboardEvent, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type Accent = 'cyan' | 'teal' | 'gold';

const ACCENT_TEXT: Record<Accent, string> = {
  cyan: 'text-gt-cyan',
  teal: 'text-gt-teal',
  gold: 'text-gt-gold',
};

/* ── ControlRow — mono label + optional readout above a control ───────── */
export function ControlRow({
  label,
  readout,
  children,
  className,
}: {
  label: string;
  readout?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('group/ctl', className)}>
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          <span className="mr-1.5 text-gt-dim">▸</span>
          {label}
        </span>
        {readout}
      </div>
      {children}
    </div>
  );
}

/* ── RailSlider — hairline rail, gradient fill, glowing node thumb ────── */
interface RailSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  /** Fired once when a drag/keyboard interaction settles (for toasts). */
  onCommit?: (v: number) => void;
  accent?: Accent;
  disabled?: boolean;
  ariaLabel?: string;
  /** Tick positions (0–1 fractions) rendered as faint stratum marks. */
  ticks?: number[];
}

export function RailSlider({
  value,
  min,
  max,
  step = 1,
  onChange,
  onCommit,
  accent = 'cyan',
  disabled = false,
  ariaLabel,
  ticks,
}: RailSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const frac = Math.min(1, Math.max(0, (value - min) / (max - min)));

  const fromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return value;
      const r = el.getBoundingClientRect();
      const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      const raw = min + f * (max - min);
      const snapped = Math.round(raw / step) * step;
      return Math.min(max, Math.max(min, Number(snapped.toFixed(4))));
    },
    [min, max, step, value],
  );

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    draggingRef.current = true;
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    onChange(fromClientX(e.clientX));
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled) return;
    onChange(fromClientX(e.clientX));
  };
  const endDrag = () => {
    if (draggingRef.current) {
      draggingRef.current = false;
      setDragging(false);
      onCommit?.(value);
    }
  };
  const onKeyDown = (e: RKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    let next = value;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(max, value + step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(min, value - step);
    else return;
    e.preventDefault();
    onChange(Number(next.toFixed(4)));
    onCommit?.(Number(next.toFixed(4)));
  };

  const glow =
    accent === 'gold' ? 'shadow-gold-glow' : accent === 'teal' ? 'shadow-teal-glow' : 'shadow-cyan-glow';
  const fill =
    accent === 'gold'
      ? 'bg-gt-gold'
      : accent === 'teal'
        ? 'bg-gt-teal'
        : 'bg-[image:var(--gt-grad-confidence)] bg-[length:200%_100%]';

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-disabled={disabled}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      className={cn(
        'relative flex h-6 touch-none select-none items-center',
        disabled ? 'opacity-40' : 'cursor-pointer',
      )}
      style={{ cursor: 'inherit' }}
    >
      {/* rail */}
      <div className="relative h-[2px] w-full rounded-full bg-gt-dim/50">
        {/* stratum ticks */}
        {ticks?.map((t) => (
          <span
            key={t}
            className="absolute top-1/2 h-[7px] w-px -translate-y-1/2 bg-gt-dim/70"
            style={{ left: `${t * 100}%` }}
          />
        ))}
        {/* fill */}
        <div
          className={cn('absolute inset-y-0 left-0 rounded-full', fill)}
          style={{ width: `${frac * 100}%`, transition: dragging ? 'none' : 'width 150ms ease-out' }}
        />
        {/* node thumb */}
        <span
          className={cn(
            'absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-gt-void transition-colors',
            accent === 'gold'
              ? 'border-gt-gold'
              : accent === 'teal'
                ? 'border-gt-teal'
                : 'border-gt-cyan',
            glow,
          )}
          style={{ left: `${frac * 100}%` }}
        >
          <span
            className={cn(
              'absolute inset-[3px] rounded-full',
              accent === 'gold' ? 'bg-gt-gold' : accent === 'teal' ? 'bg-gt-teal' : 'bg-gt-cyan',
            )}
          />
        </span>
      </div>
    </div>
  );
}

/* ── SegmentedControl — sliding fill (250ms ease-snap-soft) ───────────── */
interface SegmentedControlProps<T extends string> {
  id: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  accent?: Accent;
  className?: string;
}

export function SegmentedControl<T extends string>({
  id,
  options,
  value,
  onChange,
  accent = 'cyan',
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      className={cn(
        'flex items-stretch gap-0.5 rounded-chip border border-gt-line bg-gt-void/60 p-0.5',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt === value;
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt)}
            className={cn(
              'relative flex-1 whitespace-nowrap rounded-[2px] px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-label transition-colors duration-micro',
              active ? ACCENT_TEXT[accent] : 'text-gt-dim hover:text-gt-mist',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={{ duration: 0.25, ease: [0.34, 1.4, 0.44, 1] }}
                className={cn(
                  'absolute inset-0 rounded-[2px] border',
                  accent === 'gold'
                    ? 'border-gt-gold/50 bg-gt-gold/10'
                    : accent === 'teal'
                      ? 'border-gt-teal/50 bg-gt-teal/10'
                      : 'border-gt-cyan/50 bg-gt-cyan/10',
                )}
              />
            )}
            <span className="relative z-10">{opt}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ── ToggleNode — node toggle (design: "toggle nodes") ────────────────── */
interface ToggleNodeProps {
  checked: boolean;
  onChange: (b: boolean) => void;
  label: string;
  note?: string;
  accent?: Accent;
  className?: string;
}

export function ToggleNode({ checked, onChange, label, note, accent = 'cyan', className }: ToggleNodeProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn('group flex w-full items-start gap-3 text-left', className)}
    >
      <span
        className={cn(
          'relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all duration-200 ease-snap-soft',
          checked
            ? accent === 'gold'
              ? 'border-gt-gold shadow-gold-glow'
              : accent === 'teal'
                ? 'border-gt-teal shadow-teal-glow'
                : 'border-gt-cyan shadow-cyan-glow'
            : 'border-gt-dim group-hover:border-gt-mist',
        )}
      >
        <span
          className={cn(
            'h-[8px] w-[8px] rounded-full transition-all duration-200 ease-snap-soft',
            checked
              ? accent === 'gold'
                ? 'scale-100 bg-gt-gold'
                : accent === 'teal'
                  ? 'scale-100 bg-gt-teal'
                  : 'scale-100 bg-gt-cyan'
              : 'scale-50 bg-transparent',
          )}
        />
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            'block font-mono text-[10px] font-medium uppercase tracking-label transition-colors duration-micro',
            checked ? 'text-gt-platinum' : 'text-gt-mist group-hover:text-gt-platinum',
          )}
        >
          {label}
        </span>
        {note && <span className="mt-1 block font-mono text-[9.5px] leading-relaxed text-gt-dim">{note}</span>}
      </span>
    </button>
  );
}

/* ── RotaryDial — 72px dial with detents + tick flash (settings.md §2) ── */
interface RotaryDialProps {
  options: readonly string[];
  valueIndex: number;
  onChange: (i: number) => void;
  size?: number;
}

export function RotaryDial({ options, valueIndex, onChange, size = 72 }: RotaryDialProps) {
  const MIN_A = -120;
  const MAX_A = 120;
  const n = options.length;
  const angleFor = (i: number) => (n === 1 ? 0 : MIN_A + (i / (n - 1)) * (MAX_A - MIN_A));
  const indexFor = (a: number) => {
    const f = (a - MIN_A) / (MAX_A - MIN_A);
    return Math.min(n - 1, Math.max(0, Math.round(f * (n - 1))));
  };

  const [angle, setAngle] = useState(angleFor(valueIndex));
  const [dragging, setDragging] = useState(false);
  const [flash, setFlash] = useState(false);
  const dialRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ a: 0, rot: 0 });
  const lastIdx = useRef(valueIndex);

  useEffect(() => {
    if (!dragging) setAngle(angleFor(valueIndex));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueIndex, dragging]);

  const pointerAngle = (clientX: number, clientY: number) => {
    const r = dialRef.current!.getBoundingClientRect();
    const dx = clientX - (r.left + r.width / 2);
    const dy = clientY - (r.top + r.height / 2);
    return (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  };

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setDragging(true);
    dragStart.current = { a: pointerAngle(e.clientX, e.clientY), rot: angle };
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    let d = pointerAngle(e.clientX, e.clientY) - dragStart.current.a;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    const rot = Math.min(MAX_A, Math.max(MIN_A, dragStart.current.rot + d));
    setAngle(rot);
    const idx = indexFor(rot);
    if (idx !== lastIdx.current) {
      lastIdx.current = idx;
      setFlash(true);
      window.setTimeout(() => setFlash(false), 220);
      onChange(idx);
    }
  };
  const onPointerUp = () => {
    setDragging(false);
    const idx = indexFor(angle);
    setAngle(angleFor(idx));
    lastIdx.current = idx;
    onChange(idx);
  };
  const onKeyDown = (e: RKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = Math.min(n - 1, Math.max(0, valueIndex + (e.key === 'ArrowRight' ? 1 : -1)));
    onChange(next);
  };

  const ticks = 24;
  return (
    <div className="flex items-center gap-4">
      <div
        ref={dialRef}
        role="slider"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={n - 1}
        aria-valuenow={valueIndex}
        aria-label="inference sensitivity"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="relative shrink-0 touch-none select-none rounded-full"
        style={{ width: size, height: size, cursor: 'grab' }}
      >
        {/* tick ring with flash at detent crossing */}
        {Array.from({ length: ticks }).map((_, i) => {
          const a = (i / ticks) * 360;
          const isDetentZone = Math.abs(((a + 180) % 360) - 180) < 1 || Math.abs(a - 120) < 1 || Math.abs(a - 240) < 1;
          return (
            <span
              key={i}
              className={cn(
                'absolute left-1/2 top-1/2 w-px transition-colors duration-150',
                flash && isDetentZone ? 'bg-gt-cyan' : 'bg-gt-dim/70',
              )}
              style={{
                height: 5,
                transform: `translate(-50%,-50%) rotate(${a}deg) translateY(-${size / 2 - 3}px)`,
                transformOrigin: 'center',
              }}
            />
          );
        })}
        {/* body */}
        <div
          className="absolute inset-[9px] rounded-full border border-gt-line bg-[image:radial-gradient(circle_at_38%_32%,var(--gt-slate),var(--gt-graphite)_70%)]"
          style={{
            transform: `rotate(${angle}deg)`,
            transition: dragging ? 'none' : 'transform 250ms cubic-bezier(0.34,1.4,0.44,1)',
          }}
        >
          {/* pointer needle */}
          <span className="absolute left-1/2 top-[3px] h-[12px] w-[2px] -translate-x-1/2 rounded-full bg-gt-teal shadow-teal-glow" />
          <span className="absolute left-1/2 top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gt-teal/70 bg-gt-void" />
        </div>
      </div>
      {/* detent labels */}
      <div className="flex flex-col gap-1">
        {options.map((opt, i) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(i)}
            className={cn(
              'text-left font-mono text-[9.5px] font-medium uppercase tracking-label transition-colors duration-micro',
              i === valueIndex ? 'text-gt-teal' : 'text-gt-dim hover:text-gt-mist',
            )}
          >
            <span className="mr-1.5 inline-block h-1 w-1 rounded-full align-middle" style={{ background: i === valueIndex ? 'var(--gt-teal)' : 'var(--gt-dim)' }} />
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── GhostButton — secondary ghost action (design.md §7.12) ───────────── */
export function GhostButton({
  children,
  onClick,
  className,
  alert = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  alert?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-chip border px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-label transition-colors duration-micro',
        alert
          ? 'border-gt-alert/40 text-gt-alert hover:border-gt-alert hover:bg-gt-alert/10'
          : 'border-gt-line text-gt-mist hover:border-gt-line-glow hover:text-gt-cyan',
        disabled && 'pointer-events-none opacity-40',
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ── SynapticFlash — 300ms dash fired to the panel header on change ───── */
export function SynapticFlash({ fireKey }: { fireKey: number }) {
  if (fireKey === 0) return null;
  return (
    <span
      key={fireKey}
      aria-hidden
      className="pointer-events-none absolute left-5 right-5 top-[47px] z-20 h-px overflow-hidden"
    >
      <span
        className="block h-full w-full bg-[image:var(--gt-grad-filament)]"
        style={{ animation: 'gtSynFire 300ms cubic-bezier(0.16,1,0.3,1) both' }}
      />
      <style>{`@keyframes gtSynFire { from { transform: translateX(-101%); opacity: .9 } to { transform: translateX(101%); opacity: .9 } }`}</style>
    </span>
  );
}
