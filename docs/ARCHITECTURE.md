# Public Architecture

## Purpose

This repository demonstrates the presentation and decision-support layer of GroundTruth AI. It is intentionally separated from production inference, operational evidence and protected model assets.

## Data flow

1. A `DataProvider` supplies synthetic mission metadata, geospatial patches, expert definitions and evaluation metrics.
2. Zustand holds navigation, scan progress, selected candidates and secure-display state.
3. React pages turn those public-safe objects into overview, scan, geospatial, performance, provenance and methodology views.
4. deck.gl renders the synthetic spatial grid, Three.js explains terrain-expert routing, and Recharts visualizes evaluation behavior.
5. Export helpers produce demonstration snapshots that retain the public-data boundary.

## Trust boundary

The browser receives synthetic demonstration records only. Precise-coordinate controls remain disabled in the public build. Production services are expected to enforce identity, authorization, audit logging and data minimization server-side; those controls are not simulated here.

## Extension points

- `src/lib/DataProvider.ts` defines the data contract.
- `src/lib/mockDataProvider.ts` is the public synthetic implementation.
- `src/lib/accessControl.ts` centralizes display-coordinate policy.
- `src/store/useMissionStore.ts` contains UI state without production credentials or secrets.

## Deliberately excluded

- Production inference and preprocessing code.
- Training data, labels and model artifacts.
- Operational coordinates, source imagery and field evidence.
- Private evaluation packets, execution logs and deployment configuration.
- Patent-sensitive or otherwise protected methodology.
