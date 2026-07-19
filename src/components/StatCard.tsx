import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LtrData } from "./LtrData";

function useCountUp(target: number, durationMs = 650) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    let start: number | null = null;

    function tick(timestamp: number) {
      if (start === null) start = timestamp;
      const progress = Math.min(1, (timestamp - start) / durationMs);
      setValue(target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    }

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return value;
}

export function StatCard({
  label,
  value,
  provenance
}: {
  label: string;
  value: number | string;
  provenance: ReactNode;
  tone?: "signal" | "thermal" | "alert";
}) {
  const numeric = typeof value === "number";
  const animated = useCountUp(numeric ? value : 0);
  const display = useMemo(() => {
    if (!numeric) return value;
    return Number.isInteger(value) ? Math.round(animated).toLocaleString() : animated.toFixed(3);
  }, [animated, numeric, value]);

  return (
    <section className="stat-card gt-enter transition-all duration-200 hover:shadow-glow-cyan">
      <div className="tracked-label">{label}</div>
      <div className="stat-value mt-2">
        <LtrData>{display}</LtrData>
      </div>
      <div className="micro-caption mt-2">
        {provenance}
      </div>
    </section>
  );
}
