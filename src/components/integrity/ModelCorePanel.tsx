/**
 * ModelCorePanel — integrity.md §1: 340px left panel. Core glyph, designation
 * block, lineage stat rows (drift value flickers ±0.0004 every 2s), 96.4%
 * calibration radial, MODEL CARD ghost link. Rows stagger 60ms.
 */
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import HoloPanel from '@/components/HoloPanel';
import CoreGlyph from '@/components/integrity/CoreGlyph';
import { GhostButton } from '@/components/settings/controls';
import { cn } from '@/lib/utils';

const STATS: { label: string; value: string; tone?: 'teal' | 'gold' }[] = [
  { label: 'PARAMETERS', value: '1.84B' },
  { label: 'TRAINING WINDOW', value: '2019–2025' },
  { label: 'GROUND-TRUTH SITES', value: '412' },
  { label: 'SPECTRAL HEADS', value: '14' },
  { label: 'CALIBRATION DRIFT', value: 'DRIFT', tone: 'teal' },
  { label: 'LAST RE-ANCHOR', value: '2025-06-30' },
];

/* 64px arc gauge — 96.4% CALIBRATED, teal→cyan, 5s breathing */
function CalibrationRadial() {
  const R = 26;
  const C = 2 * Math.PI * R;
  const frac = 0.964;
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-16 w-16 animate-node-breathe [animation-duration:5s]">
        <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
          <defs>
            <linearGradient id="gt-cal-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#17D4C0" />
              <stop offset="1" stopColor="#37E6FF" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r={R} fill="none" stroke="var(--gt-dim)" strokeOpacity="0.35" strokeWidth="3" />
          <circle
            cx="32"
            cy="32"
            r={R}
            fill="none"
            stroke="url(#gt-cal-grad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - frac)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-[12px] font-medium tabular-nums text-gt-platinum">96.4%</span>
        </div>
      </div>
      <div>
        <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          <span className="mr-1.5 text-gt-dim">▸</span>CALIBRATION
        </div>
        <div className="mt-1 font-mono text-[10px] uppercase tracking-label text-gt-teal">CALIBRATED</div>
        <div className="mt-0.5 font-mono text-[9px] uppercase tracking-label text-gt-dim">ARC TEAL→CYAN · 5S BREATH</div>
      </div>
    </div>
  );
}

export default function ModelCorePanel({ className }: { className?: string }) {
  /* drift flicker — alive but stable (±0.0004 every 2s) */
  const [drift, setDrift] = useState(0.003);
  useEffect(() => {
    const id = window.setInterval(() => {
      setDrift(0.003 + (Math.random() - 0.5) * 0.0008);
    }, 2000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <HoloPanel title="NEURAL CORE — LINEAGE" shimmer className={className}>
      <div className="flex flex-col gap-5">
        {/* core glyph + designation */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          className="flex items-center gap-4"
        >
          <CoreGlyph size={88} />
          <div>
            <div className="font-sans text-[20px] font-semibold tracking-wide text-gt-platinum">GT-NEXUS</div>
            <div className="mt-0.5 font-mono text-[11px] uppercase tracking-label text-gt-gold">VERSION 4.2.1</div>
            <div className="mt-0.5 font-mono text-[9.5px] uppercase tracking-label text-gt-dim">
              BUILD 7741.3 · STABLE CHANNEL
            </div>
          </div>
        </motion.div>

        {/* stat rows */}
        <div>
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.3 + i * 0.06 }}
              className="flex items-center justify-between border-t border-gt-line py-2.5 last:border-b"
            >
              <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
                {s.label}
              </span>
              <span
                className={cn(
                  'font-mono text-[13px] font-medium tabular-nums',
                  s.tone === 'teal' ? 'text-gt-teal' : s.tone === 'gold' ? 'text-gt-gold' : 'text-gt-platinum/90',
                )}
              >
                {s.value === 'DRIFT' ? `${drift.toFixed(4)} — NOMINAL` : s.value}
              </span>
            </motion.div>
          ))}
        </div>

        <CalibrationRadial />

        <div className="flex justify-start">
          <GhostButton>MODEL CARD (PDF) ⭳</GhostButton>
        </div>
      </div>
    </HoloPanel>
  );
}
