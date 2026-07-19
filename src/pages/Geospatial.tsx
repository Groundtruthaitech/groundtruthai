import { ExportButton } from "../components/ExportButton";
import { LtrData } from "../components/LtrData";
import { MapView } from "../components/MapView";
import { SectionHeader } from "../components/SectionHeader";
import { StatCard } from "../components/StatCard";
import { WhatThisMeans } from "../components/WhatThisMeans";
import { useLanguage } from "../i18n/LanguageContext";
import { canRevealPreciseCoordinates } from "../lib/accessControl";
import { useMissionStore } from "../store/useMissionStore";
import type { MissionData } from "../types";

export function Geospatial({ data }: { data: MissionData }) {
  const { t } = useLanguage();
  const secureMode = useMissionStore((state) => state.secureMode);
  const isAuthorized = useMissionStore((state) => state.isAuthorized);
  const isAuthenticated = useMissionStore((state) => state.isAuthenticated);
  const setSecureMode = useMissionStore((state) => state.setSecureMode);
  const canReveal = isAuthenticated && canRevealPreciseCoordinates(isAuthorized);
  const hotspots = data.geoPatches.filter((patch) => patch.severity === "hotspot" || patch.severity === "critical");

  return (
    <div>
      <SectionHeader eyebrow={t("geospatial.eyebrow")} title={t("geospatial.title")}>
        <div className="flex flex-wrap gap-4">
          <ExportButton view="geospatial" format="csv" payload={data.geoPatches}>
            {t("geospatial.exportCsv")}
          </ExportButton>
          <ExportButton view="geospatial" format="pdf" payload={{ asOf: data.asOf, hotspots }}>
            {t("geospatial.exportPdf")}
          </ExportButton>
        </div>
      </SectionHeader>

      <div className="stat-row mb-6 grid md:grid-cols-3">
        <StatCard
          label={t("geospatial.secureGrid")}
          value={`${data.secureGridKm} km`}
          provenance={t("geospatial.policy")}
        />
        <StatCard
          label={t("geospatial.renderedPoints")}
          value={data.geoPatches.length}
          provenance={<>{t("overview.asOf")} <LtrData>{data.asOf}</LtrData></>}
        />
        <StatCard
          label={t("geospatial.sensitiveRecords")}
          value={hotspots.filter((patch) => patch.isSensitive).length}
          provenance={t("geospatial.neverPrecise")}
        />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_auto]">
        <section className="panel panel-cut p-4">
          <div className="tracked-label">{t("geospatial.access")}</div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-4 font-sans text-[15px] font-medium uppercase tracking-[0.04em] text-bone">
              <input
                type="checkbox"
                checked={!secureMode}
                disabled={!canReveal}
                onChange={(event) => setSecureMode(!event.target.checked)}
              />
              {t("geospatial.showPrecise")}
            </label>
            <span className="micro-caption text-thermal">
              {canReveal ? t("geospatial.authorized") : t("geospatial.locked")}
            </span>
          </div>
        </section>

        <section className="panel panel-cut grid grid-cols-3 gap-4 p-4 font-mono text-[11px] uppercase tracking-[0.08em]">
          <Legend color="bg-alert" label={t("geospatial.critical")} />
          <Legend color="bg-thermal" label={t("geospatial.hotspot")} />
          <Legend color="bg-signal" label={t("geospatial.watch")} />
        </section>
      </div>

      <MapView
        patches={data.geoPatches}
        secureMode={secureMode}
        isAuthorized={isAuthorized}
        gridKm={data.secureGridKm}
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <WhatThisMeans topic="featureExtraction" />
        <WhatThisMeans topic="spatialHotspots" />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-ash">
      <span className={`h-3 w-3 ${color}`} />
      {label}
    </div>
  );
}
