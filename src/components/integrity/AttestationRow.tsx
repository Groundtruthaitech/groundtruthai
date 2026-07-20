/**
 * AttestationRow — integrity.md §3: 3 attestation chips (200px each) below the
 * seal. Gold node icon + label + dim sub-line, 2px gold accent bar that
 * extends full height on hover. Chips emerge staggered 120ms; every 6s one
 * chip (rotating) emits a soft gold glow pulse.
 */
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const CHIPS = [
  { label: 'DATA SOURCES 5/5 VALID', sub: 'MAXAR · SAR-2 · TIRS · DEM·EU · ARCHIVE' },
  { label: 'SENSOR CALIBRATION CURRENT', sub: 'LAST FIELD ANCHOR 2025-06-12' },
  { label: 'CHAIN OF CUSTODY UNBROKEN', sub: 'SINCE GENESIS BLOCK 0x0000' },
];

export default function AttestationRow() {
  const [glowing, setGlowing] = useState(0);

  /* every 6s one chip (rotating) emits a soft gold glow pulse */
  useEffect(() => {
    const id = window.setInterval(() => setGlowing((g) => (g + 1) % CHIPS.length), 6000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex flex-wrap items-stretch justify-center gap-4">
      {CHIPS.map((chip, i) => (
        <motion.div
          key={chip.label}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.9 + i * 0.12 }}
          className={cn(
            'group relative w-[200px] overflow-hidden rounded-panel border border-gt-line bg-gt-graphite/70 py-3 pl-4 pr-3 transition-[border-color,box-shadow] duration-200 hover:border-gt-gold/40',
            glowing === i && 'shadow-gold-glow border-gt-gold/40',
          )}
          style={glowing === i ? { transitionDuration: '600ms' } : undefined}
        >
          {/* 2px gold accent bar — extends full height on hover */}
          <span
            aria-hidden
            className="absolute left-0 top-[22%] h-[56%] w-[2px] bg-gt-gold transition-all duration-200 group-hover:top-0 group-hover:h-full"
          />
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inset-0 animate-ping rounded-full bg-gt-gold/50 [animation-duration:2.8s]" />
              <span className="relative h-2 w-2 rounded-full bg-gt-gold" />
            </span>
            <span className="font-mono text-[9.5px] font-medium uppercase leading-snug tracking-label text-gt-platinum/90">
              {chip.label}
            </span>
          </div>
          <div className="mt-2 font-mono text-[9px] uppercase leading-relaxed tracking-wider text-gt-dim transition-colors duration-200 group-hover:text-gt-mist">
            {chip.sub}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
