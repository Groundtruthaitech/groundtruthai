# GroundTruth AI — Public Geospatial Decision Intelligence Console

[GroundTruth AI](https://groundtruthai.tech) converts multisensor Earth-observation signals into ranked, explainable investigation priorities. This repository is a public demonstration interface built with synthetic data.

> The production inference engine, model artifacts, operational evidence and protected methodologies are maintained in private repositories.

![GroundTruth AI overview](docs/screenshots/overview.png)

## What this repository demonstrates

- Multisensor context spanning optical imagery, SAR, thermal signals and terrain derivatives.
- Terrain-aware expert routing and interpretable feature signatures.
- Interactive geospatial prioritization with secure coordinate handling.
- Spatially separated validation concepts, leakage checks and uncertainty disclosure.
- A staged scan workflow from input acquisition to a ranked review queue.
- Model provenance, reproducibility cues and bilingual English/Arabic presentation.

![GroundTruth AI geospatial view](docs/screenshots/geospatial.png)

## Public evidence boundary

| Included here | Kept private |
| --- | --- |
| Synthetic locations and metrics | Operational or candidate coordinates |
| Demonstration UI and state flow | Production inference engine |
| Public-safe architecture | Trained model artifacts and fingerprints |
| Coordinate-masking behavior | Source imagery and field evidence |
| Illustrative expert routing | Protected methods and deployment configuration |

The interface does not claim discovery. A high score identifies a candidate for expert review and field validation; it does not establish what exists at a location. Metrics shown in the application are synthetic and must not be interpreted as production performance.

## Architecture

The app uses React, TypeScript, Vite, Zustand, deck.gl, Three.js and Recharts. Data access is isolated behind a `DataProvider` contract so the public synthetic provider can be replaced by an authenticated production service without coupling private logic to the interface.

See [Architecture](docs/ARCHITECTURE.md) for the component and trust-boundary design.

## Run locally

```powershell
npm install
npm run dev
```

The development server defaults to `http://127.0.0.1:5173`.

## Validate

```powershell
npm run lint
npm run build
```

## Security and responsible disclosure

The public build keeps precise-coordinate access disabled and deliberately excludes operational evidence. Do not submit real coordinates, imagery, credentials or confidential model artifacts through public issues. See [Security](SECURITY.md) for reporting guidance.

## Project

- Website: [groundtruthai.tech](https://groundtruthai.tech)
- GitHub: [Groundtruthaitech](https://github.com/Groundtruthaitech)
