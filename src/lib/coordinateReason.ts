export function translateCoordinateReason(reason: string, t: (key: string) => string) {
  switch (reason) {
    case "Sensitive category masked":
      return t("common.sensitiveMasked");
    case "Secure mode grid snap":
      return t("common.secureGridSnap");
    case "Authorized precise coordinate":
      return t("common.preciseCoordinate");
    default:
      return reason;
  }
}
