import { Database, RadioTower, TestTube2 } from 'lucide-react';
import { useMission } from '@/store/mission';
import { cn } from '@/lib/utils';

export default function RuntimeModeBadge({ compact = false, className }: { compact?: boolean; className?: string }) {
  const mode = useMission((state) => state.runtimeMode);
  const config = mode === 'live'
    ? { label: 'LIVE BACKEND', Icon: RadioTower, color: 'border-gt-teal text-gt-teal' }
    : mode === 'imported'
      ? { label: 'IMPORTED RESULT', Icon: Database, color: 'border-gt-gold text-gt-gold' }
      : { label: 'DEMO MODE — SIMULATED', Icon: TestTube2, color: 'border-gt-cyan text-gt-cyan' };
  const { Icon } = config;

  return (
    <span
      role="status"
      aria-label={`Runtime mode: ${config.label}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-chip border bg-gt-void/85 px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-label backdrop-blur-sm',
        config.color,
        className,
      )}
    >
      <Icon size={11} aria-hidden />
      {compact ? config.label.split(' — ')[0] : config.label}
    </span>
  );
}
