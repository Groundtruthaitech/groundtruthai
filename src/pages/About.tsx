import { LtrData } from "../components/LtrData";
import { SectionHeader } from "../components/SectionHeader";
import { useLanguage } from "../i18n/LanguageContext";
import type { MissionData } from "../types";

export function About({ data }: { data: MissionData }) {
  const { t } = useLanguage();

  return (
    <div>
      <SectionHeader eyebrow={t("about.eyebrow")} title={t("app.name")} />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <section className="panel panel-cut p-6">
          <div className="tracked-label">{t("about.mission")}</div>
          <p className="body-copy mt-4 max-w-3xl">
            {t("about.missionBody1")}
          </p>
          <p className="body-copy mt-6 max-w-3xl">
            {t("about.missionBody2")}
          </p>
        </section>

        <section className="panel panel-cut p-6">
          <div className="tracked-label">{t("about.build")}</div>
          <dl className="mt-4 space-y-4">
            <Row label={t("about.dataMode")} value={data.source} />
            <Row label={t("about.model")} value={data.metrics.version} />
            <Row label={t("about.trainingDate")} value={data.metrics.trainedOn} />
            <Row label={t("about.coordinatePolicy")} value={`${data.secureGridKm}${t("about.secureSnap")}`} />
          </dl>
        </section>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[130px_minmax(0,1fr)] gap-4 border-t border-surface-line pt-4">
      <dt className="tracked-label">{label}</dt>
      <dd className="text-right font-mono text-[11px] uppercase tracking-[0.08em] text-bone">
        <LtrData>{value}</LtrData>
      </dd>
    </div>
  );
}
