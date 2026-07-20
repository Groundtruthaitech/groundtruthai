/**
 * MapStage — top-down orthographic AOI review stage (layers.md §1–§4).
 * Slightly tilted plane (rotateX 4°) compositing six geospatial layers
 * (ELEVATION → OPTICAL → SAR → THERMAL → TEMPORAL → FUSION) with the
 * signature layer-peel membrane animation, drag pan (inertia, clamped),
 * scroll zoom (1×–8×), double-click zoom-to-point, coordinate graticule,
 * anomaly polygon overlays (gold on FUSION, platinum ghosts elsewhere),
 * comparison wiper (A left / B right) and live point telemetry.
 * DOM + 2D canvas only — no WebGL on this page.
 */
import { useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { AnimatePresence, animate, motion, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import type { RefObject } from 'react';
import { ChevronsLeftRight } from 'lucide-react';
import type { AnomalyCandidate } from '@/store/mission';
import { CANDIDATE_EXTRA } from '@/components/viewer/missionData';
import { sampleTelemetry } from '@/components/layers/layerModel';
import type { LayerId, Telemetry } from '@/components/layers/layerModel';
import { FusionCanvas, TemporalCanvas } from '@/components/layers/procedural';
import SpatialPulseMarker from '@/components/SpatialPulseMarker';
import MiniDossier from '@/components/layers/MiniDossier';
import { cn } from '@/lib/utils';

export interface MapStageHandle {
  flyTo: (nx: number, ny: number, zoom?: number) => void;
}

export interface MapStageProps {
  ref?: RefObject<MapStageHandle | null>;
  order: LayerId[]; // deck order top→bottom
  visibility: Record<LayerId, boolean>;
  opacity: Record<LayerId, number>;
  peels: Record<LayerId, MotionValue<number>>;
  compare: boolean;
  sideA: LayerId;
  sideB: LayerId;
  wiper: MotionValue<number>;
  candidates: AnomalyCandidate[];
  hoverCandidateId: string | null;
  popoverFor: string | null; // candidate id or rejected trace id
  onPolygonClick: (id: string) => void;
  onPopoverClose: () => void;
  onCycleSide: (side: 'A' | 'B') => void;
  onTelemetry: (t: Telemetry) => void;
  onTelemetryLeave: () => void;
  /** bump to re-composite the stack with a 300 ms crossfade (drop reorder). */
  recompose?: number;
}

/* ── layer content per id ───────────────────────────────────────────────── */
function LayerContent({ id, temporalActive }: { id: LayerId; temporalActive: boolean }) {
  switch (id) {
    case 'OPTICAL':
      return <img src="/tex-optical.jpg" alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />;
    case 'SAR':
      return <img src="/tex-sar.jpg" alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />;
    case 'THERMAL':
      return <img src="/tex-thermal.jpg" alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />;
    case 'ELEVATION':
      // hypsometric-tinted graphite: teal/graphite ramp × heightmap luminosity
      return (
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(160deg, #0E2A33 0%, #0B1220 45%, #050B15 100%)' }}
        >
          <img
            src="/tex-elevation.png"
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover opacity-90"
            style={{ mixBlendMode: 'luminosity', filter: 'contrast(1.15) brightness(1.05)' }}
          />
        </div>
      );
    case 'FUSION':
      return <FusionCanvas />;
    case 'TEMPORAL':
      return <TemporalCanvas active={temporalActive} />;
  }
}

/* ── peel layer: membrane sweep with cyan leading edge ──────────────────── */
function PeelLayer({
  id,
  opacity,
  peel,
  zIndex,
  temporalActive,
}: {
  id: LayerId;
  opacity: number;
  peel: MotionValue<number>;
  zIndex: number;
  temporalActive: boolean;
}) {
  const clipPath = useTransform(peel, (v) => `inset(0 0 ${(1 - v) * 100}% 0)`);
  const edgeTop = useTransform(peel, (v) => `${v * 100}%`);
  const edgeOpacity = useTransform(peel, [0, 0.04, 0.96, 1], [0, 1, 1, 0]);
  return (
    <motion.div className="pointer-events-none absolute inset-0" style={{ clipPath, opacity, zIndex }}>
      <LayerContent id={id} temporalActive={temporalActive} />
      {/* cyan leading edge of the peel membrane */}
      <motion.div
        aria-hidden
        className="absolute left-0 right-0 h-px"
        style={{
          top: edgeTop,
          opacity: edgeOpacity,
          background: 'var(--gt-cyan)',
          boxShadow: '0 0 14px rgba(55,230,255,0.85), 0 0 42px rgba(55,230,255,0.35)',
        }}
      />
    </motion.div>
  );
}

/* ── coordinate graticule (9×9, staggered draw on entry) ────────────────── */
function Graticule() {
  const lines = useMemo(() => Array.from({ length: 9 }, (_, i) => (i / 8) * 100), []);
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {lines.map((p, i) => (
        <motion.line
          key={`v${p}`}
          x1={p}
          y1={0}
          x2={p}
          y2={100}
          stroke="rgba(125,165,205,0.14)"
          strokeWidth={0.12}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: 0.35 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
      {lines.map((p, i) => (
        <motion.line
          key={`h${p}`}
          x1={0}
          y1={p}
          x2={100}
          y2={p}
          stroke="rgba(125,165,205,0.14)"
          strokeWidth={0.12}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: 0.75 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </svg>
  );
}

/* ── hairline frame with corner notches ─────────────────────────────────── */
function StageFrame() {
  const corner = 'absolute h-3 w-3 border-gt-cyan/60';
  return (
    <div className="pointer-events-none absolute inset-0 z-30 border border-gt-line" aria-hidden>
      <span className={cn(corner, 'left-0 top-0 border-l border-t')} />
      <span className={cn(corner, 'right-0 top-0 border-r border-t')} />
      <span className={cn(corner, 'bottom-0 left-0 border-b border-l')} />
      <span className={cn(corner, 'bottom-0 right-0 border-b border-r')} />
      {/* edge graticule labels (kept inside the stage so they don't clip) */}
      <span className="absolute left-1 top-[24%] font-mono text-[9px] text-gt-dim/80">10.01°N</span>
      <span className="absolute left-1 top-[49%] font-mono text-[9px] text-gt-dim/80">10.00°N</span>
      <span className="absolute left-1 top-[74%] font-mono text-[9px] text-gt-dim/80">9.99°N</span>
      <span className="absolute bottom-1 left-[24%] font-mono text-[9px] text-gt-dim/80">9.99°E</span>
      <span className="absolute bottom-1 left-[49%] font-mono text-[9px] text-gt-dim/80">10.00°E</span>
      <span className="absolute bottom-1 left-[74%] font-mono text-[9px] text-gt-dim/80">10.01°E</span>
    </div>
  );
}

/* ── anomaly polygon overlays ───────────────────────────────────────────── */
/** Entry cascade plays once per session — overlays remount on compare-mode
 * switches and must not re-run the 1 s+ stagger each time. */
let overlayEntered = false;

function AnomalyOverlay({
  variant,
  candidates,
  hoverId,
  onPolygonClick,
  clipPath,
  zIndex,
}: {
  variant: 'gold' | 'ghost';
  candidates: AnomalyCandidate[];
  hoverId: string | null;
  onPolygonClick: (id: string) => void;
  clipPath?: MotionValue<string>;
  zIndex: number;
}) {
  const delayBase = overlayEntered ? 0 : 1.15;
  const stagger = overlayEntered ? 0 : 0.3;
  useEffect(() => {
    overlayEntered = true;
  }, []);
  return (
    <motion.div className="pointer-events-none absolute inset-0" style={{ zIndex, clipPath }}>
      {/* scoped: pulse-marker acceleration on linked hover */}
      <style>{`.gt-marker-fast span{animation-duration:0.9s !important}`}</style>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {candidates.map((c, i) => {
          const ex = CANDIDATE_EXTRA[c.designation];
          if (!ex) return null;
          const pts = ex.poly.map(([x, y]) => `${x * 100},${y * 100}`).join(' ');
          const hovered = hoverId === c.id;
          return (
            <motion.polygon
              key={c.id}
              points={pts}
              vectorEffect="non-scaling-stroke"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: delayBase + i * stagger, duration: 0.5 }}
              onClick={(e) => {
                e.stopPropagation();
                onPolygonClick(c.id);
              }}
              style={{ pointerEvents: 'auto' }}
              className="transition-[fill] duration-200"
              fill={variant === 'gold' ? `rgba(217,180,91,${hovered ? 0.22 : 0.1})` : 'rgba(230,238,247,0.02)'}
              stroke={variant === 'gold' ? 'var(--gt-gold)' : 'rgba(230,238,247,0.5)'}
              strokeWidth={variant === 'gold' ? 1.1 : 0.8}
              strokeDasharray={variant === 'gold' ? (hovered ? 'none' : '3 2') : '1.5 2.5'}
            />
          );
        })}
      </svg>
      {variant === 'gold' &&
        candidates.map((c, i) => {
          const ex = CANDIDATE_EXTRA[c.designation];
          if (!ex) return null;
          const hovered = hoverId === c.id;
          return (
            <motion.div
              key={c.id}
              className={cn('pointer-events-auto absolute', hovered && 'gt-marker-fast')}
              style={{ left: `${ex.map[0] * 100}%`, top: `${ex.map[1] * 100}%` }}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: delayBase + 0.15 + i * stagger, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="-translate-x-1/2 -translate-y-1/2">
                <SpatialPulseMarker
                  color="gold"
                  size={26}
                  label={c.designation}
                  onClick={() => onPolygonClick(c.id)}
                />
              </div>
              <div className="absolute left-3 top-1 whitespace-nowrap font-mono text-[9px] tracking-[0.14em] text-gt-gold/90">
                {c.designation}
              </div>
            </motion.div>
          );
        })}
    </motion.div>
  );
}

/* ── comparison wiper blade ─────────────────────────────────────────────── */
function WiperBlade({
  wiper,
  sideA,
  sideB,
  onCycleSide,
  containerRef,
}: {
  wiper: MotionValue<number>;
  sideA: LayerId;
  sideB: LayerId;
  onCycleSide: (side: 'A' | 'B') => void;
  containerRef: RefObject<HTMLDivElement | null>;
}) {
  const left = useTransform(wiper, (v) => `${v * 100}%`);
  const dragging = useRef(false);

  const setFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    wiper.set(Math.min(0.95, Math.max(0.05, (clientX - r.left) / r.width)));
  };

  return (
    <>
      {/* blade line */}
      <motion.div
        className="pointer-events-none absolute inset-y-0 z-40 w-px"
        style={{ left, background: 'var(--gt-cyan)', boxShadow: '0 0 12px rgba(55,230,255,0.7)' }}
      />
      {/* hit area + grip + endpoint labels */}
      <motion.div
        className="absolute inset-y-0 z-40 w-6 -translate-x-1/2"
        style={{ left }}
        onPointerDown={(e) => {
          e.stopPropagation(); // don't start a map pan while dragging the blade
          if ((e.target as Element).closest('button')) return;
          dragging.current = true;
          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        data-cursor="interactive"
      >
        <div
          className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center border border-gt-cyan/80 bg-gt-void/90 shadow-cyan-glow transition-transform duration-micro hover:scale-110"
          style={{ clipPath: 'polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)' }}
        >
          <ChevronsLeftRight className="h-3.5 w-3.5 text-gt-cyan" />
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCycleSide('A');
          }}
          className="absolute right-4 top-3 whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.14em] text-gt-dim transition-colors duration-micro hover:text-gt-cyan"
        >
          {sideA} ◂
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCycleSide('B');
          }}
          className="absolute left-4 top-3 whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.14em] text-gt-dim transition-colors duration-micro hover:text-gt-cyan"
        >
          ▸ {sideB}
        </button>
      </motion.div>
    </>
  );
}

/* ── the stage ──────────────────────────────────────────────────────────── */
export default function MapStage({
  ref,
  order,
  visibility,
  opacity,
  peels,
  compare,
  sideA,
  sideB,
  wiper,
  candidates,
  hoverCandidateId,
  popoverFor,
  onPolygonClick,
  onPopoverClose,
  onCycleSide,
  onTelemetry,
  onTelemetryLeave,
  recompose = 0,
}: MapStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const reticleChipRef = useRef<HTMLDivElement>(null);
  const chipLatRef = useRef<HTMLSpanElement>(null);
  const chipLngRef = useRef<HTMLSpanElement>(null);
  const cam = useRef({ x: 0, y: 0, z: 1 });
  const vel = useRef({ x: 0, y: 0 });
  const dragState = useRef<{
    startX: number;
    startY: number;
    camX: number;
    camY: number;
    lastT: number;
    lastX: number;
    lastY: number;
  } | null>(null);
  const inertiaRaf = useRef(0);
  const animRef = useRef<{ stop: () => void } | null>(null);
  const telemetryBusy = useRef(false);

  const applyCam = () => {
    const el = contentRef.current;
    if (!el) return;
    const { x, y, z } = cam.current;
    el.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
  };
  const clampCam = () => {
    const el = containerRef.current;
    if (!el) return;
    const { z } = cam.current;
    const mx = (z - 1 + 0.15) * (el.clientWidth / 2);
    const my = (z - 1 + 0.15) * (el.clientHeight / 2);
    cam.current.x = Math.min(mx, Math.max(-mx, cam.current.x));
    cam.current.y = Math.min(my, Math.max(-my, cam.current.y));
  };
  const stopAll = () => {
    cancelAnimationFrame(inertiaRaf.current);
    animRef.current?.stop();
  };
  const startInertia = () => {
    const step = () => {
      vel.current.x *= 0.93;
      vel.current.y *= 0.93;
      if (Math.abs(vel.current.x) < 0.06 && Math.abs(vel.current.y) < 0.06) return;
      cam.current.x += vel.current.x;
      cam.current.y += vel.current.y;
      clampCam();
      applyCam();
      inertiaRaf.current = requestAnimationFrame(step);
    };
    inertiaRaf.current = requestAnimationFrame(step);
  };

  useImperativeHandle(ref, () => ({
    flyTo: (nx, ny, zoom = 2.6) => {
      const el = containerRef.current;
      if (!el) return;
      const z = Math.min(8, Math.max(1, zoom));
      stopAll();
      animRef.current = animate(
        cam.current,
        { x: -(nx - 0.5) * el.clientWidth * z, y: -(ny - 0.5) * el.clientHeight * z, z },
        {
          duration: 0.8,
          ease: [0.65, 0, 0.35, 1],
          onUpdate: () => {
            clampCam();
            applyCam();
          },
        },
      );
    },
  }));

  // scroll zoom 1×–8× around cursor (native listener for preventDefault)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAll();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left - rect.width / 2;
      const cy = e.clientY - rect.top - rect.height / 2;
      const { x, y, z } = cam.current;
      const z2 = Math.min(8, Math.max(1, z * Math.exp(-e.deltaY * 0.0016)));
      cam.current.z = z2;
      cam.current.x = cx - (cx - x) * (z2 / z);
      cam.current.y = cy - (cy - y) * (z2 / z);
      clampCam();
      applyCam();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handleDoubleClick = (e: React.MouseEvent) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = e.clientX - rect.left - rect.width / 2;
    const cy = e.clientY - rect.top - rect.height / 2;
    const { x, y, z } = cam.current;
    const z2 = Math.min(8, z * 1.8);
    stopAll();
    animRef.current = animate(
      cam.current,
      { z: z2, x: cx - (cx - x) * (z2 / z), y: cy - (cy - y) * (z2 / z) },
      {
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: () => {
          clampCam();
          applyCam();
        },
      },
    );
  };

  const updateTelemetry = (e: React.PointerEvent) => {
    const el = containerRef.current;
    if (!el || telemetryBusy.current) return;
    telemetryBusy.current = true;
    requestAnimationFrame(() => {
      telemetryBusy.current = false;
      const rect = el.getBoundingClientRect();
      const { x, y, z } = cam.current;
      const nx = (e.clientX - rect.left - rect.width / 2 - x) / z / rect.width + 0.5;
      const ny = (e.clientY - rect.top - rect.height / 2 - y) / z / rect.height + 0.5;
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        const t = sampleTelemetry(nx, ny);
        onTelemetry(t);
        if (chipLatRef.current) chipLatRef.current.textContent = t.lat.toFixed(4);
        if (chipLngRef.current) chipLngRef.current.textContent = t.lng.toFixed(4);
      }
      const chip = reticleChipRef.current;
      if (chip) {
        chip.style.opacity = '1';
        chip.style.transform = `translate(${(e.clientX - rect.left + 20).toFixed(0)}px, ${(e.clientY - rect.top + 16).toFixed(0)}px)`;
      }
    });
  };

  const fusionOnTop = visibility.FUSION && order.find((id) => visibility[id]) === 'FUSION';
  const leftClip = useTransform(wiper, (v) => `inset(0 ${(1 - v) * 100}% 0 0)`);
  const rightClip = useTransform(wiper, (v) => `inset(0 0 0 ${v * 100}%)`);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 select-none overflow-hidden"
      data-cursor="scan"
      onPointerDown={(e) => {
        if ((e.target as Element).closest('button')) return;
        stopAll();
        if (popoverFor) onPopoverClose();
        dragState.current = {
          startX: e.clientX,
          startY: e.clientY,
          camX: cam.current.x,
          camY: cam.current.y,
          lastT: performance.now(),
          lastX: e.clientX,
          lastY: e.clientY,
        };
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        updateTelemetry(e);
        const d = dragState.current;
        if (!d) return;
        const now = performance.now();
        const dt = Math.max(1, now - d.lastT);
        vel.current = { x: ((e.clientX - d.lastX) / dt) * 16, y: ((e.clientY - d.lastY) / dt) * 16 };
        d.lastT = now;
        d.lastX = e.clientX;
        d.lastY = e.clientY;
        cam.current.x = d.camX + (e.clientX - d.startX);
        cam.current.y = d.camY + (e.clientY - d.startY);
        clampCam();
        applyCam();
      }}
      onPointerUp={() => {
        if (dragState.current) {
          dragState.current = null;
          startInertia();
        }
      }}
      onPointerLeave={() => {
        if (dragState.current) {
          dragState.current = null;
          startInertia();
        }
        if (reticleChipRef.current) reticleChipRef.current.style.opacity = '0';
        onTelemetryLeave();
      }}
      onDoubleClick={handleDoubleClick}
    >
      {/* tilted map plane */}
      <div className="absolute inset-0" style={{ perspective: 1400 }}>
        <motion.div
          className="absolute inset-x-[3%] inset-y-[5%]"
          style={{ transformStyle: 'preserve-3d' }}
          initial={{ rotateX: 30, scale: 0.96, opacity: 0 }}
          animate={{ rotateX: 4, scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        >
          <div ref={contentRef} className="absolute inset-0 will-change-transform">
            {compare ? (
              <>
                {/* B fills the stage (right side), A clipped to the left of the blade */}
                <div className="pointer-events-none absolute inset-0" style={{ opacity: opacity[sideB] / 100, zIndex: 10 }}>
                  <LayerContent id={sideB} temporalActive />
                </div>
                <motion.div className="pointer-events-none absolute inset-0" style={{ clipPath: leftClip, opacity: opacity[sideA] / 100, zIndex: 20 }}>
                  <LayerContent id={sideA} temporalActive />
                </motion.div>
              </>
            ) : (
              <motion.div
                key={recompose}
                className="absolute inset-0"
                initial={{ opacity: 0.55 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                {[...order].reverse().map((id, i) => (
                  <PeelLayer
                    key={id}
                    id={id}
                    opacity={opacity[id] / 100}
                    peel={peels[id]}
                    zIndex={i}
                    temporalActive={visibility[id]}
                  />
                ))}
              </motion.div>
            )}
            <Graticule />
            {compare ? (
              <>
                <AnomalyOverlay
                  variant={sideB === 'FUSION' ? 'gold' : 'ghost'}
                  candidates={candidates}
                  hoverId={hoverCandidateId}
                  onPolygonClick={onPolygonClick}
                  clipPath={rightClip}
                  zIndex={30}
                />
                <AnomalyOverlay
                  variant={sideA === 'FUSION' ? 'gold' : 'ghost'}
                  candidates={candidates}
                  hoverId={hoverCandidateId}
                  onPolygonClick={onPolygonClick}
                  clipPath={leftClip}
                  zIndex={31}
                />
              </>
            ) : (
              <AnomalyOverlay
                variant={fusionOnTop ? 'gold' : 'ghost'}
                candidates={candidates}
                hoverId={hoverCandidateId}
                onPolygonClick={onPolygonClick}
                zIndex={30}
              />
            )}
            {/* mini-dossier popover rides the map plane */}
            <AnimatePresence>
              {popoverFor && (
                <MiniDossier
                  key={popoverFor}
                  forId={popoverFor}
                  candidates={candidates}
                  onClose={onPopoverClose}
                />
              )}
            </AnimatePresence>
          </div>
          <StageFrame />
        </motion.div>
      </div>

      {/* comparison wiper (screen space) */}
      {compare && (
        <WiperBlade wiper={wiper} sideA={sideA} sideB={sideB} onCycleSide={onCycleSide} containerRef={containerRef} />
      )}

      {/* trailing reticle readout chip */}
      <div
        ref={reticleChipRef}
        className="pointer-events-none absolute left-0 top-0 z-40 whitespace-nowrap rounded-chip border border-gt-line bg-gt-void/85 px-2 py-1 font-mono text-[9px] tracking-[0.14em] text-gt-mist opacity-0 transition-opacity duration-150"
      >
        LAT <span ref={chipLatRef} className="text-gt-platinum">10.0021</span> · LNG{' '}
        <span ref={chipLngRef} className="text-gt-platinum">10.0017</span>
      </div>
    </div>
  );
}
