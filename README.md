# Stack Builder

A web-based tool for building isometric stack diagrams that visually represent software product stacks. Layers communicate what a product does through geometry and structure, not just labels.

Compose a stack from 10 layer types (solid blocks, node grids, waves, pins, wireframe frames, patterned flats, hubs, containers, terrain, hub-and-spoke), style each layer's fill/stroke/geometry, and connect layers with drop lines. Live SVG preview with zoom/pan, undo, and one-click SVG/PNG export.

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL in your browser.

Other scripts:

```bash
npm run build     # production build
npm run preview   # preview the production build locally
```

## Tech stack

React (Vite) for the UI shell, hand-rolled SVG rendering for the diagrams (no canvas), GSAP included for future animation work.

## Documentation

See [CLAUDE.md](./CLAUDE.md) for the full architecture reference — layer model, renderer pipeline, modifier system, state shape, and conventions.
