/**
 * BundleComposer — export.md §1: artifact checklist (7 rows, node checkboxes
 * with icon, name, description, size). Footer estimate scramble-updates
 * (250ms) on toggle; toggling RAW ON flashes the estimate alert-tint once.
 * Rows emerge staggered 60ms.
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Database, FileText, Layers, Link2, ScrollText, Shapes } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import HoloPanel from '@/components/HoloPanel';
import { ARTIFACTS, formatSize } from '@/components/export/exportData';
import { cn } from '@/lib/utils';

const ROW_ICONS: Record<string, LucideIcon> = {
  polygons: Shapes,
  rasters: Layers,
  terrain3d: Box,
  dossier: FileText,
  ledger: Link2,
  raw: Database,
  transcript: ScrollText,
};

/* estimate digits scramble for 250ms then settle */
function useScrambled(target: string) {
  const [text, setText] = useState(target);
  const timer = useRef(0);
  useEffect(() => {
    if (target === text) return;
    const start = performance.now();
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      const t = (performance.now() - start) / 250;
      if (t >= 1) {
        window.clearInterval(timer.current);
        setText(target);
        return;
      }
      setText(
        target
          .split('')
          .map((c) => (/[0-9]/.test(c) && Math.random() > t ? String(Math.floor(Math.random() * 10)) : c))
          .join(''),
      );
    }, 30);
    return () => window.clearInterval(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return text;
}

interface BundleComposerProps {
  selected: Record<string, boolean>;
  onToggle: (id: string) => void;
  className?: string;
}

export default function BundleComposer({ selected, onToggle, className }: BundleComposerProps) {
  const estimateMb = ARTIFACTS.reduce((sum, a) => (selected[a.id] ? sum + a.sizeMb : sum), 0);
  const count = ARTIFACTS.filter((a) => selected[a.id]).length;
  const scrambled = useScrambled(formatSize(estimateMb));

  /* RAW toggle ON → estimate flashes alert-tint once, then settles gold */
  const [alertFlash, setAlertFlash] = useState(false);
  const flashTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const handleToggle = (id: string) => {
    if (id === 'raw' && !selected.raw) {
      setAlertFlash(true);
      window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setAlertFlash(false), 700);
    }
    onToggle(id);
  };

  return (
    <HoloPanel
      title="BUNDLE COMPOSER — GT-OP-7741"
      metric={<span className="font-mono text-[10px] uppercase tracking-label text-gt-dim">7 ARTIFACTS STAGED</span>}
      shimmer
      className={className}
      bodyClassName="px-0 py-2"
    >
      <div>
        {ARTIFACTS.map((a, i) => {
          const on = !!selected[a.id];
          const Icon = ROW_ICONS[a.id];
          return (
            <motion.button
              key={a.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => handleToggle(a.id)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.1 + i * 0.06 }}
              className={cn(
                'group flex w-full items-center gap-3.5 border-b border-gt-line/60 px-5 py-3 text-left transition-colors duration-micro last:border-b-0',
                on ? 'hover:bg-gt-slate/60' : 'opacity-55 hover:bg-gt-slate/40 hover:opacity-80',
              )}
            >
              {/* node checkbox */}
              <span
                aria-hidden
                className={cn(
                  'relative flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all duration-200 ease-snap-soft',
                  on ? 'border-gt-cyan shadow-cyan-glow' : 'border-gt-dim group-hover:border-gt-mist',
                )}
              >
                <span
                  className={cn(
                    'h-[8px] w-[8px] rounded-full transition-all duration-200 ease-snap-soft',
                    on ? 'scale-100 bg-gt-cyan' : 'scale-50 bg-transparent',
                  )}
                />
              </span>
              {/* icon node / dossier thumb */}
              {a.id === 'dossier' ? (
                <img
                  src="/report-cover.jpg"
                  alt=""
                  className="h-10 w-16 shrink-0 rounded-chip border border-gt-line object-cover"
                />
              ) : (
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-chip border transition-colors duration-micro',
                    on ? 'border-gt-line bg-gt-graphite text-gt-teal' : 'border-gt-line/60 bg-gt-graphite/60 text-gt-dim',
                  )}
                >
                  <Icon size={16} strokeWidth={1.5} />
                </span>
              )}
              {/* name + desc */}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className={cn('font-mono text-[11px] font-medium uppercase tracking-label', on ? 'text-gt-platinum' : 'text-gt-mist')}>
                    {a.name}
                  </span>
                  {a.large && (
                    <span className="rounded-chip border border-gt-alert/40 px-1.5 py-px font-mono text-[8px] uppercase tracking-label text-gt-alert/90">
                      LARGE
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block truncate font-mono text-[9.5px] text-gt-dim">{a.desc}</span>
              </span>
              {/* size */}
              <span className={cn('shrink-0 font-mono text-[11px] tabular-nums', on ? 'text-gt-mist' : 'text-gt-dim')}>
                {formatSize(a.sizeMb)}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* footer estimate */}
      <div className="flex items-center justify-between px-5 pt-4">
        <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          {'// BUNDLE ESTIMATE'}
        </span>
        <span className="flex items-baseline gap-3">
          <span className="font-mono text-[10px] uppercase tracking-label text-gt-dim">
            {count} OF 7 ARTIFACTS
          </span>
          <span
            className={cn(
              'font-mono text-[13px] font-medium tabular-nums transition-colors duration-300',
              alertFlash ? 'text-gt-alert' : 'text-gt-gold',
            )}
          >
            {scrambled}
          </span>
        </span>
      </div>
    </HoloPanel>
  );
}
