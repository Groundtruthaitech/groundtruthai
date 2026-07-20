/**
 * RevelationOverlay — /scan completion state (scan.md §6).
 * After the gold shockwave: a 420px notched holo card emerges center-stage
 * (scale 0.92→1, 700ms ease-out-expo, 1px gold border draw-on 900ms) with
 * the result summary and two routes: ENTER GEO VIEWER ▸ (charge button →
 * /viewer) and REVIEW ANOMALY RANKING (ghost → /anomalies).
 */
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import ChargeButton from '@/components/ChargeButton';

interface RevelationOverlayProps {
  open: boolean;
  candidateCount: number;
  meanConfidence: number;
  deepestM: number;
}

export default function RevelationOverlay({
  open,
  candidateCount,
  meanConfidence,
  deepestM,
}: RevelationOverlayProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="clip-notch holo-surface pointer-events-auto relative w-[min(420px,calc(100vw-48px))] p-8"
          >
            {/* 1px gold border draw-on (900ms) */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
              <motion.rect
                x="1"
                y="1"
                width="calc(100% - 2px)"
                height="calc(100% - 2px)"
                fill="none"
                stroke="var(--gt-gold)"
                strokeWidth="1"
                pathLength={1}
                strokeDasharray={1}
                initial={{ strokeDashoffset: 1 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.9, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                style={{ opacity: 0.75 }}
              />
            </svg>

            <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-gold">
              {'// REVELATION COMPLETE'}
            </div>
            <h1 className="mt-3 text-[32px] font-semibold leading-[1.05] tracking-[-0.01em] text-gt-platinum">
              {candidateCount} candidates surfaced.
            </h1>
            <p className="mt-3 text-[15px] leading-[1.65] text-gt-mist">
              Mean confidence {meanConfidence.toFixed(1)}% · deepest structure −{deepestM} m · uncertainty
              within tolerance
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <ChargeButton label="ENTER GEO VIEWER ▸" to="/viewer" size="lg" idleDash />
              <Link
                to="/anomalies"
                className="inline-flex h-11 items-center justify-center rounded-chip border border-gt-line font-mono text-[11px] font-medium uppercase tracking-label text-gt-mist transition-colors duration-micro hover:border-gt-line-glow hover:text-gt-cyan"
              >
                REVIEW ANOMALY RANKING
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
