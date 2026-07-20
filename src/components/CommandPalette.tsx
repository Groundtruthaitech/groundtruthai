/**
 * CommandPalette — ⌘K / Ctrl+K center-overlay command interface (design.md §7.11).
 * Notched panel, mono input `> ENTER COMMAND OR DESIGNATION`, fuzzy results
 * (modules, missions, anomalies, actions) with dim breadcrumb paths; selected
 * row gets a cyan left bar. Enter → route transition. Esc / backdrop closes.
 * Background dims to void 70% with blur. Mount once (Layout handles this).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface PaletteItem {
  label: string;
  path: string;
  breadcrumb: string;
  kind: 'MODULE' | 'MISSION' | 'ANOMALY' | 'ACTION';
}

const ITEMS: PaletteItem[] = [
  { label: 'HOME', path: '/', breadcrumb: 'SYSTEM / LANDING', kind: 'MODULE' },
  { label: 'MISSION CONSOLE', path: '/console', breadcrumb: 'SYSTEM / DESIGNATE', kind: 'MODULE' },
  { label: 'SCAN ENGINE', path: '/scan', breadcrumb: 'SYSTEM / ANALYZE', kind: 'MODULE' },
  { label: 'GEO VIEWER', path: '/viewer', breadcrumb: 'SYSTEM / REVEAL', kind: 'MODULE' },
  { label: 'LAYER REVIEW', path: '/layers', breadcrumb: 'SYSTEM / REVEAL', kind: 'MODULE' },
  { label: 'ANOMALY RANKING', path: '/anomalies', breadcrumb: 'SYSTEM / REVEAL', kind: 'MODULE' },
  { label: 'EVIDENCE REPORTS', path: '/reports', breadcrumb: 'SYSTEM / EVIDENCE', kind: 'MODULE' },
  { label: 'INTEGRITY AUDIT', path: '/integrity', breadcrumb: 'SYSTEM / TRUST', kind: 'MODULE' },
  { label: 'EXPORT CENTER', path: '/export', breadcrumb: 'SYSTEM / EVIDENCE', kind: 'MODULE' },
  { label: 'SETTINGS', path: '/settings', breadcrumb: 'SYSTEM / CONTROL', kind: 'MODULE' },
  { label: 'MISSION GT-OP-7741', path: '/console', breadcrumb: 'MISSIONS / ACTIVE', kind: 'MISSION' },
  { label: 'ANM-T3-011 · TUNNELS', path: '/anomalies', breadcrumb: 'ANOMALIES / RANK 01', kind: 'ANOMALY' },
  { label: 'ANM-C1-004 · CISTERN', path: '/anomalies', breadcrumb: 'ANOMALIES / RANK 02', kind: 'ANOMALY' },
  { label: 'INITIATE NEW MISSION', path: '/console', breadcrumb: 'ACTIONS', kind: 'ACTION' },
  { label: 'COMPILE EVIDENCE BUNDLE', path: '/export', breadcrumb: 'ACTIONS', kind: 'ACTION' },
];

function fuzzy(query: string, items: PaletteItem[]): PaletteItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items
    .map((item) => {
      const hay = `${item.label} ${item.breadcrumb}`.toLowerCase();
      let score = 0;
      let pos = 0;
      for (const ch of q) {
        const found = hay.indexOf(ch, pos);
        if (found === -1) return { item, score: -1 };
        score += found === pos ? 2 : 1;
        pos = found + 1;
      }
      if (hay.includes(q)) score += 10;
      return { item, score };
    })
    .filter((r) => r.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item);
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => fuzzy(query, ITEMS), [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuery('');
        setSelected(0);
        setOpen((wasOpen) => !wasOpen);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const go = (item: PaletteItem) => {
    setOpen(false);
    navigate(item.path);
  };

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected((s) => Math.min(results.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelected((s) => Math.max(0, s - 1)); }
    else if (e.key === 'Enter' && results[selected]) { e.preventDefault(); go(results[selected]); }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[9000] flex items-start justify-center bg-gt-void/70 pt-[16vh] backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="clip-notch holo-surface w-[min(560px,92vw)]"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={onListKey}
          >
            {/* input */}
            <div className="flex items-center gap-3 border-b border-gt-line px-5 py-4">
              <span className="font-mono text-[13px] text-gt-cyan">{'>'}</span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelected(0);
                }}
                placeholder="ENTER COMMAND OR DESIGNATION"
                className="w-full bg-transparent font-mono text-[13px] uppercase tracking-wider text-gt-platinum placeholder:text-gt-dim focus:outline-none"
              />
              <kbd className="rounded-chip border border-gt-line px-1.5 py-0.5 font-mono text-[9px] text-gt-dim">ESC</kbd>
            </div>
            {/* results */}
            <ul className="max-h-[46vh] overflow-y-auto py-2">
              {results.length === 0 && (
                <li className="px-5 py-4 font-mono text-[11px] uppercase tracking-label text-gt-dim">
                  // NO MATCHING DESIGNATION
                </li>
              )}
              {results.map((item, i) => (
                <li key={`${item.kind}-${item.label}`}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelected(i)}
                    onClick={() => go(item)}
                    className={cn(
                      'relative flex w-full items-center justify-between gap-4 px-5 py-2.5 text-left transition-colors duration-micro',
                      i === selected ? 'bg-gt-slate/70' : 'bg-transparent',
                    )}
                  >
                    {i === selected && <span className="absolute left-0 top-0 h-full w-[2px] bg-gt-cyan" />}
                    <span className="flex flex-col gap-0.5">
                      <span className={cn('font-mono text-[12px] tracking-wider', i === selected ? 'text-gt-platinum' : 'text-gt-mist')}>
                        {item.label}
                      </span>
                      <span className="font-mono text-[9px] uppercase tracking-label text-gt-dim">{item.breadcrumb}</span>
                    </span>
                    <span className={cn('font-mono text-[9px] uppercase tracking-label', item.kind === 'ANOMALY' ? 'text-gt-gold' : 'text-gt-dim')}>
                      {item.kind}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
