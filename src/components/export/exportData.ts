/**
 * exportData.ts — Export Center artifact manifest (export.md §1) + shared
 * formatting helpers for the composer, assembly sequence, and history.
 */

export interface Artifact {
  id: string;
  name: string;
  desc: string;
  sizeMb: number;
  defaultOn: boolean;
  /** Renders the dim LARGE note (RAW SENSOR STACK). */
  large?: boolean;
}

export const ARTIFACTS: Artifact[] = [
  { id: 'polygons', name: 'ANOMALY POLYGONS', desc: '4 candidate footprints with confidence attributes', sizeMb: 0.4, defaultOn: true },
  { id: 'rasters', name: 'GEOTIFF RASTERS', desc: 'fusion heat, SAR, thermal, elevation — 4 bands', sizeMb: 182, defaultOn: true },
  { id: 'terrain3d', name: '3D TERRAIN + VOLUMES', desc: 'textured mesh with subsurface candidates', sizeMb: 96, defaultOn: true },
  { id: 'dossier', name: 'EVIDENCE DOSSIER PDF', desc: '18-page sealed report', sizeMb: 46, defaultOn: true },
  { id: 'ledger', name: 'AUDIT LEDGER', desc: 'full hash chain, JSON + human-readable', sizeMb: 2.1, defaultOn: true },
  { id: 'raw', name: 'RAW SENSOR STACK', desc: 'aligned source frames, 14 layers', sizeMb: 1200, defaultOn: false, large: true },
  { id: 'transcript', name: 'SIGNAL TRANSCRIPT', desc: 'complete session event log', sizeMb: 0.1, defaultOn: true },
];

export const COMPRESSION_RATIO = 0.912; // 327 MB → 298 MB

/** 327 MB · 1.5 GB — mission-style size formatting. */
export function formatSize(mb: number): string {
  if (mb >= 1000) return `${(mb / 1000).toFixed(1)} GB`;
  return `${Math.round(mb)} MB`;
}

export interface BundleRecord {
  id: string;
  designation: string;
  size: string;
  date: string;
  current?: boolean;
}

export const INITIAL_HISTORY: BundleRecord[] = [
  { id: 'h-7741', designation: 'GT-OP-7741', size: '298 MB', date: '2025-07-18 05:02Z', current: true },
  { id: 'h-7736', designation: 'GT-OP-7736', size: '1.4 GB', date: '2025-07-11' },
  { id: 'h-7719', designation: 'GT-OP-7719', size: '212 MB', date: '2025-06-28' },
  { id: 'h-7702', designation: 'GT-OP-7702', size: '88 MB', date: '2025-06-14' },
];
