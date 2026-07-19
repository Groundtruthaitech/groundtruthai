import { ExportButton } from "../components/ExportButton";
import { LtrData } from "../components/LtrData";
import { MetricsPanel } from "../components/MetricsPanel";
import { SectionHeader } from "../components/SectionHeader";
import { StatCard } from "../components/StatCard";
import { WhatThisMeans } from "../components/WhatThisMeans";
import { useLanguage } from "../i18n/LanguageContext";
import type { MissionData } from "../types";

export function ModelPerformance({ data }: { data: MissionData }) {
  const { t } = useLanguage();
  const metrics = data.metrics;

  return (
    <div>
      <SectionHeader eyebrow={t("performance.eyebrow")} title={t("performance.title")}>
        <div className="flex flex-wrap gap-4">
          <ExportButton view="model-performance" format="csv" payload={metrics}>
            {t("geospatial.exportCsv")}
          </ExportButton>
          <ExportButton view="model-performance" format="pdf" payload={metrics}>
            {t("geospatial.exportPdf")}
          </ExportButton>
        </div>
      </SectionHeader>

      <div className="stat-row mb-6 grid md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("overview.modelVersion")}
          value={metrics.version}
          provenance={<>{t("overview.trainedOn")} <LtrData>{metrics.trainedOn}</LtrData></>}
        />
        <StatCard
          label={t("performance.macroAuc")}
          value={metrics.logoMacroAUC}
          provenance={<>{t("overview.asOf")} <LtrData>{metrics.asOf}</LtrData></>}
        />
        <StatCard
          label={t("performance.palestineAuc")}
          value={metrics.palestineHoldoutAUC}
          provenance={t("performance.spatialHoldout")}
        />
        <StatCard label={t("performance.evalIntegrity")} value={t("performance.noLeakage")} provenance={<LtrData>{metrics.integrityBadge}</LtrData>} />
      </div>

      <section className="panel panel-cut mb-6 p-4">
        <div className="tracked-label">{t("performance.protocolNotes")}</div>
        <p className="body-copy mt-4">{t("performance.evalProtocolNotes")}</p>
        <p className="body-copy mt-4 text-thermal">{t("performance.thresholdNote")}</p>
      </section>

      <MetricsPanel metrics={metrics} />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <WhatThisMeans topic="frozenModel" />
        <WhatThisMeans topic="candidateRanking" />
      </div>
    </div>
  );
}
