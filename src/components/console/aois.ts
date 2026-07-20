/**
 * aois.ts — the 5 selectable Areas of Interest for the Mission Console
 * (console.md §2). Coordinates pin Spatial Pulse Markers to the 3D globe;
 * `intel` feeds the second-click micro popover.
 */
import type { AOI } from '@/store/mission';

export interface ConsoleAOI {
  id: string;
  /** Full synthetic region designation used by the demo adapter. */
  name: string;
  /** Short synthetic label for the launch-bar summary. */
  short: string;
  lat: number;
  lng: number;
  /** Estimated scan area, km². */
  areaKm2: number;
  /** Scan radius, km. */
  radiusKm: number;
  region: string;
  /** Popover intel line 1 — terrain class. */
  terrain: string;
  /** Popover intel line 2 — historical density. */
  history: string;
}

export const CONSOLE_AOIS: ConsoleAOI[] = [
  {
    id: 'demo-alpha',
    name: 'DEMO SECTOR ALPHA',
    short: 'DEMO ALPHA',
    lat: 10,
    lng: 10,
    areaKm2: 214,
    radiusKm: 8.2,
    region: 'SYNTHETIC TRAINING GRID',
    terrain: 'TERRAIN: simulated arid shelf',
    history: 'HIST DENSITY: placeholder only',
  },
  {
    id: 'demo-beta',
    name: 'DEMO SECTOR BETA',
    short: 'DEMO BETA',
    lat: 20,
    lng: 20,
    areaKm2: 187,
    radiusKm: 7.7,
    region: 'SYNTHETIC TRAINING GRID',
    terrain: 'TERRAIN: simulated ridge system',
    history: 'HIST DENSITY: placeholder only',
  },
  {
    id: 'demo-gamma',
    name: 'DEMO SECTOR GAMMA',
    short: 'DEMO GAMMA',
    lat: 30,
    lng: -20,
    areaKm2: 243,
    radiusKm: 8.8,
    region: 'SYNTHETIC TRAINING GRID',
    terrain: 'TERRAIN: simulated plateau',
    history: 'HIST DENSITY: placeholder only',
  },
  {
    id: 'demo-delta',
    name: 'DEMO SECTOR DELTA',
    short: 'DEMO DELTA',
    lat: -10,
    lng: 30,
    areaKm2: 168,
    radiusKm: 7.3,
    region: 'SYNTHETIC TRAINING GRID',
    terrain: 'TERRAIN: simulated alluvial plain',
    history: 'HIST DENSITY: placeholder only',
  },
  {
    id: 'demo-epsilon',
    name: 'DEMO SECTOR EPSILON',
    short: 'DEMO EPSILON',
    lat: -20,
    lng: -30,
    areaKm2: 226,
    radiusKm: 8.5,
    region: 'SYNTHETIC TRAINING GRID',
    terrain: 'TERRAIN: simulated highland corridor',
    history: 'HIST DENSITY: placeholder only',
  },
];

/** Default AOI used when /scan is entered without a console selection. */
export const DEFAULT_AOI = CONSOLE_AOIS[0];

/** Map a console AOI into the zustand mission-store shape. */
export function toStoreAOI(a: ConsoleAOI): AOI {
  return {
    id: a.id,
    name: a.name,
    center: [a.lat, a.lng],
    radiusKm: a.radiusKm,
    region: a.region,
  };
}
