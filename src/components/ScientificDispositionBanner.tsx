import { AlertTriangle } from 'lucide-react';
import { useMission } from '@/store/mission';

export default function ScientificDispositionBanner() {
  const result = useMission((state) => state.resultPackage);
  if (result?.mission.scientificDisposition !== 'abstain_insufficient_domain_support') return null;
  return (
    <div role="alert" className="fixed left-1/2 top-[48px] z-[65] flex -translate-x-1/2 items-center gap-2 border border-gt-gold bg-gt-void/95 px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-label text-gt-gold shadow-gold-glow">
      <AlertTriangle size={14} aria-hidden />
      ABSTAIN — INSUFFICIENT DOMAIN SUPPORT
    </div>
  );
}
