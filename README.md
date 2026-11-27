# blender-mcp-playground

A cel-shaded skate diorama whose city is compiled by headless Blender into a three.js runtime.

**Reviewed 2026-11-27** · 2026-08-26 → 2026-11-16 · 2 commits

- **What it is** — 2.5D skate toy with rails, wall tags, respawn, and a browser-local best score
- **Focus** — Opening a URL and skating immediately, with no engine setup
- **Learning outcome** — Change the city or palette in Python and regenerate geometry plus colliders without touching game code
- **Innovation** — One procedural Blender scene exports both the GLB and `rails.json` in three-space, so visuals and physics cannot drift apart
- **Build** — 82 days, 2 commits

## Screenshots / evidence

No captured visual surface — no screenshot was taken; the runtime is a browser canvas

## Run

```sh
npm install
npm run dev        # http://localhost:5173
npm run assets
npm run build      # → dist/
npm run preview
```

## Details

- `src/world.js` answers ground support and rail snapping as pure queries; `src/player.js` owns the ground/air/grind state machine
- Lifecycle covers boot, attract-mode orbit, WebGL context-loss recovery, reduced motion, and score persistence
