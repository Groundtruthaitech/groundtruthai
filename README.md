# Heritage Sentinel Mission Console v2

React/Vite tactical mission console for the Heritage Sentinel / GroundTruth AI mock-data MVP.

## Run

```powershell
npm install
npm run dev
```

The development server defaults to `http://127.0.0.1:5173`.

## Architecture

- `src/data`: mock JSON layer for geo-patch grid inputs, expert definitions and model metrics.
- `src/lib`: `DataProvider` interface, mock implementation, coordinate access-control helpers and export stubs.
- `src/store`: Zustand app state for navigation, scan state, selected hex/expert and secure mode.
- `src/components`: mission shell controls, 3D routing scene, deck.gl map, metrics charts and pipeline UI.
- `src/pages`: Overview, Live Scan, Geospatial, Model Performance, Provenance and About.

## Security posture

This repository contains synthetic demonstration data only. Operational evidence, candidate
coordinates, execution logs, model artifacts and private environment files are intentionally
excluded from version control.

The app defaults to secure coordinate display. Sensitive categories such as tombs, caves, wells,
cisterns and tunnels remain snapped to a coarse grid unless `isAuthorized` is true in the store.
The public UI deliberately exposes no control that grants authorization.
