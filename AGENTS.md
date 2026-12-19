# Codex instructions — WORLD FORGE

Read README.md, docs/GDD.md and docs/ARCHITECTURE.md before changes.

## Product requirements
- Browser-first, Android and desktop; mobile touch controls and scalable graphics.
- Earth-like seeded procedural world streamed in chunks.
- Hybrid construction: snapped blocks, free placement and attachment ports.
- Balanced physics: static structures, compound dynamic bodies, constrained joints.
- First-person / third-person camera toggle, construction orbit camera.
- Modular player-built vehicles: frame, wheels, engine, seat and controls.
- Electrical, logic and water networks represented as graphs.
- Creative and Survival modes using the same simulation.
- Authoritative multiplayer with persistent player constructions.

## Development rules
- Preserve the original 0.2 prototype and avoid regressions.
- Prefer TypeScript, Babylon.js, Vite, Node.js.
- Separate simulation, rendering, persistence and networking.
- Validate placement and ownership on the server.
- Seeded deterministic terrain; stable IDs; fixed-step physics.
- Merge rigidly attached blocks into compound bodies.
- Optimize for Android: chunk streaming, LOD, sleeping, simulation budgets.
- Test keyboard, mouse and touch; add automated tests for core logic.
- Distinguish implemented features from plans.

## First Codex task
Inspect prototype/index.html once it is uploaded. Test controls and current features. Scaffold a Vite + TypeScript + Babylon.js application with feature parity and tests. Do not start with the entire multiplayer stack.
