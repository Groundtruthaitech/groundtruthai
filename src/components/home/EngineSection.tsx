/**
 * EngineSection — Section 4 "The Engine" (home.md §4). Pinned 180vh.
 * Fusion diagram: central core orb + 5 sensor source nodes on a pentagon,
 * curved streams with traveling packets. Scroll-scrubbed: nodes drift in &
 * streams draw (0→0.5), core brightens & phase caption advances (0.5→0.8),
 * gold pulse ring + metrics count up (0.8→1).
 */
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CENTER = { x: 50, y: 46 };
const SOURCES = [
  { label: 'OPTICAL', color: '#E6EEF7' },
  { label: 'SAR', color: '#37E6FF' },
  { label: 'THERMAL', color: '#D9B45B' },
  { label: 'TERRAIN', color: '#17D4C0' },
  { label: 'TEMPORAL', color: '#8498B0' },
].map((s, i) => {
  const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
  return {
    ...s,
    x: CENTER.x + 33 * Math.cos(a),
    y: CENTER.y + 30 * Math.sin(a),
    ox: CENTER.x + 44 * Math.cos(a), // off-radius start
    oy: CENTER.y + 40 * Math.sin(a),
  };
});

const PHASES = ['INGEST', 'CALIBRATE', 'FUSE', 'INFER', 'RANK'];
const METRICS = [
  { value: 14, suffix: '', label: 'SPECTRAL LAYERS' },
  { value: 3, suffix: 'm', label: 'NATIVE RESOLUTION' },
  { value: 60, suffix: 'm', label: 'INFERENCE DEPTH' },
];

function streamPath(s: (typeof SOURCES)[number]) {
  const mx = (s.x + CENTER.x) / 2;
  const my = (s.y + CENTER.y) / 2;
  // perpendicular bow for curvature
  const dx = CENTER.x - s.x;
  const dy = CENTER.y - s.y;
  const cx = mx - dy * 0.18;
  const cy = my + dx * 0.18;
  return `M ${s.x} ${s.y} Q ${cx} ${cy} ${CENTER.x} ${CENTER.y}`;
}

export default function EngineSection() {
  const ref = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const metricsRef = useRef<HTMLDivElement>(null);
  const countedRef = useRef(false);

  useGSAP(
    () => {
      const paths = gsap.utils.toArray<SVGPathElement>('[data-stream]', pinRef.current);
      paths.forEach((p) => {
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });
      gsap.set('[data-packet]', { opacity: 0 });
      gsap.set(ringRef.current, { scale: 1, opacity: 0 });

      const setPhase = (idx: number) => {
        captionRef.current?.querySelectorAll('[data-phase]').forEach((el, i) => {
          el.classList.toggle('text-gt-cyan', i === idx);
          el.classList.toggle('text-gt-dim', i !== idx);
        });
      };
      setPhase(0);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ref.current,
          start: 'top top',
          end: '+=180%',
          scrub: 0.5,
          pin: pinRef.current,
          anticipatePin: 1,
          onUpdate: (self) => {
            setPhase(Math.min(4, Math.floor(self.progress * 5)));
            if (self.progress > 0.78 && !countedRef.current) {
              countedRef.current = true;
              metricsRef.current?.querySelectorAll('[data-count]').forEach((el, i) => {
                const target = METRICS[i].value;
                const proxy = { v: 0 };
                gsap.to(proxy, {
                  v: target,
                  duration: 0.9,
                  delay: i * 0.12,
                  ease: 'expo.out',
                  onUpdate: () => { el.textContent = String(Math.round(proxy.v)); },
                });
              });
            }
          },
        },
      });

      // 0 → 0.5: nodes drift in, streams draw staggered, packets start
      tl.fromTo('[data-source]', { opacity: 0 }, { opacity: 1, stagger: 0.06, duration: 0.22, ease: 'expo.out' }, 0);
      tl.fromTo('[data-source-inner]', { scale: 0.6 }, { scale: 1, stagger: 0.06, duration: 0.22, ease: 'expo.out' }, 0);
      SOURCES.forEach((s, i) => {
        tl.fromTo(
          `[data-source="${s.label}"]`,
          { left: `${s.ox}%`, top: `${s.oy}%` },
          { left: `${s.x}%`, top: `${s.y}%`, duration: 0.5, ease: 'power2.inOut' },
          i * 0.05,
        );
        tl.to(paths[i], { strokeDashoffset: 0, duration: 0.3, ease: 'none' }, 0.12 + i * 0.07);
      });
      tl.to('[data-packet]', { opacity: 1, duration: 0.1 }, 0.42);

      // 0.5 → 0.8: core brightens
      tl.fromTo(coreRef.current, { opacity: 0.3, scale: 0.92 }, { opacity: 0.85, scale: 1.05, duration: 0.3, ease: 'power1.inOut' }, 0.5);

      // 0.8 → 1: gold pulse ring + metrics reveal
      tl.fromTo(ringRef.current, { scale: 1, opacity: 0.8 }, { scale: 3, opacity: 0, duration: 0.2, ease: 'power2.out' }, 0.8)
        .fromTo(metricsRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.15 }, 0.82);
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="engine" className="relative" aria-label="The engine">
      <div ref={pinRef} className="relative h-[100dvh] overflow-hidden">
        {/* header */}
        <div className="absolute left-1/2 top-10 z-10 -translate-x-1/2 text-center">
          <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-cyan">{'// THE ENGINE'}</span>
        </div>

        {/* streams */}
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="stream-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#17D4C0" stopOpacity="0.2" />
              <stop offset="1" stopColor="#37E6FF" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          {SOURCES.map((s) => (
            <path key={s.label} data-stream d={streamPath(s)} fill="none" stroke="url(#stream-grad)" strokeWidth="0.18" vectorEffect="non-scaling-stroke" />
          ))}
          {SOURCES.map((s, i) => (
            <circle key={`p-${s.label}`} data-packet r="0.5" fill={s.color} opacity="0.9">
              <animateMotion dur={`${2.4 + i * 0.3}s`} repeatCount="indefinite" path={streamPath(s)} />
            </circle>
          ))}
        </svg>

        {/* source nodes */}
        {SOURCES.map((s) => (
          <div
            key={s.label}
            data-source={s.label}
            className="absolute z-10"
            style={{ left: `${s.ox}%`, top: `${s.oy}%`, transform: 'translate(-50%,-50%)' }}
          >
            <div data-source-inner className="flex flex-col items-center gap-2">
              <span className="block h-2 w-2 rounded-full" style={{ background: s.color, boxShadow: `0 0 12px ${s.color}` }} />
              <span className="font-mono text-[10px] font-medium uppercase tracking-label" style={{ color: s.color }}>
                {s.label}
              </span>
            </div>
          </div>
        ))}

        {/* central core orb */}
        <div className="absolute left-1/2 top-[46%] z-10" style={{ transform: 'translate(-50%,-50%)' }}>
          <div
            ref={coreRef}
            className="h-[120px] w-[120px] rounded-full opacity-30"
            style={{
              background: 'radial-gradient(circle at 38% 34%, rgba(55,230,255,0.9), rgba(23,212,192,0.5) 42%, rgba(23,212,192,0.08) 68%, transparent 72%)',
              filter: 'blur(1px)',
              boxShadow: '0 0 90px rgba(23,212,192,0.35), inset 0 0 40px rgba(55,230,255,0.3)',
            }}
          >
            <span
              aria-hidden
              className="block h-full w-full animate-orbit-rotate rounded-full opacity-60 [animation-duration:9s]"
              style={{ background: 'conic-gradient(from 0deg, transparent, rgba(55,230,255,0.5), transparent 30%)', filter: 'blur(6px)' }}
            />
          </div>
        </div>
        {/* gold pulse ring (0.8→1) */}
        <div className="absolute left-1/2 top-[46%] z-10" style={{ transform: 'translate(-50%,-50%)' }}>
          <div
            ref={ringRef}
            aria-hidden
            className="h-[120px] w-[120px] rounded-full border border-gt-gold opacity-0"
          />
        </div>

        {/* phase caption */}
        <div ref={captionRef} className="absolute bottom-10 left-6 z-10 flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-label md:left-12">
          {PHASES.map((p, i) => (
            <span key={p} className="flex items-center gap-2">
              {i > 0 && <span className="text-gt-dim">▸</span>}
              <span data-phase className="text-gt-dim transition-colors duration-300">{p}</span>
            </span>
          ))}
        </div>

        {/* metrics */}
        <div ref={metricsRef} className="absolute bottom-10 right-6 z-10 flex gap-10 opacity-0 md:right-12">
          {METRICS.map((m) => (
            <div key={m.label} className="flex flex-col items-end gap-1">
              <span className="font-display text-[clamp(1.8rem,3.2vw,3rem)] tracking-[0.06em] text-gt-platinum">
                <span data-count>0</span>
                <span className="text-gt-cyan">{m.suffix}</span>
              </span>
              <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">{'// '}{m.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
