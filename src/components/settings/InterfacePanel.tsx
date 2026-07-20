/**
 * InterfacePanel — settings.md §1: theme intensity, neural background density,
 * motion intensity, cursor style, diagnostics ribbon. Every change fires a
 * synaptic dash to the header; the affected system reacts within 150ms.
 */
import HoloPanel from '@/components/HoloPanel';
import { ControlRow, RailSlider, SegmentedControl, SynapticFlash, ToggleNode } from '@/components/settings/controls';
import { useSynapticFlash } from '@/components/settings/useSynapticFlash';
import { useSystem } from '@/components/settings/systemStore';
import type { CursorStyle, MotionIntensity, ThemeIntensity } from '@/components/settings/systemStore';

const THEME_OPTIONS: readonly ThemeIntensity[] = ['VOID', 'ABYSS'];
const MOTION_OPTIONS: readonly MotionIntensity[] = ['FULL', 'REDUCED', 'CINEMATIC'];
const CURSOR_OPTIONS: readonly CursorStyle[] = ['RETICLE', 'MINIMAL', 'NATIVE'];

export default function InterfacePanel({ delay = 0 }: { delay?: number }) {
  const themeIntensity = useSystem((s) => s.themeIntensity);
  const neuralDensity = useSystem((s) => s.neuralDensity);
  const motionIntensity = useSystem((s) => s.motionIntensity);
  const cursorStyle = useSystem((s) => s.cursorStyle);
  const ribbonVisible = useSystem((s) => s.ribbonVisible);
  const patch = useSystem((s) => s.patch);
  const notify = useSystem((s) => s.notify);
  const [fireKey, fire] = useSynapticFlash();

  const structural = () => {
    fire();
    notify('INTERFACE STATE PRESERVED ◈');
  };

  return (
    <HoloPanel title="INTERFACE" shimmer delay={delay} className="relative">
      <SynapticFlash fireKey={fireKey} />
      <div className="flex flex-col gap-5">
        <ControlRow label="THEME INTENSITY">
          <SegmentedControl
            id="theme"
            options={THEME_OPTIONS}
            value={themeIntensity}
            onChange={(v) => {
              patch({ themeIntensity: v });
              structural();
            }}
          />
        </ControlRow>

        <ControlRow
          label="NEURAL BACKGROUND DENSITY"
          readout={
            neuralDensity === 0 ? (
              <span className="font-mono text-[10px] uppercase tracking-label text-gt-alert">BACKGROUND DORMANT</span>
            ) : (
              <span className="font-mono text-[11px] tabular-nums text-gt-cyan">{neuralDensity}</span>
            )
          }
        >
          <RailSlider
            ariaLabel="neural background density"
            min={0}
            max={100}
            value={neuralDensity}
            ticks={[0.25, 0.5, 0.75]}
            onChange={(v) => {
              patch({ neuralDensity: v });
              fire();
            }}
            onCommit={() => notify('INTERFACE STATE PRESERVED ◈')}
          />
        </ControlRow>

        <ControlRow label="MOTION INTENSITY">
          <SegmentedControl
            id="motion"
            options={MOTION_OPTIONS}
            value={motionIntensity}
            onChange={(v) => {
              patch({ motionIntensity: v });
              structural();
            }}
          />
        </ControlRow>

        <ControlRow label="CURSOR STYLE">
          <div className="flex gap-2">
            {CURSOR_OPTIONS.map((c) => {
              const active = cursorStyle === c;
              return (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    patch({ cursorStyle: c });
                    structural();
                  }}
                  className={
                    active
                      ? 'flex-1 rounded-chip border border-gt-cyan/50 bg-gt-cyan/10 px-2 py-1.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-cyan transition-colors duration-micro'
                      : 'flex-1 rounded-chip border border-gt-line px-2 py-1.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-dim transition-colors duration-micro hover:border-gt-line-glow hover:text-gt-mist'
                  }
                >
                  {c}
                </button>
              );
            })}
          </div>
        </ControlRow>

        <ToggleNode
          checked={ribbonVisible}
          onChange={(b) => {
            patch({ ribbonVisible: b });
            structural();
          }}
          label="DIAGNOSTICS RIBBON"
          note="Bottom telemetry strip — throughput, synaptic pulses, seal status."
        />
      </div>
    </HoloPanel>
  );
}
