/**
 * Navbar — GROUNDTRUTH app-shell navigation (design.md §7.1 + §7.2).
 * This app uses a custom shell instead of a traditional bar:
 *   • SystemStrip — 44px top status bar (wordmark, module, UTC clock, model
 *     version, mini integrity seal, session node id) with a 120px cyan
 *     segment traversing the bottom hairline (12s loop).
 *   • NeuralRail — 76px fixed left rail: a 1px vertical filament with 10 node
 *     glyphs (all routes). Active = filled cyan core + orbiting ring + label;
 *     hover lights teal, label slides in, filament fires a traveling dash.
 *   • Bottom of rail: operator node (OP, gold-rimmed).
 * Both are `fixed`; Layout owns the matching content offsets.
 */
import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  Radar,
  Globe,
  Layers,
  Crosshair,
  FileText,
  ShieldCheck,
  PackageOpen,
  Settings,
  LayoutDashboard,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import IntegritySeal from '@/components/IntegritySeal';
import RuntimeModeBadge from '@/components/RuntimeModeBadge';

/** All app routes in mission-rail order (design.md §7.2). */
export const NAV_ITEMS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'HOME', icon: Home },
  { to: '/console', label: 'CONSOLE', icon: LayoutDashboard },
  { to: '/scan', label: 'SCAN', icon: Radar },
  { to: '/viewer', label: 'VIEWER', icon: Globe },
  { to: '/layers', label: 'LAYERS', icon: Layers },
  { to: '/anomalies', label: 'ANOMALIES', icon: Crosshair },
  { to: '/reports', label: 'REPORTS', icon: FileText },
  { to: '/integrity', label: 'INTEGRITY', icon: ShieldCheck },
  { to: '/export', label: 'EXPORT', icon: PackageOpen },
  { to: '/settings', label: 'SETTINGS', icon: Settings },
];

const MODULE_NAMES: Record<string, string> = {
  '/console': 'MISSION CONSOLE',
  '/scan': 'SCAN ENGINE',
  '/viewer': 'GEO VIEWER',
  '/layers': 'LAYER REVIEW',
  '/anomalies': 'ANOMALY RANKING',
  '/reports': 'EVIDENCE REPORTS',
  '/integrity': 'INTEGRITY AUDIT',
  '/export': 'EXPORT CENTER',
  '/settings': 'SYSTEM CONTROL',
};

/* ── §7.1 System Strip ─────────────────────────────────────────────────── */
export function SystemStrip() {
  const location = useLocation();
  const moduleName = MODULE_NAMES[location.pathname] ?? 'NEURAL CORE';
  const [utc, setUtc] = useState('');

  useEffect(() => {
    const update = () => {
      const d = new Date();
      setUtc(
        `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(
          d.getUTCSeconds(),
        ).padStart(2, '0')} UTC`,
      );
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-[44px] items-center justify-between border-b border-gt-line bg-gt-abyss/85 px-4 backdrop-blur-sm">
      {/* traversing cyan segment on the bottom hairline (12s loop) */}
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-[-1px] left-0 h-px w-[120px] animate-strip-traverse bg-gt-cyan/80"
      />
      <div className="flex items-center gap-3">
        <img src="/logo-mark.svg" alt="GROUNDTRUTH" className="h-5 w-5" />
        <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          <span className="text-gt-platinum">GROUNDTRUTH</span>
          <span className="mx-2 text-gt-dim">{'//'}</span>
          <span className="text-gt-cyan">{moduleName}</span>
        </span>
      </div>
      <div className="flex items-center gap-5 font-mono text-[10px] uppercase tracking-label">
        <RuntimeModeBadge compact className="hidden xl:inline-flex" />
        <span className="hidden tabular-nums text-gt-mist md:inline">{utc}</span>
        <span className="hidden text-gt-dim lg:inline">GT-NEXUS v4.2.1</span>
        <span className="relative inline-flex items-center">
          <IntegritySeal size={18} state="verified" />
          <span
            aria-hidden
            className="absolute inset-0 animate-pulse-ring rounded-full border border-gt-gold [animation-duration:6s]"
          />
        </span>
        <span className="hidden text-gt-mist sm:inline">
          NODE <span className="text-gt-gold">OP-7741</span>
        </span>
      </div>
    </header>
  );
}

/* ── §7.2 Neural Rail ──────────────────────────────────────────────────── */
export function NeuralRail() {
  const location = useLocation();
  const [hovered, setHovered] = useState<string | null>(null);
  const [fire, setFire] = useState<{ from: number; to: number } | null>(null);
  const nodeY = useRef(new Map<string, number>());

  const activeIndex = NAV_ITEMS.findIndex((i) => i.to === location.pathname);
  const hoveredIndex = NAV_ITEMS.findIndex((i) => i.to === hovered);

  const onHover = (to: string | null) => {
    if (to && to !== location.pathname && activeIndex >= 0 && hoveredIndex >= 0) {
      setFire({ from: activeIndex, to: hoveredIndex });
    } else {
      setFire(null);
    }
    setHovered(to);
  };

  return (
    <nav
      aria-label="Neural rail"
      className="fixed bottom-[30px] left-0 top-[44px] z-50 flex w-[76px] flex-col items-center border-r border-gt-line bg-gt-abyss/70 backdrop-blur-sm"
    >
      {/* vertical filament */}
      <div className="relative flex flex-1 flex-col items-center justify-between py-8">
        <span aria-hidden className="absolute bottom-6 left-1/2 top-6 w-px -translate-x-1/2 bg-gt-dim/40" />
        {/* synaptic fire dash between active and hovered node */}
        {fire && (
          <span
            aria-hidden
            className="absolute left-1/2 w-px -translate-x-1/2 bg-[image:var(--gt-grad-filament)] transition-all duration-300 ease-out-expo"
            style={{
              top: `${Math.min(fire.from, fire.to) * 10 + 5}%`,
              height: `${Math.abs(fire.to - fire.from) * 10}%`,
              opacity: 0.9,
            }}
          />
        )}
        {NAV_ITEMS.map((item, i) => {
          const active = item.to === location.pathname;
          const Icon = item.icon;
          return (
            <div
              key={item.to}
              ref={(el) => { if (el) nodeY.current.set(item.to, i); }}
              className="relative"
              style={{ zIndex: 1 }}
            >
              <NavLink
                to={item.to}
                aria-label={item.label}
                onMouseEnter={() => onHover(item.to)}
                onMouseLeave={() => onHover(null)}
                className="group relative flex h-10 w-10 items-center justify-center"
              >
                {/* orbiting ring on active node */}
                {active && (
                  <span
                    aria-hidden
                    className="absolute inset-0 animate-orbit-rotate rounded-full border border-dashed border-gt-cyan/60"
                  />
                )}
                <span
                  className={cn(
                    'flex h-[30px] w-[30px] items-center justify-center rounded-full border transition-all duration-micro',
                    active
                      ? 'border-gt-cyan bg-gt-cyan/15 text-gt-cyan shadow-cyan-glow'
                      : 'border-gt-dim/60 text-gt-dim group-hover:border-gt-teal group-hover:text-gt-teal group-hover:shadow-teal-glow',
                  )}
                >
                  <Icon size={18} strokeWidth={1.5} />
                </span>
              </NavLink>
              {/* label slides in from left */}
              <span
                className={cn(
                  'pointer-events-none absolute left-[46px] top-1/2 -translate-y-1/2 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-label transition-all duration-200 ease-out-expo',
                  active
                    ? 'translate-x-0 text-gt-cyan opacity-100'
                    : hovered === item.to
                      ? 'translate-x-0 text-gt-teal opacity-100'
                      : '-translate-x-2 text-gt-dim opacity-0',
                )}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
      {/* operator node */}
      <div className="pb-4">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full border border-gt-gold/70 font-mono text-[10px] tracking-widest text-gt-gold shadow-gold-glow"
          title="Operator"
        >
          OP
        </div>
      </div>
    </nav>
  );
}

/**
 * Navbar — composite shell navigation: SystemStrip (fixed top, 44px) +
 * NeuralRail (fixed left, 76px). Rendered by Layout; Layout adds the
 * matching pt-[44px] / pl-[76px] content offsets (react-dev navbar contract).
 */
export default function Navbar() {
  return (
    <>
      <SystemStrip />
      <NeuralRail />
    </>
  );
}
