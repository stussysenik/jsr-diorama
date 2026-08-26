# SESSION — JSR DIORAMA

## Intent
User wanted a levelsio-style night build: Jet Set Radio 2.5D vibes, Blender × three.js,
later hardened into a self-running micro-product (one job, done end-to-end, no babysitting).

## Stack decisions
- **No SolidStart / TanStack / Ark UI** — SSR, server-state, and headless widgets buy nothing
  for a canvas toy. Vanilla Vite + three.js IS the forefront here. UnoCSS skipped: HUD is ~40 lines.
- **Blender as asset compiler**: headless `--background --python` beats wiring the MCP socket
  bridge for a build-pipeline product. `npm run assets` = deterministic rebuild.

## Trace
1. Scaffolded vite+three; approved esbuild postinstall.
2. `blender/build_diorama.py` — procedural city (buildings, ramp, crates, tagwall, billboard,
   water tower, 2 rails) → GLB + `rails.json` (colliders + polylines, converted Z-up→Y-up at source).
3. Runtime modules: style (toon+ink outlines), world (support/rail/wall queries), player
   (ground/air/grind FSM), graffiti (canvas tags), main (loop, camera, lifecycle).
4. Bug hunt via chrome-devtools: missing THREE import in world.js; array-material crash in GLB
   traverse; ground-bounds z-flip (blender y→three z); rail floating off ramp → re-anchored to ramp lip.
5. Product loop: boot overlay → arcade attract orbit → first-input start → play; best-score
   persistence; R respawn; context-loss auto-reload; fatal surface; reduced-motion + touch notice;
   localhost-only `__jsr` debug seam for E2E.
6. Verified live: user skated it — 1600 pts, 4 tags, grind ticks flowing, console clean.

## Result code
SHIP — `npm run dev` → play. `npm run build` → static dist, deploy anywhere.
