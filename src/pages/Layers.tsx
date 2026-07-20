/**
 * Layers — Multi-Layer Map Review (/layers). The "peel the Earth open"
 * module: top-down orthographic AOI review across six geospatial layers.
 * Center tilted map stage (pan/zoom/peel/compare-wiper/telemetry), right
 * Layer Stack deck with drag-reorder + fusion dial, top-left telemetry
 * chip, bottom evidence strip. DOM + 2D canvas only — no WebGL here.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { animate, motionValue } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { motion } from 'framer-motion';
import { useMission } from '@/store/mission';
import { CANDIDATE_EXTRA, rankedCandidates, useEnsureMissionCandidates } from '@/components/viewer/missionData';
import MapStage from '@/components/layers/MapStage';
import type { MapStageHandle } from '@/components/layers/MapStage';
import LayerStackPanel from '@/components/layers/LayerStackPanel';
import TelemetryChip from '@/components/layers/TelemetryChip';
import type { TelemetryChipHandle } from '@/components/layers/TelemetryChip';
import EvidenceStrip from '@/components/layers/EvidenceStrip';
import {
  DEFAULT_OPACITY,
  DEFAULT_VISIBLE,
  LAYERS,
  REJECTED_TRACES,
} from '@/components/layers/layerModel';
import type { LayerId } from '@/components/layers/layerModel';
import { cn } from '@/lib/utils';

export default function Layers() {
  useEnsureMissionCandidates();
  const candidates = useMission((s) => s.candidates);
  const ranked = useMemo(() => rankedCandidates(candidates), [candidates]);

  const [order, setOrder] = useState<LayerId[]>(() => LAYERS.map((l) => l.id));
  const [visibility, setVisibility] = useState<Record<LayerId, boolean>>(DEFAULT_VISIBLE);
  const [opacity, setOpacity] = useState<Record<LayerId, number>>(DEFAULT_OPACITY);
  const [compare, setCompare] = useState(true);
  const [sideA, setSideA] = useState<LayerId>('OPTICAL');
  const [sideB, setSideB] = useState<LayerId>('FUSION');
  const [hoverCandidateId, setHoverCandidateId] = useState<string | null>(null);
  const [popoverFor, setPopoverFor] = useState<string | null>(null);
  const [recompose, setRecompose] = useState(0);

  // peel motion values persist across reorders / remounts
  const peels = useMemo(
    () =>
      Object.fromEntries(LAYERS.map((l) => [l.id, motionValue(0)])) as Record<LayerId, MotionValue<number>>,
    [],
  );
  const wiper = useMemo(() => motionValue(1), []); // blade enters from right edge

  const mapRef = useRef<MapStageHandle>(null);
  const telemetryRef = useRef<TelemetryChipHandle>(null);

  // entry cascade: base peels open, fusion membrane follows, wiper sweeps in
  useEffect(() => {
    const anims = [
      animate(peels.OPTICAL, 1, { duration: 0.9, ease: [0.65, 0, 0.35, 1], delay: 0.35 }),
      animate(peels.FUSION, 1, { duration: 0.9, ease: [0.65, 0, 0.35, 1], delay: 0.85 }),
      animate(wiper, 0.62, { duration: 0.7, ease: [0.65, 0, 0.35, 1], delay: 1.2 }),
    ];
    return () => anims.forEach((a) => a.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // re-entering compare sweeps the blade in from the right edge
  const compareMounted = useRef(false);
  useEffect(() => {
    if (!compareMounted.current) {
      compareMounted.current = true;
      return; // entry cascade above owns the first sweep
    }
    if (compare) {
      wiper.set(1);
      const a = animate(wiper, 0.62, { duration: 0.7, ease: [0.65, 0, 0.35, 1] });
      return () => a.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compare]);

  const toggleLayer = (id: LayerId) => {
    const next = !visibility[id];
    setVisibility((v) => ({ ...v, [id]: next }));
    animate(peels[id], next ? 1 : 0, {
      duration: next ? 0.9 : 0.7,
      ease: [0.65, 0, 0.35, 1],
    });
  };

  const cycleSide = (side: 'A' | 'B') => {
    const pool = order.filter((id) => visibility[id]);
    if (pool.length === 0) return;
    const cur = side === 'A' ? sideA : sideB;
    const next = pool[(pool.indexOf(cur) + 1 + pool.length) % pool.length] ?? pool[0];
    if (side === 'A') setSideA(next);
    else setSideB(next);
  };

  const handleTraceSelect = (id: string) => {
    setPopoverFor(id);
    const rej = REJECTED_TRACES.find((r) => r.id === id);
    if (rej) {
      mapRef.current?.flyTo(rej.map[0], rej.map[1], 2.2);
      return;
    }
    const cand = ranked.find((c) => c.id === id);
    const ex = cand ? CANDIDATE_EXTRA[cand.designation] : undefined;
    if (ex) mapRef.current?.flyTo(ex.map[0], ex.map[1], 2.6);
  };

  return (
    <div className="relative h-[calc(100dvh-44px-30px)] overflow-hidden">
      <div className="flex h-full items-stretch gap-5 px-5 py-4">
        {/* center map stage */}
        <div className="relative min-w-0 flex-1">
          <MapStage
            ref={mapRef}
            order={order}
            visibility={visibility}
            opacity={opacity}
            peels={peels}
            compare={compare}
            sideA={sideA}
            sideB={sideB}
            wiper={wiper}
            candidates={ranked}
            hoverCandidateId={hoverCandidateId}
            popoverFor={popoverFor}
            onPolygonClick={(id) => setPopoverFor(id)}
            onPopoverClose={() => setPopoverFor(null)}
            onCycleSide={cycleSide}
            onTelemetry={(t) => telemetryRef.current?.setValues(t)}
            onTelemetryLeave={() => telemetryRef.current?.dim()}
            recompose={recompose}
          />

          {/* telemetry chip (top-left of stage) */}
          <TelemetryChip ref={telemetryRef} visibility={visibility} />

          {/* COMPARE toggle chip (top-center of stage) */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.6 }}
            onClick={() => setCompare((c) => !c)}
            style={{ x: '-50%' }}
            className={cn(
              'absolute left-1/2 top-5 z-40 rounded-chip border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] transition-colors duration-300',
              compare
                ? 'border-gt-cyan/70 bg-gt-cyan/[0.08] text-gt-cyan'
                : 'border-gt-line bg-gt-void/60 text-gt-mist hover:border-gt-line-glow hover:text-gt-cyan',
            )}
          >
            ◂ COMPARE ▸
          </motion.button>

          {/* evidence strip (bottom) */}
          <EvidenceStrip candidates={ranked} onHover={setHoverCandidateId} onSelect={handleTraceSelect} />
        </div>

        {/* right layer stack deck */}
        <div className="flex w-[300px] shrink-0 items-start">
          <LayerStackPanel
            order={order}
            onReorder={(o) => setOrder(o)}
            onDropRecompose={() => setRecompose((n) => n + 1)}
            visibility={visibility}
            onToggle={toggleLayer}
            opacity={opacity}
            onOpacity={(id, v) => setOpacity((p) => ({ ...p, [id]: v }))}
            peels={peels}
          />
        </div>
      </div>
    </div>
  );
}
