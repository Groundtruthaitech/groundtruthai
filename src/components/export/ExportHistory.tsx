/**
 * ExportHistory — export.md §4: 120px bottom strip. Horizontal scroll row of
 * prior bundle cards (260×72): designation, size + date, SEALED ◈ with mini
 * seal glyph; hover actions RE-DOWNLOAD ⭳ / VERIFY (cyan sweep 800ms →
 * INTACT ✓). Strip slides up (500ms, delay 300ms); a freshly assembled
 * bundle prepends with a gold flash while the others shift (FLIP).
 */
import { useState } from 'react';
import { motion } from 'framer-motion';
import IntegritySeal from '@/components/IntegritySeal';
import type { BundleRecord } from '@/components/export/exportData';
import { cn } from '@/lib/utils';

type VerifyState = 'idle' | 'verifying' | 'intact';

function HistoryCard({ rec, fresh }: { rec: BundleRecord; fresh: boolean }) {
  const [verify, setVerify] = useState<VerifyState>('idle');

  const runVerify = () => {
    if (verify !== 'idle') return;
    setVerify('verifying');
    window.setTimeout(() => {
      setVerify('intact');
      window.setTimeout(() => setVerify('idle'), 2000);
    }, 820);
  };

  return (
    <motion.div
      layout
      initial={fresh ? { opacity: 0, scale: 0.94 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], layout: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }}
      className={cn(
        'group relative h-[72px] w-[260px] shrink-0 overflow-hidden rounded-panel border px-3 py-2 transition-[border-color,box-shadow] duration-200',
        rec.current
          ? 'border-gt-gold/50 bg-gt-graphite shadow-gold-glow'
          : 'border-gt-line bg-gt-graphite/70 hover:border-gt-line-glow hover:shadow-holo-glow',
        fresh && 'shadow-gold-glow',
      )}
      style={fresh ? { animation: 'gtHistFlash 1.6s ease-out' } : undefined}
    >
      {/* verify sweep: 1px cyan line scans left→right */}
      {verify === 'verifying' && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-px bg-gt-cyan shadow-cyan-glow"
          style={{ animation: 'gtVerifySweep 800ms cubic-bezier(0.16,1,0.3,1) both' }}
        />
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium tracking-wider text-gt-platinum">{rec.designation}</span>
        <span className="flex items-center gap-1.5">
          <IntegritySeal size={14} state="verified" />
          <span
            className={cn(
              'font-mono text-[9px] font-medium uppercase tracking-label',
              verify === 'intact' ? 'text-gt-teal' : 'text-gt-gold',
            )}
          >
            {verify === 'intact' ? 'INTACT ✓' : verify === 'verifying' ? 'VERIFYING…' : 'SEALED ◈'}
          </span>
        </span>
      </div>
      <div className="mt-0.5 font-mono text-[9.5px] tabular-nums text-gt-dim">
        {rec.size} · {rec.date}
      </div>

      {/* hover actions */}
      <div className="absolute inset-x-0 bottom-0 flex translate-y-1 items-center gap-2 bg-gt-abyss/90 px-3 py-1.5 opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
        <button
          type="button"
          className="font-mono text-[9px] font-medium uppercase tracking-label text-gt-mist transition-colors duration-micro hover:text-gt-cyan"
        >
          RE-DOWNLOAD ⭳
        </button>
        <span className="text-gt-dim">·</span>
        <button
          type="button"
          onClick={runVerify}
          className="font-mono text-[9px] font-medium uppercase tracking-label text-gt-mist transition-colors duration-micro hover:text-gt-gold"
        >
          VERIFY
        </button>
      </div>
    </motion.div>
  );
}

export default function ExportHistory({ records, freshId }: { records: BundleRecord[]; freshId: string | null }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
      aria-label="export history"
    >
      <style>{`
        @keyframes gtVerifySweep { from { transform: translateX(0); opacity: 1 } to { transform: translateX(259px); opacity: 1 } }
        @keyframes gtHistFlash { 0% { box-shadow: 0 0 0 rgba(217,180,91,0) } 25% { box-shadow: 0 0 32px rgba(217,180,91,0.5) } 100% { box-shadow: 0 0 24px rgba(217,180,91,0.28) } }
      `}</style>
      <div className="mb-2.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
        {'// EXPORT HISTORY'}
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {records.map((rec) => (
          <HistoryCard key={rec.id} rec={rec} fresh={rec.id === freshId} />
        ))}
      </div>
    </motion.section>
  );
}
