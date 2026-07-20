/**
 * LayerStackPanel — right-hand geospatial stack deck (layers.md §2).
 * Six 64 px layer plates (FUSION · TEMPORAL · THERMAL · SAR · OPTICAL ·
 * ELEVATION) with deck cascade, visibility eye-toggles (iris animation +
 * stage peel), per-layer opacity micro-sliders on hover and drag-reorder
 * with lift/spring sibling reflow. On drop a synaptic dash fires from the
 * plate toward the map. Below the deck: the FUSION DIAL (56 px radial
 * blend dial, detents at 0/50/100) driving fusion heat opacity live.
 */
import { useEffect, useRef, useState } from 'react';
import { motion, Reorder, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { LAYERS } from '@/components/layers/layerModel';
import type { LayerId } from '@/components/layers/layerModel';
import HoloPanel from '@/components/HoloPanel';
import { cn } from '@/lib/utils';

interface LayerStackPanelProps {
  order: LayerId[];
  onReorder: (order: LayerId[]) => void;
  /** fired when a reorder drag drops — map re-composites with a crossfade. */
  onDropRecompose: () => void;
  visibility: Record<LayerId, boolean>;
  onToggle: (id: LayerId) => void;
  opacity: Record<LayerId, number>;
  onOpacity: (id: LayerId, v: number) => void;
  peels: Record<LayerId, MotionValue<number>>;
}

/* ── radial fusion blend dial (56 px) ───────────────────────────────────── */
function FusionDial({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const setFromPointer = (clientX: number, clientY: number, snap: boolean) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const ang = (Math.atan2(clientX - (r.left + r.width / 2), -(clientY - (r.top + r.height / 2))) * 180) / Math.PI;
    const clamped = Math.min(135, Math.max(-135, ang));
    let v = ((clamped + 135) / 270) * 100;
    if (snap) {
      for (const d of [0, 50, 100]) if (Math.abs(v - d) < 6) v = d;
    }
    onChange(Math.round(v));
  };

  const angle = -135 + value * 2.7;
  // arc path for the value sweep
  const R = 24;
  const arc = (() => {
    const a0 = (-135 - 90) * (Math.PI / 180);
    const a1 = (angle - 90) * (Math.PI / 180);
    const large = value > 50 ? 1 : 0;
    const x0 = 28 + R * Math.cos(a0);
    const y0 = 28 + R * Math.sin(a0);
    const x1 = 28 + R * Math.cos(a1);
    const y1 = 28 + R * Math.sin(a1);
    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  })();

  return (
    <div className="flex items-center gap-3.5">
      <div
        ref={ref}
        className="relative h-14 w-14 shrink-0 cursor-ns-resize"
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
          setFromPointer(e.clientX, e.clientY, true);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromPointer(e.clientX, e.clientY, false);
        }}
        onPointerUp={(e) => {
          dragging.current = false;
          setFromPointer(e.clientX, e.clientY, true);
        }}
        data-cursor="interactive"
        role="slider"
        aria-label="Fusion blend"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <svg className="absolute inset-0" viewBox="0 0 56 56" aria-hidden>
          <circle cx="28" cy="28" r={R} fill="none" stroke="rgba(125,165,205,0.16)" strokeWidth="2" strokeDasharray="2 3" />
          <path d={arc} fill="none" stroke="var(--gt-gold)" strokeWidth="2" strokeLinecap="round" />
          {[0, 50, 100].map((d) => {
            const a = (-135 + d * 2.7 - 90) * (Math.PI / 180);
            return (
              <circle
                key={d}
                cx={28 + (R + 4) * Math.cos(a)}
                cy={28 + (R + 4) * Math.sin(a)}
                r="1"
                fill={Math.abs(value - d) < 1 ? 'var(--gt-gold)' : 'var(--gt-dim)'}
              />
            );
          })}
        </svg>
        {/* needle */}
        <div className="absolute inset-0" style={{ transform: `rotate(${angle}deg)` }}>
          <span className="absolute left-1/2 top-[7px] h-[10px] w-px -translate-x-1/2 bg-gt-gold shadow-gold-glow" />
        </div>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-medium tabular-nums text-gt-platinum">
          {value}
        </span>
      </div>
      <div>
        <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-gt-mist">{'// FUSION DIAL'}</div>
        <div className="mt-1 font-mono text-[8px] uppercase tracking-[0.16em] text-gt-dim">
          HEAT OPACITY vs
          <br />
          UNDERLYING STACK
        </div>
      </div>
    </div>
  );
}

/* ── one deck plate ─────────────────────────────────────────────────────── */
function LayerPlate({
  id,
  index,
  visibility,
  onToggle,
  opacity,
  onOpacity,
  peel,
  onDropFire,
}: {
  id: LayerId;
  index: number;
  visibility: boolean;
  onToggle: () => void;
  opacity: number;
  onOpacity: (v: number) => void;
  peel: MotionValue<number>;
  onDropFire: (clientY: number) => void;
}) {
  const def = LAYERS.find((l) => l.id === id)!;
  const progress = useTransform(peel, (v) => (visibility ? v : 1 - v));
  const progressOpacity = useTransform(peel, [0, 0.03, 0.97, 1], [0, 1, 1, 0]);

  return (
    <Reorder.Item
      value={id}
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.25 + index * 0.06 }}
      whileDrag={{ scale: 1.03, boxShadow: '0 8px 32px rgba(2,4,8,0.6), 0 0 18px rgba(55,230,255,0.18)' }}
      onDragEnd={(e: PointerEvent) => onDropFire(e.clientY)}
      className={cn(
        'group relative h-16 cursor-grab overflow-hidden rounded-panel border bg-gt-graphite/90 px-3 py-2 transition-colors duration-300 active:cursor-grabbing',
        visibility ? 'border-gt-line hover:border-gt-line-glow' : 'border-gt-line/60 opacity-60 hover:opacity-85',
      )}
      style={{ marginLeft: index * 3 }}
      layout
    >
      {/* peel progress line */}
      <motion.div
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-gt-cyan"
        style={{ scaleX: progress, opacity: progressOpacity }}
      />
      <div className="flex items-center gap-2.5">
        <span className="block h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: def.node, boxShadow: `0 0 8px ${def.node}` }} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-gt-platinum">{def.name}</span>
            <span className="rounded-chip border border-gt-line px-1 font-mono text-[8px] tracking-[0.12em] text-gt-mist">{def.tag}</span>
          </div>
          <div className="mt-0.5 font-mono text-[8px] tracking-[0.18em] text-gt-dim">{def.res}</div>
        </div>
        <button
          type="button"
          aria-label={`Toggle ${def.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="text-gt-dim transition-colors duration-micro hover:text-gt-cyan"
        >
          <motion.span
            key={String(visibility)}
            initial={{ scaleY: 0.1 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.25, ease: [0.34, 1.4, 0.44, 1] }}
            className="block"
          >
            {visibility ? <Eye className="h-3.5 w-3.5 text-gt-cyan" /> : <EyeOff className="h-3.5 w-3.5" />}
          </motion.span>
        </button>
      </div>
      {/* per-layer opacity micro-slider (appears on hover) */}
      <div className="mt-1.5 flex items-center gap-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        <input
          type="range"
          min={0}
          max={100}
          value={opacity}
          onChange={(e) => onOpacity(Number(e.target.value))}
          onPointerDown={(e) => e.stopPropagation()}
          className="h-0.5 w-full cursor-pointer appearance-none rounded-full bg-gt-slate accent-gt-cyan"
          aria-label={`${def.name} opacity`}
        />
        <span className="w-6 text-right font-mono text-[8px] tabular-nums text-gt-dim">{opacity}</span>
      </div>
    </Reorder.Item>
  );
}

/* ── the panel ──────────────────────────────────────────────────────────── */
export default function LayerStackPanel({
  order,
  onReorder,
  onDropRecompose,
  visibility,
  onToggle,
  opacity,
  onOpacity,
  peels,
}: LayerStackPanelProps) {
  const [fireY, setFireY] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleDropFire = (clientY: number) => {
    onDropRecompose();
    const el = panelRef.current;
    if (!el) return;
    setFireY(clientY - el.getBoundingClientRect().top);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFireY(null), 500);
  };

  return (
    <div className="pointer-events-auto relative w-[300px]">
      {/* synaptic dash fired toward the map on drop (outside the panel so its
          overflow-hidden doesn't clip it) */}
      {fireY !== null && (
        <div className="pointer-events-none absolute right-full top-0 z-20 h-px w-24" style={{ top: fireY }}>
          <div className="h-px w-full animate-dash-flow bg-[image:var(--gt-grad-filament)] bg-[length:24px_1px]" />
          <span className="absolute -right-1 -top-[3px] h-[7px] w-[7px] rounded-full bg-gt-teal shadow-teal-glow" />
        </div>
      )}
      <HoloPanel title="GEOSPATIAL STACK" notched shimmer className="w-full" bodyClassName="px-4 pb-4 pt-3">
        <div ref={panelRef}>
        <div className="mb-3 font-mono text-[8px] uppercase tracking-[0.2em] text-gt-dim">
          DRAG TO REORDER · CLICK TO PEEL
        </div>
        <Reorder.Group axis="y" values={order} onReorder={onReorder} className="flex flex-col gap-1.5">
          {order.map((id, i) => (
            <LayerPlate
              key={id}
              id={id}
              index={i}
              visibility={visibility[id]}
              onToggle={() => onToggle(id)}
              opacity={opacity[id]}
              onOpacity={(v) => onOpacity(id, v)}
              peel={peels[id]}
              onDropFire={handleDropFire}
            />
          ))}
        </Reorder.Group>
        <div className="mt-4 border-t border-gt-line pt-4">
          <FusionDial value={opacity.FUSION} onChange={(v) => onOpacity('FUSION', v)} />
        </div>
        </div>
      </HoloPanel>
    </div>
  );
}
