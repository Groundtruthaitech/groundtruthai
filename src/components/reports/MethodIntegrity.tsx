/**
 * MethodIntegrity — two-column method + integrity note (reports.md §5).
 * Left: fusion approach + uncertainty treatment. Right: integrity mini-panel
 * (model, drift, certificates, chain-of-custody, audit ledger link); rows
 * check-flip in dim → teal, stagger 120ms.
 */
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import type { RefObject } from 'react';
import { Check } from 'lucide-react';

const ROWS = [
  { label: 'MODEL', value: 'GT-NEXUS v4.2.1' },
  { label: 'CALIBRATION DRIFT', value: '0.003' },
  { label: 'SOURCE CERTIFICATES', value: '5/5 VALID' },
  { label: 'CHAIN-OF-CUSTODY', value: 'UNBROKEN SINCE GENESIS' },
];

export default function MethodIntegrity({ scrollRef }: { scrollRef: RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { root: scrollRef, amount: 0.25, once: true });

  return (
    <section ref={ref} className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-5">
      {/* method */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="md:col-span-3"
      >
        <div className="mb-4 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          {'// METHOD'}
        </div>
        <div className="flex flex-col gap-4">
          <p className="max-w-[68ch] text-[15px] leading-[1.65] text-gt-mist">
            GT-NEXUS fuses optical, synthetic aperture radar, thermal infrared and elevation stacks
            through a cross-calibrated inference engine. Every subsurface candidate is scored against
            14 spectral layers at 3 m native resolution, then ranked by multi-signal agreement.
          </p>
          <p className="max-w-[68ch] text-[15px] leading-[1.65] text-gt-mist">
            Uncertainty is reported as vertical RMSE per candidate; no candidate is presented
            without a confidence interval.
          </p>
        </div>
      </motion.div>

      {/* integrity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="md:col-span-2"
      >
        <div className="mb-4 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          {'// INTEGRITY'}
        </div>
        <div className="border border-gt-line bg-gt-graphite/85 px-4 py-3">
          {ROWS.map((r, i) => (
            <div key={r.label} className="flex items-center gap-2.5 border-b border-gt-line/60 py-2.5 last:border-b-0">
              <motion.span
                initial={{ rotateX: 90, backgroundColor: 'rgba(69,86,108,0.2)', borderColor: 'var(--gt-dim)' }}
                animate={
                  inView
                    ? { rotateX: 0, backgroundColor: 'rgba(23,212,192,0.15)', borderColor: 'var(--gt-teal)' }
                    : undefined
                }
                transition={{ duration: 0.4, delay: 0.2 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border"
              >
                <Check size={9} className="text-gt-teal" strokeWidth={3} />
              </motion.span>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-gt-dim">{r.label}</span>
              <span className="ml-auto font-mono text-[10px] tracking-[0.1em] text-gt-platinum">{r.value}</span>
            </div>
          ))}
          <Link
            to="/integrity"
            className="mt-1 flex items-center justify-end pt-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-gt-mist transition-colors duration-micro hover:text-gt-cyan"
          >
            OPEN AUDIT LEDGER →
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
