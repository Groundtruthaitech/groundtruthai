/**
 * Scan — LIVE ANALYSIS / SCAN ENGINE `/scan` (scan.md). Step 02 (SCAN).
 * The Analysis Chamber: full-stage 3D terrain chamber, SENSOR FUSION
 * (left, 280px), NEURAL STATUS (right, 280px), 6-phase synaptic rail (top),
 * Signal Transcript (bottom, 160px→48px). A 45s scripted master clock
 * (clockRef) drives the terrain scene, panels and transcript; zustand
 * mirrors progress/phase/candidates so /viewer + /anomalies flow on.
 *
 * Shell is dimmed to 0.55 (restore on hover) and the global neural canvas
 * is switched off — the Terrain Stage owns the GPU budget (page-local
 * <style>, unmounts with the route).
 */
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import PhaseRail from '@/components/scan/PhaseRail';
import SensorFusionPanel from '@/components/scan/SensorFusionPanel';
import NeuralStatusPanel from '@/components/scan/NeuralStatusPanel';
import SignalTranscript from '@/components/scan/SignalTranscript';
import type { TranscriptEntry } from '@/components/scan/SignalTranscript';
import RevelationOverlay from '@/components/scan/RevelationOverlay';
import AbortControl from '@/components/scan/AbortControl';
import {
  SCAN_DURATION,
} from '@/components/scan/scanData';
import { DEFAULT_AOI } from '@/components/console/aois';
import { useMission } from '@/store/mission';
import { cn } from '@/lib/utils';
import type { ScanClock } from '@/components/three/TerrainChamber';
import { createApiAdapter } from '@/services/api';
import type { AnalysisSession, MissionCreateRequest } from '@/contracts/API_TYPES';

const TerrainChamber = lazy(() => import('@/components/three/TerrainChamber'));

export default function Scan() {
  const navigate = useNavigate();
  const aoi = useMission((s) => s.aoi);
  const missionId = useMission((s) => s.missionId);
  const detectionMode = useMission((s) => s.mode);
  const runtimeMode = useMission((s) => s.runtimeMode);
  const resultPackage = useMission((s) => s.resultPackage);
  const importedPackage = runtimeMode === 'imported' ? resultPackage : null;

  const aoiName = aoi?.name ?? DEFAULT_AOI.name;
  const center = useMemo<[number, number]>(
    () => aoi?.center ?? [DEFAULT_AOI.lat, DEFAULT_AOI.lng],
    [aoi],
  );
  const request = useMemo<MissionCreateRequest>(() => ({
    name: aoiName,
    aoi: {
      id: aoi?.id ?? DEFAULT_AOI.id,
      name: aoiName,
      center: { latitude: center[0], longitude: center[1] },
      radiusKm: aoi?.radiusKm ?? DEFAULT_AOI.radiusKm,
      crs: 'EPSG:4326',
    },
    detectionMode,
    targetClasses: ['TUNNELS', 'TOMBS & CHAMBERS', 'CAVES & CAVITIES', 'CISTERNS & WELLS', 'BURIED STRUCTURES'],
  }), [aoi, aoiName, center, detectionMode]);

  /* ── master clock ───────────────────────────────────────────────────── */
  const clockRef = useRef<ScanClock>({ t: 0, progress: 0, phase: 0 });
  const sessionRef = useRef<AnalysisSession | null>(null);
  const lastPhaseRef = useRef(-1);
  const doneRef = useRef(false);
  const abortingRef = useRef(false);

  const [ui, setUi] = useState({ progress: 0, phase: 0, elapsed: 0 });
  const [lines, setLines] = useState<TranscriptEntry[]>([]);
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [hoverStream, setHoverStream] = useState<number | null>(null);
  const [reveal, setReveal] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [aborting, setAborting] = useState(false);
  const [sheet, setSheet] = useState<'fusion' | 'neural' | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  useEffect(() => {
    const store = useMission.getState();
    let active = true;
    store.setPhase('SCAN');
    store.clearLog();
    store.setScanProgress(0, 0);
    store.setJobStatus('running');
    store.setLastError(null);
    doneRef.current = false;
    lastPhaseRef.current = -1;

    try {
      const adapter = createApiAdapter(runtimeMode, importedPackage);
      const session = adapter.startAnalysis(request, {
        onProgress: (event) => {
          if (!active) return;
          const visualPhase = Math.min(5, Math.floor((event.phaseIndex / Math.max(1, event.phaseCount - 1)) * 5));
          clockRef.current = {
            t: event.progress * SCAN_DURATION,
            progress: event.progress,
            phase: visualPhase,
          };
          setUi({ progress: event.progress, phase: event.phaseIndex, elapsed: event.elapsedSeconds });
          store.setProgressEvent(event);
          store.setScanProgress(event.progress, visualPhase);
          if (event.phaseIndex !== lastPhaseRef.current) {
            lastPhaseRef.current = event.phaseIndex;
            const line: TranscriptEntry = {
              key: event.phaseIndex + 1,
              t: event.elapsedSeconds,
              cls: event.status === 'abstained' ? 'gold' : event.phaseIndex >= 7 ? 'teal' : 'cyan',
              text: `${event.phase}: ${event.message}`,
            };
            setLines((previous) => [...previous, line]);
            store.pushLog(line.text);
          }
        },
        onResult: (result) => {
          if (!active) return;
          doneRef.current = true;
          store.setResultPackage(result);
          window.setTimeout(() => {
            if (!active) return;
            setReveal(true);
            setOverlayOpen(true);
            useMission.getState().setPhase('REVEAL');
            useMission.getState().setScanProgress(1, 5);
          }, runtimeMode === 'imported' ? 0 : 800);
        },
        onError: (error) => {
          if (!active) return;
          setRunError(error.message);
          store.setLastError(error.message);
          store.setJobStatus('failed');
        },
      });
      sessionRef.current = session;
      void session.completion.catch((error: unknown) => {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) return;
        const message = error instanceof Error ? error.message : String(error);
        setRunError(message);
        store.setLastError(message);
        store.setJobStatus('failed');
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      store.setLastError(message);
      store.setJobStatus('failed');
      queueMicrotask(() => {
        if (active) setRunError(message);
      });
    }

    return () => {
      active = false;
      if (!doneRef.current) sessionRef.current?.cancel();
      sessionRef.current = null;
    };
  }, [importedPackage, request, runtimeMode]);

  /* SKIP TO RESULTS → jump to 90% */
  const skip = () => {
    if (doneRef.current || abortingRef.current) return;
    sessionRef.current?.fastForward?.();
  };

  /* ABORT → collapse streams, dim to void, route back to /console */
  const abort = () => {
    if (abortingRef.current || doneRef.current) return;
    abortingRef.current = true;
    setAborting(true);
    setOverlayOpen(false);
    sessionRef.current?.cancel();
    useMission.getState().setJobStatus('cancelled');
    useMission.getState().setPhase('DESIGNATE');
    window.setTimeout(() => navigate('/console'), 1400);
  };

  return (
    <div className="relative flex h-[calc(100dvh-44px-30px)] flex-col overflow-hidden">
      {/* chamber owns attention: shell dimmed (hover restores), neural canvas off */}
      <style>{`
        header, nav[aria-label="Neural rail"] { opacity: 0.55; transition: opacity 300ms; }
        header:hover, nav[aria-label="Neural rail"]:hover { opacity: 1; }
        canvas[style*="position: fixed"] { display: none; }
        @keyframes gtScanline { from { top: 4%; } to { top: 96%; } }
      `}</style>

      {/* ── Section 1: phase rail (72px) ───────────────────────────────── */}
      <PhaseRail progress={ui.progress} phase={ui.phase} elapsed={ui.elapsed} missionId={missionId} />

      {/* ── body: fusion panel · chamber stage · neural status ─────────── */}
      <div className="relative flex min-h-0 flex-1">
        <aside className="hidden w-[280px] shrink-0 py-4 pl-4 lg:block xl:py-6 xl:pl-6">
          <SensorFusionPanel clockRef={clockRef} hoverStream={hoverStream} onHoverStream={setHoverStream} />
        </aside>

        {/* chamber stage */}
        <div className="relative m-4 min-w-0 flex-1 overflow-hidden rounded-panel border border-gt-line/50 lg:mx-4 lg:my-4 xl:mx-6 xl:my-6">
          {/* faint cyan haze behind the stage */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[90%] w-[90%] -translate-x-1/2 -translate-y-1/2 animate-haze-breathe rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(55,230,255,0.06), transparent 65%)' }}
          />
          {/* 3D terrain chamber (desktop) */}
          <div className="absolute inset-0 hidden md:block">
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center">
                  <img
                    src="/core-fallback.png"
                    alt="Terrain chamber loading"
                    className="h-3/4 w-3/4 animate-core-fallback-pulse object-contain opacity-60"
                  />
                </div>
              }
            >
              <TerrainChamber clockRef={clockRef} hoverStream={hoverStream} reveal={reveal} aborting={aborting} />
            </Suspense>
          </div>
          {/* mobile fallback: static core + CSS scanline sweep */}
          <div className="absolute inset-0 md:hidden">
            <img src="/core-fallback.png" alt="Intelligence core" className="h-full w-full object-cover opacity-45" />
            <span
              aria-hidden
              className="absolute left-[8%] right-[8%] h-px bg-gt-cyan/70"
              style={{ animation: 'gtScanline 3.2s cubic-bezier(0.65,0,0.35,1) infinite alternate', boxShadow: '0 0 12px rgba(55,230,255,0.6)' }}
            />
          </div>

          {/* floating abort (top-right) */}
          {!overlayOpen && <AbortControl missionId={missionId} onAbort={abort} />}

          {/* skip to results (bottom-right) */}
          {!overlayOpen && !aborting && (
            <button
              type="button"
              onClick={skip}
              disabled={runtimeMode !== 'demo'}
              className="absolute bottom-4 right-4 z-30 rounded-chip border border-gt-line bg-gt-void/50 px-3 py-1.5 font-mono text-[9px] font-medium uppercase tracking-label text-gt-mist backdrop-blur-sm transition-colors duration-micro hover:border-gt-line-glow hover:text-gt-cyan disabled:cursor-not-allowed disabled:opacity-40"
            >
              SKIP TO RESULTS ▸
            </button>
          )}

          {runError && (
            <div role="alert" className="absolute left-1/2 top-1/2 z-40 w-[min(92%,520px)] -translate-x-1/2 -translate-y-1/2 border border-red-400 bg-gt-void/95 p-5 text-left shadow-2xl">
              <p className="font-mono text-[10px] uppercase tracking-label text-red-300">ANALYSIS FAILED</p>
              <p className="mt-3 text-sm leading-6 text-gt-platinum">{runError}</p>
              <button type="button" onClick={() => navigate('/settings')} className="mt-4 rounded-chip border border-gt-line px-3 py-2 font-mono text-[9px] uppercase tracking-label text-gt-cyan hover:border-gt-cyan">OPEN INTEGRATION SETTINGS</button>
            </div>
          )}

          {/* edge tabs for <lg panel sheets */}
          <button
            type="button"
            onClick={() => setSheet((s) => (s === 'fusion' ? null : 'fusion'))}
            className="absolute left-0 top-1/2 z-30 -translate-y-1/2 rounded-r-chip border border-l-0 border-gt-line bg-gt-void/70 px-1.5 py-3 font-mono text-[9px] uppercase tracking-label text-gt-mist backdrop-blur-sm transition-colors hover:text-gt-cyan lg:hidden"
            style={{ writingMode: 'vertical-rl' }}
          >
            FUSION
          </button>
          <button
            type="button"
            onClick={() => setSheet((s) => (s === 'neural' ? null : 'neural'))}
            className="absolute right-0 top-1/2 z-30 -translate-y-1/2 rounded-l-chip border border-r-0 border-gt-line bg-gt-void/70 px-1.5 py-3 font-mono text-[9px] uppercase tracking-label text-gt-mist backdrop-blur-sm transition-colors hover:text-gt-cyan lg:hidden"
            style={{ writingMode: 'vertical-rl' }}
          >
            NEURAL
          </button>

          {/* <lg floating sheets */}
          <AnimatePresence>
            {sheet === 'fusion' && (
              <motion.div
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-3 left-3 top-3 z-30 w-[272px] lg:hidden"
              >
                <SensorFusionPanel clockRef={clockRef} hoverStream={hoverStream} onHoverStream={setHoverStream} />
              </motion.div>
            )}
            {sheet === 'neural' && (
              <motion.div
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-3 right-3 top-3 z-30 w-[272px] lg:hidden"
              >
                <NeuralStatusPanel clockRef={clockRef} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* abort dim-to-void */}
          <motion.div
            aria-hidden
            className={cn('pointer-events-none absolute inset-0 z-20 bg-gt-void')}
            initial={false}
            animate={{ opacity: aborting ? 0.85 : 0 }}
            transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
          />
        </div>

        <aside className="hidden w-[280px] shrink-0 py-4 pr-4 lg:block xl:py-6 xl:pr-6">
          <NeuralStatusPanel clockRef={clockRef} />
        </aside>
      </div>

      {/* ── Section 5: signal transcript ───────────────────────────────── */}
      <SignalTranscript
        lines={lines}
        paused={paused}
        onTogglePaused={() => setPaused((p) => !p)}
        expanded={expanded}
        onToggleExpanded={() => setExpanded((e) => !e)}
      />

      {/* ── Section 6: revelation overlay ──────────────────────────────── */}
      <RevelationOverlay
        open={overlayOpen}
        candidateCount={resultPackage?.candidates.length ?? 0}
        meanConfidence={resultPackage?.candidates.length ? (resultPackage.candidates.reduce((sum, candidate) => sum + candidate.confidence, 0) / resultPackage.candidates.length) * 100 : 0}
        deepestM={resultPackage?.candidates.reduce((deepest, candidate) => Math.max(deepest, candidate.depthM ?? 0), 0) ?? 0}
      />
    </div>
  );
}
