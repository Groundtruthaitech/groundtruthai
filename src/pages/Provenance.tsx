import { LtrData } from "../components/LtrData";
import { SectionHeader } from "../components/SectionHeader";
import { WhatThisMeans } from "../components/WhatThisMeans";
import { useLanguage } from "../i18n/LanguageContext";
import type { MissionData } from "../types";

export function Provenance({ data }: { data: MissionData }) {
  const { t, tList } = useLanguage();
  const pipeline = tList("provenance.pipeline");

  return (
    <div>
      <SectionHeader eyebrow={t("provenance.eyebrow")} title={t("provenance.title")} />

      <section className="panel panel-cut p-6">
        <div className="tracked-label">{t("provenance.pipelineDiagram")}</div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-7">
          {pipeline.map((item, index) => (
            <div key={item} className="border border-surface-line bg-surface/50 p-4">
              <div className="micro-caption text-thermal">
                {t("provenance.stage")} <LtrData>{index + 1}</LtrData>
              </div>
              <div className="section-title mt-4">
                {item}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="panel panel-cut p-6">
          <div className="tracked-label">{t("provenance.ethical")}</div>
          <p className="body-copy mt-4">
            {t("provenance.ethicalBody")}
          </p>
        </section>

        <section className="panel panel-cut p-6">
          <div className="tracked-label">{t("provenance.disclosure")}</div>
          <div className="mt-4 inline-block border border-thermal/60 bg-thermal/10 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-thermal">
            {t("provenance.patent")}
          </div>
          <p className="body-copy mt-4">
            {t("provenance.disclosureBody")}
          </p>
          <div className="micro-caption mt-4">
            {t("provenance.mockData")} <LtrData>{data.asOf}</LtrData> // {t("overview.model")} <LtrData>{data.metrics.version}</LtrData>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <WhatThisMeans topic="reproducibility" />
        <WhatThisMeans topic="hashVerification" />
      </div>
    </div>
  );
}
