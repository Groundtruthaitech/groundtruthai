import { exportSnapshot, type ExportFormat } from "../lib/export";

export function ExportButton({
  view,
  format,
  payload,
  children
}: {
  view: string;
  format: ExportFormat;
  payload: unknown;
  children: string;
}) {
  return (
    <button className="command-button" onClick={() => exportSnapshot(view, format, payload)}>
      {children}
    </button>
  );
}
