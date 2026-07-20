/**
 * DetectionModes — console right panel (console.md §4).
 * Notched holo panel `// DETECTION MODE`: 5 single-select engine profiles.
 * Hover lifts the row and asks the page to fire a connector dash across the
 * stage to the globe (onHoverRow); the globe scan ring tints per mode
 * (EVIDENCE → gold). Selection: 2px cyan left bar, platinum name, cyan
 * radio node. Default: SUBSURFACE ANOMALY REVIEW.
 *
 * The zustand store's DetectionMode is a 4-value engine profile; the 5
 * console modes map onto it (store is consumed as-is).
 */
import { motion } from 'framer-motion';
import HoloPanel from '@/components/HoloPanel';
import { cn } from '@/lib/utils';
import type { DetectionMode } from '@/store/mission';

export interface ConsoleMode {
  id: string;
  name: string;
  desc: string;
  tag: string;
  /** Short label for the launch-bar summary. */
  short: string;
  /** Globe scan-ring tint while hovered/selected. */
  tint: string;
  /** Mapped zustand engine profile. */
  storeMode: DetectionMode;
}

export const DETECTION_MODES: ConsoleMode[] = [
  {
    id: 'tunnel',
    name: 'TUNNEL DETECTION',
    desc: 'Cross-border corridors & clandestine boring. SAR-priority fusion.',
    tag: 'DEFENSE',
    short: 'TUNNEL',
    tint: '#37E6FF',
    storeMode: 'DEEP',
  },
  {
    id: 'archaeo',
    name: 'ARCHAEOLOGICAL SURVEY',
    desc: 'Tombs, structures, settlement stratigraphy.',
    tag: 'SCIENCE',
    short: 'ARCHAEO SURVEY',
    tint: '#17D4C0',
    storeMode: 'SPECTRAL',
  },
  {
    id: 'anomaly',
    name: 'SUBSURFACE ANOMALY REVIEW',
    desc: 'Open-spectrum void & cavity search.',
    tag: 'GENERAL',
    short: 'ANOMALY REVIEW',
    tint: '#37E6FF',
    storeMode: 'STANDARD',
  },
  {
    id: 'terrain',
    name: 'TERRAIN INTELLIGENCE',
    desc: 'Geomorphology, stability, hydrological memory.',
    tag: 'TERRAIN',
    short: 'TERRAIN INTEL',
    tint: '#17D4C0',
    storeMode: 'RAPID',
  },
  {
    id: 'evidence',
    name: 'OPERATIONAL EVIDENCE REVIEW',
    desc: 'Re-analysis of prior missions for audit & court-grade output.',
    tag: 'EVIDENCE',
    short: 'EVIDENCE REVIEW',
    tint: '#D9B45B',
    storeMode: 'STANDARD',
  },
];

export const DEFAULT_MODE = DETECTION_MODES[2];

interface DetectionModesProps {
  mode: ConsoleMode;
  onSelect: (m: ConsoleMode) => void;
  /** Row hover for the stage connector dash (null on leave). */
  onHoverRow: (m: ConsoleMode | null, rowEl: HTMLButtonElement | null) => void;
}

export default function DetectionModes({ mode, onSelect, onHoverRow }: DetectionModesProps) {
  return (
    <HoloPanel
      title="DETECTION MODE"
      notched
      shimmer
      delay={220}
      className="flex h-full flex-col"
      bodyClassName="flex flex-1 flex-col gap-1.5 overflow-y-auto"
    >
      {DETECTION_MODES.map((m, i) => {
        const active = m.id === mode.id;
        return (
          <motion.button
            key={m.id}
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.22 + i * 0.07 }}
            onClick={() => onSelect(m)}
            onMouseEnter={(e) => onHoverRow(m, e.currentTarget)}
            onMouseLeave={() => onHoverRow(null, null)}
            onFocus={(e) => onHoverRow(m, e.currentTarget)}
            onBlur={() => onHoverRow(null, null)}
            className={cn(
              'group relative flex items-start gap-3 rounded-chip border border-transparent px-3 py-2.5 text-left transition-colors duration-micro',
              'hover:bg-gt-slate/60',
              active && 'bg-gt-slate/40',
            )}
            aria-pressed={active}
          >
            {/* 2px cyan left bar on selection */}
            <span
              className={cn(
                'absolute left-0 top-2 bottom-2 w-[2px] rounded-full transition-all duration-300',
                active ? 'bg-gt-cyan opacity-100' : 'bg-transparent opacity-0',
              )}
              style={active ? { boxShadow: '0 0 8px rgba(55,230,255,0.5)' } : undefined}
            />
            {/* radio node */}
            <span
              className={cn(
                'mt-1 flex h-3 w-3 shrink-0 items-center justify-center rounded-full border transition-all duration-micro',
                active ? 'border-gt-cyan' : 'border-gt-dim group-hover:border-gt-cyan/60',
              )}
            >
              {active && <span className="h-1.5 w-1.5 rounded-full bg-gt-cyan shadow-cyan-glow" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    'text-[15px] font-semibold leading-tight transition-colors duration-micro',
                    active ? 'text-gt-platinum' : 'text-gt-mist group-hover:text-gt-platinum',
                  )}
                >
                  {m.name}
                </span>
                <span
                  className={cn(
                    'mt-0.5 shrink-0 rounded-chip border px-1.5 py-0.5 font-mono text-[9px] font-medium tracking-label',
                    m.tag === 'EVIDENCE'
                      ? 'border-gt-gold/60 text-gt-gold'
                      : 'border-gt-line text-gt-dim group-hover:text-gt-mist',
                  )}
                >
                  {m.tag}
                </span>
              </span>
              <span className="mt-1 block text-[12.5px] leading-snug text-gt-mist/80">{m.desc}</span>
            </span>
          </motion.button>
        );
      })}
    </HoloPanel>
  );
}
