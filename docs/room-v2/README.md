# Digital home v2 — validation

This is a stylized, procedural 3D art rebuild of the existing room. The references guided the warm practical pools, cool window, magenta neon and lived-in object mix; their photographic detail is not reproduced. The city and rain are painted into a static backdrop, glow/contact shadows use baked cards, and there are no real-time shadow maps, reflections or bloom passes. This keeps the same look on WebGL2 and avoids extra render targets. There are six light objects total, including the hemisphere light. No virtual joystick was added. Physical mid-range phone performance, sustained thermals, and real headset/Quest testing remain unverified; the PR is a draft for that reason.

## Checks

- `npm run check`: 0 errors, 0 warnings, 0 hints (62 files).
- `npm run build`: all 39 pages built.
- `node sites/austin/scripts/verify-build.mjs`: passes routes, redirects, feed, sitemap, contrast and explicit room assertions.
- `node --experimental-strip-types --test sites/austin/test/room-navigation.test.ts`: 3/3 passing.
- Real Chrome screenshots: 1440×900 desktop and 390×844 touch-emulated phone; doorway, desk and window. No document overflow or browser errors in the six captures.
- Pointer lock, WASD acceleration/damping, desk collision at z = -1.430, unlock/Escape doorway return, desktop hotspot selection, touch drag, floor walking, blocked furniture taps, pointer cancellation, touch hotspot glide and card-link navigation passed.
- Forced WebGPU-unavailable run used the real WebGL2 backend successfully. Reduced-motion/quiet and no-WebGL runs kept all twelve links with no visible canvas.
- Chrome on NVIDIA RTX 4060: isolated high/standard/quest samples ~60 fps with 95th-percentile frame intervals ~16.8 ms over 300 frames each. Standard used 390×844 touch emulation with DPR 3 input, capped internally at 1.25. Quiet has no renderer. Quest was a desktop tier test, not a headset session. One multi-context interaction sample was ~50 fps; it is retained in the raw observations. These are not physical-phone measurements.

## Screenshots

### desktop-doorway

![desktop-doorway](desktop-doorway.png)

### desktop-desk

![desktop-desk](desktop-desk.png)

### desktop-window

![desktop-window](desktop-window.png)

### phone-doorway

![phone-doorway](phone-doorway.png)

### phone-desk

![phone-desk](phone-desk.png)

### phone-window

![phone-window](phone-window.png)

## Changes by file

| File | Change |
| --- | --- |
| sites/austin/src/scripts/room.ts | Rebuilds the existing scene with a complete loft shell, six lights, bounded texture/DPR budgets, rounded leather seating, desk clutter, books, artwork, plants, practical lamps and script neon. Adds pointer lock, damped keyboard movement, touch selection, routed stance glides, eye-height preservation and teardown. Retains the hotspot destinations and three/webgpu renderer. |
| sites/austin/src/scripts/room-surfaces.ts | New deterministic room-scale brick, wood, leather, rug, wet city and neon atlas painters. Brick has independent roughness and bump information; the city is a baked layered backdrop. |
| sites/austin/src/scripts/room-navigation.ts | New player-radius bounds, furniture footprints, straight-line reachability and a small visibility-graph router for glides. |
| sites/austin/src/scripts/boot-room.ts | Keeps normal quality detection and quiet fallback. Adds development-only view/tier QA overrides; quest rendering uses its own cap. |
| sites/austin/src/layouts/Room.astro | Removes header/footer layout space and gives the room its own fullscreen main. Retains shared SEO and skip link. |
| sites/austin/src/pages/home3d.astro | Replaces the greybox introduction with an overlay title, control hint and reticle. Preserves all twelve fallback doors, hotspot card structure and noindex. |
| sites/austin/src/styles/room.css | 100dvh canvas with no document scroll; responsive overlays, safe-area placement, touch hints and fading help. |
| sites/austin/src/types/three-webgpu.d.ts | Adds the AdditiveBlending constant to the existing local module declaration. |
| sites/austin/public/fonts/dancing-script.ttf and dancing-script-OFL.txt | Self-hosted Dancing Script face for the neon, with its SIL Open Font License. No external font request at runtime. |
| sites/austin/test/room-navigation.test.ts | Three tests cover room/furniture boundaries, every hotspot-to-hotspot route and blocked floor lines. |
| sites/austin/scripts/astro.mjs and sites/austin/package.json | Portable Astro command wrapper replaces POSIX-only environment assignment so the requested npm commands also run on Windows. |
| sites/austin/scripts/verify-build.mjs | Normalizes Windows paths and adds explicit room/noindex/fallback/focusability/sitemap assertions. |
| sites/austin/astro.config.mjs | Disables the development toolbar so it does not cover the game or screenshots. Existing sitemap exclusion stays intact. |
| docs/room-v2/ | Screenshot set, measured observations and this validation record. |

## Reproduce

Use Node 22 or later, run npm ci and npm run dev. On the development server, /home3d/?room-view=setup and ?room-view=window select repeatable stances. The room-tier parameter accepts quiet, standard, high and quest in development only. Production builds strip these overrides. Run the three commands above and the navigation tests. Physical phone review should include a continuous five-minute walk, hotspot and floor taps, portrait/landscape rotation, browser UI resizing, and frame-time/thermal sampling.
