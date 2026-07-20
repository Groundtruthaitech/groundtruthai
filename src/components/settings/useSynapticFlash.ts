/**
 * useSynapticFlash — returns [fireKey, fire]. Bump `fire` on any control
 * change to trigger the <SynapticFlash fireKey={fireKey} /> dash that sweeps
 * to the panel header (settings.md: "every control change fires a synaptic
 * dash from the control to the panel header, 300ms").
 */
import { useCallback, useState } from 'react';

export function useSynapticFlash(): [number, () => void] {
  const [key, setKey] = useState(0);
  const fire = useCallback(() => setKey((k) => k + 1), []);
  return [key, fire];
}
