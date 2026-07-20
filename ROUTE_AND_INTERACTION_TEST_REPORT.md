# Route and Interaction Test Report

Verified on 2026-07-20 with headless Google Chrome through Playwright.

## Automated Results

`npm run test:e2e`: **7 passed, 0 failed**.

- All ten hash routes rendered without browser exceptions: Landing, Console, Scan, Viewer, Layers, Anomalies, Reports, Integrity, Export and Settings.
- Command palette opened with `Ctrl+K`, filtered and navigated by keyboard.
- Demo scan fast-forward completed and revealed results.
- A valid synthetic result package imported and switched the UI to `IMPORTED RESULT` without validation errors.
- Desktop WebGL canvases mounted, produced non-empty frames and at least one scene changed across sampled frames.
- 1440×900 Console and 390×844 Scan produced no horizontal viewport overflow.
- A cinematic preview video was recorded successfully.

## Evidence

Artifacts are stored outside the publishable source tree under `outputs/website_82850b7_integration/browser_artifacts/`:

- `console-desktop.png`
- `scan-mobile.png`
- `website-82850b7-integration-preview.webm`

## Residual Coverage

Authentication and live API responses cannot be browser-tested until the production backend exists. Long-duration GPU profiling remains a manual performance task.
