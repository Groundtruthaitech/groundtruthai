/**
 * Integrity — /integrity (integrity.md). The trust chamber: model lineage
 * (left 340px), grand 3-ring integrity seal with re-verify cascade (center),
 * attestation row, tamper-evident hash-chain audit ledger (full width below,
 * 420px right column ≥1600px), integrity explainer strip.
 */
import { motion } from 'framer-motion';
import ModelCorePanel from '@/components/integrity/ModelCorePanel';
import GrandSeal from '@/components/integrity/GrandSeal';
import AttestationRow from '@/components/integrity/AttestationRow';
import AuditLedger from '@/components/integrity/AuditLedger';
import PackageModeNotice from '@/components/PackageModeNotice';

/* §5 — single-line explainer; keywords tint gold on strip hover */
function ExplainerStrip() {
  return (
    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, delay: 0.8 }}
      className="group mx-auto mt-2 max-w-3xl cursor-default text-center font-mono text-[11px] leading-relaxed text-gt-dim"
    >
      Every artifact — imagery, inference, ranking, report — is{' '}
      <span className="transition-colors duration-200 group-hover:text-gt-gold">hashed</span> at creation and{' '}
      <span className="transition-colors duration-200 group-hover:text-gt-gold">chained</span> to its
      predecessor. Alteration{' '}
      <span className="transition-colors duration-200 group-hover:text-gt-gold">breaks</span> the chain.
      Verification is free, instant, and public within a session.
    </motion.p>
  );
}

export default function Integrity() {
  return (
    <div className="h-[calc(100dvh-44px-30px)] overflow-y-auto">
      <div className="mx-auto flex max-w-[1720px] flex-col gap-6 p-6">
        <PackageModeNotice context="The integrity seal and audit ledger" />
        <div className="flex flex-col gap-6 min-[1600px]:flex-row">
          {/* model core + seal stage share a row below 1600px */}
          <div className="flex min-w-0 flex-1 flex-col gap-6 md:flex-row min-[1600px]:contents">
            <ModelCorePanel className="w-full shrink-0 md:w-[340px]" />
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-8">
              <GrandSeal />
              <AttestationRow />
            </div>
          </div>
          <AuditLedger className="shrink-0 min-[1600px]:w-[420px]" />
        </div>
        <ExplainerStrip />
      </div>
    </div>
  );
}
