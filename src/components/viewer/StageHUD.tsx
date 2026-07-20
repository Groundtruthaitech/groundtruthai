/**
 * StageHUD — corner readouts over the Terrain Stage (viewer.md §6).
 * TR: compass glyph (needle lerps to camera azimuth) + grid reference.
 * BL: live cursor ground position (LAT / LNG / ELV) while hovering terrain.
 * BR: scale bar (40 px = 500 m) + EXAGG ×1.5 note.
 *
 * Updates arrive at pointer/camera frame rates, so the parent drives the
 * readouts through an imperative handle that writes straight to the DOM —
 * no React re-render on the hot path.
 */
import { useImperativeHandle, useRef } from 'react';
import { motion } from 'framer-motion';
import type { RefObject } from 'react';

export interface StageHUDHandle {
  setGround: (lat: number, lng: number, elv: number) => void;
  clearGround: () => void;
  setAzimuth: (deg: number) => void;
}

const fade = (delay: number) => ({
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
});

export default function StageHUD({ ref }: { ref?: RefObject<StageHUDHandle | null> }) {
  const latRef = useRef<HTMLSpanElement>(null);
  const lngRef = useRef<HTMLSpanElement>(null);
  const elvRef = useRef<HTMLSpanElement>(null);
  const groundWrap = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    setGround: (lat, lng, elv) => {
      if (latRef.current) latRef.current.textContent = lat.toFixed(4);
      if (lngRef.current) lngRef.current.textContent = lng.toFixed(4);
      if (elvRef.current) elvRef.current.textContent = `${elv.toFixed(1)}M`;
      if (groundWrap.current) groundWrap.current.style.opacity = '1';
    },
    clearGround: () => {
      if (groundWrap.current) groundWrap.current.style.opacity = '0.4';
    },
    setAzimuth: (deg) => {
      if (needleRef.current) needleRef.current.style.transform = `rotate(${(-deg).toFixed(1)}deg)`;
    },
  }));

  return (
    <>
      {/* TR — compass + grid reference */}
      <motion.div {...fade(0.7)} className="pointer-events-none absolute right-6 top-5 flex items-center gap-2.5">
        <div className="relative h-9 w-9 rounded-full border border-gt-line">
          {[0, 90, 180, 270].map((d) => (
            <span
              key={d}
              className="absolute left-1/2 top-1/2 h-[5px] w-px bg-gt-dim"
              style={{ transform: `translate(-50%,-50%) rotate(${d}deg) translateY(-16px)` }}
            />
          ))}
          <div ref={needleRef} className="absolute inset-0 transition-transform duration-200 ease-out">
            <span className="absolute left-1/2 top-[3px] h-[11px] w-px -translate-x-1/2 bg-gt-cyan shadow-cyan-glow" />
            <span className="absolute left-1/2 top-[2px] -translate-x-1/2 border-x-[3px] border-b-[5px] border-x-transparent border-b-gt-cyan" />
          </div>
          <span className="absolute inset-0 flex items-center justify-center font-mono text-[7px] text-gt-dim">N</span>
        </div>
        <span className="font-mono text-[10px] tracking-[0.16em] text-gt-dim">SYNTHETIC GRID 10.00°N 10.00°E</span>
      </motion.div>

      {/* BL — cursor ground position */}
      <motion.div {...fade(0.8)} className="pointer-events-none absolute bottom-6 left-6">
        <div ref={groundWrap} className="font-mono text-[10px] tracking-[0.14em] text-gt-mist transition-opacity duration-150" style={{ opacity: 0.4 }}>
          LAT <span ref={latRef} className="text-gt-platinum/90">10.0021</span>
          {'  '}LNG <span ref={lngRef} className="text-gt-platinum/90">10.0017</span>
          {'  '}ELV <span ref={elvRef} className="text-gt-cyan">184.2M</span>
        </div>
      </motion.div>

      {/* BR — scale bar + exaggeration note */}
      <motion.div {...fade(0.9)} className="pointer-events-none absolute bottom-6 right-6 flex items-center gap-3">
        <span className="font-mono text-[9px] tracking-[0.18em] text-gt-dim">EXAGG ×1.5</span>
        <div className="flex flex-col items-end gap-1">
          <div className="relative h-[5px] w-10 border-b border-gt-mist/70">
            <span className="absolute left-0 top-0 h-[5px] w-px bg-gt-mist/70" />
            <span className="absolute right-0 top-0 h-[5px] w-px bg-gt-mist/70" />
          </div>
          <span className="font-mono text-[8px] tracking-[0.18em] text-gt-dim">500 M</span>
        </div>
      </motion.div>
    </>
  );
}
