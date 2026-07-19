export type ExportFormat = "csv" | "pdf";

export function exportSnapshot(view: string, format: ExportFormat, payload: unknown): void {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `heritage-sentinel_${view}_${timestamp}.${format}`;
  const serialized =
    format === "csv"
      ? objectToCsv(payload)
      : `Heritage Sentinel ${view} PDF snapshot stub\nGenerated: ${new Date().toISOString()}\n\n${JSON.stringify(
          payload,
          null,
          2
        )}`;
  const mime = format === "csv" ? "text/csv;charset=utf-8" : "application/pdf";
  const blob = new Blob([serialized], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function objectToCsv(payload: unknown): string {
  if (Array.isArray(payload)) {
    if (payload.length === 0) return "";
    const keys = Object.keys(payload[0] as Record<string, unknown>);
    return [
      keys.join(","),
      ...payload.map((row) =>
        keys
          .map((key) => JSON.stringify((row as Record<string, unknown>)[key] ?? ""))
          .join(",")
      )
    ].join("\n");
  }

  if (payload && typeof payload === "object") {
    const rows = Object.entries(payload as Record<string, unknown>).map(([key, value]) => [
      key,
      JSON.stringify(value)
    ]);
    return ["field,value", ...rows.map((row) => row.join(","))].join("\n");
  }

  return `value\n${JSON.stringify(payload)}`;
}
