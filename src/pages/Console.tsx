/**
 * Console — MISSION CONSOLE `/console` (console.md). Step 01 (DESIGNATE).
 * Spatial triptych: MISSION PARAMETERS (left, 300px) · AOI globe stage
 * (center) · DETECTION MODE (right, 300px) · LAUNCH BAR (bottom, 72px).
 *
 * Flow: pick an AOI on the globe (fly-to + gold lock brackets + synaptic
 * fire to the launch bar) → set targets/depth/sensitivity/window → choose
 * detection mode → hold-to-charge INITIATE SCAN → whiteout flash + 1200ms
 * camera dive into the AOI → /scan (zustand carries AOI + mode + phase).
 */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import ChargeButton from '@/components/ChargeButton';
import SpatialPulseMarker from '@/components/SpatialPulseMarker';
import MissionParameters from '@/components/console/MissionParameters';
import DetectionModes, { DEFAULT_MODE } from '@/components/console/DetectionModes';
import type { ConsoleMode } from '@/components/console/DetectionModes';
import LaunchBar from '@/components/console/LaunchBar';
import ScrambleText from '@/components/console/ScrambleText';
import { CONSOLE_AOIS, toStoreAOI } from '@/components/console/aois';
import { useMission } from '@/store/mission';
import { cn } from '@/lib/utils';
import type { MarkerScreen } from '@/components/three/ConsoleGlobe';

const ConsoleGlobe = lazy(() => import('@/components/three/ConsoleGlobe'));

/* ── gold lock brackets + dashed scan-radius circle tracking the marker ── */
function LockBrackets({
  markerScreenRef,
  active,
}: {
  markerScreenRef: MutableRefObject<MarkerScreen>;
  active: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const loop = () => {
      const el = ref.current;
      if (el) {
        const m = markerScreenRef.current;
        el.style.transform = `translate(${m.x - 56}px, ${m.y - 56}px)`;
        el.style.opacity = m.visible ? '1' : '0';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, markerScreenRef]);

  if (!active) return null;
  return (
    <div ref={ref} className="pointer-events-none absolute left-0 top-0 z-20 h-28 w-28" style={{ opacity: 0 }}>
      <motion.div
        initial={{ scale: 1.7, rotate: 90, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative h-full w-full"
      >
        <span className="absolute left-0 top-0 h-5 w-5 border-l border-t border-gt-gold" />
        <span className="absolute right-0 top-0 h-5 w-5 border-r border-t border-gt-gold" />
        <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-gt-gold" />
        <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-gt-gold" />
        {/* dashed gold scan-radius circle */}
        <span className="absolute inset-4 animate-orbit-rotate-slow rounded-full border border-dashed border-gt-gold/70" />
      </motion.div>
    </div>
  );
}

/* ── second-click region-intel micro popover ───────────────────────────── */
function AoiPopover({
  markerScreenRef,
  aoi,
  onConfirm,
  onClose,
}: {
  markerScreenRef: MutableRefObject<MarkerScreen>;
  aoi: NonNullable<(typeof CONSOLE_AOIS)[number]>;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = ref.current;
      if (el) {
        const m = markerScreenRef.current;
        el.style.transform = `translate(${m.x + 66}px, ${m.y - 52}px)`;
        el.style.opacity = m.visible ? '1' : '0';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [markerScreenRef]);

  return (
    <div ref={ref} className="absolute left-0 top-0 z-30" style={{ opacity: 0 }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 4 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="clip-notch holo-surface w-[240px] p-4"
      >
        <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-gold">{aoi.name}</div>
        <div className="mt-2 space-y-1 font-mono text-[9.5px] leading-relaxed text-gt-mist">
          <div>{aoi.terrain}</div>
          <div>{aoi.history}</div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <ChargeButton label="CONFIRM AOI" duration={500} onCharge={onConfirm} />
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-[9px] uppercase tracking-label text-gt-dim transition-colors hover:text-gt-mist"
          >
            DISMISS
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ── mobile flat-map fallback (<md): image + projected markers ─────────── */
function FlatMapFallback({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <img
        src="/core-fallback.png"
        alt="Intelligence core fallback"
        className="absolute inset-0 h-full w-full animate-core-fallback-pulse object-cover opacity-50"
      />
      <div className="absolute inset-0 bg-gt-void/40" />
      {CONSOLE_AOIS.map((a) => {
        // equirectangular projection into the frame
        const x = ((a.lng + 180) / 360) * 100;
        const y = ((90 - a.lat) / 180) * 100;
        return (
          <div key={a.id} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
            <SpatialPulseMarker
              color={a.id === selectedId ? 'gold' : 'cyan'}
              size={36}
              label={a.name}
              onClick={() => onSelect(a.id)}
            />
          </div>
        );
      })}
    </div>
  );
}

export default function Console() {
  const navigate = useNavigate();
  const { setAOI, setMode, setPhase, setScanProgress, clearLog } = useMission();

  // preselect any pre-existing store AOI (e.g. returning from /scan)
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const storeAoi = useMission.getState().aoi;
    return storeAoi && CONSOLE_AOIS.some((a) => a.id === storeAoi.id) ? storeAoi.id : null;
  });
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [targets, setTargets] = useState<string[]>(['TUNNELS', 'BURIED STRUCTURES']);
  const [depth, setDepth] = useState(40);
  const [sensitivity, setSensitivity] = useState(1);
  const [temporal, setTemporal] = useState('90D');
  const [mode, setModeLocal] = useState<ConsoleMode>(DEFAULT_MODE);
  const [hoverMode, setHoverMode] = useState<ConsoleMode | null>(null);
  const [suffix, setSuffix] = useState('7741');
  const [diving, setDiving] = useState(false);
  const [mobileTab, setMobileTab] = useState<'params' | 'mode'>('params');

  const [connector, setConnector] = useState<{ id: string; d: string; ex: number; ey: number } | null>(null);
  const [fire, setFire] = useState<{ key: number; d: string } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const modePanelRef = useRef<HTMLDivElement>(null);
  const launchBtnRef = useRef<HTMLDivElement>(null);
  const markerScreenRef = useRef<MarkerScreen>({ x: 0, y: 0, visible: false, id: null });

  const selectedAoi = CONSOLE_AOIS.find((a) => a.id === selectedId) ?? null;
  const valid = !!selectedAoi && targets.length > 0 && !!mode;
  const scanTint = (hoverMode ?? mode).tint;

  // Esc clears the AOI selection
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopoverOpen(false);
        setSelectedId(null);
        setAOI(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setAOI]);

  /* synaptic dash: marker → launch bar (700ms) + neural-canvas pulse */
  const fireSynaptic = useCallback(() => {
    const stage = stageRef.current;
    const root = rootRef.current;
    const btn = launchBtnRef.current;
    if (!stage || !root || !btn) return;
    const sr = stage.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const m = markerScreenRef.current;
    const x1 = sr.left - rr.left + m.x;
    const y1 = sr.top - rr.top + m.y;
    const x2 = br.left - rr.left + br.width / 2;
    const y2 = br.top - rr.top + br.height / 2;
    const d = `M ${x1} ${y1} C ${x1 + (x2 - x1) * 0.35} ${y1 + 60}, ${x2 - (x2 - x1) * 0.25} ${y2 - 90}, ${x2} ${y2}`;
    const key = Date.now();
    setFire({ key, d });
    window.setTimeout(() => setFire((f) => (f && f.key === key ? null : f)), 1200);
    window.dispatchEvent(
      new CustomEvent('gt-neural-pulse', {
        detail: { x: sr.left + m.x, y: sr.top + m.y, color: '55,230,255' },
      }),
    );
  }, []);

  const handleSelect = useCallback(
    (id: string | null) => {
      if (id && id === selectedId) {
        setPopoverOpen(true); // second click → region intel popover
        return;
      }
      setPopoverOpen(false);
      setSelectedId(id);
      const aoi = CONSOLE_AOIS.find((a) => a.id === id) ?? null;
      setAOI(aoi ? toStoreAOI(aoi) : null);
      if (aoi) window.setTimeout(fireSynaptic, 480); // fire once the fly-to lands
    },
    [selectedId, setAOI, fireSynaptic],
  );

  const handleMode = useCallback(
    (m: ConsoleMode) => {
      setModeLocal(m);
      setMode(m.storeMode);
    },
    [setMode],
  );

  /* hover connector dash: mode row → globe center (600ms, teal) */
  const onHoverRow = useCallback((m: ConsoleMode | null, el: HTMLButtonElement | null) => {
    setHoverMode(m);
    const root = rootRef.current;
    const stage = stageRef.current;
    const panel = modePanelRef.current;
    if (!m || !el || !root || !stage || !panel) {
      setConnector(null);
      return;
    }
    const rr = root.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const pr = panel.getBoundingClientRect();
    const x1 = pr.left - rr.left;
    const y1 = er.top - rr.top + er.height / 2;
    const x2 = sr.left - rr.left + sr.width / 2;
    const y2 = sr.top - rr.top + sr.height / 2;
    const d = `M ${x1} ${y1} C ${x1 - 90} ${y1}, ${x2 + 130} ${y2}, ${x2} ${y2}`;
    setConnector({ id: m.id, d, ex: x2, ey: y2 });
  }, []);

  /* hold-to-charge complete → flash + camera dive → /scan */
  const launch = useCallback(() => {
    if (!valid || diving) return;
    setPopoverOpen(false);
    setDiving(true);
    setPhase('SCAN');
    clearLog();
    setScanProgress(0, 0);
    window.setTimeout(() => navigate('/scan'), 1250);
  }, [valid, diving, navigate, setPhase, clearLog, setScanProgress]);

  const toggleTarget = (id: string) =>
    setTargets((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  const dissolve = diving ? 'opacity-0' : 'opacity-100';

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-[calc(100dvh-44px-30px)] flex-col overflow-y-auto md:h-[calc(100dvh-44px-30px)] md:overflow-hidden"
    >
      {/* ── Section 1: stage header (48px) ─────────────────────────────── */}
      <div className={cn('flex h-12 shrink-0 items-center justify-between px-4 lg:px-6 transition-opacity duration-500', dissolve)}>
        <motion.span
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist"
        >
          {'// MISSION CONSOLE — DESIGNATE PARAMETERS'}
        </motion.span>
        <div className="flex items-center gap-4">
          <span className="font-mono text-[11px] tracking-wider text-gt-gold">
            MISSION <ScrambleText key={suffix} text={`GT-OP-${suffix}`} duration={600} stagger={25} />
          </span>
          <button
            type="button"
            onClick={() => setSuffix(String(7742 + Math.floor(Math.random() * 250)))}
            className="flex items-center gap-1.5 rounded-chip border border-gt-line px-2 py-1 font-mono text-[9px] font-medium uppercase tracking-label text-gt-mist transition-colors duration-micro hover:border-gt-line-glow hover:text-gt-cyan"
          >
            <RotateCcw size={10} />
            REGENERATE
          </button>
        </div>
      </div>

      {/* ── triptych body ──────────────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 md:flex-row lg:px-6">
        {/* left: mission parameters */}
        <aside
          className={cn(
            'hidden w-[260px] shrink-0 transition-opacity duration-500 md:block xl:w-[300px]',
            dissolve,
          )}
        >
          <MissionParameters
            targets={targets}
            onToggleTarget={toggleTarget}
            depth={depth}
            onDepth={setDepth}
            sensitivity={sensitivity}
            onSensitivity={setSensitivity}
            temporal={temporal}
            onTemporal={setTemporal}
          />
        </aside>

        {/* center: AOI globe stage */}
        <div
          ref={stageRef}
          className="relative h-[46dvh] min-h-[320px] md:h-auto md:min-h-0 md:flex-1"
        >
          {/* faint cyan haze behind the globe (design.md §2.2) */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 animate-haze-breathe rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(55,230,255,0.07), transparent 65%)' }}
          />
          {/* desktop 3D globe */}
          <div className="absolute inset-0 hidden md:block">
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center">
                  <img
                    src="/core-fallback.png"
                    alt="Intelligence core loading"
                    className="h-3/4 w-3/4 animate-core-fallback-pulse object-contain opacity-70"
                  />
                </div>
              }
            >
              <ConsoleGlobe
                aois={CONSOLE_AOIS}
                selectedId={selectedId}
                onSelect={handleSelect}
                scanTint={scanTint}
                diving={diving}
                markerScreenRef={markerScreenRef}
              />
            </Suspense>
            {/* overlays tracking the 3D marker */}
            <LockBrackets markerScreenRef={markerScreenRef} active={!!selectedAoi && !diving} />
            <AnimatePresence>
              {popoverOpen && selectedAoi && (
                <AoiPopover
                  markerScreenRef={markerScreenRef}
                  aoi={selectedAoi}
                  onConfirm={() => {
                    setPopoverOpen(false);
                    fireSynaptic();
                  }}
                  onClose={() => setPopoverOpen(false)}
                />
              )}
            </AnimatePresence>
          </div>
          {/* mobile flat map */}
          <div className="absolute inset-0 md:hidden">
            <FlatMapFallback selectedId={selectedId} onSelect={handleSelect} />
          </div>

          {/* AOI readout chip (bottom-left) */}
          <div className="pointer-events-none absolute bottom-4 left-4 z-20">
            <AnimatePresence mode="wait">
              {selectedAoi ? (
                <motion.div
                  key={selectedAoi.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="clip-notch holo-surface px-4 py-3"
                >
                  <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-platinum">
                    {selectedAoi.name}
                  </div>
                  <div className="mt-1 font-mono text-[10px] tabular-nums text-gt-cyan">
                    {selectedAoi.lat.toFixed(2)}°N {selectedAoi.lng.toFixed(2)}°E
                    <span className="ml-3 text-gt-dim">EST. AREA</span>
                    <span className="ml-1 text-gt-mist">{selectedAoi.areaKm2} KM²</span>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="font-mono text-[9px] uppercase tracking-label text-gt-dim"
                >
                  ▸ DRAG TO ORBIT — SELECT A PULSE MARKER TO DESIGNATE AOI
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* right: detection mode */}
        <aside
          ref={modePanelRef}
          className={cn(
            'hidden w-[260px] shrink-0 transition-opacity duration-500 md:block xl:w-[300px]',
            dissolve,
          )}
        >
          <DetectionModes mode={mode} onSelect={handleMode} onHoverRow={onHoverRow} />
        </aside>

        {/* mobile tabbed bottom sheet */}
        <div className={cn('md:hidden', dissolve)}>
          <div className="mb-2 flex gap-2">
            {(['params', 'mode'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setMobileTab(t)}
                className={cn(
                  'h-7 flex-1 rounded-chip border font-mono text-[10px] uppercase tracking-label',
                  mobileTab === t
                    ? 'border-gt-cyan bg-gt-cyan/[0.08] text-gt-cyan'
                    : 'border-gt-line text-gt-mist',
                )}
              >
                {t === 'params' ? 'PARAMETERS' : 'MODE'}
              </button>
            ))}
          </div>
          <div className="max-h-[46dvh] overflow-y-auto">
            {mobileTab === 'params' ? (
              <MissionParameters
                targets={targets}
                onToggleTarget={toggleTarget}
                depth={depth}
                onDepth={setDepth}
                sensitivity={sensitivity}
                onSensitivity={setSensitivity}
                temporal={temporal}
                onTemporal={setTemporal}
              />
            ) : (
              <DetectionModes mode={mode} onSelect={handleMode} onHoverRow={onHoverRow} />
            )}
          </div>
        </div>
      </div>

      {/* ── Section 5: launch bar (72px) ───────────────────────────────── */}
      <div className={cn('shrink-0 px-4 pb-4 pt-4 transition-opacity duration-500 lg:px-6', dissolve)}>
        <LaunchBar
          aoi={selectedAoi}
          targetCount={targets.length}
          depth={depth}
          mode={mode}
          valid={valid}
          onLaunch={launch}
          buttonRef={launchBtnRef}
        />
      </div>

      {/* hover connector dash (mode row → globe) */}
      {connector && (
        <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full">
          <defs>
            <linearGradient id="gt-conn-grad" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#17D4C0" stopOpacity="0.9" />
              <stop offset="1" stopColor="#17D4C0" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            key={connector.id}
            d={connector.d}
            fill="none"
            stroke="url(#gt-conn-grad)"
            strokeWidth="1"
            strokeDasharray="5 6"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.circle
            cx={connector.ex}
            cy={connector.ey}
            r="2.5"
            fill="#17D4C0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.9 }}
            transition={{ delay: 0.5, duration: 0.2 }}
          />
        </svg>
      )}

      {/* synaptic fire: marker → launch bar */}
      {fire && (
        <svg key={fire.key} className="pointer-events-none absolute inset-0 z-30 h-full w-full">
          <defs>
            <linearGradient id="gt-fire-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#17D4C0" />
              <stop offset="0.6" stopColor="#37E6FF" />
              <stop offset="1" stopColor="#D9B45B" />
            </linearGradient>
          </defs>
          <motion.path
            d={fire.d}
            fill="none"
            stroke="url(#gt-fire-grad)"
            strokeWidth="1.5"
            initial={{ pathLength: 0, opacity: 1 }}
            animate={{ pathLength: 1, opacity: [1, 1, 0] }}
            transition={{
              pathLength: { duration: 0.7, ease: 'easeInOut' },
              opacity: { duration: 0.4, delay: 0.75 },
            }}
          />
        </svg>
      )}

      {/* launch: whiteout-cyan pulse flash → dissolve to void */}
      <AnimatePresence>
        {diving && (
          <>
            <motion.div
              key="flash"
              className="pointer-events-none fixed inset-0 z-[70]"
              style={{ background: 'radial-gradient(circle at 50% 45%, rgba(55,230,255,0.85), rgba(55,230,255,0.15) 55%, transparent 75%)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.5, times: [0, 0.4, 1], ease: 'easeOut' }}
            />
            <motion.div
              key="void"
              className="pointer-events-none fixed inset-0 z-[65] bg-gt-void"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1.05, delay: 0.15, ease: [0.65, 0, 0.35, 1] }}
            />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
