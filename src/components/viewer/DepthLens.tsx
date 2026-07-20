/**
 * DepthLens — vertical rail at the right edge of the 3D stage (design.md
 * §7.9, viewer.md §2). Scale 0 → −60 m with stratum ticks every 10 m; the
 * 18 px lens-ring thumb drags a translucent cross-section plane through the
 * terrain block. Snap detents sit at each anomaly's depth (magnet-snap <2 m,
 * 250 ms ease-snap-soft, gold tick pulse + `ANM-XXX-000 LAYER` tag).
 * After 3 s idle the lens auto-demos a slow 0→−30→0 sweep once per session.
 */
import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from 'framer-motion';
import type { MutableRefObject } from 'react';
import type { LensState } from '@/components/three/TerrainStage';
import { cn } from '@/lib/utils';

const RAIL_H = 220;
const MAX_DEPTH = 60;

export interface LensDetent {
  depth: number;
  designation: string;
}

let demoPlayed = false; // once per session (viewer.md §2)

export default function DepthLens({ lens, detents }: { lens: MutableRefObject<LensState>; detents: LensDetent[] }) {
  const depth = useMotionValue(0); // positive metres below surface
  const railRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const interacted = useRef(false);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const [activeDetent, setActiveDetent] = useState<LensDetent | null>(null);

  // mirror into the shared mutable lens state consumed by the WebGL scene
  useMotionValueEvent(depth, 'change', (v) => {
    lens.current.depth = v;
    const near = detents.find((d) => Math.abs(d.depth - v) < 1.4) ?? null;
    setActiveDetent((prev) => (prev?.designation === near?.designation ? prev : near));
  });

  const thumbTop = useTransform(depth, (v) => (v / MAX_DEPTH) * RAIL_H);
  const readout = useTransform(depth, (v) => `−${v.toFixed(1)} M`);

  const setFromClientY = (clientY: number) => {
    const el = railRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const v = ((clientY - r.top) / r.height) * MAX_DEPTH;
    depth.set(Math.min(MAX_DEPTH, Math.max(0, v)));
  };

  const stopAnim = () => {
    animRef.current?.stop();
    animRef.current = null;
  };

  const snapToDetent = () => {
    const v = depth.get();
    const near = detents.find((d) => Math.abs(d.depth - v) < 2);
    if (near) {
      animRef.current = animate(depth, near.depth, {
        duration: 0.25,
        ease: [0.34, 1.4, 0.44, 1], // ease-snap-soft
      });
    }
  };

  // first-time hint: after 3 s idle, auto sweep 0 → −30 → 0 (4 s)
  useEffect(() => {
    if (demoPlayed) return;
    const id = window.setTimeout(() => {
      if (demoPlayed || interacted.current) return;
      demoPlayed = true;
      animRef.current = animate(depth, [0, 30, 0], {
        duration: 4,
        ease: [0.65, 0, 0.35, 1],
        times: [0, 0.5, 1],
      });
    }, 3000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="pointer-events-auto flex select-none items-start gap-3">
      {/* label */}
      <span className="pt-1 [writing-mode:vertical-rl] font-mono text-[9px] uppercase tracking-[0.24em] text-gt-dim">
        // DEPTH LENS
      </span>

      {/* rail + thumb-tracking readout */}
      <div className="relative" style={{ height: RAIL_H }}>
        {/* live readout + detent tag follow the thumb */}
        <motion.div style={{ top: thumbTop }} className="absolute right-9 z-10 w-28 -translate-y-1/2 text-right">
          <motion.span
            className={cn(
              'block font-mono text-[12px] font-medium tabular-nums transition-colors duration-150',
              activeDetent ? 'text-gt-gold text-glow-gold' : 'text-gt-cyan',
            )}
          >
            {readout}
          </motion.span>
          {activeDetent && (
            <span className="mt-0.5 block whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.18em] text-gt-gold text-glow-gold">
              {activeDetent.designation} LAYER
            </span>
          )}
        </motion.div>

        {/* rail */}
        <div
          ref={railRef}
          className="relative h-full cursor-ns-resize"
          style={{ width: 28 }}
          onPointerDown={(e) => {
          interacted.current = true;
          stopAnim();
          dragging.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          setFromClientY(e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromClientY(e.clientY);
        }}
          onPointerUp={() => {
            dragging.current = false;
            snapToDetent();
          }}
          data-cursor="interactive"
        >
        {/* track */}
        <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gt-line" />
        {/* stratum ticks every 10 m */}
        {Array.from({ length: 7 }, (_, i) => {
          const d = i * 10;
          const major = d % 10 === 0;
          const lit = activeDetent && Math.abs(activeDetent.depth - d) < 1.4;
          return (
            <div key={d} className="absolute left-1/2 flex -translate-x-1/2 items-center" style={{ top: (d / MAX_DEPTH) * RAIL_H }}>
              <span
                className={cn(
                  'block h-px transition-all duration-150',
                  lit ? 'w-4 bg-gt-gold shadow-gold-glow' : major ? 'w-2.5 bg-gt-dim' : 'w-1.5 bg-gt-dim/60',
                )}
              />
              <span className="absolute left-4 whitespace-nowrap font-mono text-[8px] tabular-nums text-gt-dim">
                {d === 0 ? '0' : `−${d}`}
              </span>
            </div>
          );
        })}
        {/* detent markers at anomaly depths */}
        {detents.map((d) => (
          <span
            key={d.designation}
            className={cn(
              'absolute left-1/2 h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rotate-45 border transition-colors duration-micro',
              activeDetent?.designation === d.designation ? 'border-gt-gold bg-gt-gold shadow-gold-glow' : 'border-gt-gold/50 bg-transparent',
            )}
            style={{ top: (d.depth / MAX_DEPTH) * RAIL_H }}
          />
        ))}
        {/* thumb: 18 px lens ring with crosshair */}
        <motion.div
          style={{ top: thumbTop }}
          className="absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
        >
          <span className="relative block h-[18px] w-[18px] rounded-full border border-gt-cyan bg-gt-void/70 shadow-cyan-glow">
            <span className="absolute left-1/2 top-1/2 h-px w-[10px] -translate-x-1/2 -translate-y-1/2 bg-gt-cyan/80" />
            <span className="absolute left-1/2 top-1/2 h-[10px] w-px -translate-x-1/2 -translate-y-1/2 bg-gt-cyan/80" />
          </span>
        </motion.div>
        </div>
      </div>
    </div>
  );
}
