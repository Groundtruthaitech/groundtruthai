/**
 * data.ts — canonical anomaly candidate dataset for mission GT-OP-7741
 * (anomalies.md §Data). Shared by /anomalies and /reports; also seeds the
 * mission store (zustand) when no scan session has populated it yet.
 */
import { useMission } from '@/store/mission';
import type { AnomalyCandidate, AnomalyType } from '@/store/mission';

export type CandidateType = 'CHAMBER' | 'TUNNEL' | 'CISTERN' | 'STRUCTURE' | 'CAVITY';

export type ConfidenceTier = 1 | 2 | 3;

export interface Candidate {
  id: string;
  /** Mono gold designation code, e.g. ANM-C1-014. */
  designation: string;
  type: CandidateType;
  /** 0–100 model confidence. */
  confidence: number;
  /** Depth below surface in meters (negative). */
  depthM: number;
  /** Enclosed volume in m³. */
  volumeM3: number;
  /** Vertical RMSE, meters. */
  uncertaintyM: number;
  /** Thermal inertia delta, °C. */
  thermalDeltaC: number;
  /** SAR backscatter coefficient. */
  sarSigma: number;
  /** Synthetic [lat, lng] used only by the demo adapter. */
  position: [number, number];
  /** Normalized signature sparkline samples (0..1), 24 pts. */
  signature: number[];
  /** Spectral intensity-vs-depth curves (0..1), 30 pts each. */
  spectral: { sar: number[]; optical: number[]; thermal: number[] };
  /** Model rationale paragraph (dossier). */
  rationale: string;
  /** Dossier hero thumbnail (public asset). */
  thumb: string;
  /** SHA-256 evidence fragment. */
  hashFrag: string;
}

/* ── deterministic PRNG so signatures are stable across renders ─────────── */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSignature(seed: number, confidence: number): number[] {
  const rnd = mulberry32(seed);
  const peakAt = 6 + Math.floor(rnd() * 12);
  const height = 0.45 + (confidence / 100) * 0.5;
  const width = 2.2 + rnd() * 1.6;
  return Array.from({ length: 24 }, (_, i) => {
    const base = 0.12 + rnd() * 0.1;
    const bump = height * Math.exp(-((i - peakAt) ** 2) / (2 * width * width));
    return Math.min(1, Math.round((base + bump) * 1000) / 1000);
  });
}

function makeSpectral(seed: number, confidence: number, depthM: number) {
  const rnd = mulberry32(seed);
  const depthFrac = Math.min(0.9, Math.abs(depthM) / 36);
  const bandAt = 8 + Math.floor(depthFrac * 16);
  const sar = Array.from({ length: 30 }, (_, i) => {
    const band = (0.42 + (confidence / 100) * 0.4) * Math.exp(-((i - bandAt) ** 2) / 18);
    return Math.min(1, Math.round((0.16 + rnd() * 0.08 + band) * 1000) / 1000);
  });
  const optical = Array.from({ length: 30 }, (_, i) =>
    Math.min(1, Math.round((0.4 + Math.sin(i / 6 + seed) * 0.08 + rnd() * 0.09) * 1000) / 1000),
  );
  const thermal = Array.from({ length: 30 }, (_, i) => {
    const dip = 0.22 * Math.exp(-((i - bandAt) ** 2) / 24);
    return Math.min(1, Math.max(0, Math.round((0.46 - dip + rnd() * 0.07) * 1000) / 1000));
  });
  return { sar, optical, thermal };
}

interface CandidateSeed {
  designation: string;
  type: CandidateType;
  confidence: number;
  depthM: number;
  volumeM3: number;
  uncertaintyM: number;
  thermalDeltaC: number;
  sarSigma: number;
  position: [number, number];
  rationale: string;
  hashFrag: string;
}

/* anomalies.md §Data — the 4 confirmed + 4 lower-tier candidates. */
const SEEDS: CandidateSeed[] = [
  {
    designation: 'ANM-C1-014', type: 'CHAMBER', confidence: 91.2, depthM: -24, volumeM3: 384,
    uncertaintyM: 1.9, thermalDeltaC: -2.1, sarSigma: 0.018, position: [10.012, 9.988],
    rationale:
      'Sealed air-volume backscatter with rectilinear phase boundaries. Thermal inertia signature implies masonry enclosure. Geometry inconsistent with karst.',
    hashFrag: '0x7A…9E',
  },
  {
    designation: 'ANM-T3-011', type: 'TUNNEL', confidence: 87.4, depthM: -18, volumeM3: 412,
    uncertaintyM: 2.4, thermalDeltaC: -1.7, sarSigma: 0.021, position: [9.995, 10.015],
    rationale:
      'Linear void return with uniform 3.1 m bore diameter. SAR phase continuity over 24 m rules out natural fissure. Heading aligns with wadi egress.',
    hashFrag: '0x3C…41',
  },
  {
    designation: 'ANM-W2-007', type: 'CISTERN', confidence: 78.6, depthM: -12, volumeM3: 254,
    uncertaintyM: 1.6, thermalDeltaC: -1.4, sarSigma: 0.017, position: [9.978, 9.972],
    rationale:
      'Cylindrical shaft-and-basin geometry with capstone reflector. Thermal mass stable across the 365-day stack. Consistent with sealed water cistern.',
    hashFrag: '0x9D…07',
  },
  {
    designation: 'ANM-S1-019', type: 'STRUCTURE', confidence: 72.3, depthM: -6, volumeM3: 165,
    uncertaintyM: 0.8, thermalDeltaC: -0.6, sarSigma: 0.014, position: [10.005, 9.958],
    rationale:
      'Shallow rectilinear foundations with right-angle intersections. Optical shadow lines match wall footings. No void volume below floor plane.',
    hashFrag: '0x51…B8',
  },
  {
    designation: 'ANM-V4-022', type: 'CAVITY', confidence: 64.8, depthM: -31, volumeM3: 96,
    uncertaintyM: 4.2, thermalDeltaC: -2.8, sarSigma: 0.031, position: [9.948, 10.042],
    rationale:
      'Irregular deep cavity with fractured ceiling return. Geometry consistent with collapsed karst. Confidence bounded by signal attenuation.',
    hashFrag: '0xE2…6A',
  },
  {
    designation: 'ANM-T3-025', type: 'TUNNEL', confidence: 58.1, depthM: -27, volumeM3: 210,
    uncertaintyM: 3.8, thermalDeltaC: -1.1, sarSigma: 0.026, position: [9.985, 10.045],
    rationale:
      'Partial linear return, 11 m visible segment. Signal degrades below −27 m overburden. Bore classification provisional.',
    hashFrag: '0x88…F0',
  },
  {
    designation: 'ANM-W2-031', type: 'CISTERN', confidence: 47.2, depthM: -9, volumeM3: 88,
    uncertaintyM: 2.9, thermalDeltaC: -0.5, sarSigma: 0.022, position: [10.022, 9.935],
    rationale:
      'Small basin depression with ambiguous rim return. Could be a surface erosion feature. Requires a higher-resolution pass.',
    hashFrag: '0x1B…3D',
  },
  {
    designation: 'ANM-S1-034', type: 'STRUCTURE', confidence: 39.6, depthM: -4, volumeM3: 54,
    uncertaintyM: 1.2, thermalDeltaC: -0.3, sarSigma: 0.019, position: [9.96, 9.93],
    rationale:
      'Weak angular scatter at −4 m. Signature overlaps with buried field stone. Insufficient evidence for structure class.',
    hashFrag: '0x64…C9',
  },
];

export const CANDIDATES: Candidate[] = SEEDS.map((s, i) => ({
  ...s,
  id: s.designation.toLowerCase(),
  signature: makeSignature(1000 + i * 77, s.confidence),
  spectral: makeSpectral(5000 + i * 131, s.confidence, s.depthM),
  thumb: `/anomaly-thumb-${(i % 3) + 1}.jpg`,
}));

/* ── tiers (design.md §7.8: teal <70, cyan 70–90, gold >90) ─────────────── */
export function tierOf(c: Candidate): ConfidenceTier {
  return c.confidence > 90 ? 1 : c.confidence >= 70 ? 2 : 3;
}
export const TIER_HEX: Record<ConfidenceTier, string> = {
  1: '#D9B45B',
  2: '#37E6FF',
  3: '#17D4C0',
};
export const TIER_LABEL: Record<ConfidenceTier, string> = {
  1: 'TIER-1 EVIDENCE',
  2: 'TIER-2 EVIDENCE',
  3: 'TIER-3 SIGNAL',
};
/** Confirmed candidates that cross the Tier-1/Tier-2 evidence threshold. */
export const EVIDENCE_CANDIDATES = CANDIDATES.filter((c) => c.confidence >= 70).slice(0, 4);

/* ── geo helpers (equirectangular approximation over the AOI) ────────────── */
const LAT_KM = 110.94;
const LNG_KM = 111.32 * Math.cos((10 * Math.PI) / 180);

export function distKm(a: [number, number], b: [number, number]): number {
  const dLat = (a[0] - b[0]) * LAT_KM;
  const dLng = (a[1] - b[1]) * LNG_KM;
  return Math.sqrt(dLat * dLat + dLng * dLng);
}

const PADDING = 0.012;
const lats = CANDIDATES.map((c) => c.position[0]);
const lngs = CANDIDATES.map((c) => c.position[1]);
const MIN_LAT = Math.min(...lats) - PADDING;
const MAX_LAT = Math.max(...lats) + PADDING;
const MIN_LNG = Math.min(...lngs) - PADDING;
const MAX_LNG = Math.max(...lngs) + PADDING;

/** Project [lat,lng] → percentage coords inside the constellation field. */
export function project(pos: [number, number]): { x: number; y: number } {
  return {
    x: ((pos[1] - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 100,
    y: (1 - (pos[0] - MIN_LAT) / (MAX_LAT - MIN_LAT)) * 100,
  };
}

/** Field width in km (for the 5 km scale bar). */
export const FIELD_KM_X = (MAX_LNG - MIN_LNG) * LNG_KM;

/** Node pairs within 8 km — faint filaments connect them (anomalies.md §2). */
export const LINKS: [string, string][] = [];
for (let i = 0; i < CANDIDATES.length; i++) {
  for (let j = i + 1; j < CANDIDATES.length; j++) {
    if (distKm(CANDIDATES[i].position, CANDIDATES[j].position) <= 8) {
      LINKS.push([CANDIDATES[i].id, CANDIDATES[j].id]);
    }
  }
}

export const BOUNDS_LABEL = {
  north: `${MAX_LAT.toFixed(3)}°N`,
  south: `${MIN_LAT.toFixed(3)}°N`,
  west: `${MIN_LNG.toFixed(3)}°E`,
  east: `${MAX_LNG.toFixed(3)}°E`,
};

/* ── mission-store seeding (consume store; seed only when empty) ─────────── */
const STORE_TYPE: Record<CandidateType, AnomalyType> = {
  CHAMBER: 'TOMBS & CHAMBERS',
  TUNNEL: 'TUNNELS',
  CISTERN: 'CISTERNS & WELLS',
  STRUCTURE: 'BURIED STRUCTURES',
  CAVITY: 'CAVES & CAVITIES',
};

export function toStoreCandidate(c: Candidate, rank: number): AnomalyCandidate {
  return {
    id: c.id,
    designation: c.designation,
    type: STORE_TYPE[c.type],
    confidence: c.confidence,
    depthM: c.depthM,
    areaSqm: Math.round(Math.pow(c.volumeM3, 2 / 3)),
    rank,
    position: c.position,
    signature: c.signature,
  };
}

/** Seed the shared mission store with the canonical 8 if a scan hasn't. */
export function ensureStoreSeeded(): void {
  const { candidates, setCandidates } = useMission.getState();
  if (candidates.length === 0) {
    setCandidates(CANDIDATES.map((c, i) => toStoreCandidate(c, i + 1)));
  }
}

export function candidateById(id: string | null | undefined): Candidate | undefined {
  return CANDIDATES.find((c) => c.id === id);
}

/* ── GeoJSON export (dossier + batch actions) ────────────────────────────── */
export function downloadGeoJSON(cands: Candidate[], filename = 'GT-OP-7741_candidates.geojson'): void {
  const fc = {
    type: 'FeatureCollection',
    mission: 'GT-OP-7741',
    model: 'GT-NEXUS v4.2.1',
    generated: new Date().toISOString(),
    features: cands.map((c) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [c.position[1], c.position[0], c.depthM] },
      properties: {
        designation: c.designation,
        class: c.type,
        confidence: c.confidence,
        tier: TIER_LABEL[tierOf(c)],
        depth_m: c.depthM,
        volume_m3: c.volumeM3,
        uncertainty_m: c.uncertaintyM,
        sha256: c.hashFrag,
      },
    })),
  };
  const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
