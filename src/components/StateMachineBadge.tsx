import type { ScanState } from "../types";
import { useLanguage } from "../i18n/LanguageContext";

const states: ScanState[] = ["idle", "scanning", "complete"];

export function StateMachineBadge({ state }: { state: ScanState }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-surface-line px-4 py-4">
      {states.map((item, index) => {
        const active = item === state;
        return (
          <div key={item} className="flex items-center gap-2">
            <span
              className={[
                "border px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.04em]",
                active
                  ? "border-thermal bg-thermal/10 text-thermal shadow-thermal"
                  : "border-surface-line bg-surface/30 text-ash"
              ].join(" ")}
            >
              {t(`state.${item}`)}
            </span>
            {index < states.length - 1 && <span className="text-ash/70">/</span>}
          </div>
        );
      })}
    </div>
  );
}
