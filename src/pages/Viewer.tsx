/**
 * Viewer — 3D Geo Viewer (/viewer). Step 03 (REVEAL) of the mission flow.
 * Full-viewport Terrain Stage with overlay chrome: depth-shell toggles
 * (top-left), module label (top-center), Depth Lens rail (right edge),
 * candidate dock (bottom), contextual dossier (left, on selection) and
 * stage HUD corner readouts. The three.js scene is lazy-loaded — one heavy
 * WebGL scene per viewport (design.md §8). Neural canvas is visually
 * covered here: the GPU budget belongs to the Terrain Stage.
 */
import { Component, lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useMission } from '@/store/mission';
import { AOI, rankedCandidates, useEnsureMissionCandidates } from '@/components/viewer/missionData';
import type { LensState } from '@/components/three/TerrainStage';
import DepthLens from '@/components/viewer/DepthLens';
import ShellToggles from '@/components/viewer/ShellToggles';
import type { ShellState } from '@/components/viewer/ShellToggles';
import CandidateDock from '@/components/viewer/CandidateDock';
import DossierPanel from '@/components/viewer/DossierPanel';
import StageHUD from '@/components/viewer/StageHUD';
import type { StageHUDHandle } from '@/components/viewer/StageHUD';

const TerrainStage = lazy(() => import('@/components/three/TerrainStage'));

/** WebGL-unavailable fallback: static cinematic render + CSS pulse. */
class StageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="absolute inset-0">
          <img
            src="/report-cover.jpg"
            alt="Static render of the terrain cross-section"
            className="h-full w-full animate-core-fallback-pulse object-cover opacity-80"
          />
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-label text-gt-dim">
            {'// WEBGL UNAVAILABLE — STATIC TERRAIN RENDER'}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Viewer() {
  useEnsureMissionCandidates();
  const candidates = useMission((s) => s.candidates);
  const selectedCandidateId = useMission((s) => s.selectedCandidateId);
  const selectCandidate = useMission((s) => s.selectCandidate);

  const ranked = useMemo(() => rankedCandidates(candidates), [candidates]);
  const selected = useMemo(
    () => ranked.find((c) => c.id === selectedCandidateId) ?? null,
    [ranked, selectedCandidateId],
  );
  const detents = useMemo(
    () => ranked.map((c) => ({ depth: c.depthM, designation: c.designation })),
    [ranked],
  );

  const [shells, setShells] = useState<ShellState>({ surface: true, m10: false, m25: false, m45: false });
  const [sensorOrbits, setSensorOrbits] = useState(true);
  const [strataLabels, setStrataLabels] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const lens = useRef<LensState>({ depth: 0 });
  const hud = useRef<StageHUDHandle>(null);

  const handleGround = useCallback((lat: number, lng: number, elv: number) => {
    hud.current?.setGround(lat, lng, elv);
  }, []);
  const handleGroundLeave = useCallback(() => hud.current?.clearGround(), []);
  const handleAzimuth = useCallback((deg: number) => hud.current?.setAzimuth(deg), []);
  const handleSelect = useCallback((id: string | null) => selectCandidate(id), [selectCandidate]);

  return (
    <div className="relative h-[calc(100dvh-44px-30px)] overflow-hidden bg-gt-void">
      {/* controlled light: cyan haze behind the 3D focal object (§2.2) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 46%, rgba(55,230,255,0.055) 0%, rgba(55,230,255,0) 60%), radial-gradient(ellipse at 50% 42%, transparent 30%, rgba(2,4,8,0.55) 78%, #020408)',
        }}
      />

      {/* 3D terrain stage */}
      <div className="absolute inset-0" data-cursor="scan">
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center">
              <span className="animate-node-breathe font-mono text-[10px] uppercase tracking-label text-gt-dim">
                {'// INITIALIZING TERRAIN STAGE'}
              </span>
            </div>
          }
        >
          <StageBoundary>
            <TerrainStage
              candidates={ranked}
              lens={lens}
              shells={shells}
              sensorOrbits={sensorOrbits}
              strataLabels={strataLabels}
              selectedId={selectedCandidateId}
              hoveredId={hoveredId}
              onSelect={handleSelect}
              onGround={handleGround}
              onGroundLeave={handleGroundLeave}
              onAzimuth={handleAzimuth}
            />
          </StageBoundary>
        </Suspense>
      </div>

      {/* overlay chrome */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {/* top-center module label */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.35 }}
          style={{ x: '-50%' }}
          className="absolute left-1/2 top-5 text-center"
        >
          <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
            <span className="text-gt-cyan">◈</span> TERRAIN STAGE — GEO VIEWER
          </div>
          <div className="mt-1 font-mono text-[9px] tracking-[0.2em] text-gt-dim">REVEAL 03 // SUBSURFACE VOLUMES LIVE</div>
        </motion.div>

        {/* top-left: shell toggles + mission tag */}
        <div className="absolute left-6 top-5">
          <ShellToggles
            shells={shells}
            onShells={setShells}
            sensorOrbits={sensorOrbits}
            onSensorOrbits={setSensorOrbits}
            strataLabels={strataLabels}
            onStrataLabels={setStrataLabels}
          />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.65 }}
            className="mt-3 font-mono text-[10px] tracking-[0.16em] text-gt-dim"
          >
            {AOI.mission} — {AOI.sector}
          </motion.div>
        </div>

        {/* right edge: depth lens rail */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.55 }}
          style={{ y: '-50%' }}
          className="absolute right-5 top-1/2"
        >
          <DepthLens lens={lens} detents={detents} />
        </motion.div>

        {/* left: contextual dossier on selection */}
        <div className="absolute left-6 top-1/2 -translate-y-1/2">
          <DossierPanel candidate={selected} onClose={() => handleSelect(null)} />
        </div>

        {/* bottom: candidate dock */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2">
          <CandidateDock
            candidates={ranked}
            selectedId={selectedCandidateId}
            hoveredId={hoveredId}
            onSelect={handleSelect}
            onHover={setHoveredId}
          />
        </div>

        {/* stage HUD corners */}
        <StageHUD ref={hud} />
      </div>
    </div>
  );
}
