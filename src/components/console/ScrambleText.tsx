/**
 * ScrambleText — mono charset shuffle decode (console.md §1: designation
 * characters scramble-decode into place, stagger per char; also used for
 * live scramble-updates on summary/stat values, 150–200ms variant).
 */
import { useEffect, useRef, useState } from 'react';

const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#/<>—';

interface ScrambleTextProps {
  text: string;
  /** Decode window per character (ms). Default 600. */
  duration?: number;
  /** Per-character stagger (ms). Default 25. */
  stagger?: number;
  className?: string;
}

export default function ScrambleText({ text, duration = 600, stagger = 25, className }: ScrambleTextProps) {
  const [out, setOut] = useState(text);
  const rafRef = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    const total = duration + text.length * stagger + 120;
    const tick = (now: number) => {
      if (reduced) {
        setOut(text);
        return;
      }
      const el = now - t0;
      let done = true;
      let s = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === ' ' || ch === ' ') {
          s += ch;
          continue;
        }
        if (el >= i * stagger + duration * 0.6) s += ch;
        else {
          done = false;
          s += CHARSET[Math.floor(Math.random() * CHARSET.length)];
        }
      }
      setOut(s);
      if (!done && el < total) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [text, duration, stagger]);

  return <span className={className}>{out}</span>;
}
