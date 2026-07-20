/**
 * ReportHeader — report banner + overlapping dossier panel (reports.md §1).
 * Banner reveals with slow scale 1.06→1 + clip inset (1200ms) and slight
 * scroll parallax (−20px). Panel rises 24px (700ms, delay 200ms). Seal
 * cascade-fills cyan→gold into verified rotation; hash decode-scrambles in
 * and is click-to-copy. On compile SEAL the seal re-stamps (scale 1.4→1
 * impact + gold ring ripple).
 */
import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import type { RefObject } from 'react';
import IntegritySeal from '@/components/IntegritySeal';
import Scramble from '@/components/anomalies/Scramble';
import type { Classification } from '@/components/reports/compile';
import { CLASSIFICATIONS } from '@/components/reports/compile';

interface ReportHeaderProps {
  scrollRef: RefObject<HTMLDivElement | null>;
  classification: Classification;
  /** Increments when the compile sequence reaches SEAL. */
  stampSignal: number;
}

const HASH = '0x8F3A…C21D';

export default function ReportHeader({ scrollRef, classification, stampSignal }: ReportHeaderProps) {
  const bannerRef = useRef<HTMLDivElement>(null);
  const [sealState, setSealState] = useState<'verifying' | 'verified'>('verifying');
  const [copied, setCopied] = useState(false);

  // entry cascade: cyan fill → verified gold rotation
  useEffect(() => {
    const t = window.setTimeout(() => setSealState('verified'), 1500);
    return () => window.clearTimeout(t);
  }, []);

  // slight parallax on the banner (−20px as it scrolls away)
  const { scrollYProgress } = useScroll({
    container: scrollRef,
    target: bannerRef,
    offset: ['start start', 'end start'],
  });
  const bannerY = useTransform(scrollYProgress, [0, 1], [0, -20]);

  const classHex = CLASSIFICATIONS.find((c) => c.key === classification)?.hex ?? '#37E6FF';

  const copyHash = async () => {
    try {
      await navigator.clipboard.writeText(HASH);
    } catch {
      /* clipboard unavailable — still confirm visually */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <header className="relative">
      {/* banner */}
      <motion.div
        ref={bannerRef}
        initial={{ clipPath: 'inset(6% 4% 6% 4%)', opacity: 0.6 }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative aspect-video overflow-hidden rounded-panel border border-gt-line"
      >
        <motion.img
          src="/report-cover.jpg"
          alt="Synthetic demo subsurface render"
          className="h-full w-full object-cover"
          style={{ y: bannerY, scale: 1.08 }}
          initial={{ scale: 1.14 }}
          animate={{ scale: 1.08 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(2,4,8,0.05), rgba(2,4,8,0.35) 85%)' }}
        />
      </motion.div>

      {/* overlapping notched panel */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="clip-notch relative z-10 mx-4 -mt-12 border border-gt-line bg-gt-graphite/90 px-5 py-5 backdrop-blur-md sm:mx-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
              {'// EVIDENCE DOSSIER — CLASS: '}
              <span style={{ color: classHex }}>{classification}</span>
            </div>
            <h1 className="mt-2 text-[clamp(1.25rem,2.6vw,2rem)] font-semibold leading-tight tracking-[-0.01em] text-gt-platinum">
              Simulated Anomaly Assessment — Demo Sector Alpha
            </h1>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.14em] text-gt-dim">
              <span>MISSION <span className="text-gt-gold">GT-OP-7741</span></span>
              <span>SYNTHETIC AOI 10.00°N 10.00°E · 214 KM²</span>
              <span>SCAN 2025-07-18 04:12–04:53 UTC</span>
              <span>MODEL GT-NEXUS v4.2.1</span>
            </div>
          </div>

          {/* seal cluster */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <IntegritySeal size={64} state={sealState} hashFragment={HASH} />
              {/* compile stamp impact + gold ripple */}
              {stampSignal > 0 && (
                <motion.span
                  key={stampSignal}
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-full border border-gt-gold"
                  initial={{ scale: 1.4, opacity: 0.9 }}
                  animate={{ scale: 1.9, opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                />
              )}
              {stampSignal > 0 && (
                <motion.span
                  key={`s-${stampSignal}`}
                  aria-hidden
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  initial={{ scale: 1.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4, ease: [0.34, 1.4, 0.44, 1] }}
                >
                  <IntegritySeal size={64} state="verified" hashFragment={HASH} />
                </motion.span>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-gold">
                SEALED ◈
              </span>
              <button
                type="button"
                onClick={copyHash}
                className="text-left font-mono text-[11px] tracking-[0.1em] text-gt-gold/90 transition-colors duration-micro hover:text-gt-gold"
                aria-label="copy seal hash"
              >
                <Scramble text={HASH} duration={600} />
              </button>
              <span
                className={`font-mono text-[9px] uppercase tracking-[0.16em] transition-opacity duration-micro ${copied ? 'text-gt-cyan opacity-100' : 'opacity-0'}`}
              >
                HASH COPIED
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </header>
  );
}
