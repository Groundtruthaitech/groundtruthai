/**
 * Cursor — custom liquid cursor system (design.md §6).
 * 6px cyan dot + 26px platinum ring lerping at 0.12 stiffness.
 * Interactive hover: ring 40px + crosshair ticks, dot turns gold.
 * Over [data-cursor="scan"] elements: scan reticle with corner brackets + sweep arc.
 * Text inputs: 1px vertical beam caret. Press: contract + ripple.
 * Renders nothing on touch / coarse pointers.
 */
import { useEffect, useRef, useState } from 'react';

type CursorMode = 'default' | 'interactive' | 'scan' | 'text';

export default function Cursor() {
  const [enabled] = useState(() => window.matchMedia('(pointer: fine)').matches);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const rippleRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<CursorMode>('default');
  const [mode, setMode] = useState<CursorMode>('default');

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { x: pos.x, y: pos.y };
    let scale = 1;
    let raf = 0;
    let visible = false;

    const setM = (m: CursorMode) => {
      if (modeRef.current !== m) { modeRef.current = m; setMode(m); }
    };

    const onMove = (e: MouseEvent) => {
      pos.x = e.clientX; pos.y = e.clientY;
      visible = true;
      const t = e.target as HTMLElement | null;
      if (!t) return;
      if (t.closest('input, textarea, [contenteditable="true"]')) setM('text');
      else if (t.closest('[data-cursor="scan"]')) setM('scan');
      else if (t.closest('a, button, [role="button"], select, label, [data-cursor="interactive"]')) setM('interactive');
      else setM('default');
    };

    const onDown = (e: MouseEvent) => {
      scale = 0.77; // ring contracts to ~20px
      const rp = rippleRef.current;
      if (rp) {
        rp.style.left = `${e.clientX}px`;
        rp.style.top = `${e.clientY}px`;
        rp.style.transition = 'none';
        rp.style.transform = 'translate(-50%,-50%) scale(0.3)';
        rp.style.opacity = '0.8';
        requestAnimationFrame(() => {
          rp.style.transition = 'transform 480ms cubic-bezier(0.16,1,0.3,1), opacity 480ms';
          rp.style.transform = 'translate(-50%,-50%) scale(1)';
          rp.style.opacity = '0';
        });
      }
    };
    const onUp = () => { scale = 1; };
    const onOut = (e: MouseEvent) => { if (!e.relatedTarget) visible = false; };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      ring.x += (pos.x - ring.x) * 0.12;
      ring.y += (pos.y - ring.y) * 0.12;
      const dot = dotRef.current; const rg = ringRef.current;
      if (dot) {
        dot.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%,-50%)`;
        dot.style.opacity = visible ? '1' : '0';
      }
      if (rg) {
        rg.style.transform = `translate(${ring.x}px, ${ring.y}px) translate(-50%,-50%) scale(${scale})`;
        rg.style.opacity = visible ? '1' : '0';
      }
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    document.documentElement.addEventListener('mouseleave', onOut);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.documentElement.removeEventListener('mouseleave', onOut);
    };
  }, []);

  if (!enabled) return null;

  const ringSize = mode === 'interactive' ? 40 : mode === 'scan' ? 34 : 26;
  const dotColor = mode === 'interactive' ? 'var(--gt-gold)' : 'var(--gt-cyan)';

  return (
    <>
      {/* trailing ring */}
      <div
        ref={ringRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[9998]"
        style={{ opacity: 0, transition: 'opacity 180ms' }}
      >
        {mode === 'text' ? (
          <div style={{ width: 1, height: 22, background: 'var(--gt-cyan)', boxShadow: '0 0 8px rgba(55,230,255,0.8)' }} />
        ) : (
          <div
            className="relative rounded-full"
            style={{
              width: ringSize,
              height: ringSize,
              border: `1px solid ${mode === 'scan' ? 'rgba(55,230,255,0.8)' : 'rgba(230,238,247,0.5)'}`,
              transition: 'width 180ms, height 180ms, border-color 180ms',
            }}
          >
            {/* crosshair ticks at 12/3/6/9 (interactive) */}
            {mode === 'interactive' && (
              <>
                {[0, 90, 180, 270].map((deg) => (
                  <span
                    key={deg}
                    className="absolute left-1/2 top-1/2 block"
                    style={{
                      width: 1, height: 5, background: 'var(--gt-cyan)',
                      transform: `translate(-50%,-50%) rotate(${deg}deg) translateY(-${ringSize / 2 + 3}px)`,
                      transformOrigin: 'center',
                    }}
                  />
                ))}
              </>
            )}
            {/* scan reticle: corner brackets + rotating sweep */}
            {mode === 'scan' && (
              <>
                {[
                  'left-[-4px] top-[-4px] border-l border-t',
                  'right-[-4px] top-[-4px] border-r border-t',
                  'left-[-4px] bottom-[-4px] border-l border-b',
                  'right-[-4px] bottom-[-4px] border-r border-b',
                ].map((cls) => (
                  <span key={cls} className={`absolute h-[7px] w-[7px] border-gt-cyan ${cls}`} />
                ))}
                <span
                  className="absolute inset-0 animate-orbit-rotate rounded-full"
                  style={{
                    background: 'conic-gradient(from 0deg, rgba(55,230,255,0.55), transparent 18%)',
                    WebkitMask: 'radial-gradient(circle, transparent 62%, black 66%)',
                    mask: 'radial-gradient(circle, transparent 62%, black 66%)',
                  }}
                />
              </>
            )}
          </div>
        )}
      </div>
      {/* instant dot */}
      <div
        ref={dotRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[9999] rounded-full"
        style={{ width: 6, height: 6, background: dotColor, opacity: 0, transition: 'background 180ms, opacity 180ms' }}
      />
      {/* press ripple */}
      <div
        ref={rippleRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[9997] rounded-full border border-gt-cyan"
        style={{ width: 56, height: 56, opacity: 0 }}
      />
    </>
  );
}
