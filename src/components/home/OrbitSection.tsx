/**
 * OrbitSection — Section 6 "Mission Flow Orbit" (home.md §6).
 * Elliptical orbit (SVG, tilted -8°) with 4 step nodes traveling the path on
 * a scroll-driven conveyor; the node at the apex glows cyan with pulse rings
 * and its text block shows in the left column. Center: 48px breathing core
 * orb. Orbit draws on 1400ms.
 */
import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STEPS = [
  { id: '01', title: 'DESIGNATE', desc: 'Choose region, target, mode.', detail: 'AVG SETUP 02:15 MIN' },
  { id: '02', title: 'SCAN', desc: 'The engine fuses and infers live.', detail: 'AVG SCAN 06:40 MIN' },
  { id: '03', title: 'REVEAL', desc: 'Anomalies surface in 3D.', detail: 'DEPTH SLICE 0–60 M' },
  { id: '04', title: 'EVIDENCE', desc: 'Sealed reports and GIS exports.', detail: 'SHA-256 CHAIN SEALED' },
];

const RX = 42; // ellipse radii in % of orbit box
const RY = 38;

function posAt(angleDeg: number) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: 50 + RX * Math.cos(a), y: 50 + RY * Math.sin(a) };
}

export default function OrbitSection() {
  const ref = useRef<HTMLElement>(null);
  const orbitBoxRef = useRef<HTMLDivElement>(null);
  const ellipseRef = useRef<SVGEllipseElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useGSAP(
    () => {
      const el = ellipseRef.current;
      if (el) {
        const len = el.getTotalLength();
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(el, {
          strokeDashoffset: 0,
          duration: 1.4,
          ease: 'power2.inOut',
          scrollTrigger: { trigger: ref.current, start: 'top 40%' },
        });
      }
      gsap.fromTo(
        '[data-orbit-header] > *',
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: ref.current, start: 'top 35%' } },
      );

      const place = (theta: number) => {
        STEPS.forEach((_, i) => {
          const node = nodeRefs.current[i];
          if (!node) return;
          const { x, y } = posAt(-90 + i * 90 - theta);
          node.style.left = `${x}%`;
          node.style.top = `${y}%`;
        });
        const next = Math.min(3, Math.max(0, Math.round(theta / 90)));
        if (next !== activeRef.current) {
          activeRef.current = next;
          setActive(next);
        }
      };
      place(0);

      ScrollTrigger.create({
        trigger: ref.current,
        start: 'top 55%',
        end: 'bottom 45%',
        scrub: 0.4,
        onUpdate: (self) => place(self.progress * 270),
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="relative flex min-h-[110dvh] flex-col justify-center py-24" aria-label="Mission flow orbit">
      {/* header */}
      <div data-orbit-header className="mb-8 text-center">
        <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-cyan">{'// THE MISSION FLOW'}</span>
        <h2 className="mt-4 text-[22px] font-semibold text-gt-platinum">Four moves to ground truth.</h2>
      </div>

      <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-10 px-6 lg:grid-cols-[32%_1fr]">
        {/* left text blocks (crossfade per active step) */}
        <div className="relative h-[190px] max-lg:order-2">
          {STEPS.map((s, i) => (
            <div
              key={s.id}
              className={cn(
                'absolute inset-0 flex flex-col gap-3 transition-all duration-500 ease-out-expo',
                i === active ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-5 opacity-0',
              )}
              aria-hidden={i !== active}
            >
              <span className="font-display text-[15px] tracking-[0.12em] text-gt-dim">{s.id}</span>
              <h3 className="text-[22px] font-semibold text-gt-platinum">{s.title}</h3>
              <p className="max-w-[34ch] text-[15px] leading-[1.65] text-gt-mist">{s.desc}</p>
              <span className="mt-1 font-mono text-[10px] uppercase tracking-label text-gt-gold">{s.detail}</span>
            </div>
          ))}
        </div>

        {/* orbit diagram */}
        <div className="max-lg:order-1">
          <div ref={orbitBoxRef} className="relative mx-auto aspect-[100/76] w-[min(70vw,760px)]">
            <div className="absolute inset-0" style={{ transform: 'rotate(-8deg)' }}>
              <svg viewBox="0 0 100 76" className="h-full w-full overflow-visible" aria-hidden>
                <ellipse
                  ref={ellipseRef}
                  cx="50" cy="38" rx={RX} ry={RY}
                  fill="none"
                  stroke="rgba(125,165,205,0.25)"
                  strokeWidth="0.3"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {/* step nodes */}
              {STEPS.map((s, i) => (
                <div
                  key={s.id}
                  ref={(el) => { nodeRefs.current[i] = el; }}
                  className="absolute z-10"
                  style={{ transform: 'translate(-50%,-50%) rotate(8deg)' }}
                >
                  <div className="relative flex flex-col items-center gap-1.5">
                    {i === active && (
                      <>
                        <span aria-hidden className="absolute left-1/2 top-[9px] h-6 w-6 -translate-x-1/2 -translate-y-1/2 animate-pulse-ring rounded-full border border-gt-cyan" />
                        <span aria-hidden className="absolute left-1/2 top-[9px] h-6 w-6 -translate-x-1/2 -translate-y-1/2 animate-pulse-ring rounded-full border border-gt-cyan [animation-delay:1.2s]" />
                      </>
                    )}
                    <span
                      className={cn(
                        'block h-[9px] w-[9px] rounded-full transition-all duration-300',
                        i === active ? 'scale-125 bg-gt-cyan shadow-cyan-glow' : 'border border-gt-dim bg-gt-void',
                      )}
                    />
                    <span
                      className={cn(
                        'whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-label transition-colors duration-300',
                        i === active ? 'text-gt-cyan' : 'text-gt-dim',
                      )}
                    >
                      {s.id} {s.title}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {/* center mini core orb (breathes 5s) */}
            <div
              aria-hidden
              className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 animate-node-breathe rounded-full [animation-duration:5s]"
              style={{
                background: 'radial-gradient(circle at 38% 34%, rgba(55,230,255,0.9), rgba(23,212,192,0.45) 45%, transparent 72%)',
                boxShadow: '0 0 34px rgba(23,212,192,0.4)',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
