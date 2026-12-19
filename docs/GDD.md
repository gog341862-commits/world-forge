# WORLD FORGE — Game Design Document

## Vision
A stylized, Earth-like, multiplayer engineering sandbox inspired by freedom of construction games, without copying their content. Build functioning vehicles, settlements, factories and infrastructure in a procedurally generated world.

## Platforms and modes
Browser, Android and desktop. Creative offers unlimited parts; Survival introduces resource extraction, crafting, industry and progression. Same construction and simulation core.

## World
Seeded streamed chunks, target 64×64 m, grouped into 16×16-chunk regions. Forests, rivers, plains, mountains, wetlands, snowy biomes. Save edits and player creations rather than base terrain. Heightmap first; caves and tunnels later.

## Construction
Grid snap 0.25/0.5/1 m; free 3D positioning; compatible attachment ports. Static structures, dynamic assemblies, functional devices. Undo/redo, blueprints, ownership and permissions.

## Vehicles
Modular frames, wheels, suspension, engines, power, steering, seats, couplings. Compound rigid bodies and separate moving joints. Rail transport planned.

## Engineering
Electrical network: generation, storage, loads, switches, sensors, controllers. Water network: pipes, pumps, tanks, valves, pressure/flow approximation. Logic: visual signal graphs and eventually sandboxed scripts.

## Multiplayer
Authoritative dedicated servers, shared construction, protected builds, private servers and custom modes (Sandbox, Survival, City RP, Engineering). First target 8–16 players; scale after benchmarks.

## Milestones
0.1 world/player/building; 0.2 basic blocks and driveable vehicle; 0.3 true modular vehicle builder; 0.4 engineering networks; 0.5 Survival; 0.6 broader world and optimization.

## Design principles
Systems should meaningfully interact. Make mechanisms approachable with optional depth. Favor scalable simulation over excessive realism.
