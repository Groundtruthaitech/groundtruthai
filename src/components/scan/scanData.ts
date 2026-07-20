/**
 * scanData.ts — scripted 45s analysis-chamber timeline (scan.md).
 * Shared by the Scan page master clock, the 3D TerrainChamber, and the
 * HUD panels so every surface reads one script: 6 phases, 5 fusion streams,
 * 4 ranked anomaly candidates, ~22 transcript lines.
 */
import type { AnomalyCandidate, AnomalyType } from '@/store/mission';

export const SCAN_DURATION = 45; // seconds

export const SCAN_PHASES_6 = ['INGEST', 'CALIBRATE', 'FUSE', 'INFER', 'RANK', 'COMPILE'] as const;

export const ANALYSIS_PHASE_LABELS = [
  'AOI',
  'SENSORS',
  'EXTRACT',
  'PREPROCESS',
  'INFER',
  'CALIBRATE',
  'OOD',
  'RANK',
  'EVIDENCE',
  'COMPLETE',
] as const;

export const ANALYSIS_PHASE_RANGES: [number, number][] = ANALYSIS_PHASE_LABELS.map((_, index) => [
  index / ANALYSIS_PHASE_LABELS.length,
  (index + 1) / ANALYSIS_PHASE_LABELS.length,
]);

/** [start, end] progress bounds per phase (scan.md §1). */
export const PHASE_RANGES: [number, number][] = [
  [0, 0.15],
  [0.15, 0.3],
  [0.3, 0.55],
  [0.55, 0.8],
  [0.8, 0.95],
  [0.95, 1],
];

export function phaseAt(progress: number): number {
  for (let i = 0; i < PHASE_RANGES.length; i++) {
    if (progress < PHASE_RANGES[i][1]) return i;
  }
  return PHASE_RANGES.length - 1;
}

/* ── sensor fusion streams (scan.md §3) ────────────────────────────────── */
export type WaveformKind = 'sine' | 'speckle' | 'waves' | 'steps' | 'ticks';

export interface StreamDef {
  name: string;
  /** Fusion weight %, fills during FUSE. */
  weight: number;
  waveform: WaveformKind;
  /** Base throughput GB/s; live value flickers ±5%. */
  baseRate: number;
  /** 3D orb position at the stage periphery. */
  orb: [number, number, number];
}

export const STREAMS: StreamDef[] = [
  { name: 'OPTICAL', weight: 22, waveform: 'sine', baseRate: 1.42, orb: [-1.95, 0.85, -0.55] },
  { name: 'SAR', weight: 31, waveform: 'speckle', baseRate: 2.14, orb: [1.95, 1.0, -0.5] },
  { name: 'THERMAL', weight: 18, waveform: 'waves', baseRate: 0.96, orb: [-1.6, 1.15, 1.05] },
  { name: 'TERRAIN', weight: 17, waveform: 'steps', baseRate: 1.18, orb: [1.65, 0.75, 1.1] },
  { name: 'TEMPORAL', weight: 12, waveform: 'ticks', baseRate: 0.54, orb: [0.1, 1.45, -1.8] },
];

/* ── subsurface anomaly candidates (scan.md §2/§4) ─────────────────────── */
export interface AnomalyDef {
  designation: string;
  type: AnomalyType;
  conf: number;
  depthM: number;
  areaSqm: number;
  /** Position below the terrain surface (world units). */
  pos: [number, number, number];
  /** Ellipsoid scale (world units). */
  scale: [number, number, number];
  /** Bloom time (seconds) — staggered 3s apart during INFER. */
  bloomAt: number;
}

export const ANOMALIES: AnomalyDef[] = [
  {
    designation: 'ANM-S3-019',
    type: 'BURIED STRUCTURES',
    conf: 93.2,
    depthM: 34,
    areaSqm: 214,
    pos: [0.45, -0.14, 0.35],
    scale: [0.2, 0.09, 0.15],
    bloomAt: 26.75,
  },
  {
    designation: 'ANM-T3-011',
    type: 'TUNNELS',
    conf: 87.4,
    depthM: 18,
    areaSqm: 38,
    pos: [-0.52, -0.1, -0.3],
    scale: [0.26, 0.05, 0.07],
    bloomAt: 29.75,
  },
  {
    designation: 'ANM-T2-014',
    type: 'TOMBS & CHAMBERS',
    conf: 84.1,
    depthM: 22,
    areaSqm: 96,
    pos: [-0.15, -0.18, 0.56],
    scale: [0.15, 0.08, 0.13],
    bloomAt: 32.75,
  },
  {
    designation: 'ANM-C1-007',
    type: 'CAVES & CAVITIES',
    conf: 82.6,
    depthM: 12,
    areaSqm: 61,
    pos: [0.62, -0.08, -0.42],
    scale: [0.11, 0.06, 0.09],
    bloomAt: 35.75,
  },
];

export const MEAN_CONFIDENCE = 86.9;

/** Map scripted anomalies into the zustand candidate shape (RANK phase). */
export function toCandidates(center: [number, number]): AnomalyCandidate[] {
  return ANOMALIES.map((a, i) => ({
    id: `anm-${i}`,
    designation: a.designation,
    type: a.type,
    confidence: a.conf,
    depthM: a.depthM,
    areaSqm: a.areaSqm,
    rank: i + 1,
    position: [center[0] + (a.pos[0] / 111) * 0.5, center[1] + (a.pos[2] / 111) * 0.5],
    signature: Array.from({ length: 16 }, (_, k) =>
      Math.min(1, Math.max(0, 0.5 + 0.42 * Math.sin(k * 1.7 + i * 2.1) + 0.1 * Math.cos(k * 3.3 + i))),
    ),
  }));
}

/* ── signal transcript script (scan.md §5) ─────────────────────────────── */
export type TranscriptClass = 'plat' | 'cyan' | 'teal' | 'gold';

export interface TranscriptLine {
  /** Seconds into the scan. */
  t: number;
  cls: TranscriptClass;
  text: string;
}

export function transcriptFor(aoiName: string, missionId: string): TranscriptLine[] {
  return [
    { t: 1.2, cls: 'plat', text: `ingest: mission ${missionId} — AOI ${aoiName} locked` },
    { t: 4.2, cls: 'plat', text: 'ingest: optical stack locked — 14 frames aligned' },
    { t: 6.1, cls: 'plat', text: 'ingest: SAR stripmap pass ingested — 2.14 GB/s sustained' },
    { t: 8.4, cls: 'cyan', text: 'calibrate: thermal baseline drift corrected (−0.4 K)' },
    { t: 11.8, cls: 'cyan', text: 'calibrate: SAR speckle model converged (σ 0.021)' },
    { t: 13.6, cls: 'cyan', text: 'calibrate: elevation mesh georeferenced — RMSE 0.7 m' },
    { t: 15.2, cls: 'teal', text: 'fuse: stream weights assigned — SAR 31 · OPT 22 · THM 18 · TER 17 · TMP 12' },
    { t: 18.9, cls: 'teal', text: 'fuse: cross-sensor coherence 0.94 — fusion lattice stable' },
    { t: 22.4, cls: 'teal', text: 'fuse: temporal delta stack resolved — 90d window' },
    { t: 24.6, cls: 'plat', text: 'infer: neural core at 87% load — pass 3 of 5' },
    { t: 26.7, cls: 'cyan', text: 'infer: depth lattice resolving — uncertainty ±9.6 m' },
    { t: 31.5, cls: 'gold', text: 'infer: void signature detected — 12.4 m × 3.1 m @ −18 m' },
    { t: 33.2, cls: 'gold', text: 'infer: chamber geometry isolated @ −34 m — 214 m² footprint' },
    { t: 35.6, cls: 'gold', text: 'infer: linear corridor trace confirmed — bearing 127°' },
    { t: 37.9, cls: 'gold', text: 'rank: ANM-S3-019 confidence 93.2% ▲ — deepest structure −34 m' },
    { t: 38.6, cls: 'gold', text: 'rank: ANM-T3-011 confidence 87.4% ▲' },
    { t: 39.8, cls: 'gold', text: 'rank: ANM-T2-014 confidence 84.1%' },
    { t: 40.9, cls: 'gold', text: 'rank: ANM-C1-007 confidence 82.6%' },
    { t: 42.5, cls: 'cyan', text: 'compile: mean confidence 86.9% — uncertainty ±2.8 m' },
    { t: 44.1, cls: 'plat', text: 'compile: evidence lattice assembled — 4 candidates' },
    { t: 45.0, cls: 'gold', text: 'compile: evidence package sealed — 0x8F3A…C21D' },
  ];
}

/** Elapsed time as `T+MM:SS`. */
export function formatElapsed(t: number): string {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Transcript timestamp as `T+MM:SS.d`. */
export function formatStamp(t: number): string {
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `T+${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}
