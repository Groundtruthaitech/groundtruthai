/**
 * Footer — shared minimal footer (design.md §7.1 / home §8).
 * 3 columns over a hairline: brand · mono link grid · integrity.
 * Links hover: text cyan + leading ▸ appears (150ms).
 */
import { Link } from 'react-router-dom';
import IntegritySeal from '@/components/IntegritySeal';

const LINKS: { label: string; to: string }[] = [
  { label: 'MISSION CONSOLE', to: '/console' },
  { label: 'SCAN ENGINE', to: '/scan' },
  { label: 'GEO VIEWER', to: '/viewer' },
  { label: 'ANOMALIES', to: '/anomalies' },
  { label: 'EVIDENCE', to: '/reports' },
  { label: 'INTEGRITY', to: '/integrity' },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-gt-line">
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-10 px-6 py-14 md:grid-cols-3">
        {/* brand */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <img src="/logo-mark.svg" alt="GROUNDTRUTH" className="h-7 w-7" />
            <span className="text-wordmark text-[13px] text-gt-platinum">GROUNDTRUTH AI</span>
          </div>
          <p className="text-[13px] leading-relaxed text-gt-dim">Neural Geospatial Intelligence</p>
          <p className="font-mono text-[10px] uppercase tracking-label text-gt-dim">
            © 2025 GROUNDTRUTH SYSTEMS
          </p>
        </div>

        {/* link grid */}
        <nav aria-label="Footer" className="grid grid-cols-2 content-start gap-x-8 gap-y-3">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="group flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist transition-colors duration-150 hover:text-gt-cyan"
            >
              <span className="w-0 overflow-hidden transition-all duration-150 group-hover:w-3">▸</span>
              {l.label}
            </Link>
          ))}
        </nav>

        {/* integrity */}
        <div className="flex items-start gap-4 md:justify-end">
          <IntegritySeal size={44} state="verified" />
          <div className="flex flex-col gap-1.5 font-mono text-[10px] uppercase tracking-label">
            <span className="text-gt-gold">CHAIN SEALED ◈</span>
            <span className="text-gt-mist">GT-NEXUS v4.2.1</span>
            <span className="text-gt-dim">BUILD 7741.3</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
