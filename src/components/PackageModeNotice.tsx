import { AlertTriangle, CheckCircle2, Database } from 'lucide-react';
import { useMission } from '@/store/mission';

export default function PackageModeNotice({ context }: { context: string }) {
  const mode = useMission((state) => state.runtimeMode);
  const result = useMission((state) => state.resultPackage);
  if (mode === 'demo') {
    return (
      <div role="note" className="flex items-start gap-3 border border-gt-cyan/60 bg-gt-cyan/5 px-4 py-3 text-xs leading-5 text-gt-mist">
        <AlertTriangle className="mt-0.5 shrink-0 text-gt-cyan" size={15} />
        <span><strong className="font-mono text-gt-cyan">DEMO SIMULATION:</strong> {context} is procedural frontend content, not a GroundTruth AI result, integrity attestation, or archaeological claim.</span>
      </div>
    );
  }
  if (!result) {
    return (
      <div role="alert" className="flex items-center gap-3 border border-gt-gold/60 bg-gt-gold/5 px-4 py-3 text-xs text-gt-gold">
        <Database size={15} /> No validated result package is loaded.
      </div>
    );
  }
  return (
    <div role="status" className="flex items-center gap-3 border border-gt-teal/60 bg-gt-teal/5 px-4 py-3 text-xs text-gt-mist">
      <CheckCircle2 size={15} className="text-gt-teal" />
      <span>{result.mode.toUpperCase()} package <strong className="font-mono text-gt-platinum">{result.mission.id}</strong> · integrity {result.integrity.verificationStatus.toUpperCase()}</span>
    </div>
  );
}
