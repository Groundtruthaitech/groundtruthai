/**
 * TelemetryChip — point telemetry readout at the top-left of the map stage
 * (layers.md §4). Live LAT/LNG plus one row per currently-visible layer
 * (ELV / SAR / THM / FUSE P — fusion value in gold, pulsing when P > 0.8).
 * Cursor values stream at pointer rate, so updates are written straight to
 * the DOM through an imperative handle (no React re-render); row visibility
 * changes are React-rendered with a 200 ms slide. Dims to 40 % when the
 * cursor leaves the stage and holds the last reading.
 */
import { useImperativeHandle, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { RefObject } from 'react';
import type { LayerId, Telemetry } from '@/components/layers/layerModel';

export interface TelemetryChipHandle {
  setValues: (t: Telemetry) => void;
  dim: () => void;
}

interface TelemetryChipProps {
  ref?: RefObject<TelemetryChipHandle | null>;
  visibility: Record<LayerId, boolean>;
}

function Row({
  label,
  valueRef,
  gold,
}: {
  label: string;
  valueRef: RefObject<HTMLSpanElement | null>;
  gold?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -8 }}
      transition={{ duration: 0.2 }}
      className="mt-0.5 flex items-baseline gap-2 text-[10px] tracking-[0.12em]"
    >
      <span className="w-7 text-gt-dim">{label}</span>
      <span ref={valueRef} className={gold ? 'text-gt-gold' : 'text-gt-mist'}>
        —
      </span>
    </motion.div>
  );
}

export default function TelemetryChip({ ref, visibility }: TelemetryChipProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const latRef = useRef<HTMLSpanElement>(null);
  const lngRef = useRef<HTMLSpanElement>(null);
  const elvRef = useRef<HTMLSpanElement>(null);
  const sarRef = useRef<HTMLSpanElement>(null);
  const thmRef = useRef<HTMLSpanElement>(null);
  const fuseRef = useRef<HTMLSpanElement>(null);

  useImperativeHandle(ref, () => ({
    setValues: (t) => {
      if (wrapRef.current) wrapRef.current.style.opacity = '1';
      if (latRef.current) latRef.current.textContent = t.lat.toFixed(4);
      if (lngRef.current) lngRef.current.textContent = t.lng.toFixed(4);
      if (elvRef.current) elvRef.current.textContent = `${t.elv.toFixed(1)}M`;
      if (sarRef.current) sarRef.current.textContent = `${t.sar.toFixed(1)} dB`;
      if (thmRef.current) thmRef.current.textContent = `${t.thm.toFixed(1)}°C`;
      if (fuseRef.current) {
        fuseRef.current.textContent = `P=${t.fuse.toFixed(2)}`;
        fuseRef.current.classList.toggle('animate-node-breathe', t.fuse > 0.8);
        fuseRef.current.classList.toggle('text-glow-gold', t.fuse > 0.8);
      }
    },
    dim: () => {
      if (wrapRef.current) wrapRef.current.style.opacity = '0.4';
    },
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
      className="pointer-events-none absolute left-5 top-5 z-40"
    >
      <div
        ref={wrapRef}
        className="holo-surface clip-notch px-3.5 py-2.5 font-mono transition-opacity duration-200"
        style={{ opacity: 0.4 }}
      >
        <div className="text-[9px] uppercase tracking-[0.2em] text-gt-dim">{'// POINT TELEMETRY'}</div>
        <div className="mt-1 text-[10px] tracking-[0.12em] text-gt-platinum">
          LAT <span ref={latRef}>10.0021</span> · LNG <span ref={lngRef}>10.0017</span>
        </div>
        <AnimatePresence initial={false}>
          {visibility.ELEVATION && <Row key="elv" label="ELV" valueRef={elvRef} />}
          {visibility.SAR && <Row key="sar" label="SAR" valueRef={sarRef} />}
          {visibility.THERMAL && <Row key="thm" label="THM" valueRef={thmRef} />}
          {visibility.FUSION && <Row key="fuse" label="FUSE" valueRef={fuseRef} gold />}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
