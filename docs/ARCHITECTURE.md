# WORLD FORGE — Technical Architecture

## Stack
Client: Babylon.js, TypeScript, Vite; React optional for menus. Physics: Havok on client, server-compatible authoritative physics required for multiplayer. Server: Node.js/TypeScript with WebSocket/Colyseus candidate. Persistence: PostgreSQL and chunk snapshot storage. Android: PWA first, optional Capacitor wrapper. Desktop: browser first, optional Tauri.

## Monorepo target
apps/web, apps/server, apps/android; packages/shared, world, building, vehicles, electricity, fluids, automation, persistence.

## World streaming
Deterministic world seed and chunk coordinates; 64 m chunks (starting design), 16×16 chunk regions. Generate near players in workers. Mesh LOD, streaming and origin rebasing. Persist player changes per chunk with snapshot plus change log. Heightmap terrain first.

## Construction data
Part: id, type, transform (position + quaternion), assemblyId, material, mass, durability, typed ports. Connection graph: fixed, hinge, slider, spring, motor, electrical, fluid, logic. Physics joints only for mechanical ports.

Commands: PlacePart, RemovePart, MovePart, RotatePart, ConnectParts. Client previews; server validates collisions, ownership, inventory and constraints. Use revisioned commands, authoritative acknowledgments and undo/redo.

## Physics
Fixed timestep target 60 Hz. Static world geometry; dynamic compound bodies for rigid block assemblies; separate joints for wheels and moving components; kinematic objects where appropriate. Sleep distant objects and apply simulation LOD. Avoid simulating every block independently.

## Networking
Authoritative server; client input commands and snapshot interpolation. Target network snapshots 10–20 Hz. Prediction/reconciliation for controlled vehicles; interest management by spatial region. Never trust client physics, ownership or inventory.

## Engineering simulation
Electrical network graph with generation, storage and loads; target ~5 Hz. Fluid graph with pumps, pressure and flow; target 1–5 Hz. Background networks update at reduced frequency. No per-particle pipe water.

## Persistence
PostgreSQL metadata, owners, permissions, entities and inventories. Versioned chunk snapshots and event log. Stable identifiers, migrations, backup and restore.

## Mobile
Touch joystick and action buttons, center-screen placement reticle, large UI hit targets. Adjustable render resolution, shadows, draw distance and particle count.

## MVP
World, character, camera toggle, building placement/removal, simple electric demonstration, driveable vehicle and local save. Multiplayer and full modular vehicle physics are subsequent milestones, not existing features.

## Verification
Unit tests for seed reproducibility, snapping, connection graphs, command validation and serialization. Browser smoke tests and Android device performance checks.
