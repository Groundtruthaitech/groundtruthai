# Three.js Performance Report

## Implemented

- Route-level lazy chunks and existing page-level lazy loading for heavy scenes.
- Adaptive device pixel ratio capped at 1.5; low-power cap is 1.15.
- `AUTO`, `LOW` and `HIGH` render-power control in Settings.
- Bloom disabled in low-power and reduced-motion modes.
- Rendering pauses while the document is hidden; viewer retains its visibility-aware frame loop.
- Static image fallback when WebGL is unavailable and mobile static fallback for the scan chamber.
- Three.js scenes unmount on route change, allowing React Three Fiber to dispose renderer-owned resources.

## Build Observation

Production build with Vite 7.3.6 passes. The Three.js/postprocessing shared chunk remains approximately 960.61 kB minified (257.17 kB gzip). It is lazy and therefore not on every route, but further vendor splitting should be considered after runtime profiling.

The Console point shader now clamps perspective-scaled point size to 1–7 px. This prevents additive point overlap from saturating the globe to white while retaining depth and scan highlights.

## Remaining Measurement

Playwright verifies canvas creation, non-empty frame output, animation across sampled frames, route switching and responsive fallback behavior. Long-duration GPU memory profiling and representative-device FPS measurements still require a manual Chrome Performance session.
