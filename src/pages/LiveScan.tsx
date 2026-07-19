import { LtrData } from "../components/LtrData";
import { PipelineStepper } from "../components/PipelineStepper";
import { SectionHeader } from "../components/SectionHeader";
import { StateMachineBadge } from "../components/StateMachineBadge";
import { StatCard } from "../components/StatCard";
import { useLanguage } from "../i18n/LanguageContext";
import { useMissionStore } from "../store/useMissionStore";
import type { MissionData } from "../types";

export function LiveScan({ data }: { data: MissionData }) {
  const { t } = useLanguage();
  const scanState = useMissionStore((state) => state.scanState);
  const beginScan = useMissionStore((state) => state.beginScan);
  const hotspots = data.geoPatches.filter((patch) => patch.severity === "hotspot" || patch.severity === "critical");

  return (
    <div>
      <SectionHeader eyebrow={t("live.eyebrow")} title={t("live.title")}>
        <button className="command-button" onClick={beginScan}>
          {t("overview.initiate")}
        </button>
      </SectionHeader>

      <div className="stat-row grid lg:grid-cols-[1fr_1fr_1fr_auto]">
        <StatCard
          label={t("live.pipelineState")}
          value={t(`state.${scanState}`)}
          provenance={<>{t("overview.asOf")} <LtrData>{data.asOf}</LtrData></>}
        />
        <StatCard
          label={t("live.featureFamilies")}
          value={10}
          provenance={<>{t("overview.model")} <LtrData>{data.metrics.version}</LtrData></>}
        />
        <StatCard label={t("live.resultHotspots")} value={hotspots.length} provenance={t("live.secureGridOutput")} />
        <StateMachineBadge state={scanState} />
      </div>

      <div className="mt-6">
        <PipelineStepper experts={data.experts} />
      </div>
    </div>
  );
}
