import { useEffect, useMemo, useState } from 'react';
import { useSystem } from '@/components/settings/systemStore';

interface NavigatorCapabilities extends Navigator {
  deviceMemory?: number;
}

function supportsWebGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function useRenderBudget() {
  const powerMode = useSystem((state) => state.powerMode);
  const bloom = useSystem((state) => state.bloom);
  const motionIntensity = useSystem((state) => state.motionIntensity);
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState === 'visible');
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const webglAvailable = useMemo(() => supportsWebGl(), []);

  useEffect(() => {
    const visibility = () => setPageVisible(document.visibilityState === 'visible');
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReducedMotion(media.matches);
    document.addEventListener('visibilitychange', visibility);
    media.addEventListener('change', motion);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      media.removeEventListener('change', motion);
    };
  }, []);

  const device = navigator as NavigatorCapabilities;
  const constrainedDevice = (device.hardwareConcurrency || 8) <= 4 || (device.deviceMemory ?? 8) <= 4;
  const lowPower = powerMode === 'LOW' || (powerMode === 'AUTO' && constrainedDevice);
  const motionReduced = reducedMotion || motionIntensity === 'REDUCED';

  return {
    webglAvailable,
    pageVisible,
    lowPower,
    bloomEnabled: bloom && !lowPower && !motionReduced,
    dpr: [1, lowPower ? 1.15 : 1.5] as [number, number],
    frameloop: pageVisible ? (motionReduced ? 'demand' as const : 'always' as const) : 'never' as const,
  };
}
