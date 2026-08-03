# Security Policy

## Public repository scope

This repository is designed to contain synthetic demonstration data only. Production models, exact candidate coordinates, source imagery, field evidence, credentials, execution logs and protected methods must not be committed here.

## Reporting a vulnerability

Please do not disclose security issues, sensitive coordinates or confidential evidence in a public GitHub issue. Contact the GroundTruth AI team privately through [groundtruthai.tech](https://groundtruthai.tech) with a concise description, affected component and reproduction steps.

## Safe contribution checklist

Before opening a pull request:

- Confirm that all locations, scores and identifiers are synthetic.
- Remove credentials, tokens, private URLs and environment files.
- Exclude model binaries, source imagery, logs and field evidence.
- Keep precise-coordinate disclosure disabled in the public application.
- Run `npm run lint` and `npm run build`.
