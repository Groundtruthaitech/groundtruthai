/**
 * useCountUp — number count-up on entry, 600–900ms ease-out-expo
 * (design.md §3.3). Returns the current animated value.
 */
import { useEffect, useRef, useState } from 'react';

export function useCountUp(target: number, duration = 900, start = true, delay = 0): number {
  const [value, setValue] = useState(0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!start) return;
    let begin = 0;
    const tick = (now: number) => {
      if (!begin) begin = now;
      const elapsed = now - begin - delay;
      if (elapsed < 0) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, elapsed / duration);
      const ease = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setValue(target * ease);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else setValue(target);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration, start, delay]);

  return value;
}
