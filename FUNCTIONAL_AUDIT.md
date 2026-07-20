# Functional Audit — 82850b7 Integration

## Proven Functional

- Hash-based routing for Landing, Console, Scan, Viewer, Layers, Anomalies, Reports, Integrity, Export and Settings.
- Keyboard command palette, navigation, AOI selection controls, responsive fallback views and persisted mission/system state.
- Explicit `DEMO`, `IMPORTED` and `LIVE` runtime modes with a persistent mode badge.
- Multi-file result-package import, CSV candidate parsing and exact validation errors.
- Event-driven mission adapter contract with pending/running/completed/failed/cancelled/partial/abstained states.
- Demo adapter, imported-package adapter and FastAPI-compatible live adapter.
- WebGL capability fallback, adaptive DPR, low-power mode, reduced-motion handling and route-level lazy loading.
- Chrome verification across all ten routes, package import, scan completion, keyboard navigation, desktop/mobile viewport constraints and animated WebGL frames.

## Backend Required

- Satellite availability, GEE extraction, preprocessing, inference, calibration and OOD computation.
- Model/preprocessor registry identity and signed artifact hashes.
- Real candidate/evidence data, object storage downloads, PostGIS queries and authentication.
- Server-generated CSV, GeoJSON, KML and PDF artifacts.

## Known Incomplete

- Demo integrity animation and export assembly remain frontend simulations and are visibly labelled.
- Imported GeoJSON is accepted as an associated artifact; candidate ingestion currently uses canonical JSON or CSV.
- Live adapter polls once per second; SSE/WebSocket transport is a future backend optimization.
- Browser-side package validation checks structure and ranges, not cryptographic signatures.
