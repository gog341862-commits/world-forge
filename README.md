# WORLD FORGE

Cross-platform stylized 3D multiplayer engineering sandbox. Browser-first, targeting Android and desktop.

## Existing prototype
The WORLD FORGE 0.2 single-file Babylon.js prototype is included in the downloadable project archive. It must be added to `prototype/index.html`. The 0.1 reference version belongs in `prototype/world_forge_0_1.html`.

Serve the prototype over HTTP, e.g. `python -m http.server 8000`, then open `http://localhost:8000/prototype/`. Internet is needed for Babylon.js CDN.

## Documentation
- `AGENTS.md`: Codex development instructions.
- `docs/GDD.md`: game design.
- `docs/ARCHITECTURE.md`: technical architecture.

## Roadmap
1. Preserve and test 0.2.
2. Refactor into TypeScript + Vite + Babylon.js.
3. Hybrid building, attachment ports and undo/redo.
4. Player-assembled modular vehicles.
5. Authoritative multiplayer and persistence.
6. Electricity, water and Survival.

**Status:** Design and existing prototype are not a finished multiplayer game.
