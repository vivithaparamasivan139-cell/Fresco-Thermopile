# G0923: Fresco Thermophile

A Renaissance dome-scaffold 2D puzzle-balance game. Route cooling ember heat across plaster-mosaic thermopiles to power auxiliary dome doors while keeping a fragile crystal balanced on a tilting scaffold beam before the lime plaster dries.

## Features

- **5 Hand-Crafted Levels**: Progress from *Apprentice's Scaffold* to *Cupola Finale* with escalating hazards.
- **Mosaic Thermopile Routing**: Rotate copper conduits (`S`, `C`, `T`, `X` junctions) to connect Cooling Embers (`E`) to Auxiliary Doors (`D`).
- **Scaffold Beam Physics**: Balance the crystal in the Golden Harmony Zone for `x2` thermal flow and score, while dodging falling plaster chunks, lateral steam drafts, and a swinging bronze plumb-bob.
- **Calcified Lime Crust**: Chip away hardened plaster crust on locked tiles before rotating them.
- **Synthesized Web Audio & Persistent Progress**: Procedural sound effects and `localStorage` campaign progression with 3-star ratings.

## Controls

- **Rotate / Chip / Rekindle Tile**: Click or tap directly on mosaic tiles or ember braziers.
- **Tilt Scaffold Beam**: `A` / `D`, `Left` / `Right` Arrow keys, or the on-screen tilt pads.
- **Pause / Restart**: `P` / `Esc` or the top HUD buttons.

## Running Locally

```bash
node server.js
```

Then open `http://localhost:8080` in your browser. You can also set a custom port:

```bash
PORT=3000 node server.js
```

## Running Tests

```bash
npm test
```
