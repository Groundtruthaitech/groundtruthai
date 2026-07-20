/**
 * Layout — GROUNDTRUTH app shell (design.md §4).
 * CHILDREN pattern: renders `{children}` — App.tsx MUST wrap `<Routes>`
 * (see react-dev.md "Layout + routing contract").
 *
 * Shell mode (all /app modules): fixed SystemStrip (44px top) + NeuralRail
 * (76px left) + DiagnosticsRibbon (30px bottom). The content slot owns ALL
 * matching offsets (pt-[44px] pl-[76px] pb-[30px]) — pages must NOT add
 * nav-height compensation (react-dev "Navbar positioning contract").
 *
 * Shell-less mode: route `/` (home) bypasses the shell automatically —
 * it renders its own minimal nav and background. Override with `shell`.
 *
 * Also mounts global systems: NeuralBackground canvas (shell mode),
 * custom Cursor, CommandPalette (⌘K).
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import Navbar from '@/components/Navbar';
import DiagnosticsRibbon from '@/components/DiagnosticsRibbon';
import NeuralBackground from '@/components/NeuralBackground';
import Cursor from '@/components/Cursor';
import CommandPalette from '@/components/CommandPalette';
import RuntimeModeBadge from '@/components/RuntimeModeBadge';
import ScientificDispositionBanner from '@/components/ScientificDispositionBanner';

interface LayoutProps {
  children: ReactNode;
  /** Force shell on/off. Default: auto (off only for `/`). */
  shell?: boolean;
}

export default function Layout({ children, shell }: LayoutProps) {
  const { pathname } = useLocation();
  const useShell = shell ?? pathname !== '/';

  // restore scroll position on route change (app modules don't window-scroll,
  // but home does — always reset to top on navigation)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="relative min-h-[100dvh] bg-gt-void text-gt-platinum">
      <Cursor />
      <CommandPalette />
      <ScientificDispositionBanner />
      {useShell ? (
        <>
          <NeuralBackground opacity={0.35} zIndex={0} />
          <Navbar />
          <main className="relative z-10 min-h-[100dvh] pb-[30px] pl-[76px] pt-[44px]">
            {children}
          </main>
          <DiagnosticsRibbon />
        </>
      ) : (
        <>
          <RuntimeModeBadge className="fixed right-4 top-4 z-[70]" />
          <main className="relative z-10">{children}</main>
        </>
      )}
    </div>
  );
}
