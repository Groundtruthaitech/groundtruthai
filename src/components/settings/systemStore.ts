/**
 * systemStore.ts — Settings / System Control state (settings.md).
 * zustand + localStorage persistence. applySystemConfig() re-tints the live
 * organism in place: CSS custom-property overrides on :root, a managed
 * <style id="gt-system-overrides"> tag for cursor/ribbon/motion overrides,
 * and time-dilation via the Web Animations API for CINEMATIC mode.
 * Scoped to System Control — shared shell files are never touched.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeIntensity = 'VOID' | 'ABYSS';
export type MotionIntensity = 'FULL' | 'REDUCED' | 'CINEMATIC';
export type CursorStyle = 'RETICLE' | 'MINIMAL' | 'NATIVE';
export type AccentGrade = 'CYAN/TEAL' | 'TEAL/GOLD' | 'MONO PLATINUM';
export type Sensitivity = 'CONSERVATIVE' | 'BALANCED' | 'AGGRESSIVE';
export type ParticleDensity = 'LOW' | 'MEDIUM' | 'HIGH';
export type AuditVerbosity = 'STANDARD' | 'FORENSIC' | 'MINIMAL';
export type PowerMode = 'AUTO' | 'LOW' | 'HIGH';

export interface SystemConfig {
  /* INTERFACE */
  themeIntensity: ThemeIntensity;
  /** Neural background density 0–100 (65 ≈ 90 nodes). */
  neuralDensity: number;
  motionIntensity: MotionIntensity;
  cursorStyle: CursorStyle;
  ribbonVisible: boolean;
  /* NEURAL CORE */
  sensitivity: Sensitivity;
  /** Uncertainty threshold in meters, ±0.5 – ±5.0. */
  uncertaintyM: number;
  /** Parallel inference streams 2–8. */
  parallelStreams: number;
  autoPromote: boolean;
  /* VISUALIZATION */
  /** Vertical terrain exaggeration ×1.0–×3.0. */
  terrainExaggeration: number;
  scanBeamIntensity: number;
  particleDensity: ParticleDensity;
  accentGrade: AccentGrade;
  bloom: boolean;
  powerMode: PowerMode;
  /* DATA & SECURITY */
  sessionKey: string;
  offlineCache: boolean;
  /** GB currently cached (of 8). */
  cacheGb: number;
  verbosity: AuditVerbosity;
  telemetry: boolean;
}

export const DEFAULT_SYSTEM: SystemConfig = {
  themeIntensity: 'VOID',
  neuralDensity: 65,
  motionIntensity: 'FULL',
  cursorStyle: 'RETICLE',
  ribbonVisible: true,
  sensitivity: 'BALANCED',
  uncertaintyM: 2.5,
  parallelStreams: 5,
  autoPromote: true,
  terrainExaggeration: 1.5,
  scanBeamIntensity: 70,
  particleDensity: 'MEDIUM',
  accentGrade: 'CYAN/TEAL',
  bloom: true,
  powerMode: 'AUTO',
  sessionKey: 'DEMO-NOT-A-KEY',
  offlineCache: true,
  cacheGb: 2.1,
  verbosity: 'STANDARD',
  telemetry: false,
};

interface SystemStore extends SystemConfig {
  patch: (p: Partial<SystemConfig>) => void;
  toast: { id: number; msg: string } | null;
  notify: (msg: string) => void;
  clearToast: () => void;
}

export const useSystem = create<SystemStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SYSTEM,
      patch: (p) => set(p),
      toast: null,
      notify: (msg) => set({ toast: { id: Date.now() + Math.random(), msg } }),
      clearToast: () => set({ toast: null }),
    }),
    {
      name: 'gt-system-ops',
      partialize: (s): SystemConfig => {
        const { patch, notify, clearToast, toast, ...cfg } = s;
        void patch;
        void notify;
        void clearToast;
        void toast;
        return cfg;
      },
    },
  ),
);

/* ── Live applier ─────────────────────────────────────────────────────── */

const STYLE_ID = 'gt-system-overrides';
let cineTimer: number | null = null;

function setOrClear(el: HTMLElement, prop: string, value?: string) {
  if (value) el.style.setProperty(prop, value);
  else el.style.removeProperty(prop);
}

/**
 * Applies a SystemConfig to the live document. Idempotent and cheap —
 * safe to call on every store change. Only runs in the browser.
 */
export function applySystemConfig(cfg: SystemConfig) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  /* Accent grade + theme base — 400ms crossfade via registered @property */
  const ACCENTS: Record<AccentGrade, { cyan?: string; teal?: string; gold?: string }> = {
    'CYAN/TEAL': {},
    'TEAL/GOLD': { cyan: '#17D4C0', teal: '#D9B45B' },
    'MONO PLATINUM': { cyan: '#E6EEF7', teal: '#9FB2C8', gold: '#D6DEE9' },
  };
  const a = ACCENTS[cfg.accentGrade];
  setOrClear(root, '--gt-cyan', a.cyan);
  setOrClear(root, '--gt-teal', a.teal);
  setOrClear(root, '--gt-gold', a.gold);
  setOrClear(root, '--gt-void', cfg.themeIntensity === 'ABYSS' ? '#060D18' : undefined);

  const rules: string[] = [
    `@property --gt-cyan { syntax: '<color>'; inherits: true; initial-value: #37e6ff; }`,
    `@property --gt-teal { syntax: '<color>'; inherits: true; initial-value: #17d4c0; }`,
    `@property --gt-gold { syntax: '<color>'; inherits: true; initial-value: #d9b45b; }`,
    `@property --gt-void { syntax: '<color>'; inherits: true; initial-value: #020408; }`,
    `:root { transition: --gt-cyan 400ms ease, --gt-teal 400ms ease, --gt-gold 400ms ease, --gt-void 400ms ease; }`,
  ];

  /* Diagnostics ribbon visibility (targets the shared fixed bottom strip) */
  if (!cfg.ribbonVisible) {
    rules.push('.fixed.inset-x-0.bottom-0.z-40 { display: none !important; }');
  }

  /* Cursor style — ring/ripple are the shared fixed z-[9997..9999] layers */
  if (cfg.cursorStyle === 'NATIVE') {
    rules.push(
      '@media (pointer: fine) { body, a, button, [role="button"], input, textarea, select, label { cursor: auto !important; } }',
      '.z-\\[9997\\], .z-\\[9998\\], .z-\\[9999\\] { display: none !important; }',
    );
  } else if (cfg.cursorStyle === 'MINIMAL') {
    rules.push('.z-\\[9997\\], .z-\\[9998\\] { display: none !important; }');
  }

  /* Motion intensity — REDUCED mirrors prefers-reduced-motion (settings.md §1) */
  if (cfg.motionIntensity === 'REDUCED') {
    rules.push(
      '*, *::before, *::after { animation-duration: 0.2s !important; animation-iteration-count: 1 !important; transition-duration: 0.2s !important; }',
    );
  }

  let tag = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!tag) {
    tag = document.createElement('style');
    tag.id = STYLE_ID;
    document.head.appendChild(tag);
  }
  tag.textContent = rules.join('\n');

  /* CINEMATIC — durations ×1.3 → global playbackRate 1/1.3 on all animations */
  if (cfg.motionIntensity === 'CINEMATIC') {
    if (cineTimer === null) {
      const slow = () => {
        document.getAnimations().forEach((an) => {
          an.playbackRate = 1 / 1.3;
        });
      };
      slow();
      cineTimer = window.setInterval(slow, 900);
    }
  } else if (cineTimer !== null) {
    window.clearInterval(cineTimer);
    cineTimer = null;
    document.getAnimations().forEach((an) => {
      an.playbackRate = 1;
    });
  }
}

/** Fires the gold ripple across the neural canvas (accent-grade change). */
export function fireNeuralPulse(rgb = '217,180,91') {
  window.dispatchEvent(
    new CustomEvent('gt-neural-pulse', { detail: { color: rgb } }),
  );
}

const KEY_CHARS = '0123456789ABCDEF';
function randomSegment(len: number) {
  let s = '';
  for (let i = 0; i < len; i++) s += KEY_CHARS[Math.floor(Math.random() * KEY_CHARS.length)];
  return s;
}
/** Generates a session key of the form SK-XXXX-XXXX-XX. */
export function generateSessionKey() {
  return `SK-${randomSegment(4)}-${randomSegment(4)}-X${randomSegment(1)}`;
}
