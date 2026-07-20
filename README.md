# GroundTruth AI Mission Console

Integration-ready React, TypeScript and Three.js interface based on approved visual version `82850b7`.

Frontend package version: `0.8.2851`.

## Runtime Modes

- `DEMO`: procedural visuals and simulated telemetry. No scientific analysis is executed.
- `IMPORTED`: validates and loads a GroundTruth AI result package.
- `LIVE`: connects to a backend configured with `VITE_GT_API_BASE_URL`.

Operational datasets, model files, candidate coordinates, credentials and private evidence are not included in this repository.

## Run

```powershell
npm ci
npm run dev
```

Production verification:

```powershell
npm run lint
npm run build
npm run test:e2e
```

## Backend Configuration

Create `.env.local` without committing it:

```text
VITE_GT_API_BASE_URL=https://your-fastapi-host.example
```

The required endpoints and data mapping are documented in [BACKEND_INTEGRATION_CONTRACTS.md](BACKEND_INTEGRATION_CONTRACTS.md). The canonical result schema is [RESULT_PACKAGE_SCHEMA.json](RESULT_PACKAGE_SCHEMA.json).

## Security

- Demo values must never be interpreted as archaeological findings.
- Imported packages are rejected when required identity, uncertainty, OOD or integrity fields are malformed.
- Live authentication is expected through secure same-site cookies; no API keys are stored in the frontend.
- Exact operational coordinates and result artifacts remain backend-controlled.
