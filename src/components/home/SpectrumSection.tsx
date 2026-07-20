/**
 * SpectrumSection — Section 3 "Detection Spectrum" (home.md §3).
 * Left header column + horizontal rail of 5 notched use-case cells with
 * vertical depth meters. Entrance rotateX 12°→0 stagger; hover lifts cell,
 * fills the depth band, raises a terrain-slice wireframe. Drag-scroll with
 * momentum + snap to cell centers.
 */
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface Target {
  title: string;
  body: string;
  min: number; // depth band, meters
  max: number;
}

const TARGETS: Target[] = [
  { title: 'TUNNELS', body: 'Clandestine boring, smuggling corridors, ancient passageways.', min: 25, max: 60 },
  { title: 'TOMBS & CHAMBERS', body: 'Sealed voids with rectilinear geometry and funerary thermal mass.', min: 8, max: 30 },
  { title: 'CAVES & CAVITIES', body: 'Karst networks, lava tubes, collapse features.', min: 5, max: 45 },
  { title: 'CISTERNS & WELLS', body: 'Water-bearing structures with evaporative cooling signatures.', min: 3, max: 20 },
  { title: 'BURIED STRUCTURES', body: 'Walls, foundations, roads — the stratigraphy of lost settlements.', min: 1, max: 15 },
];

const MAX_DEPTH = 60;

export default function SpectrumSection() {
  const ref = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const cellsRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, startX: 0, startScroll: 0, vel: 0, lastX: 0, raf: 0 });

  useGSAP(
    () => {
      gsap.fromTo(
        cellsRef.current?.children ?? [],
        { rotateX: 12, y: 30, opacity: 0, transformPerspective: 800 },
        {
          rotateX: 0, y: 0, opacity: 1,
          duration: 0.7, stagger: 0.1, ease: 'expo.out',
          scrollTrigger: { trigger: ref.current, start: 'top 25%' },
        },
      );
      gsap.fromTo(
        '[data-spectrum-header] > *',
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: ref.current, start: 'top 30%' } },
      );
    },
    { scope: ref },
  );

  const onPointerDown = (e: React.PointerEvent) => {
    const el = railRef.current;
    if (!el) return;
    cancelAnimationFrame(drag.current.raf);
    drag.current.down = true;
    drag.current.startX = e.clientX;
    drag.current.lastX = e.clientX;
    drag.current.startScroll = el.scrollLeft;
    drag.current.vel = 0;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const el = railRef.current;
    if (!el || !drag.current.down) return;
    const dx = e.clientX - drag.current.startX;
    el.scrollLeft = drag.current.startScroll - dx;
    drag.current.vel = drag.current.lastX - e.clientX;
    drag.current.lastX = e.clientX;
  };
  const onPointerUp = () => {
    const el = railRef.current;
    if (!el || !drag.current.down) return;
    drag.current.down = false;
    let v = drag.current.vel * 14; // momentum
    const step = () => {
      v *= 0.94;
      el.scrollLeft += v;
      if (Math.abs(v) > 0.4) drag.current.raf = requestAnimationFrame(step);
    };
    drag.current.raf = requestAnimationFrame(step);
  };

  return (
    <section ref={ref} className="relative py-28" aria-label="Detection spectrum">
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-12 px-6 lg:grid-cols-[30%_1fr]">
        {/* header */}
        <div data-spectrum-header className="flex flex-col gap-5">
          <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-cyan">{'// DETECTION SPECTRUM'}</span>
          <h2 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.01em] text-gt-platinum">
            Five signatures.<br />One engine.
          </h2>
          <p className="max-w-[38ch] text-[15px] leading-[1.65] text-gt-mist">
            Each target class has its own spectral fingerprint. GT-NEXUS separates them by depth,
            geometry and thermal memory.
          </p>
          <span className="mt-2 hidden font-mono text-[10px] uppercase tracking-label text-gt-dim lg:block">
            ◂ DRAG THE RAIL ▸
          </span>
        </div>

        {/* drag rail */}
        <div
          ref={railRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="flex snap-x snap-proximity gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ touchAction: 'pan-y' }}
        >
          <div ref={cellsRef} className="contents">
            {TARGETS.map((t, i) => {
              const bandTop = (1 - t.max / MAX_DEPTH) * 100;
              const bandH = ((t.max - t.min) / MAX_DEPTH) * 100;
              return (
                <article
                  key={t.title}
                  className="clip-notch holo-surface group relative h-[340px] w-[260px] shrink-0 snap-center select-none overflow-hidden p-5 transition-all duration-300 ease-out-expo hover:-translate-y-1.5 hover:border-gt-line-glow hover:shadow-holo-glow"
                >
                  <div className="flex items-start justify-between">
                    <span className="font-display text-[22px] text-gt-platinum/30">{String(i + 1).padStart(2, '0')}</span>
                    {/* depth meter */}
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9px] tabular-nums text-gt-dim">
                        {t.min}–{t.max}m
                      </span>
                      <div className="relative h-[60px] w-[3px] overflow-hidden rounded-full bg-gt-dim/30">
                        <span
                          className="absolute left-0 w-full bg-gt-gold/50 transition-all duration-500 group-hover:bg-[image:var(--gt-grad-confidence)] group-hover:shadow-gold-glow"
                          style={{ top: `${bandTop}%`, height: `${bandH}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <h3 className="mt-6 font-mono text-[12px] font-medium uppercase tracking-label text-gt-platinum transition-colors duration-micro group-hover:text-gt-cyan">
                    {t.title}
                  </h3>
                  <p className="mt-3 text-[13px] leading-[1.65] text-gt-mist">{t.body}</p>

                  {/* terrain-slice wireframe rises on hover */}
                  <svg
                    aria-hidden
                    viewBox="0 0 260 60"
                    className="absolute bottom-0 left-0 w-full translate-y-full opacity-0 transition-all duration-300 ease-out-expo group-hover:translate-y-0 group-hover:opacity-40"
                  >
                    {[0, 1, 2].map((l) => (
                      <path
                        key={l}
                        d={`M0 ${58 - l * 14} Q 40 ${40 - l * 12}, 70 ${50 - l * 12} T 140 ${46 - l * 11} T 210 ${52 - l * 12} T 260 ${44 - l * 10}`}
                        fill="none"
                        stroke={l === 2 ? '#37E6FF' : '#17D4C0'}
                        strokeWidth="1"
                        opacity={0.9 - l * 0.25}
                      />
                    ))}
                  </svg>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
