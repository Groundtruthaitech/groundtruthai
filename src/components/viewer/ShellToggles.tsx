/**
 * ShellToggles — top-left overlay on the Terrain Stage (viewer.md §3).
 * `// DEPTH SHELLS` chip stack (SURFACE / −10M / −25M / −45M) plus
 * SENSOR ORBITS and STRATA LABELS toggles. Active chip: teal border +
 * 8% fill + node dot. Toggle state drives shell planes in the 3D scene.
 */
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ShellState {
  surface: boolean;
  m10: boolean;
  m25: boolean;
  m45: boolean;
}

interface ShellTogglesProps {
  shells: ShellState;
  onShells: (s: ShellState) => void;
  sensorOrbits: boolean;
  onSensorOrbits: (v: boolean) => void;
  strataLabels: boolean;
  onStrataLabels: (v: boolean) => void;
}

const SHELL_CHIPS: { key: keyof ShellState; label: string }[] = [
  { key: 'surface', label: 'SURFACE' },
  { key: 'm10', label: '−10M' },
  { key: 'm25', label: '−25M' },
  { key: 'm45', label: '−45M' },
];

export default function ShellToggles({
  shells,
  onShells,
  sensorOrbits,
  onSensorOrbits,
  strataLabels,
  onStrataLabels,
}: ShellTogglesProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
      className="holo-surface rounded-panel pointer-events-auto w-[168px] px-4 py-3.5"
    >
      <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">{'// DEPTH SHELLS'}</div>
      <div className="relative mt-2.5 h-px bg-gt-line">
        <span className="absolute left-0 top-0 h-px w-6 bg-gt-cyan/80" />
      </div>
      <div className="mt-3 flex flex-col gap-1.5">
        {SHELL_CHIPS.map((chip) => {
          const active = shells[chip.key];
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => onShells({ ...shells, [chip.key]: !active })}
              className={cn(
                'flex items-center gap-2 rounded-chip border px-2.5 py-1.5 text-left font-mono text-[10px] uppercase tracking-[0.18em] transition-colors duration-300',
                active
                  ? 'border-gt-teal/60 bg-gt-teal/[0.08] text-gt-platinum'
                  : 'border-gt-line bg-transparent text-gt-dim hover:border-gt-line-glow hover:text-gt-mist',
              )}
            >
              <span
                className={cn(
                  'block h-[5px] w-[5px] rounded-full transition-colors duration-300',
                  active ? 'bg-gt-teal shadow-teal-glow' : 'border border-gt-dim',
                )}
              />
              {chip.label}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-col gap-1.5 border-t border-gt-line pt-3">
        {(
          [
            { label: 'SENSOR ORBITS', value: sensorOrbits, set: onSensorOrbits },
            { label: 'STRATA LABELS', value: strataLabels, set: onStrataLabels },
          ] as const
        ).map((row) => (
          <button
            key={row.label}
            type="button"
            onClick={() => row.set(!row.value)}
            className="group flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim transition-colors duration-micro hover:text-gt-mist"
          >
            {row.label}
            <span
              className={cn(
                'relative h-[10px] w-[18px] rounded-full border transition-colors duration-300',
                row.value ? 'border-gt-teal/70 bg-gt-teal/15' : 'border-gt-dim bg-transparent',
              )}
            >
              <span
                className={cn(
                  'absolute top-1/2 h-[4px] w-[4px] -translate-y-1/2 rounded-full transition-all duration-300',
                  row.value ? 'left-[10px] bg-gt-teal' : 'left-[2px] bg-gt-dim',
                )}
              />
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
