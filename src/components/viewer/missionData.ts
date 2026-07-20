/**
 * missionData — canonical REVEAL-phase candidate dataset shared by the
 * 3D Geo Viewer (/viewer) and Multi-Layer Map Review (/layers).
 *
 * The zustand mission store is the source of truth; when the operator lands
 * on a REVEAL module without running console → scan first, we seed the store
 * with the four ranked candidates from viewer.md §1/§4 so both pages always
 * operate on identical data.
 *
 * World-space convention (Terrain Stage): the terrain slab spans 60×60
 * world units and depth is scaled at 0.4 units per metre (EXAGG ×1.5 baked
 * into relief height). Map-space convention (Layers): normalized 0..1
 * coordinates over the AOI quad.
 */
import { useEffect } from 'react';
import { useMission } from '@/store/mission';
import type { AnomalyCandidate } from '@/store/mission';

/** metres → world units on the Terrain Stage. */
export const M2U = 0.4;
/** Terrain slab edge length in world units. */
export const SLAB = 60;

export type VolumeShape = 'tunnel' | 'chamber' | 'cistern' | 'structure';

/** Extra per-candidate intelligence used by viewer dossier + layers map. */
export interface CandidateExtra {
  /** Short type label used in dock / dossier / tags. */
  shortType: string;
  /** Evidence tier tag shown next to confidence. */
  tier: string;
  volumeM3: number;
  uncertaintyM: number;
  thermalDeltaC: number;
  rationale: string;
  shape: VolumeShape;
  /** World-space centre on the terrain stage (x, y[−depth], z). */
  world: [number, number, number];
  /** World-space dimensions (w, h, d) of the emissive volume. */
  dims: [number, number, number];
  /** Yaw rotation (rad) of the volume on the stage. */
  yaw: number;
  /** Normalised map position 0..1 over the AOI. */
  map: [number, number];
  /** Normalised polygon footprint (closed) for the layers overlay. */
  poly: [number, number][];
}

/** Deterministic pseudo-signature sparkline samples (0..1). */
function sig(seed: number, n = 24): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const v =
      0.45 +
      0.32 * Math.sin(t * Math.PI * (1.4 + seed * 0.35) + seed) +
      0.18 * Math.sin(t * Math.PI * 6.2 + seed * 2.7) * Math.cos(t * 3 + seed);
    out.push(Math.min(1, Math.max(0.04, v)));
  }
  return out;
}

/** The four ranked subsurface anomaly candidates (viewer.md §1). */
export const FALLBACK_CANDIDATES: AnomalyCandidate[] = [
  {
    id: 'anm-c1-014',
    designation: 'ANM-C1-014',
    type: 'TOMBS & CHAMBERS',
    confidence: 91.2,
    depthM: 24,
    areaSqm: 96,
    rank: 1,
    position: [10.0035, 10.0042],
    signature: sig(1),
  },
  {
    id: 'anm-t3-011',
    designation: 'ANM-T3-011',
    type: 'TUNNELS',
    confidence: 87.4,
    depthM: 18,
    areaSqm: 72,
    rank: 2,
    position: [10.0001, 9.9973],
    signature: sig(2),
  },
  {
    id: 'anm-w2-007',
    designation: 'ANM-W2-007',
    type: 'CISTERNS & WELLS',
    confidence: 78.6,
    depthM: 12,
    areaSqm: 28,
    rank: 3,
    position: [10.0058, 10.0006],
    signature: sig(3),
  },
  {
    id: 'anm-s1-019',
    designation: 'ANM-S1-019',
    type: 'BURIED STRUCTURES',
    confidence: 72.3,
    depthM: 6,
    areaSqm: 165,
    rank: 4,
    position: [9.9982, 10.0064],
    signature: sig(4),
  },
];

/** Dossier / geometry extras keyed by designation. */
const BASE_CANDIDATE_EXTRA: Record<string, CandidateExtra> = {
  'ANM-C1-014': {
    shortType: 'CHAMBER',
    tier: 'TIER-1 EVIDENCE',
    volumeM3: 384,
    uncertaintyM: 1.9,
    thermalDeltaC: -2.1,
    rationale:
      'Rectilinear void geometry with funerary thermal mass. SAR phase discontinuity consistent with sealed air volume.',
    shape: 'chamber',
    world: [7, -24 * M2U, -4],
    dims: [4.8, 1.6, 3.2], // 12×4×8 m
    yaw: 0.18,
    map: [0.62, 0.44],
    poly: [
      [0.585, 0.412],
      [0.655, 0.408],
      [0.66, 0.466],
      [0.59, 0.472],
    ],
  },
  'ANM-T3-011': {
    shortType: 'TUNNEL',
    tier: 'TIER-2 EVIDENCE',
    volumeM3: 216,
    uncertaintyM: 2.4,
    thermalDeltaC: -1.4,
    rationale:
      'Elongated linear void trending 074°. SAR coherence loss and micro-gravity trough consistent with an excavated passage.',
    shape: 'tunnel',
    world: [-8, -18 * M2U, 6],
    dims: [9.6, 1.2, 1.2], // 24×3×3 m
    yaw: -0.42,
    map: [0.37, 0.6],
    poly: [
      [0.318, 0.588],
      [0.424, 0.572],
      [0.428, 0.6],
      [0.322, 0.618],
    ],
  },
  'ANM-W2-007': {
    shortType: 'CISTERN',
    tier: 'TIER-2 EVIDENCE',
    volumeM3: 254,
    uncertaintyM: 1.6,
    thermalDeltaC: 0.8,
    rationale:
      'Cylindrical cavity with moisture-retentive thermal inertia. Wall returns indicate dressed stone lining.',
    shape: 'cistern',
    world: [-4, -12 * M2U, -10],
    dims: [2.4, 3.6, 2.4], // Ø6×9 m
    yaw: 0,
    map: [0.44, 0.3],
    poly: [
      [0.44, 0.272],
      [0.462, 0.286],
      [0.462, 0.314],
      [0.44, 0.33],
      [0.418, 0.314],
      [0.418, 0.286],
    ],
  },
  'ANM-S1-019': {
    shortType: 'STRUCTURE',
    tier: 'TIER-2 EVIDENCE',
    volumeM3: 330,
    uncertaintyM: 1.1,
    thermalDeltaC: -0.9,
    rationale:
      'Rectilinear foundation footprint with right-angle corner returns. Optical soil-marks align with robbed wall lines.',
    shape: 'structure',
    world: [12, -6 * M2U, 10],
    dims: [6, 0.8, 4.4], // 15×2×11 m
    yaw: 0.3,
    map: [0.7, 0.72],
    poly: [
      [0.668, 0.694],
      [0.734, 0.688],
      [0.738, 0.746],
      [0.672, 0.752],
    ],
  },
};

function generatedExtra(designation: string): CandidateExtra {
  const hash = Array.from(designation).reduce((value, character) => ((value * 31) + character.charCodeAt(0)) >>> 0, 17);
  const mapX = 0.2 + ((hash % 600) / 1000);
  const mapY = 0.2 + (((hash >>> 8) % 600) / 1000);
  const worldX = (mapX - 0.5) * SLAB * 0.72;
  const worldZ = (mapY - 0.5) * SLAB * 0.72;
  const half = 0.025;
  return {
    shortType: 'IMPORTED',
    tier: 'SOURCE PACKAGE',
    volumeM3: 0,
    uncertaintyM: 0,
    thermalDeltaC: 0,
    rationale: 'Visual placement generated from the imported candidate id. Scientific attributes must come from the result package.',
    shape: 'structure',
    world: [worldX, -4, worldZ],
    dims: [3, 1.2, 3],
    yaw: (hash % 628) / 100,
    map: [mapX, mapY],
    poly: [
      [mapX - half, mapY - half],
      [mapX + half, mapY - half],
      [mapX + half, mapY + half],
      [mapX - half, mapY + half],
      [mapX - half, mapY - half],
    ],
  };
}

export const CANDIDATE_EXTRA: Record<string, CandidateExtra> = new Proxy(BASE_CANDIDATE_EXTRA, {
  get(target, property: string) {
    return target[property] ?? generatedExtra(property);
  },
});

/** AOI constants (viewer.md §6 HUD). */
export const AOI = {
  mission: 'GT-OP-7741',
  sector: 'DEMO SECTOR ALPHA',
  lat: 10,
  lng: 10,
} as const;

/**
 * Ensures the mission store carries the four REVEAL candidates. Called once
 * per module mount; a no-op when the operator arrived via the scan flow.
 */
export function useEnsureMissionCandidates() {
  const count = useMission((s) => s.candidates.length);
  const setCandidates = useMission((s) => s.setCandidates);
  const setPhase = useMission((s) => s.setPhase);
  useEffect(() => {
    if (count === 0) setCandidates(FALLBACK_CANDIDATES);
    setPhase('REVEAL');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Sorted by confidence desc — the candidate dock / ranking order. */
export function rankedCandidates(candidates: AnomalyCandidate[]): AnomalyCandidate[] {
  return [...candidates].sort((a, b) => b.confidence - a.confidence);
}

/** Confidence tier accent color (design.md §7.8): teal <70, cyan 70–90, gold >90. */
export function tierColor(confidence: number): string {
  if (confidence > 90) return 'var(--gt-gold)';
  if (confidence >= 70) return 'var(--gt-cyan)';
  return 'var(--gt-teal)';
}
