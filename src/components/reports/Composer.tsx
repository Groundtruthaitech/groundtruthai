/**
 * Composer — sticky report composer panel, 320px (reports.md §6).
 * Section toggles (node checkboxes), format select, classification chips,
 * live estimate (scramble-updates), hold-to-charge COMPILE. After the
 * compile sequence the button becomes a gold DOWNLOAD + ghost link to
 * the Export Center.
 */
import { Link } from 'react-router-dom';
import ChargeButton from '@/components/ChargeButton';
import HoloPanel from '@/components/HoloPanel';
import Scramble from '@/components/anomalies/Scramble';
import type { Classification, CompileState, FormatKey } from '@/components/reports/compile';
import { CLASSIFICATIONS, FORMATS, SECTIONS } from '@/components/reports/compile';
import { cn } from '@/lib/utils';

interface ComposerProps {
  sections: Record<string, boolean>;
  onToggleSection: (key: string) => void;
  format: FormatKey;
  onFormat: (f: FormatKey) => void;
  classification: Classification;
  onClassification: (c: Classification) => void;
  estimate: { pages: number; mb: number };
  compileState: CompileState;
  onCompile: () => void;
  onDownload: () => void;
}

const labelCls = 'mb-2 font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim';

export default function Composer({
  sections,
  onToggleSection,
  format,
  onFormat,
  classification,
  onClassification,
  estimate: est,
  compileState,
  onCompile,
  onDownload,
}: ComposerProps) {
  return (
    <HoloPanel title="REPORT COMPOSER" notched glass className="w-full" bodyClassName="flex flex-col gap-5 px-4 py-4">
      {/* section toggles */}
      <div>
        <div className={labelCls}>SECTIONS</div>
        <div className="flex flex-col gap-1">
          {SECTIONS.map((s) => {
            const on = sections[s.key];
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => onToggleSection(s.key)}
                aria-pressed={on}
                className="group flex h-7 items-center gap-2.5 rounded-chip px-1.5 transition-colors duration-micro hover:bg-gt-slate/60"
              >
                <span
                  className={cn(
                    'flex h-3 w-3 items-center justify-center rounded-[2px] border transition-all duration-micro',
                    on ? 'border-gt-teal bg-gt-teal/15' : 'border-gt-dim',
                  )}
                >
                  <span className={cn('block h-1.5 w-1.5 rounded-[1px] transition-all duration-micro', on ? 'bg-gt-teal shadow-teal-glow' : 'bg-transparent')} />
                </span>
                <span
                  className={cn(
                    'font-mono text-[9px] font-medium uppercase tracking-[0.16em] transition-colors duration-micro',
                    on ? 'text-gt-mist group-hover:text-gt-platinum' : 'text-gt-dim',
                  )}
                >
                  {s.label}
                </span>
                {s.note && (
                  <span className="ml-auto font-mono text-[9px] tracking-[0.12em] text-gt-dim">{s.note}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* format select */}
      <div>
        <div className={labelCls}>FORMAT</div>
        <div className="flex gap-1.5">
          {FORMATS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => onFormat(f.key)}
              aria-pressed={format === f.key}
              className={cn(
                'flex-1 rounded-chip border px-1 py-1.5 font-mono text-[8.5px] font-medium uppercase tracking-[0.12em] transition-all duration-micro',
                format === f.key
                  ? 'border-gt-cyan/70 bg-gt-cyan/[0.08] text-gt-cyan'
                  : 'border-gt-line text-gt-dim hover:border-gt-line-glow hover:text-gt-mist',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* classification */}
      <div>
        <div className={labelCls}>CLASSIFICATION</div>
        <div className="flex flex-col gap-1.5">
          {CLASSIFICATIONS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => onClassification(c.key)}
              aria-pressed={classification === c.key}
              className={cn(
                'flex items-center gap-2 rounded-chip border px-2 py-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.16em] transition-all duration-micro',
                classification === c.key
                  ? 'bg-gt-slate/50'
                  : 'border-gt-line text-gt-dim hover:border-gt-line-glow hover:text-gt-mist',
              )}
              style={classification === c.key ? { borderColor: c.hex, color: c.hex } : undefined}
            >
              <span
                className="block h-1 w-1 rounded-full"
                style={{ background: classification === c.key ? c.hex : 'var(--gt-dim)' }}
              />
              {c.key}
            </button>
          ))}
        </div>
      </div>

      {/* estimate */}
      <div className="border-t border-gt-line pt-3 font-mono text-[10px] tracking-[0.14em] text-gt-dim">
        EST. <Scramble text={`${est.pages} PAGES · ${est.mb} MB`} duration={450} className="text-gt-mist" />
      </div>

      {/* compile / download */}
      {compileState === 'done' ? (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onDownload}
            className="clip-notch flex h-11 items-center justify-center gap-2 border border-gt-gold/80 bg-gt-gold/[0.08] font-mono text-[11px] font-medium uppercase tracking-label text-gt-gold transition-colors duration-micro hover:bg-gt-gold/[0.16]"
          >
            DOWNLOAD {(est.mb + 0.2).toFixed(1)} MB ⭳
          </button>
          <Link
            to="/export"
            className="flex h-9 items-center justify-center rounded-chip border border-gt-line font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-gt-mist transition-colors duration-micro hover:border-gt-cyan/60 hover:text-gt-cyan"
          >
            SEND TO EXPORT CENTER →
          </Link>
        </div>
      ) : (
        <div className={cn(compileState === 'compiling' && 'pointer-events-none opacity-60')}>
          <ChargeButton
            label={compileState === 'compiling' ? 'COMPILING…' : 'COMPILE REPORT ▸'}
            onCharge={onCompile}
            className="w-full"
          />
        </div>
      )}
    </HoloPanel>
  );
}
