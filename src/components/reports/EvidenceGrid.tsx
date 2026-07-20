/**
 * EvidenceGrid — 2×2 grid of evidence cards for the 4 confirmed candidates
 * (reports.md §3). Cards enter as discoveries: a cyan line sweeps top→bottom
 * revealing the thumbnail (800ms), then the body staggers up (60ms). Hover
 * lifts the card, glows gold, and re-draws the spectral signature.
 */
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import type { RefObject } from 'react';
import LiquidConfidenceMeter from '@/components/LiquidConfidenceMeter';
import SpectralChart from '@/components/anomalies/SpectralChart';
import type { Candidate } from '@/components/anomalies/data';
import { EVIDENCE_CANDIDATES, tierOf, TIER_HEX, TIER_LABEL } from '@/components/anomalies/data';
import { useMission } from '@/store/mission';

function EvidenceCard({ c, index, rootRef }: { c: Candidate; index: number; rootRef: RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { root: rootRef, amount: 0.2, once: true });
  const [drawKey, setDrawKey] = useState(0);
  const navigate = useNavigate();
  const selectCandidate = useMission((s) => s.selectCandidate);
  const tier = tierOf(c);
  const hex = TIER_HEX[tier];
  const base = index * 0.15;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 18 }}
      animate={inView ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.6, delay: base, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setDrawKey((k) => k + 1)}
      className="group relative flex flex-col border border-gt-line bg-gt-graphite/85 transition-[border-color,box-shadow,transform] duration-micro hover:-translate-y-1 hover:border-gt-gold/50 hover:shadow-gold-glow"
    >
      {/* thumbnail with scan-in reveal */}
      <div className="relative aspect-[4/3] overflow-hidden border-b border-gt-line">
        <img src={c.thumb} alt={`${c.designation} evidence crop`} className="h-full w-full object-cover" />
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden>
          <polygon
            points="24,18 72,12 82,52 34,60"
            fill="rgba(217,180,91,0.07)"
            stroke="#D9B45B"
            strokeWidth="1"
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="absolute left-2 top-2 border border-gt-line bg-gt-void/80 px-1.5 py-0.5 font-mono text-[9px] font-medium tracking-[0.14em] text-gt-gold backdrop-blur-sm">
          {c.designation}
        </span>
        {/* cyan scan cover */}
        <motion.div
          aria-hidden
          className="absolute inset-0 bg-gt-abyss"
          initial={{ y: '0%' }}
          animate={inView ? { y: '101%' } : undefined}
          transition={{ duration: 0.8, delay: base + 0.1, ease: [0.65, 0, 0.35, 1] }}
        >
          <span className="absolute inset-x-0 bottom-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, var(--gt-cyan), transparent)' }} />
        </motion.div>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col gap-3 px-4 py-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.5, delay: base + 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-2"
        >
          <span className="font-mono text-[13px] font-medium tracking-[0.12em] text-gt-gold">{c.designation}</span>
          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">{c.type}</span>
          <span
            className="ml-auto rounded-chip border px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.16em]"
            style={{ borderColor: hex, color: hex }}
          >
            {TIER_LABEL[tier]}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.5, delay: base + 0.36, ease: [0.16, 1, 0.3, 1] }}
        >
          <LiquidConfidenceMeter value={inView ? c.confidence : 0} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.5, delay: base + 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-3 gap-2 border-y border-gt-line py-2"
        >
          {[
            { l: 'DEPTH', v: `−${Math.abs(c.depthM)} M` },
            { l: 'VOLUME', v: `${c.volumeM3} M³` },
            { l: 'UNCERTAINTY', v: `±${c.uncertaintyM.toFixed(1)} M` },
          ].map((m) => (
            <div key={m.l} className="flex flex-col gap-0.5">
              <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-gt-dim">{m.l}</span>
              <span className="font-mono text-[11px] tabular-nums text-gt-platinum">{m.v}</span>
            </div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.5, delay: base + 0.48, ease: [0.16, 1, 0.3, 1] }}
        >
          <SpectralChart candidate={c} drawKey={`${c.id}-${drawKey}-${inView}`} height={56} animate={inView} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.5, delay: base + 0.54, ease: [0.16, 1, 0.3, 1] }}
          className="mt-auto flex items-center justify-between pt-1"
        >
          <span className="font-mono text-[9px] tracking-[0.14em] text-gt-dim">
            SHA-256 {c.hashFrag} <span className="ml-1 text-gt-gold">VERIFIED ◈</span>
          </span>
          <button
            type="button"
            onClick={() => {
              selectCandidate(c.id);
              navigate('/anomalies');
            }}
            className="font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-gt-mist transition-colors duration-micro hover:text-gt-cyan"
          >
            FULL DOSSIER →
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function EvidenceGrid({ scrollRef }: { scrollRef: RefObject<HTMLDivElement | null> }) {
  return (
    <section className="mt-12">
      <div className="mb-4 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
        {'// EVIDENCE — RANKED CANDIDATES'}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {EVIDENCE_CANDIDATES.map((c, i) => (
          <EvidenceCard key={c.id} c={c} index={i} rootRef={scrollRef} />
        ))}
      </div>
    </section>
  );
}
