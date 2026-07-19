import type { DisplayCoordinate, GeoPatch } from "../types";

const SENSITIVE_SITE_CATEGORIES = new Set(["tomb", "cave", "well", "cistern", "tunnel"]);

export function isSensitiveSiteCategory(category: string): boolean {
  return SENSITIVE_SITE_CATEGORIES.has(category.toLowerCase());
}

export function snapCoordinate(value: number, gridKm: number): number {
  const degreesPerKm = 1 / 111;
  const interval = degreesPerKm * gridKm;
  return Number((Math.round(value / interval) * interval).toFixed(4));
}

export function getDisplayCoordinate(
  patch: GeoPatch,
  options: { secureMode: boolean; isAuthorized: boolean; gridKm: number }
): DisplayCoordinate {
  const sensitive = patch.isSensitive || isSensitiveSiteCategory(patch.siteCategory);
  const mustMask = options.secureMode || (sensitive && !options.isAuthorized);

  if (mustMask) {
    return {
      lat: snapCoordinate(patch.lat, options.gridKm),
      lon: snapCoordinate(patch.lon, options.gridKm),
      precise: false,
      reason: sensitive && !options.isAuthorized ? "Sensitive category masked" : "Secure mode grid snap"
    };
  }

  return {
    lat: patch.lat,
    lon: patch.lon,
    precise: true,
    reason: "Authorized precise coordinate"
  };
}

export function canRevealPreciseCoordinates(isAuthorized: boolean): boolean {
  return isAuthorized;
}
