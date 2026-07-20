/**
 * compile.ts — report composer state model (reports.md §6).
 * Page sizes / megabytes per dossier section drive the live estimate.
 */
export type CompileState = 'idle' | 'compiling' | 'done';

export const COMPILE_PHASES = ['LAYOUT', 'SIGN', 'SEAL', 'DONE'] as const;

export interface SectionDef {
  key: string;
  label: string;
  pages: number;
  mb: number;
  defaultOn: boolean;
  note?: string;
}

export const SECTIONS: SectionDef[] = [
  { key: 'summary', label: 'EXECUTIVE SUMMARY', pages: 2, mb: 2, defaultOn: true },
  { key: 'evidence', label: 'EVIDENCE GRID', pages: 6, mb: 20, defaultOn: true },
  { key: 'spectral', label: 'SPECTRAL SIGNATURES', pages: 4, mb: 10, defaultOn: true },
  { key: 'method', label: 'METHOD & UNCERTAINTY', pages: 2, mb: 2, defaultOn: true },
  { key: 'audit', label: 'AUDIT LEDGER EXCERPT', pages: 2, mb: 4, defaultOn: true },
  { key: 'transcript', label: 'RAW TRANSCRIPT APPENDIX', pages: 14, mb: 34, defaultOn: false, note: '+14 PAGES' },
];

export const BASE_PAGES = 2;
export const BASE_MB = 8;

export type FormatKey = 'pdf' | 'gis' | 'full';
export const FORMATS: { key: FormatKey; label: string; pageMul: number; mbMul: number }[] = [
  { key: 'pdf', label: 'PDF DOSSIER', pageMul: 1, mbMul: 1 },
  { key: 'gis', label: 'GIS BUNDLE', pageMul: 0.6, mbMul: 1.6 },
  { key: 'full', label: 'FULL PACKAGE', pageMul: 1.5, mbMul: 2.1 },
];

export type Classification = 'SCIENTIFIC REVIEW' | 'INVESTOR BRIEF' | 'OPERATIONAL';
export const CLASSIFICATIONS: { key: Classification; hex: string }[] = [
  { key: 'SCIENTIFIC REVIEW', hex: '#37E6FF' },
  { key: 'INVESTOR BRIEF', hex: '#D9B45B' },
  { key: 'OPERATIONAL', hex: '#17D4C0' },
];

export function estimate(on: Record<string, boolean>, format: FormatKey): { pages: number; mb: number } {
  const fmt = FORMATS.find((f) => f.key === format) ?? FORMATS[0];
  let pages = BASE_PAGES;
  let mb = BASE_MB;
  for (const s of SECTIONS) {
    if (on[s.key]) {
      pages += s.pages;
      mb += s.mb;
    }
  }
  return { pages: Math.max(1, Math.round(pages * fmt.pageMul)), mb: Math.max(1, Math.round(mb * fmt.mbMul)) };
}
