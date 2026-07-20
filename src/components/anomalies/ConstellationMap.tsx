/**
 * ConstellationMap — geo-true scatter of all 8 candidates (anomalies.md §2).
 * tex-elevation.png ghost background (12%) + faint graticule; nodes are
 * pulse markers sized ∝ volume, tier-colored, pulse speed ∝ confidence;
 * filaments connect nodes within 8 km. Scroll zooms 1–3× (labels fade in
 * past 1.4×). Entry: nodes ignite in confidence order (180ms stagger),
 * filaments draw after, contour fades last. Linked hover with ranking list.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { Candidate } from '@/components/anomalies/data';
import { BOUNDS_LABEL, FIELD_KM_X, LINKS, project, tierOf, TIER_HEX } from '@/components/anomalies/data';
import { cn } from '@/lib/utils';

interface ConstellationMapProps {
  candidates: Candidate[];
  /** Ids passing the current filters — others dim to 15% + shrink 60%. */
  visibleIds: Set<string>;
  hoveredId: string | null;
  selectedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  className?: string;
}

/** Node marker box ∝ volume (26–56px). */
function nodeSize(volumeM3: number): number {
  const min = Math.sqrt(54);
  const max = Math.sqrt(412);
  return 26 + ((Math.sqrt(volumeM3) - min) / (max - min)) * 30;
}
/** Pulse period ∝ confidence: 1.8s (100%) → 3.2s (0%). */
function pulsePeriod(confidence: number): number {
  return 3.2 - (confidence / 100) * 1.4;
}

export default function ConstellationMap({
  candidates,
  visibleIds,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
  className,
}: ConstellationMapProps) {
  const [zoom, setZoom] = useState(1);
  const [entered, setEntered] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);

  // after the ignition sequence, transitions run without stagger delay
  useEffect(() => {
    const id = window.setTimeout(() => setEntered(true), candidates.length * 180 + 700);
    return () => window.clearTimeout(id);
  }, [candidates.length]);

  // scroll zoom 1–3× (needs non-passive listener to prevent page scroll)
  useEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => Math.min(3, Math.max(1, z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const pts = useMemo(() => {
    const m = new Map<string, { x: number; y: number }>();
    for (const c of candidates) {
      const p = project(c.position);
      m.set(c.id, { x: 50 + (p.x - 50) * zoom, y: 50 + (p.y - 50) * zoom });
    }
    return m;
  }, [candidates, zoom]);

  const linkedToHover = useMemo(() => {
    if (!hoveredId) return new Set<string>();
    return new Set(LINKS.filter(([a, b]) => a === hoveredId || b === hoveredId).map(([a, b]) => `${a}|${b}`));
  }, [hoveredId]);

  const scaleBarPct = (5 / FIELD_KM_X) * 100 * zoom;

  return (
    <div
      ref={fieldRef}
      data-cursor="scan"
      className={cn('relative overflow-hidden bg-gt-abyss/60', className)}
    >
      {/* ghosted terrain contours — fades in last */}
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/tex-elevation.png)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.12 }}
        transition={{ duration: 1.2, delay: 1.5, ease: [0.16, 1, 0.3, 1] }}
      />
      {/* faint cyan haze behind the focal field */}
      <div
        aria-hidden
        className="absolute inset-0 animate-haze-breathe"
        style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 45%, rgba(55,230,255,0.06), transparent 70%)' }}
      />

      {/* graticule + filaments (viewBox 0..100 maps to %) */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (i + 1) * 12.5).map((g) => (
          <g key={g}>
            <line x1={g} y1="0" x2={g} y2="100" stroke="var(--gt-dim)" strokeWidth="0.5" opacity="0.22" vectorEffect="non-scaling-stroke" />
            <line x1="0" y1={g} x2="100" y2={g} stroke="var(--gt-dim)" strokeWidth="0.5" opacity="0.22" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {LINKS.map(([a, b], i) => {
          const pa = pts.get(a);
          const pb = pts.get(b);
          if (!pa || !pb) return null;
          const hot = linkedToHover.has(`${a}|${b}`);
          const dim = !visibleIds.has(a) || !visibleIds.has(b);
          return (
            <motion.line
              key={`${a}|${b}`}
              x1={pa.x}
              y1={pa.y}
              x2={pb.x}
              y2={pb.y}
              stroke={hot ? 'var(--gt-line-glow)' : 'var(--gt-line)'}
              strokeWidth={hot ? 1.2 : 1}
              vectorEffect="non-scaling-stroke"
              strokeDasharray="2 2"
              className="animate-dash-flow"
              style={{ animationDuration: hot ? '1s' : '4s' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: dim ? 0.05 : hot ? 1 : 0.6 }}
              transition={{ duration: 0.6, delay: entered ? 0 : 0.8 + i * 0.05 }}
            />
          );
        })}
      </svg>

      {/* candidate nodes */}
      {candidates.map((c, i) => {
        const p = pts.get(c.id);
        if (!p) return null;
        const tier = tierOf(c);
        const hex = TIER_HEX[tier];
        const size = nodeSize(c.volumeM3);
        const period = pulsePeriod(c.confidence);
        const dimmed = !visibleIds.has(c.id);
        const hovered = hoveredId === c.id;
        const selected = selectedId === c.id;
        const showLabel = zoom > 1.4 || hovered || selected;
        return (
          <motion.div
            key={c.id}
            className="absolute"
            style={{ left: `${p.x}%`, top: `${p.y}%`, zIndex: hovered || selected ? 20 : 10 }}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: dimmed ? 0.15 : 1, scale: dimmed ? 0.6 : 1 }}
            transition={{
              duration: entered ? 0.3 : 0.5,
              delay: entered ? 0 : i * 0.18,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {/* ignition burst */}
            {!entered && (
              <motion.span
                aria-hidden
                className="absolute left-1/2 top-1/2 rounded-full border"
                style={{ width: size, height: size, borderColor: hex, x: '-50%', y: '-50%' }}
                initial={{ scale: 0.5, opacity: 0.9 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.9, delay: i * 0.18, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
            <button
              type="button"
              aria-label={`candidate ${c.designation}`}
              onClick={() => onSelect(c.id)}
              onMouseEnter={() => onHover(c.id)}
              onMouseLeave={() => onHover(null)}
              className="group relative block -translate-x-1/2 -translate-y-1/2"
              style={{ width: size, height: size }}
            >
              {/* expanding rings, own period ∝ confidence */}
              {!dimmed && (
                <>
                  <span
                    className="absolute inset-0 animate-pulse-ring rounded-full border"
                    style={{ borderColor: hex, animationDuration: `${period}s` }}
                  />
                  <span
                    className="absolute inset-0 animate-pulse-ring rounded-full border"
                    style={{ borderColor: hex, animationDuration: `${period}s`, animationDelay: `${period / 2}s` }}
                  />
                </>
              )}
              {/* locked-on gold orbit ring */}
              {selected && (
                <span
                  aria-hidden
                  className="absolute -inset-2 animate-orbit-rotate rounded-full border border-dashed border-gt-gold/90"
                />
              )}
              {/* 4-direction ticks */}
              {[0, 90, 180, 270].map((deg) => (
                <span
                  key={deg}
                  aria-hidden
                  className="absolute left-1/2 top-1/2 block"
                  style={{
                    width: 1,
                    height: Math.max(4, size * 0.16),
                    background: hex,
                    opacity: 0.7,
                    transform: `translate(-50%,-50%) rotate(${deg}deg) translateY(-${size / 2 + 2}px)`,
                  }}
                />
              ))}
              {/* core */}
              <span
                aria-hidden
                className={cn(
                  'absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-micro group-hover:scale-125',
                  tier === 1 ? 'shadow-gold-glow' : tier === 2 ? 'shadow-cyan-glow' : 'shadow-teal-glow',
                )}
                style={{ width: Math.max(6, size * 0.2), height: Math.max(6, size * 0.2), background: hex }}
              />
              {/* designation label */}
              <span
                className={cn(
                  'pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap font-mono text-[9px] tracking-[0.14em] transition-opacity duration-micro',
                  showLabel ? 'opacity-100' : 'opacity-0',
                )}
                style={{ color: selected || hovered ? hex : 'var(--gt-mist)' }}
              >
                {c.designation}
              </span>
            </button>
          </motion.div>
        );
      })}

      {/* corner lat/lng bounds */}
      <span className="pointer-events-none absolute left-2 top-2 font-mono text-[9px] tracking-[0.14em] text-gt-dim">
        {BOUNDS_LABEL.north} · {BOUNDS_LABEL.west}
      </span>
      <span className="pointer-events-none absolute right-2 top-2 font-mono text-[9px] tracking-[0.14em] text-gt-dim">
        {BOUNDS_LABEL.north} · {BOUNDS_LABEL.east}
      </span>
      <span className="pointer-events-none absolute bottom-2 right-2 font-mono text-[9px] tracking-[0.14em] text-gt-dim">
        {BOUNDS_LABEL.south} · {BOUNDS_LABEL.east}
      </span>

      {/* scale bar + zoom readout */}
      <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-3">
        <div className="flex flex-col gap-0.5">
          <div className="relative h-[5px] border-b border-l border-r border-gt-mist/70" style={{ width: `${scaleBarPct}%`, minWidth: 18 }} />
          <span className="font-mono text-[9px] tracking-[0.14em] text-gt-dim">5 KM</span>
        </div>
        <span className="font-mono text-[9px] tracking-[0.14em] text-gt-dim">ZOOM {zoom.toFixed(2)}×</span>
      </div>
    </div>
  );
}
