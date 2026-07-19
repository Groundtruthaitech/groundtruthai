import { useEffect, useMemo } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { useMissionStore } from "../store/useMissionStore";
import type { Expert } from "../types";

const pipelineSteps = [
  {
    labelKey: "pipeline.steps.acquiring",
    detailKey: "pipeline.details.acquiring",
    features: ["AOI tiling", "Cloud mask", "Scene filter", "Temporal stack"]
  },
  {
    labelKey: "pipeline.steps.extracting",
    detailKey: "pipeline.details.extracting",
    features: ["Brightness", "NDBI", "BSI", "SAR_VV", "SAR_VH", "Slope", "TPI_100m"]
  },
  {
    labelKey: "pipeline.steps.routing",
    detailKey: "pipeline.details.routing",
    features: ["Mountain Expert", "Desert Expert", "Coastal Expert", "Urban Fringe Expert"]
  },
  {
    labelKey: "pipeline.steps.scoring",
    detailKey: "pipeline.details.scoring",
    features: ["Probability", "Calibration", "Provenance grade", "Sensitive-category mask"]
  },
  {
    labelKey: "pipeline.steps.results",
    detailKey: "pipeline.details.results",
    features: ["Hotspot overlay", "Export snapshot", "Analyst review queue"]
  }
];

export function PipelineStepper({ experts }: { experts: Expert[] }) {
  const { t } = useLanguage();
  const scanState = useMissionStore((state) => state.scanState);
  const scanStep = useMissionStore((state) => state.scanStep);
  const setScanStep = useMissionStore((state) => state.setScanStep);
  const setScanState = useMissionStore((state) => state.setScanState);
  const returnToIdle = useMissionStore((state) => state.returnToIdle);

  useEffect(() => {
    if (scanState !== "scanning") return;
    const timer = window.setInterval(() => {
      setScanStep(Math.min(scanStep + 1, pipelineSteps.length - 1));
      if (scanStep >= pipelineSteps.length - 2) {
        setScanState("complete");
      }
    }, 1250);

    return () => window.clearInterval(timer);
  }, [scanState, scanStep, setScanState, setScanStep]);

  const activeExpertNames = useMemo(() => {
    return experts
      .filter((expert) => expert.trafficShare >= 0.12)
      .map((expert) => expert.name)
      .join(" // ");
  }, [experts]);

  return (
    <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
      <section className="panel panel-cut p-4">
        <div className="tracked-label">{t("pipeline.title")}</div>
        <div className="mt-4 space-y-4">
          {pipelineSteps.map((step, index) => {
            const active = index === scanStep && scanState === "scanning";
            const complete = scanState === "complete" || index < scanStep;
            return (
              <div
                key={step.labelKey}
                className={[
                  "border p-4 transition",
                  active
                    ? "animate-pulseBorder border-thermal bg-thermal/10"
                    : complete
                      ? "border-signal/40 bg-signal/5"
                      : "border-surface-line bg-surface/50"
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="section-title">
                    {index + 1}. {t(step.labelKey)}
                  </div>
                  <div className="micro-caption">
                    {complete ? t("pipeline.done") : active ? t("pipeline.live") : t("pipeline.queued")}
                  </div>
                </div>
                <div className="body-copy mt-2">{t(step.detailKey)}</div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel panel-cut relative overflow-hidden p-4">
        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-signal/16 to-transparent animate-scan" />
        <div className="tracked-label">{t("pipeline.stream")}</div>
        <div className="mt-4 min-h-72 border border-surface-line bg-surface/50 p-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-thermal">
            {t("pipeline.activeExperts")}: {activeExpertNames}
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            {pipelineSteps[scanStep]?.features.map((feature) => (
              <div
                key={feature}
                className="border border-surface-line bg-signal/5 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-bone"
              >
                {feature}
              </div>
            ))}
          </div>
          {scanState === "complete" && (
            <div className="mt-6 border border-thermal/50 bg-thermal/10 p-4 font-sans text-[15px] font-medium uppercase tracking-[0.04em] text-thermal">
              {t("pipeline.complete")}
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-4">
          <button className="command-button" onClick={() => setScanState("scanning")}>
            {t("pipeline.start")}
          </button>
          <button
            className="danger-button"
            onClick={() => {
              if (window.confirm(t("pipeline.confirmStop"))) returnToIdle();
            }}
          >
            {t("pipeline.stop")}
          </button>
        </div>
      </section>
    </div>
  );
}
