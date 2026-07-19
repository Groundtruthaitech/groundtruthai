import type { ReactNode } from "react";
import { AoiLocator } from "../components/AoiLocator";
import { ExpertRoutingScene } from "../components/ExpertRoutingScene";
import { FeatureDistributionPanel } from "../components/FeatureDistributionPanel";
import { LtrData } from "../components/LtrData";
import { SectionHeader } from "../components/SectionHeader";
import { StatCard } from "../components/StatCard";
import { useLanguage } from "../i18n/LanguageContext";
import { getDisplayCoordinate } from "../lib/accessControl";
import { translateCoordinateReason } from "../lib/coordinateReason";
import { useMissionStore } from "../store/useMissionStore";
import type { MissionData } from "../types";

export function Overview({ data }: { data: MissionData }) {
  const { t } = useLanguage();
  const beginScan = useMissionStore((state) => state.beginScan);
  const selectedExpertId = useMissionStore((state) => state.selectedExpertId);
  const shatteredExpertId = useMissionStore((state) => state.shatteredExpertId);
  const setShatteredExpert = useMissionStore((state) => state.setShatteredExpert);
  const selectedHexId = useMissionStore((state) => state.selectedHexId);
  const secureMode = useMissionStore((state) => state.secureMode);
  const isAuthorized = useMissionStore((state) => state.isAuthorized);

  const hotspots = data.geoPatches.filter((patch) => patch.severity === "hotspot" || patch.severity === "critical");
  const selectedExpert = data.experts.find((expert) => expert.id === selectedExpertId) ?? data.experts[0];
  const shatteredExpert = data.experts.find((expert) => expert.id === shatteredExpertId) ?? null;
  const selectedPatch = data.geoPatches.find((patch) => patch.id === selectedHexId) ?? hotspots[0];
  const selectedPatchExpert = data.experts.find((expert) => expert.id === selectedPatch.expertId);
  const selectedDisplay = getDisplayCoordinate(selectedPatch, {
    secureMode,
    isAuthorized,
    gridKm: data.secureGridKm
  });

  return (
    <div>
      <SectionHeader eyebrow={t("overview.eyebrow")} title={t("overview.title")}>
        <button className="command-button" onClick={beginScan}>
          {t("overview.initiate")}
        </button>
      </SectionHeader>

      <div className="stat-row grid md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("overview.scanned")}
          value={data.geoPatches.length}
          provenance={<>{t("overview.asOf")} <LtrData>{data.asOf}</LtrData></>}
        />
        <StatCard
          label={t("overview.hotspots")}
          value={hotspots.length}
          provenance={<>{t("overview.model")} <LtrData>{data.metrics.version}</LtrData></>}
        />
        <StatCard
          label={t("overview.domains")}
          value={data.experts.length}
          provenance={<>{t("overview.routingLoad")} <LtrData>{data.asOf}</LtrData></>}
        />
        <StatCard
          label={t("overview.modelVersion")}
          value={data.metrics.version}
          provenance={<>{t("overview.trainedOn")} <LtrData>{data.metrics.trainedOn}</LtrData></>}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <ExpertRoutingScene patches={data.geoPatches} experts={data.experts} />

        <aside className="space-y-4">
          <AoiLocator patches={data.geoPatches} gridKm={data.secureGridKm} />

          {shatteredExpert && (
            <FeatureDistributionPanel
              expert={shatteredExpert}
              onClose={() => setShatteredExpert(null)}
            />
          )}

          <section className="detail-panel">
            <div className="tracked-label">{t("overview.selectedExpert")}</div>
            <h2 className="section-title mt-4 text-thermal">
              {t(`experts.${selectedExpert.id}.name`)}
            </h2>
            <p className="body-copy mt-4">{t(`experts.${selectedExpert.id}.specialization`)}</p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="border border-surface-line bg-surface/50 p-4">
                <div className="tracked-label">{t("overview.traffic")}</div>
                <div className="mt-2 font-mono text-[32px] font-semibold leading-none text-bone">
                  <LtrData>{(selectedExpert.trafficShare * 100).toFixed(0)}%</LtrData>
                </div>
              </div>
              <div className="border border-surface-line bg-surface/50 p-4">
                <div className="tracked-label">{t("overview.sampleSize")}</div>
                <div className="mt-2 font-mono text-[32px] font-semibold leading-none text-bone">
                  <LtrData>{selectedExpert.sampleSize}</LtrData>
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {selectedExpert.featureSignature.map((feature) => (
                <div key={feature.name}>
                  <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-ash">
                    <span>{feature.name}</span>
                    <LtrData>{Math.round(feature.weight * 100)}%</LtrData>
                  </div>
                  <div className="mt-2 h-1.5 bg-surface-line">
                    <div className="h-full bg-signal" style={{ width: `${feature.weight * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="detail-panel">
            <div className="tracked-label">{t("overview.selectedHex")}</div>
            <h3 className="section-title mt-4 text-alert">
              <LtrData>{selectedPatch.id}</LtrData>
            </h3>
            <dl className="mt-4 space-y-4">
              <Detail label={t("overview.gridCell")} value={selectedPatch.gridCell} />
              <Detail label={t("overview.confidence")} value={`${(selectedPatch.confidence * 100).toFixed(1)}%`} />
              <Detail
                label={t("overview.terrain")}
                value={selectedPatchExpert ? t(`experts.${selectedPatchExpert.id}.domain`) : selectedPatch.terrainDomain}
              />
              <Detail label={t("overview.signal")} value={selectedPatch.dominantSignal} />
              <Detail label={t("overview.coordMode")} value={translateCoordinateReason(selectedDisplay.reason, t)} />
              <Detail label={t("overview.displayCoord")} value={`${selectedDisplay.lat}, ${selectedDisplay.lon}`} />
              <Detail label={t("overview.timestamp")} value={selectedPatch.timestamp} />
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-4 border-t border-surface-line pt-2">
      <dt className="tracked-label">{label}</dt>
      <dd className="text-right font-mono text-[11px] uppercase tracking-[0.08em] text-bone">
        <LtrData>{value}</LtrData>
      </dd>
    </div>
  );
}
