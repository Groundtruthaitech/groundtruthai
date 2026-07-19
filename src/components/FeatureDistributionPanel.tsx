import { useMemo } from "react";
import {
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis
} from "recharts";
import { useLanguage } from "../i18n/LanguageContext";
import type { Expert } from "../types";
import { LtrData } from "./LtrData";

interface ScatterPoint {
  offset: number;
  ndvi: number;
  strength: number;
}

const depthBins = [
  "0.00-0.20m",
  "0.20-0.40m",
  "0.40-0.60m",
  "0.60-0.80m",
  "0.80-1.00m",
  "1.00-1.20m",
  "1.20-1.40m",
  "1.40-1.60m",
  "1.60-1.80m"
];

export function FeatureDistributionPanel({
  expert,
  onClose
}: {
  expert: Expert;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const charts = useMemo(() => {
    const seed = stringSeed(expert.id);
    return depthBins.map((depth, depthIndex) => ({
      depth,
      data: createScatterData(seed, depthIndex, expert.trafficShare)
    }));
  }, [expert.id, expert.trafficShare]);

  return (
    <section className="detail-panel">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="tracked-label text-signal">{t("distribution.title")}</div>
          <h2 className="section-title mt-3 text-bone">
            {t(`experts.${expert.id}.name`)}
          </h2>
          <p className="micro-caption mt-2">{t("distribution.subtitle")}</p>
        </div>
        <button type="button" className="command-button" onClick={onClose}>
          {t("distribution.close")}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {charts.map((chart) => (
          <div key={chart.depth} className="border border-surface-line bg-void/65 p-2">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-ash">
                {t("distribution.depth")}
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-thermal">
                <LtrData>{chart.depth}</LtrData>
              </span>
            </div>
            <div className="h-[86px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                  <XAxis type="number" dataKey="offset" hide domain={[-1, 1]} />
                  <YAxis type="number" dataKey="ndvi" hide domain={[0, 1]} />
                  <ZAxis type="number" dataKey="strength" range={[16, 36]} />
                  <Tooltip
                    cursor={{ stroke: "var(--surface-line)" }}
                    contentStyle={{
                      background: "var(--surface)",
                      border: "1px solid var(--signal)",
                      color: "var(--bone)",
                      fontFamily: "IBM Plex Mono, monospace",
                      fontSize: 10
                    }}
                    formatter={(value: number, name: string) => [
                      Number(value).toFixed(2),
                      name === "ndvi" ? t("distribution.ndvi") : t("distribution.offset")
                    ]}
                  />
                  <Scatter data={chart.data} fill="var(--signal)" fillOpacity={0.72} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function createScatterData(seed: number, depthIndex: number, trafficShare: number): ScatterPoint[] {
  return Array.from({ length: 32 }, (_, index) => {
    const noiseA = deterministicNoise(seed + depthIndex * 131 + index * 17);
    const noiseB = deterministicNoise(seed + depthIndex * 197 + index * 29);
    const band = depthIndex / 8;
    return {
      offset: Number((-0.9 + noiseA * 1.8).toFixed(3)),
      ndvi: Number(Math.max(0.02, Math.min(0.98, 0.22 + band * 0.42 + noiseB * 0.32 + trafficShare * 0.16)).toFixed(3)),
      strength: Number((0.25 + deterministicNoise(seed + index * 43) * 0.75).toFixed(3))
    };
  });
}

function deterministicNoise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453123;
  return value - Math.floor(value);
}

function stringSeed(value: string) {
  return Array.from(value).reduce((acc, char) => acc + char.charCodeAt(0) * 17, 19);
}
