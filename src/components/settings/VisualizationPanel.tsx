/**
 * VisualizationPanel — settings.md §3: terrain exaggeration (live wireframe
 * preview), scan beam intensity, particle density, accent grade (global CSS-var
 * swap + neural-canvas ripple — the showpiece), bloom toggle.
 */
import HoloPanel from '@/components/HoloPanel';
import { ControlRow, RailSlider, SegmentedControl, SynapticFlash, ToggleNode } from '@/components/settings/controls';
import { useSynapticFlash } from '@/components/settings/useSynapticFlash';
import { fireNeuralPulse, useSystem } from '@/components/settings/systemStore';
import type { AccentGrade, ParticleDensity, PowerMode } from '@/components/settings/systemStore';
import { cn } from '@/lib/utils';

const PARTICLE_OPTIONS: readonly ParticleDensity[] = ['LOW', 'MEDIUM', 'HIGH'];
const POWER_OPTIONS: readonly PowerMode[] = ['AUTO', 'LOW', 'HIGH'];
const ACCENT_OPTIONS: { id: AccentGrade; swatches: [string, string]; pulse: string }[] = [
  { id: 'CYAN/TEAL', swatches: ['#37E6FF', '#17D4C0'], pulse: '55,230,255' },
  { id: 'TEAL/GOLD', swatches: ['#17D4C0', '#D9B45B'], pulse: '217,180,91' },
  { id: 'MONO PLATINUM', swatches: ['#E6EEF7', '#9FB2C8'], pulse: '230,238,247' },
];

/* ── 64×40 mini terrain wireframe that deforms live with exaggeration ──── */
function TerrainPreview({ exaggeration }: { exaggeration: number }) {
  const W = 64;
  const H = 40;
  const base = [0.62, 0.5, 0.68, 0.42, 0.58, 0.38, 0.55, 0.46, 0.64, 0.52, 0.66, 0.48, 0.6];
  const lines = [0, 0.33, 0.66].map((off) =>
    base
      .map((b, i) => {
        const x = (i / (base.length - 1)) * W;
        const depth = 1 - off * 0.55;
        const y = H - 6 - (b * depth + off * 0.16) * (exaggeration / 3) * (H - 8) * (1.6 - off * 0.4);
        return `${x.toFixed(1)},${Math.min(H - 3, Math.max(2, y)).toFixed(1)}`;
      })
      .join(' '),
  );
  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      className="shrink-0 rounded-chip border border-gt-line bg-gt-void/70"
      aria-hidden
    >
      {lines.map((pts, i) => (
        <polyline
          key={i}
          points={pts}
          fill="none"
          stroke={i === 0 ? 'var(--gt-teal)' : 'var(--gt-dim)'}
          strokeWidth="1"
          opacity={1 - i * 0.28}
        />
      ))}
    </svg>
  );
}

export default function VisualizationPanel({ delay = 0 }: { delay?: number }) {
  const terrainExaggeration = useSystem((s) => s.terrainExaggeration);
  const scanBeamIntensity = useSystem((s) => s.scanBeamIntensity);
  const particleDensity = useSystem((s) => s.particleDensity);
  const accentGrade = useSystem((s) => s.accentGrade);
  const bloom = useSystem((s) => s.bloom);
  const powerMode = useSystem((s) => s.powerMode);
  const patch = useSystem((s) => s.patch);
  const notify = useSystem((s) => s.notify);
  const [fireKey, fire] = useSynapticFlash();

  return (
    <HoloPanel title="VISUALIZATION" shimmer delay={delay} className="relative">
      <SynapticFlash fireKey={fireKey} />
      <div className="flex flex-col gap-5">
        <ControlRow
          label="TERRAIN EXAGGERATION"
          readout={<span className="font-mono text-[11px] tabular-nums text-gt-cyan">×{terrainExaggeration.toFixed(1)}</span>}
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <RailSlider
                ariaLabel="terrain exaggeration"
                min={1}
                max={3}
                step={0.1}
                value={terrainExaggeration}
                ticks={[1 / 2]}
                onChange={(v) => {
                  patch({ terrainExaggeration: v });
                  fire();
                }}
                onCommit={() => notify('VISUALIZATION STATE PRESERVED ◈')}
              />
            </div>
            <TerrainPreview exaggeration={terrainExaggeration} />
          </div>
        </ControlRow>

        <ControlRow
          label="SCAN BEAM INTENSITY"
          readout={<span className="font-mono text-[11px] tabular-nums text-gt-cyan">{scanBeamIntensity}</span>}
        >
          <RailSlider
            ariaLabel="scan beam intensity"
            min={0}
            max={100}
            value={scanBeamIntensity}
            ticks={[0.25, 0.5, 0.75]}
            onChange={(v) => {
              patch({ scanBeamIntensity: v });
              fire();
            }}
            onCommit={() => notify('VISUALIZATION STATE PRESERVED ◈')}
          />
        </ControlRow>

        <ControlRow label="PARTICLE DENSITY">
          <SegmentedControl
            id="particles"
            options={PARTICLE_OPTIONS}
            value={particleDensity}
            onChange={(v) => {
              patch({ particleDensity: v });
              fire();
              notify('VISUALIZATION STATE PRESERVED ◈');
            }}
          />
          {particleDensity === 'HIGH' && (
            <p className="mt-2 font-mono text-[9.5px] text-gt-gold/80">HIGH may impact integrated GPUs.</p>
          )}
        </ControlRow>

        <ControlRow label="RENDER POWER">
          <SegmentedControl
            id="render-power"
            options={POWER_OPTIONS}
            value={powerMode}
            onChange={(value) => {
              patch({ powerMode: value });
              fire();
              notify('RENDER BUDGET UPDATED ◈');
            }}
          />
          <p className="mt-2 font-mono text-[9.5px] text-gt-dim">LOW caps pixel ratio and disables bloom.</p>
        </ControlRow>

        <ControlRow label="ACCENT GRADE">
          <div className="flex gap-2">
            {ACCENT_OPTIONS.map((opt) => {
              const active = accentGrade === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    patch({ accentGrade: opt.id });
                    fire();
                    fireNeuralPulse(opt.pulse);
                    notify('ACCENT GRADE RE-TINTED ◈');
                  }}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-1.5 rounded-chip border px-2 py-2 font-mono text-[9.5px] font-medium uppercase tracking-label transition-all duration-micro',
                    active
                      ? 'border-gt-line-glow bg-gt-slate text-gt-platinum shadow-holo-glow'
                      : 'border-gt-line text-gt-dim hover:border-gt-line-glow hover:text-gt-mist',
                  )}
                >
                  <span className="flex -space-x-1">
                    <span className="h-2 w-2 rounded-full border border-gt-void" style={{ background: opt.swatches[0] }} />
                    <span className="h-2 w-2 rounded-full border border-gt-void" style={{ background: opt.swatches[1] }} />
                  </span>
                  {opt.id}
                </button>
              );
            })}
          </div>
        </ControlRow>

        <ToggleNode
          checked={bloom}
          onChange={(b) => {
            patch({ bloom: b });
            fire();
            notify('VISUALIZATION STATE PRESERVED ◈');
          }}
          label="BLOOM"
          note="WebGL post-processing glow."
        />
      </div>
    </HoloPanel>
  );
}
