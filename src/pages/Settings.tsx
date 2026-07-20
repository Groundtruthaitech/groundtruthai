/**
 * Settings — /settings (settings.md). System Control: 2×2 panel grid
 * (INTERFACE · NEURAL CORE · VISUALIZATION · DATA & SECURITY) + live system
 * status bar. The global NeuralBackground is re-driven locally at 0.25 opacity
 * so the density slider visibly breathes the page's canvas (0 = dormant).
 * All settings persist instantly (zustand + localStorage) and apply live via
 * applySystemConfig — theme base, accent grade, motion intensity, cursor
 * style, and ribbon visibility re-tint the organism without a reload.
 */
import { useEffect } from 'react';
import NeuralBackground from '@/components/NeuralBackground';
import InterfacePanel from '@/components/settings/InterfacePanel';
import NeuralCorePanel from '@/components/settings/NeuralCorePanel';
import VisualizationPanel from '@/components/settings/VisualizationPanel';
import SecurityPanel from '@/components/settings/SecurityPanel';
import StatusBar from '@/components/settings/StatusBar';
import SettingsToast from '@/components/settings/SettingsToast';
import IntegrationPanel from '@/components/settings/IntegrationPanel';
import { applySystemConfig, useSystem } from '@/components/settings/systemStore';

export default function Settings() {
  const neuralDensity = useSystem((s) => s.neuralDensity);
  const verbosity = useSystem((s) => s.verbosity);

  /* apply persisted config on mount + live-apply every store change */
  useEffect(() => {
    applySystemConfig(useSystem.getState());
    const unsub = useSystem.subscribe((s) => applySystemConfig(s));
    return unsub;
  }, []);

  /* take over the shell's neural canvas so the density slider is a live
     playground: hide the Layout-owned canvas (opacity 0.35 instance) while
     this page is mounted and drive our own at 0.25 with store density. */
  useEffect(() => {
    const el = document.querySelector<HTMLCanvasElement>(
      'canvas[aria-hidden="true"]:not(.gt-settings-bg)',
    );
    if (!el) return;
    const prev = el.style.display;
    el.style.display = 'none';
    return () => {
      el.style.display = prev;
    };
  }, []);

  return (
    <div className="flex h-[calc(100dvh-44px-30px)] flex-col">
      {/* settings-driven neural canvas (density 0 → background dormant) */}
      <NeuralBackground
        opacity={neuralDensity === 0 ? 0 : 0.25}
        density={neuralDensity / 65}
        zIndex={0}
        className="gt-settings-bg"
      />

      {/* FORENSIC verbosity pipes an extra telemetry line above the ribbon */}
      {verbosity === 'FORENSIC' && (
        <div className="pointer-events-none fixed bottom-[30px] right-4 z-40 font-mono text-[10px] uppercase tracking-label text-gt-gold/90">
          AUDIT: FORENSIC
        </div>
      )}

      <div className="relative z-10 flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-6 p-6 min-[1200px]:grid-cols-2">
          <InterfacePanel delay={0} />
          <NeuralCorePanel delay={90} />
          <VisualizationPanel delay={180} />
          <SecurityPanel delay={270} />
          <div className="min-[1200px]:col-span-2">
            <IntegrationPanel />
          </div>
        </div>
      </div>

      <StatusBar />
      <SettingsToast />
    </div>
  );
}
