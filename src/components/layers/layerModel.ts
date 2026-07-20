/**
 * layerModel — geospatial layer definitions + point-telemetry field model
 * for the Multi-Layer Map Review (layers.md §1/§4).
 *
 * Stack order is top→bottom (deck order in the Layer Stack panel); the map
 * composites bottom→top (reverse). Telemetry values are deterministic
 * continuous fields over normalised map coordinates so the readout behaves
 * like a live sensor sample at the cursor.
 */
import { CANDIDATE_EXTRA } from '@/components/viewer/missionData';

export type LayerId = 'FUSION' | 'TEMPORAL' | 'THERMAL' | 'SAR' | 'OPTICAL' | 'ELEVATION';

export interface LayerDef {
  id: LayerId;
  name: string;
  /** mono tag chip (AI / Δ365D / IR / RADAR / EO / DEM). */
  tag: string;
  /** node dot colour on the deck plate. */
  node: string;
  /** resolution note. */
  res: string;
  /** texture source for raster layers (procedural layers omit it). */
  src?: string;
}

/** Deck order top→bottom (layers.md §2). */
export const LAYERS: LayerDef[] = [
  { id: 'FUSION', name: 'FUSION', tag: 'AI', node: 'var(--gt-gold)', res: '3M/PX' },
  { id: 'TEMPORAL', name: 'TEMPORAL', tag: 'Δ365D', node: 'var(--gt-mist)', res: '3M/PX' },
  { id: 'THERMAL', name: 'THERMAL', tag: 'IR', node: '#E0A45C', res: '6M/PX' },
  { id: 'SAR', name: 'SAR', tag: 'RADAR', node: 'var(--gt-cyan)', res: '3M/PX' },
  { id: 'OPTICAL', name: 'OPTICAL', tag: 'EO', node: 'var(--gt-platinum)', res: '0.5M/PX', src: '/tex-optical.jpg' },
  { id: 'ELEVATION', name: 'ELEVATION', tag: 'DEM', node: 'var(--gt-teal)', res: '10M/PX', src: '/tex-elevation.png' },
];

export const LAYER_INDEX: Record<LayerId, number> = Object.fromEntries(
  LAYERS.map((l, i) => [l.id, i]),
) as Record<LayerId, number>;

export const DEFAULT_VISIBLE: Record<LayerId, boolean> = {
  FUSION: true,
  TEMPORAL: false,
  THERMAL: false,
  SAR: false,
  OPTICAL: true,
  ELEVATION: false,
};

export const DEFAULT_OPACITY: Record<LayerId, number> = {
  FUSION: 85,
  TEMPORAL: 100,
  THERMAL: 100,
  SAR: 100,
  OPTICAL: 100,
  ELEVATION: 100,
};

/* ── telemetry fields (layers.md §4) ────────────────────────────────────── */
export interface Telemetry {
  lat: number;
  lng: number;
  elv: number;
  sar: number;
  thm: number;
  fuse: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Smooth pseudo-elevation field (plausible 150–216 m range). */
function elvField(nx: number, ny: number): number {
  const r =
    0.55 +
    0.3 * Math.sin(nx * 4.1 + ny * 2.3) * Math.cos(ny * 3.7 - nx * 1.1) +
    0.15 * Math.sin(nx * 9.4 - ny * 6.2);
  return 150 + clamp01(r) * 66;
}

/** SAR backscatter in dB. */
function sarField(nx: number, ny: number): number {
  return -18 + 9 * (0.5 + 0.5 * Math.sin(nx * 7.3 - ny * 3.1 + 1.7));
}

/** Thermal field with the warm bloom in the lower-right quadrant. */
function thmField(nx: number, ny: number): number {
  const dx = nx - 0.72;
  const dy = ny - 0.74;
  const warm = Math.exp(-(dx * dx + dy * dy) / (2 * 0.15 * 0.15));
  return 27.5 + 8.5 * warm + 1.1 * Math.sin(nx * 5.2 + ny * 4.4);
}

/** FUSION anomaly probability — gaussian blooms over the four candidates. */
export function fuseField(nx: number, ny: number): number {
  let p = 0.04 + 0.02 * Math.sin(nx * 12.7) * Math.cos(ny * 9.3);
  for (const key of Object.keys(CANDIDATE_EXTRA)) {
    const ex = CANDIDATE_EXTRA[key];
    const conf =
      key === 'ANM-C1-014' ? 0.912 : key === 'ANM-T3-011' ? 0.874 : key === 'ANM-W2-007' ? 0.786 : 0.723;
    const dx = nx - ex.map[0];
    const dy = ny - ex.map[1];
    p = Math.max(p, conf * Math.exp(-(dx * dx + dy * dy) / (2 * 0.06 * 0.06)));
  }
  return clamp01(p);
}

export function sampleTelemetry(nx: number, ny: number): Telemetry {
  return {
    lat: 9.98 + (1 - ny) * 0.04,
    lng: 9.98 + nx * 0.04,
    elv: elvField(nx, ny),
    sar: sarField(nx, ny),
    thm: thmField(nx, ny),
    fuse: fuseField(nx, ny),
  };
}

/* ── rejected traces for the evidence strip (layers.md §5) ──────────────── */
export interface RejectedTrace {
  id: string;
  designation: string;
  confidence: number;
  map: [number, number];
  thumb: string;
  rationale: string;
  signature: number[];
}

export const REJECTED_TRACES: RejectedTrace[] = [
  {
    id: 'rej-k4-002',
    designation: 'ANM-K4-002',
    confidence: 41.8,
    map: [0.24, 0.42],
    thumb: '/anomaly-thumb-2.jpg',
    rationale: 'Surface rubble signature — modern disturbance, dismissed.',
    signature: [0.62, 0.55, 0.6, 0.4, 0.52, 0.35, 0.44, 0.3, 0.38, 0.26, 0.3, 0.22],
  },
  {
    id: 'rej-d5-031',
    designation: 'ANM-D5-031',
    confidence: 33.2,
    map: [0.82, 0.28],
    thumb: '/anomaly-thumb-3.jpg',
    rationale: 'Geological joint pattern — natural fracture, dismissed.',
    signature: [0.5, 0.44, 0.48, 0.36, 0.4, 0.3, 0.33, 0.24, 0.27, 0.2, 0.22, 0.16],
  },
];
