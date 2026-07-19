import DeckGL from "@deck.gl/react";
import { ScatterplotLayer } from "@deck.gl/layers";
import type { GeoPatch } from "../types";
import { getDisplayCoordinate } from "../lib/accessControl";
import { translateCoordinateReason } from "../lib/coordinateReason";
import { useLanguage } from "../i18n/LanguageContext";

interface DisplayPatch extends GeoPatch {
  displayLat: number;
  displayLon: number;
  precise: boolean;
  maskReason: string;
}

const severityColor: Record<string, [number, number, number, number]> = {
  none: [79, 216, 196, 70],
  watch: [30, 42, 46, 130],
  hotspot: [232, 162, 61, 185],
  critical: [209, 75, 63, 225]
};

export function MapView({
  patches,
  secureMode,
  isAuthorized,
  gridKm
}: {
  patches: GeoPatch[];
  secureMode: boolean;
  isAuthorized: boolean;
  gridKm: number;
}) {
  const { t } = useLanguage();
  const displayData: DisplayPatch[] = patches.map((patch) => {
    const display = getDisplayCoordinate(patch, { secureMode, isAuthorized, gridKm });
    return {
      ...patch,
      displayLat: display.lat,
      displayLon: display.lon,
      precise: display.precise,
      maskReason: display.reason
    };
  });

  const layers = [
    new ScatterplotLayer<DisplayPatch>({
      id: "secure-hotspots",
      data: displayData,
      pickable: true,
      stroked: true,
      filled: true,
      radiusUnits: "meters",
      radiusMinPixels: 4,
      radiusMaxPixels: 18,
      getPosition: (patch) => [patch.displayLon, patch.displayLat],
      getRadius: (patch) => 420 + patch.confidence * 980,
      getLineColor: [79, 216, 196, 200],
      getFillColor: (patch) => severityColor[patch.severity],
      lineWidthMinPixels: 1
    })
  ];

  return (
    <div className="panel panel-cut relative h-[560px] overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(79_216_196_/_0.08),transparent_42%),linear-gradient(135deg,rgb(30_42_46_/_0.72)_0_1px,transparent_1px_48px),var(--void)]" />
      <DeckGL
        controller
        layers={layers}
        initialViewState={{ longitude: 36.35, latitude: 33.05, zoom: 6.1, pitch: 38, bearing: -16 }}
        getTooltip={({ object }) => {
          const patch = object as DisplayPatch | null;
          if (!patch) return null;
          return {
            html: `
              <div style="font-family: Courier New, monospace; text-transform: uppercase;">
                <strong dir="ltr" style="unicode-bidi:isolate;">${patch.id}</strong><br/>
                ${t("geospatial.confidence")}: <span dir="ltr" style="unicode-bidi:isolate;">${(patch.confidence * 100).toFixed(1)}%</span><br/>
                ${t("overview.signal")}: ${patch.dominantSignal}<br/>
                ${t("geospatial.provenance")}: <span dir="ltr" style="unicode-bidi:isolate;">${patch.provenanceGrade}</span><br/>
                ${t("geospatial.coordinates")}: <span dir="${patch.precise ? "ltr" : "auto"}" style="unicode-bidi:isolate;">${patch.precise ? `${patch.displayLat.toFixed(5)}, ${patch.displayLon.toFixed(5)}` : translateCoordinateReason(patch.maskReason, t)}</span>
              </div>
            `,
            style: {
              background: "var(--surface)",
              color: "var(--bone)",
              border: "1px solid var(--signal)",
              padding: "10px",
              fontSize: "12px"
            }
          };
        }}
      />
      <div className="pointer-events-none absolute bottom-4 left-4 border border-surface-line bg-surface/88 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ash">
        {t("geospatial.noBasemap")}
      </div>
    </div>
  );
}
