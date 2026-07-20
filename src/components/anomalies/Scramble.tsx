/**
 * Scramble — mono text that decode-scrambles in on mount and re-scrambles
 * whenever `text` changes (design.md §3.3 / reports.md hash + estimate).
 * Characters settle left → right over `duration` ms.
 */
import { useEffect, useRef, useState } from 'react';

const POOL = '0123456789ABCDEFX△…◈';

interface ScrambleProps {
  text: string;
  /** Total decode time in ms. Default 600. */
  duration?: number;
  className?: string;
}

export default function Scramble({ text, duration = 600, className }: ScrambleProps) {
  const [out, setOut] = useState(text);
  const rafRef = useRef(0);
  const prevRef = useRef(text);

  useEffect(() => {
    if (prevRef.current === text && out === text) return;
    prevRef.current = text;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const settled = Math.floor(t * text.length);
      let s = text.slice(0, settled);
      for (let i = settled; i < text.length; i++) {
        const ch = text[i];
        s += ch === ' ' || ch === '·' || ch === '—' ? ch : POOL[Math.floor(Math.random() * POOL.length)];
      }
      setOut(t >= 1 ? text : s);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, duration]);

  return <span className={className}>{out}</span>;
}
