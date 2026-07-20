# Backend Integration Contracts

The frontend imports canonical types from `src/contracts/API_TYPES.ts`. Configure `VITE_GT_API_BASE_URL`; never embed credentials in frontend variables.

## Required HTTP API

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/v1/missions` | `MissionCreateRequest` | `MissionCreateResponse` |
| POST | `/api/v1/missions/{id}/analysis` | empty | HTTP 202 |
| GET | `/api/v1/missions/{id}/progress` | none | `AnalysisProgressEvent` |
| POST | `/api/v1/missions/{id}/cancel` | none | HTTP 202/204 |
| GET | `/api/v1/missions/{id}/result-package` | none | `MissionResultPackage` |

Authentication uses secure, HTTP-only, same-site cookies. CORS must allow only deployed console origins. The browser sends `credentials: include`.

## Service Mapping

- FastAPI owns validation, authorization, mission orchestration and response serialization.
- Earth Engine jobs emit sensor and feature-extraction phase events; Earth Engine credentials never reach the browser.
- Model registry supplies immutable model/preprocessor versions and SHA-256 hashes.
- PostgreSQL/PostGIS stores AOIs, candidate geometry and review state.
- Object storage supplies time-limited URLs for imagery, evidence and exports.
- Authentication service supplies operator identity and role; the frontend must not infer privileges.

## Result Package Import

Select a JSON manifest plus optional candidate CSV, GeoJSON, logs and image layers in Settings. The manifest must satisfy `RESULT_PACKAGE_SCHEMA.json`. CSV supports `id`, `rank`, `target_class`, `latitude`, `longitude`, `probability`, `confidence`, `uncertainty`, `ood_status`, `depth_m` and `area_sqm`.

Validation rejects invalid coordinate ranges, non-finite scores, missing model/preprocessor identity, missing uncertainty and missing OOD status. Imported mode never runs inference.

## Failure Semantics

Progress events may carry `MISSING_SATELLITE_COVERAGE`, `BACKEND_TIMEOUT`, `MODEL_UNAVAILABLE`, `INVALID_AOI`, `CORRUPT_RESULT_PACKAGE`, `INCOMPLETE_SENSOR_LAYER`, `OOD_REGION`, `LOW_EVIDENCE_CONFIDENCE` or `EXPORT_FAILURE`. For inadequate environmental support, return status `abstained` and disposition `abstain_insufficient_domain_support`.
