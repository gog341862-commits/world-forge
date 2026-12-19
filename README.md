# WORLD FORGE · 0.3 alpha

Browser sandbox built with TypeScript, Vite and Babylon.js. Run with Node 22.12+.

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Open the printed URL on desktop or Android on the same trusted LAN.

## Building and driving

- Move with WASD or the touch pad, drag to look, jump with Space or ⤒. Shift runs. V switches cameras.
- Aim at the center crosshair. Click, tap + or press F to place. Q/E rotate in quarter turns. R toggles removal. Undo and redo with Ctrl+Z/Y or the HUD.
- Cycle «Режим» between grid (0.25, 0.5 or 1 m), free (XYZ offsets in 5 cm steps) and ports. Grid aligns horizontal coordinates on terrain and tangential coordinates on faces. Red previews indicate overlap or the 11 m reach limit.
- Place «Рама» on open ground. Switch to ports and aim at the frame or an attached part. Place four wheels, a seat and an engine. The closest compatible empty port is highlighted. «Испытать сборку» spawns a driveable copy. G or 🚙 enters/exits. «Создать машину» still spawns the original preset.
- Generators power lamps within 12 m. Save explicitly with «Сохранить». The app imports wf-world-01 on the same origin when wf-world-03 is absent. Only placed parts and mounts persist.

## Checks

Run npm test and npm run build, then npm run smoke with Chromium installed at /usr/bin/chromium or CHROMIUM set to its executable. The smoke suite serves the build locally and uses the npm Babylon bundle for the original prototype.

Both original HTML files remain in prototype/. See [design](docs/GDD.md) and [architecture](docs/ARCHITECTURE.md) for future goals. This stage uses local building checks, conservative bounding boxes and fixed-step kinematic driving. Suspension, dynamic collisions, arbitrary vehicle layouts, multiplayer and Survival are pending.
