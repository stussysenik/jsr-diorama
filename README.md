# JSR DIORAMA

A Jet-Set-Radio-flavoured 2.5D skate toy. One job: open a URL, instantly skate a
cel-shaded city diorama — grind rails, spray tags, chase your best score.

**Blender is the asset compiler. three.js is the runtime.**

```
blender/build_diorama.py  ──(headless Blender 4.x)──▶  public/diorama.glb     geometry + flat palette
                                                       public/rails.json      colliders + rail polylines (Y-up)
                                                                     │
                                                     vite + three.js toon renderer
                                                                     ▼
                                                     cel shading · ink outlines · skate physics
```

## Quickstart

```sh
npm install
npm run dev        # http://localhost:5173
```

Rebuild the 3D assets after editing the procedural scene (requires Blender 4.x):

```sh
npm run assets
```

Production bundle — static, deploy anywhere:

```sh
npm run build      # → dist/
npm run preview
```

## Controls

| Input | Action |
|---|---|
| WASD | skate |
| SPACE | jump / ollie out of grinds |
| E | spray a tag on the wall you're facing |
| land on rails | grind (+120/s) |
| R | respawn |

Best score persists locally per browser.

## Architecture (Unix: each module does one thing)

| Module | Responsibility |
|---|---|
| `blender/build_diorama.py` | procedural city — single source of truth; exports GLB + physics JSON in three-space |
| `blender/palette.py` | the 7-color JSR palette |
| `src/style.js` | toon gradient + ink-outline shader |
| `src/world.js` | pure data queries: ground support, rail snapping, wall resolution |
| `src/player.js` | skate physics state machine (ground / air / grind) |
| `src/graffiti.js` | canvas-generated tag textures |
| `src/main.js` | wiring: camera, game loop, lifecycle (boot → attract → play), failure recovery |

Lifecycle is self-healing: boot screen while assets stream, arcade attract-mode
orbit until first input, WebGL context-loss auto-recovery, fatal-error surface,
`prefers-reduced-motion` respected, high-score persistence.

## Extending

Edit `blender/palette.py` (colors) or `blender/build_diorama.py` (layout, rails,
colliders) → `npm run assets` → refresh. No engine code changes needed.
