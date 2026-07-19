import { useLanguage } from "../i18n/LanguageContext";

export type WhatThisMeansTopic =
  | "frozenModel"
  | "featureExtraction"
  | "candidateRanking"
  | "spatialHotspots"
  | "reproducibility"
  | "hashVerification";

/**
 * Short, investor-friendly explanation panel. Content lives in
 * locales/{en,ar}/whatThisMeans.json — see the six required topics there.
 * Presentational only; does not fetch data.
 */
export function WhatThisMeans({ topic }: { topic: WhatThisMeansTopic }) {
  const { t } = useLanguage();

  return (
    <aside className="gt-glass gt-enter rounded-none px-4 py-3">
      <div className="gt-heading text-gt-cyan">{t("whatThisMeans.title")}</div>
      <div className="mt-2 font-sans text-[13px] font-semibold uppercase tracking-[0.04em] text-bone">
        {t(`whatThisMeans.${topic}.title`)}
      </div>
      <p className="gt-muted-copy mt-1">{t(`whatThisMeans.${topic}.body`)}</p>
    </aside>
  );
}
