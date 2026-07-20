/**
 * MissionParameters — console left panel (console.md §3).
 * Notched holo panel `// TARGET CLASS`: 5 target-class toggles (teal node
 * fill + left-edge dash fire), INFERENCE DEPTH slider 5–60m with strata
 * ticks, SENSITIVITY 3-segment rotating dial (soft-spring detent),
 * TEMPORAL WINDOW chips. Controlled — state lives in the Console page so
 * the Launch Bar summary can read it.
 */
import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import HoloPanel from '@/components/HoloPanel';
import { cn } from '@/lib/utils';

export const TARGET_CLASSES = [
  { id: 'TUNNELS', hint: '0–40M' },
  { id: 'TOMBS & CHAMBERS', hint: '2–25M' },
  { id: 'CAVES & CAVITIES', hint: '5–60M' },
  { id: 'CISTERNS & WELLS', hint: '3–30M' },
  { id: 'BURIED STRUCTURES', hint: '1–20M' },
] as const;

export const SENSITIVITIES = ['CONSERVATIVE', 'BALANCED', 'AGGRESSIVE'] as const;
export const TEMPORAL_WINDOWS = ['30D', '90D', '365D'] as const;

interface MissionParametersProps {
  targets: string[];
  onToggleTarget: (id: string) => void;
  depth: number;
  onDepth: (m: number) => void;
  sensitivity: number;
  onSensitivity: (i: number) => void;
  temporal: string;
  onTemporal: (w: string) => void;
}

/* ── depth slider 5–60m with strata ticks + glow-trail thumb ───────────── */
function DepthSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const MIN = 5;
  const MAX = 60;
  const pct = ((value - MIN) / (MAX - MIN)) * 100;

  const setFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const k = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    onChange(Math.round(MIN + k * (MAX - MIN)));
  };

  return (
    <div className="pt-1">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          {'// INFERENCE DEPTH'}
        </span>
        <span className="font-mono text-[13px] font-medium tabular-nums text-gt-cyan">
          {String(value).padStart(2, '0')}
          <span className="ml-1 text-[10px] text-gt-dim">M</span>
        </span>
      </div>
      <div
        ref={trackRef}
        className="relative mt-3 h-6"
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture?.(e.pointerId);
          setDragging(true);
          setFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) setFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        role="slider"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={value}
        aria-label="Inference depth"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') onChange(Math.max(MIN, value - 1));
          if (e.key === 'ArrowRight') onChange(Math.min(MAX, value + 1));
        }}
      >
        {/* track */}
        <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-gt-dim/50" />
        {/* strata ticks every 10m */}
        {[10, 20, 30, 40, 50, 60].map((m) => {
          const left = ((m - MIN) / (MAX - MIN)) * 100;
          return (
            <span key={m} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${left}%` }}>
              <span className="block h-[7px] w-px bg-gt-dim/70" />
              <span className="mt-1 block -translate-x-1/2 font-mono text-[8px] text-gt-dim">{m}</span>
            </span>
          );
        })}
        {/* fill */}
        <div
          className="absolute left-0 top-1/2 h-px -translate-y-1/2 bg-gt-cyan/70"
          style={{ width: `${pct}%`, boxShadow: '0 0 8px rgba(55,230,255,0.35)' }}
        />
        {/* thumb with 4px glow trail */}
        <div
          className={cn(
            'absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border bg-gt-void transition-shadow',
            dragging ? 'border-gt-cyan' : 'border-gt-cyan/80',
          )}
          style={{
            left: `${pct}%`,
            boxShadow: dragging
              ? '0 0 0 4px rgba(55,230,255,0.14), 0 0 14px rgba(55,230,255,0.55)'
              : '0 0 8px rgba(55,230,255,0.3)',
          }}
        />
      </div>
    </div>
  );
}

/* ── 3-segment sensitivity dial ────────────────────────────────────────── */
function SensitivityDial({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  const R = 34;
  const C = 2 * Math.PI * R;
  const segLen = C * (100 / 360);
  // segment centers: top (-90°), then +120° each
  const angle = -90 + value * 120;

  return (
    <div>
      <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
        {'// SENSITIVITY'}
      </span>
      <div className="mt-3 flex items-center gap-4">
        <svg width="84" height="84" viewBox="0 0 84 84" className="shrink-0">
          <g transform="translate(42,42)">
            {SENSITIVITIES.map((s, i) => (
              <circle
                key={s}
                r={R}
                fill="none"
                strokeWidth={i === value ? 5 : 3}
                stroke={i === value ? 'var(--gt-teal)' : 'rgba(69,86,108,0.55)'}
                strokeDasharray={`${segLen} ${C - segLen}`}
                strokeDashoffset={-i * (C / 3) + segLen / 2 + C / 4}
                strokeLinecap="butt"
                style={{
                  transition: 'stroke 300ms, stroke-width 300ms',
                  filter: i === value ? 'drop-shadow(0 0 6px rgba(23,212,192,0.5))' : undefined,
                  cursor: 'pointer',
                }}
                onClick={() => onChange(i)}
              />
            ))}
            {/* rotating detent notch (soft spring 350ms) */}
            <g
              style={{
                transform: `rotate(${angle}deg)`,
                transformBox: 'fill-box',
                transformOrigin: 'center',
                transition: 'transform 350ms cubic-bezier(0.34,1.4,0.44,1)',
              }}
            >
              <line x1="0" y1="-26" x2="0" y2="-20" stroke="var(--gt-cyan)" strokeWidth="2" />
            </g>
            <circle r="3" fill="var(--gt-graphite)" stroke="var(--gt-dim)" strokeWidth="1" />
          </g>
        </svg>
        <div className="flex flex-1 flex-col gap-1.5">
          {SENSITIVITIES.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => onChange(i)}
              className={cn(
                'flex items-center gap-2 rounded-chip px-2 py-1 text-left font-mono text-[10px] font-medium uppercase tracking-label transition-colors duration-micro',
                i === value ? 'bg-gt-teal/10 text-gt-teal' : 'text-gt-dim hover:text-gt-mist',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full border transition-colors',
                  i === value ? 'border-gt-teal bg-gt-teal shadow-teal-glow' : 'border-gt-dim',
                )}
              />
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function MissionParameters({
  targets,
  onToggleTarget,
  depth,
  onDepth,
  sensitivity,
  onSensitivity,
  temporal,
  onTemporal,
}: MissionParametersProps) {
  const [dashKey, setDashKey] = useState(0);

  const toggle = (id: string) => {
    onToggleTarget(id);
    setDashKey((k) => k + 1); // left-edge dash fire (300ms)
  };

  return (
    <HoloPanel
      title="TARGET CLASS"
      notched
      shimmer
      delay={150}
      className="flex h-full flex-col"
      bodyClassName="relative flex flex-1 flex-col gap-5 overflow-y-auto"
    >
      {/* dash fired upward along the panel's left edge on toggle */}
      {dashKey > 0 && (
        <motion.span
          key={dashKey}
          aria-hidden
          className="pointer-events-none absolute -left-5 bottom-0 w-px bg-[image:var(--gt-grad-filament)]"
          initial={{ height: '26%', y: 0, opacity: 1 }}
          animate={{ y: '-320%', opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      )}

      {/* target multi-select */}
      <div className="flex flex-col gap-1">
        {TARGET_CLASSES.map((t) => {
          const active = targets.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => toggle(t.id)}
              className="group flex items-center gap-3 rounded-chip px-1.5 py-2 text-left transition-colors duration-micro hover:bg-gt-slate/60"
              aria-pressed={active}
            >
              <span
                className={cn(
                  'relative flex h-3.5 w-3.5 shrink-0 items-center justify-center border transition-all duration-micro',
                  active ? 'border-gt-teal' : 'border-gt-dim group-hover:border-gt-teal/70',
                )}
              >
                {active && (
                  <>
                    <span className="h-1.5 w-1.5 bg-gt-teal shadow-teal-glow" />
                    <span className="absolute inset-0 animate-ping border border-gt-teal/60" />
                  </>
                )}
              </span>
              <span
                className={cn(
                  'flex-1 font-mono text-[11px] font-medium uppercase tracking-label transition-colors',
                  active ? 'text-gt-platinum' : 'text-gt-mist group-hover:text-gt-platinum',
                )}
              >
                {t.id}
              </span>
              <span className="font-mono text-[9px] tabular-nums text-gt-dim">{t.hint}</span>
            </button>
          );
        })}
      </div>

      <DepthSlider value={depth} onChange={onDepth} />

      <SensitivityDial value={sensitivity} onChange={onSensitivity} />

      {/* temporal window */}
      <div>
        <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          {'// TEMPORAL WINDOW'}
        </span>
        <div className="mt-3 flex gap-2">
          {TEMPORAL_WINDOWS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => onTemporal(w)}
              className={cn(
                'h-7 flex-1 rounded-chip border font-mono text-[10px] font-medium uppercase tracking-label transition-all duration-micro',
                temporal === w
                  ? 'border-gt-cyan bg-gt-cyan/[0.08] text-gt-cyan'
                  : 'border-gt-line text-gt-mist hover:border-gt-line-glow hover:text-gt-platinum',
              )}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-auto pt-2 font-mono text-[9.5px] leading-relaxed text-gt-dim">
        Aggressive sensitivity increases candidate volume and false-positive review load.
      </p>
    </HoloPanel>
  );
}
