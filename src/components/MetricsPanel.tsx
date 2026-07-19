import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { LtrData } from "./LtrData";
import { useLanguage } from "../i18n/LanguageContext";
import type { ModelMetrics } from "../types";

export function MetricsPanel({ metrics }: { metrics: ModelMetrics }) {
  const { t, tList } = useLanguage();
  const matrix = metrics.confusionMatrix;
  const limitations = tList("metrics.limitations");

  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <section className="panel panel-cut p-4">
        <div className="tracked-label">{t("metrics.roc")}</div>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={metrics.rocCurve}>
              <CartesianGrid stroke="var(--surface-line)" />
              <XAxis
                dataKey="fpr"
                stroke="var(--ash)"
                tickFormatter={(value) => Number(value).toFixed(1)}
                label={{ value: t("metrics.falsePositiveRate"), fill: "var(--ash)", position: "insideBottom", offset: -2 }}
              />
              <YAxis
                stroke="var(--ash)"
                tickFormatter={(value) => Number(value).toFixed(1)}
                label={{ value: t("metrics.truePositiveRate"), fill: "var(--ash)", angle: -90, position: "insideLeft" }}
              />
              <Tooltip
                contentStyle={{ background: "var(--surface)", border: "1px solid var(--signal)", color: "var(--bone)" }}
              />
              <Line type="monotone" dataKey="tpr" stroke="var(--thermal)" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel panel-cut p-4">
        <div className="tracked-label">{t("metrics.regionAuc")}</div>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={metrics.regionAuc} layout="vertical" margin={{ left: 26 }}>
              <CartesianGrid stroke="var(--surface-line)" />
              <XAxis type="number" domain={[0, 1]} stroke="var(--ash)" />
              <YAxis type="category" dataKey="region" stroke="var(--ash)" width={118} />
              <Tooltip
                contentStyle={{ background: "var(--surface)", border: "1px solid var(--signal)", color: "var(--bone)" }}
              />
              <Bar dataKey="auc">
                {metrics.regionAuc.map((entry) => (
                  <Cell key={entry.region} fill={entry.auc < 0.72 ? "var(--alert)" : "var(--signal)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel panel-cut p-4">
        <div className="tracked-label">
          {t("metrics.confusion")} // {t("metrics.threshold")} <LtrData>{matrix.threshold}</LtrData>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <MatrixCell label={t("metrics.truePositive")} value={matrix.truePositive} tone="text-signal" />
          <MatrixCell label={t("metrics.falsePositive")} value={matrix.falsePositive} tone="text-alert" />
          <MatrixCell label={t("metrics.falseNegative")} value={matrix.falseNegative} tone="text-thermal" />
          <MatrixCell label={t("metrics.trueNegative")} value={matrix.trueNegative} tone="text-ash" />
        </div>
      </section>

      <section className="panel panel-cut p-4">
        <div className="tracked-label">{t("metrics.knownLimitations")}</div>
        <ul className="body-copy mt-4 space-y-4">
          {(limitations.length ? limitations : metrics.knownLimitations).map((limitation) => (
            <li key={limitation} className="border-l border-alert/70 pl-4">
              {limitation}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function MatrixCell({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="border border-surface-line bg-surface/50 p-4">
      <div className="tracked-label">{label}</div>
      <div className={`mt-2 font-mono text-[32px] font-semibold leading-none ${tone}`}><LtrData>{value}</LtrData></div>
    </div>
  );
}
