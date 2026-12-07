# Contributing to Fresco Thermophile

## Project Structure

- `index.html` — Main game shell, HUD, overlays, and script imports.
- `css/style.css` — Renaissance fresco theme, layout, and responsive controls.
- `js/levels.js` — Level definitions (`FRESCO_LEVELS`).
- `js/thermopile.js` — Grid state, tile rotation, crust chipping, and BFS thermal flow.
- `js/physics.js` — Tilting scaffold beam, crystal balance, falling plaster, and pendulum physics.
- `js/renderer.js` — HTML5 Canvas rendering for the dome, mosaic grid, beam, and particles.
- `js/audio.js` — Web Audio API procedural sound effects.
- `js/storage.js` — `localStorage` persistence for stars, scores, and settings.
- `js/game.js` — Main game loop, input handling, and UI state orchestration.
- `server.js` — Lightweight zero-dependency static HTTP server.
- `tests/` — Node.js built-in test runner (`node --test`) suites.

## Guidelines

1. Follow `.editorconfig` (2-space indentation, UTF-8, LF line endings).
2. Keep game modules dependency-free and compatible with direct browser `<script>` loading.
3. Run `npm test` before committing changes.
