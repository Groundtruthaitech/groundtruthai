import { useMemo, useState, type FormEvent } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { snapCoordinate } from "../lib/accessControl";
import { type AoiSize, getMapCrop, type MapCrop } from "../lib/mapCrop";
import { mockDataProvider } from "../lib/mockDataProvider";
import { getElevationProfile } from "../lib/terrainProfile";
import { useMissionStore } from "../store/useMissionStore";
import type { GeoPatch } from "../types";
import { LtrData } from "./LtrData";

const sizeKm: Record<AoiSize, number> = {
  "500m": 0.5,
  "1km": 1,
  "5km": 5
};

const LEVANT_BOUNDS = {
  minLat: 29,
  maxLat: 37.5,
  minLon: 33,
  maxLon: 39.8
};

export function AoiLocator({ patches, gridKm }: { patches: GeoPatch[]; gridKm: number }) {
  const { t } = useLanguage();
  const setFocusedPatches = useMissionStore((state) => state.setFocusedPatches);
  const setTerrainProfile = useMissionStore((state) => state.setTerrainProfile);
  const isAuthenticated = useMissionStore((state) => state.isAuthenticated);
  const secureMode = useMissionStore((state) => state.secureMode);
  const [coordinate, setCoordinate] = useState("31.7767, 35.2345");
  const [size, setSize] = useState<AoiSize>("1km");
  const [error, setError] = useState<string | null>(null);
  const [matches, setMatches] = useState<GeoPatch[]>([]);
  const [crop, setCrop] = useState<MapCrop | null>(null);
  const [displayCoord, setDisplayCoord] = useState<{ lat: number; lon: number } | null>(null);
  const [emptyResult, setEmptyResult] = useState(false);

  const revealPrecise = isAuthenticated && !secureMode;
  const matchLabel = useMemo(() => matches.map((patch) => patch.id).join(", "), [matches]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = parseCoordinate(coordinate);
    if (!parsed) {
      setError(t("aoi.invalid"));
      return;
    }
    if (!isInsideLevant(parsed.lat, parsed.lon)) {
      setError(t("aoi.range"));
      return;
    }

    const bounds = createBounds(parsed.lat, parsed.lon, size);
    const found = await mockDataProvider.getGeoPatchesInBounds(bounds);
    const nextMatches = found.length > 0 ? found : [nearestPatch(patches, parsed.lat, parsed.lon)];
    setError(null);
    setMatches(nextMatches);
    setEmptyResult(found.length === 0);
    setFocusedPatches(nextMatches.map((patch) => patch.id));
    setCrop(getMapCrop(parsed.lat, parsed.lon, size));
    const rows = Math.max(...patches.map((patch) => patch.gridY)) + 1;
    const cols = Math.max(...patches.map((patch) => patch.gridX)) + 1;
    const profile = getElevationProfile(parsed.lat, parsed.lon, size, rows, cols);
    setTerrainProfile(profile.heights, profile.label);
    setDisplayCoord({
      lat: revealPrecise ? parsed.lat : snapCoordinate(parsed.lat, gridKm),
      lon: revealPrecise ? parsed.lon : snapCoordinate(parsed.lon, gridKm)
    });
  }

  return (
    <section className="detail-panel">
      <div className="tracked-label text-signal">{t("aoi.title")}</div>
      <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
        <label className="block">
          <span className="tracked-label">{t("aoi.input")}</span>
          <input
            className="input-control mt-2"
            value={coordinate}
            placeholder={t("aoi.placeholder")}
            onChange={(event) => setCoordinate(event.target.value)}
            dir="ltr"
          />
        </label>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <label className="block">
            <span className="tracked-label">{t("aoi.size")}</span>
            <select
              className="input-control mt-2"
              value={size}
              onChange={(event) => setSize(event.target.value as AoiSize)}
            >
              <option value="500m">500m</option>
              <option value="1km">1km</option>
              <option value="5km">5km</option>
            </select>
          </label>
          <button type="submit" className="command-button mt-6">
            {t("aoi.submit")}
          </button>
        </div>
      </form>

      <p className="micro-caption mt-3 text-thermal">
        {revealPrecise ? t("aoi.preciseNote") : t("aoi.secureNote")}
      </p>

      {error && <div className="mt-3 border border-alert/70 bg-alert/10 p-3 font-mono text-[11px] uppercase tracking-[0.08em] text-alert">{error}</div>}

      {crop && (
        <div className="mt-4 overflow-hidden border border-surface-line bg-void">
          <div
            className="relative h-40 bg-cover bg-center"
            style={{
              backgroundImage: `linear-gradient(rgba(5, 8, 10, 0.16), rgba(5, 8, 10, 0.1)), url(${crop.imageUrl})`,
              backgroundPosition: crop.backgroundPosition,
              backgroundSize: crop.backgroundSize
            }}
          >
            <div className="absolute inset-0 bg-[linear-gradient(rgba(79,216,196,0.16)_1px,transparent_1px),linear-gradient(90deg,rgba(79,216,196,0.16)_1px,transparent_1px)] bg-[length:28px_28px]" />
            <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 border border-thermal shadow-thermal" />
            <div className="absolute bottom-3 left-3 font-mono text-[10px] uppercase tracking-[0.08em] text-bone">
              <LtrData>{crop.label}</LtrData>
            </div>
          </div>
          <div className="space-y-2 p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="tracked-label">{t("aoi.crop")}</span>
              {displayCoord && (
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-bone">
                  <LtrData>{displayCoord.lat.toFixed(4)}, {displayCoord.lon.toFixed(4)}</LtrData>
                </span>
              )}
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="tracked-label">{t("aoi.matches")}</span>
              <span className="max-w-[220px] text-right font-mono text-[11px] uppercase tracking-[0.08em] text-bone">
                <LtrData>{matchLabel}</LtrData>
              </span>
            </div>
            {emptyResult && <p className="micro-caption text-thermal">{t("aoi.empty")}</p>}
          </div>
        </div>
      )}
    </section>
  );
}

function parseCoordinate(value: string) {
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  return {
    lat: Number(match[1]),
    lon: Number(match[2])
  };
}

function isInsideLevant(lat: number, lon: number) {
  return (
    lat >= LEVANT_BOUNDS.minLat &&
    lat <= LEVANT_BOUNDS.maxLat &&
    lon >= LEVANT_BOUNDS.minLon &&
    lon <= LEVANT_BOUNDS.maxLon
  );
}

function createBounds(lat: number, lon: number, size: AoiSize) {
  const halfKm = sizeKm[size] / 2;
  const latDelta = halfKm / 110.574;
  const lonDelta = halfKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLon: lon - lonDelta,
    maxLon: lon + lonDelta
  };
}

function nearestPatch(patches: GeoPatch[], lat: number, lon: number) {
  return patches.reduce((nearest, patch) => {
    const nearestDistance = squaredDistance(nearest, lat, lon);
    const distance = squaredDistance(patch, lat, lon);
    return distance < nearestDistance ? patch : nearest;
  }, patches[0]);
}

function squaredDistance(patch: GeoPatch, lat: number, lon: number) {
  return Math.pow(patch.lat - lat, 2) + Math.pow(patch.lon - lon, 2);
}
