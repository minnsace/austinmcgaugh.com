# Digital home v4 — Stage 0 audit

The state of the live v3 apartment (`/home3d/`) at `main` 2f6b4f1, measured on 2026-12-10
before any v4 change. This audit informs the v4 work; it does not gate it.

## Test machine and method

| | |
| --- | --- |
| GPU | **NVIDIA GeForce RTX 4060** (Lovelace), Direct3D 11 via ANGLE for WebGL; WebGPU adapter reports `nvidia / lovelace` |
| Browser | Google Chrome 158.0.8127.108 (system install), headed, driven by Playwright 1.66 |
| Renderer backend | **WebGPU** on every capture (the page reports `data-renderer="webgpu"`) |
| Node | v20.20.1 on this machine. The repo declares `>=22`; the build and tests ran on 20 without complaint, but this is a mismatch worth fixing on the machine. |

**Every number in this file is real-GPU** unless it says *emulation*. Nothing here comes
from a software rasteriser.

### How the frames are matched

The harness is [tools/capture.mjs](tools/capture.mjs). It does three things.

- **It places the camera exactly.** The dev build's `?room-stance=x,z,yaw,pitch` hook
  does this. The before frames come from a `git worktree` of `main` and the after frames
  from the v4 branch, so the cameras are numerically identical.
- **It checks the stand-in against the live site.** Production strips the stance hook,
  so the live site can only be driven to the room-bar stances (Living, Kitchen,
  Bedroom, Bath). Those were shot on https://austinmcgaugh.com and compared with the
  `main` dev frames:

  | Stance | Live draw calls / triangles | `main` dev draw calls / triangles |
  | --- | --- | --- |
  | Living (entry) | 555 / 72,115 | 555 / 72,115 |
  | Kitchen | 332 / 29,707 | 332 / 29,707 |
  | Bedroom | 206 / 14,331 | 206 / 14,331 |

  The frames match scene-for-scene. The only visible difference is the UI font. The
  baseline worktree's dev server refused the junctioned `@fontsource` files with a 403,
  so its overlay text falls back to a system face. The scene is unaffected. **The
  `main` dev frames are therefore a faithful stand-in for live,** with the cameras
  pinned.
- **It counts GPU work without touching the site.** An init script wraps the WebGPU
  prototypes `GPURenderPassEncoder.draw*`, `GPUDevice.createTexture` and
  `GPUTexture.destroy`. This works on any build, live included, with no
  instrumentation added to the room code.

  Frame rate is the mean rAF interval over 6 s. Chrome runs with
  `--disable-gpu-vsync --disable-frame-rate-limit`, so the numbers are uncapped. The
  median and 95th-percentile frame times are reported next to it.

### The fixed viewpoints (§7)

Eye height is 1.70 m. x runs east and z runs south.

| # | View | Position (x, z) | Looking at (x, y, z) |
| --- | --- | --- | --- |
| 01 | Entry looking in | 0.00, 3.65 | −0.45, 1.30, −1.60 (the v3 doorway stance) |
| 02 | Living room toward the brick wall | 0.30, 2.30 | 0.10, 1.55, −2.40 |
| 03 | Desk / gaming setup | −0.95, −0.50 | −0.95, 1.00, −2.10 (the setup hotspot focus) |
| 04 | Kitchen along the counter | 3.25, 1.95 | 5.40, 1.05, −1.40 (kitchen stance) |
| 05 | Bedroom from the door | 6.95, 1.90 | 8.70, 0.75, −0.60 (bedroom stance) |
| 06 | Bathroom mirror, Daily Verse overlay | 6.15, 5.25 | 6.15, 1.60, 6.57 (mirror hotspot focus, card open) |
| 07 | Mia on the tree, close | −1.20, 3.29 | −2.27, 1.655, 3.29 (Mia hotspot focus) |
| 08 | Bedroom far half (extra) | 7.15, 2.15 | 8.90, 1.00, −2.20 |

## Baseline frames

1920×1080, high tier, WebGPU. Local `main` (= live):

| | |
| --- | --- |
| ![](audit/local-high/01-entry.jpg) 01 Entry | ![](audit/local-high/02-living-brick.jpg) 02 Living → brick |
| ![](audit/local-high/03-desk.jpg) 03 Desk | ![](audit/local-high/04-kitchen.jpg) 04 Kitchen |
| ![](audit/local-high/05-bedroom.jpg) 05 Bedroom | ![](audit/local-high/06-bath-mirror.jpg) 06 Mirror |
| ![](audit/local-high/07-mia.jpg) 07 Mia | ![](audit/local-high/08-bedroom-far.jpg) 08 Bedroom far half |

Live captures at the room-bar stances are in [audit/live/](audit/live/). Mobile-tier
emulation frames are in [audit/local-mobile/](audit/local-mobile/). Frames are committed
as JPEG q92; the raw PNG captures are about 1 MB each.

### What the frames show

- **Primitive furniture is legible at the doorway and falls apart within 2 m.** The
  sofa is boxes with sphere arms. The books are untextured boxes. The plant leaves are
  scaled spheres. The desk chair is a box stack, and the keyboard is a grid of 52
  separate boxes.
- **Mia (07)** sits upright and is built from spheres and cones, with a torus tail. The
  window light tints her blue-cyan, and her gold eyes are the only warm note. She reads
  as a figurine, not a cat. The cat tree is a cylinder post, box platforms and a disc
  perch.
- **The bedroom (05, 08)** has the lamp corner warm and readable. The window wall,
  wardrobe and the whole north-west half fall to pure black, and the wardrobe is
  visible only as two handle glints. This is the brief's murk.
- **Kitchen (04).** The fridge, cabinets and hood are flat boxes. The island top reads
  as stone. The cabinet fronts have no doors, only handle bars on a slab.
- **Mirror (06).** The Daily Verse overlay is crisp and well composed. The basin is a
  12-segment cylinder ring, and the tile grid is clean but flat.
- **Lighting language.** Brick plus a pink MINNSACE neon plus cyan-blue window: the
  brick-and-sci-fi direction is already present. The neon is restrained to one sign.
  The suspended Edison bulbs are bright, unshaded, flat-white ellipses.

## Object inventory

Classification:

- **modeled**: authored mesh from a DCC tool.
- **procedural**: code-generated geometry beyond a single primitive, such as merged or
  extruded geometry.
- **primitive**: assembled from three.js `Box`, `Cylinder`, `Sphere`, `Torus`, `Cone`
  or `Plane` geometry.

**v3 has no modeled pieces.** The GLBs in `public/models/` belong to the Forge hub
scene, not the room.

### Primitive: the Stage 1 work list

| Room | Piece | Built from |
| --- | --- | --- |
| Living | Sofa (3 seats, back cushions, arms, piping, tufts) and throw pillow | boxes, scaled spheres (upholstery-rounded boxes) |
| Living | Reading armchair | rounded boxes, box legs |
| Living | Desk | 3 boxes |
| Living | Monitors ×2, monitor stand | boxes + screen planes |
| Living | Keyboard (52 keycaps), mouse | 53 boxes |
| Living | PC tower | box + emissive strip |
| Living | Desk lamp | cylinders, sphere |
| Living | Headset and stand, speakers ×2 | torus, boxes, spheres |
| Living | Coffee table, stacked books, mug, magazine, remote | boxes, cylinders, torus |
| Living | Bookshelf and 30 books | 35 boxes |
| Living | Floor lamp, Edison pendants ×3 | cylinders, spheres |
| Living | Side table, Bible, candle | cylinders, boxes |
| Living | Floor plant, hanging pothos | cylinders, spheres |
| Living | Dumbbells | cylinders |
| Living | Wall display, MINNSACE plaque, cross | boxes, planes |
| Living | Front door, conduit, ceiling beams | boxes, cylinders |
| Living | Cat tree (post, cubby, platforms, perch, cushion) | cylinders, boxes |
| Living | **Mia** | spheres, cones, torus |
| Kitchen | Fridge with screen | boxes + canvas plane |
| Kitchen | North run base and wall cabinets, counter, sink, tap | boxes, cylinders |
| Kitchen | East run, hob (torus burners), oven, hood and flue | boxes, tori |
| Kitchen | Breakfast counter, stools ×2, pendants ×2 | boxes, cylinders, cones, tori |
| Kitchen | Kettle, mug, herb pots, cutting board, jars, plates, fruit bowl | cylinders, spheres, tori |
| Bedroom | Bed (frame, mattress, duvet, pillows ×2, throw) | boxes, rounded boxes |
| Bedroom | Nightstands ×2, lamp | boxes, cylinders |
| Bedroom | Wardrobe | boxes |
| Bedroom | Plant | cylinder + 16 scaled spheres |
| Bathroom | Tub and screen, vanity and basin, toilet, towel rail and towel, mat | boxes, cylinders |
| Bathroom | Mirror cabinet | box + planes |
| Bathroom | Plant | cylinder + 10 scaled spheres |

### Procedural, kept as is

| Piece | Notes |
| --- | --- |
| Walls, floors, ceilings, skirting, door frames, wall-base AO | Planes and boxes with world-scale UVs and painted maps. These are architecture, where flat planes are correct. |
| Brick, timber, plaster, tile, stone, leather, carpet, sisal textures | Canvas-painted (`room-surfaces.ts`). Brick has bump and roughness maps from the same canvas. |
| Exterior: three merged building layers, signs, street, sky, rain sheets | `room-exterior.ts`, 3 merged draws for the city |
| Window droplets and instanced streaks | `room-exterior.ts`, one instanced draw per window |
| Posters, prints, screens, fridge UI, mirror UI | Canvas-generated textures, designed, not placeholder |
| Light pools, contact shadows | Additive and multiply decals |

## Performance baseline

### High tier, 1920×1080, DPR 1 — real GPU (RTX 4060, WebGPU)

| View | fps (uncapped) | median ms | p95 ms | draw calls | triangles drawn |
| --- | --- | --- | --- | --- | --- |
| 01 Entry | 771 | 1.1 | 2.7 | 555 | 72,115 |
| 02 Living → brick | 821 | 1.0 | 2.5 | 427 | 59,691 |
| 03 Desk | 836 | 1.0 | 2.6 | 164 | 8,451 |
| 04 Kitchen | 959 | 0.9 | 2.3 | 332 | 29,707 |
| 05 Bedroom | 921 | 0.9 | 2.5 | 206 | 14,331 |
| 06 Mirror | 1,098 | 0.7 | 2.6 | 71 | 2,007 |
| 07 Mia | 797 | 1.0 | 3.1 | 63 | 7,539 |
| 08 Bedroom far | 871 | 0.9 | 2.9 | 218 | 15,619 |

Texture memory:

- **Canvas textures** (the scene's own count, `data-texture-mib`): **43.4 MiB**.
- **All live WebGPU textures**, including the 1920×1080 MSAA colour, depth and resolve
  targets: **145–165 MiB** depending on the view.

Lights: 8, asserted at start-up.

**Reading the numbers.** v3 is not GPU-bound on this card. It runs 10–18× over the
60 fps target. The cost that will matter on phones is **draw calls**: 555 at the
entry, almost all of them from one-mesh-per-primitive furniture (the keyboard alone is
52). Each draw is CPU work on the main thread. v4's integration should *lower* this
number, not just hold it.

### Mobile tier — emulation

Settings for this run:

- Viewport 390×844, `deviceScaleFactor` 3, touch, mobile UA.
- `?room-tier=standard`: the tier a phone resolves to, with DPR cap 1.25, giving a
  487×1055 canvas.
- CPU throttled 4× through CDP.
- **The GPU is still the RTX 4060.** These numbers show the CPU and draw-call side of a
  phone, not its GPU fill rate. Label: **emulation, correctness-plus-CPU only.**

| View | fps | median ms | p95 ms | draw calls | triangles |
| --- | --- | --- | --- | --- | --- |
| 01 Entry | 309 | 3.0 | 4.5 | 197 | 11,207 |
| 02 Living → brick | 342 | 2.8 | 4.1 | 157 | 5,767 |
| 03 Desk | 364 | 2.5 | 3.9 | 128 | 5,483 |
| 04 Kitchen | 280 | 3.4 | 5.1 | 227 | 16,199 |
| 05 Bedroom | 388 | 2.4 | 3.5 | 151 | 12,003 |
| 06 Mirror | 484 | 1.9 | 2.9 | 55 | 2,921 |
| 07 Mia | 501 | 1.9 | 2.8 | 53 | 7,369 |
| 08 Bedroom far | 379 | 2.5 | 3.5 | 154 | 11,989 |

Canvas textures are 17.0 MiB on the standard tier; all WebGPU textures come to
36–43 MiB.

## Hotspot audit

The built route list comes from `npm run build` on `main`: 39 pages and 44 `index.html`
routes.

| # | Hotspot | Target | Built? | Note |
| --- | --- | --- | --- | --- |
| 1 | My Bible | `/projects/` | yes | Interim index. Its own project page is not on `main`. |
| 2 | The gaming setup | `/projects/` | yes | |
| 3 | The cross | `/about/` | yes | |
| 4 | The reading chair | `/about/` | yes | |
| 5 | Mia | `/about/` | yes | |
| 6 | The window | `/journal/` | yes | |
| 7 | Kitchen counter | `/workshop/` | yes | |
| 8 | Fridge screen | `/contact/` | yes | |
| 9 | The bed | `/journal/` | yes | |
| 10 | Daily Verse, on the mirror | `/projects/` | yes | **Flag:** `/projects/daily-verse/` is not built on `main`; it lives on an unmerged SEO branch. Kept as is. |
| 11 | Poster: Deadlight Tavern | `/projects/deadlight-tavern/` | yes | The only poster with a dedicated page |
| 12 | Poster: Daily Verse | `/projects/` | yes | **Flag:** as #10 |
| 13 | Poster: After Vespers | `/projects/` | yes | `/projects/after-vespers/` is not on `main` |
| 14 | Poster: ABSOLUTION | `/projects/` | yes | No project page exists |
| 15 | Poster: NARROWGATE | `/projects/` | yes | No project page exists |
| 16 | Poster: Mossback | `/projects/` | yes | No project page exists |

**Result: 16 of 16 targets are built routes. None are broken.**

Nine hotspots point at the `/projects/` index rather than a dedicated page. That is the
documented v3 rule, not a defect. The pages they want do not exist on `main` (two exist
on an unmerged branch), and v4 does not invent routes. The fallback link list in
`home3d.astro` carries the same 16 targets.

## Findings that shape v4

1. **No modeled geometry anywhere.** Every row of the primitive table is Stage 1 work,
   in the brief's priority order.
2. **Draw calls are the real budget, not triangles.** v3 draws 72k triangles in up to
   555 calls. Modeled pieces should land as **one mesh per material per piece**, so a
   modeled sofa costs about 2 draws where the primitive sofa costs about 30.
3. **The bedroom's north-west half is void** (05, 08). The window has a wash decal at
   0.12 opacity but no light reaches the wardrobe or the floor.
4. **Mia reads as a figurine**, tinted by the window light. A modeled, curled, sleeping
   cat needs her own small fill. That can be an emissive-free material lift or a decal,
   since the light budget is already at 8.
5. **Headroom is very large on desktop.** Up to ~1,000 fps uncapped. There is room for
   better materials (normal maps, more texture) on high, provided standard and quest
   keep their texture caps.
6. **The baseline worktree's dev server 403s the UI font** (`@fontsource` through a
   junction). This is a measurement artefact only, and it does not occur on the branch
   or live.

---

# v4 re-audit (Stages 3 and 4)

The finished v4 room on `feature/digital-home-v4`, measured on 2026-12-11 with the same
machine and harness as Stage 0:

- RTX 4060, Chrome 158, Playwright, the uncapped rAF method
- [tools/capture.mjs](tools/capture.mjs)
- raw observations in [audit/v4/](audit/v4/)

Node was v22.24 for every build and test. ChatGPT worked on this PC at the same time on
another repo, so some GPU and CPU contention is in these numbers. They are conservative,
not best-case.

## Hotspots: 16 of 16

**Reconciliation.** v3 has **16** hotspots, and this audit is the record: 10 room
hotspots plus 6 game posters, as in the table above. Stage 1's PR summary said "all 11
hotspots" because its probe sampled 11 of the 16: the ten room hotspots and one poster,
Daily Verse. The other five posters were never hovered. The count of hotspots did not
change; the probe's coverage did. The probe ([tools/hotspots.mjs](tools/hotspots.mjs))
now covers all 16. Each one is driven to its focus stance, its target is hovered, and the
card's title and link are checked against the expected route.

| # | Hotspot | Card | Link | Result |
| --- | --- | --- | --- | --- |
| 1 | My Bible | My Bible | `/projects/` | pass |
| 2 | The gaming setup | The gaming setup | `/projects/` | pass |
| 3 | The cross | The cross | `/about/` | pass |
| 4 | The reading chair | The reading chair | `/about/` | pass |
| 5 | Mia | Mia | `/about/` | pass |
| 6 | The window | The window | `/journal/` | pass |
| 7 | Kitchen counter | The kitchen counter | `/workshop/` | pass |
| 8 | Fridge screen | The fridge screen | `/contact/` | pass |
| 9 | The bed | The bed | `/journal/` | pass |
| 10 | Daily Verse, on the mirror | Daily Verse, on the mirror | `/projects/` | pass |
| 11 | Poster: Deadlight Tavern | Deadlight Tavern | `/projects/deadlight-tavern/` | pass |
| 12 | Poster: Daily Verse | Daily Verse | `/projects/` | pass |
| 13 | Poster: After Vespers | After Vespers | `/projects/` | pass |
| 14 | Poster: ABSOLUTION | ABSOLUTION | `/projects/` | pass |
| 15 | Poster: NARROWGATE | NARROWGATE | `/projects/` | pass |
| 16 | Poster: Mossback | Mossback | `/projects/` | pass |

`/projects/daily-verse/` is still not on `main` (checked at `origin/main` 2f6b4f1), so
the mirror and the Daily Verse poster keep their v3 target, `/projects/`. No route was
invented.

## Performance

### High tier, 1920×1080, DPR 1 — real GPU (RTX 4060, WebGPU)

| View | fps v3 → v4 | median ms | p95 ms | draw calls v3 → v4 | triangles drawn | GPU textures (MiB) |
| --- | --- | --- | --- | --- | --- | --- |
| 01 Entry | 771 → 605 | 1.6 | 2.8 | 555 → 190 | 318,001 | 300.4 |
| 02 Living → brick | 821 → 779 | 1.2 | 2.0 | 427 → 171 | 287,057 | 288.4 |
| 03 Desk | 836 → 754 | 1.2 | 2.4 | 164 → 98 | 146,689 | 207.4 |
| 04 Kitchen | 959 → 744 | 1.3 | 2.1 | 332 → 216 | 276,875 | 272.6 |
| 05 Bedroom | 921 → 721 | 1.3 | 2.4 | 206 → 146 | 175,895 | 242.8 |
| 06 Mirror | 1,098 → 996 | 0.9 | 1.9 | 71 → 65 | 116,515 | 180.8 |
| 07 Mia | 797 → 923 | 1.0 | 2.0 | 63 → 41 | 125,293 | 214.8 |
| 08 Bedroom far | 871 → 756 | 1.2 | 2.5 | 218 → 150 | 177,019 | 245.1 |
| 09 Bookshelf | — → 653 | 1.5 | 3.2 | — → 62 | 191,131 | 225.3 |
| 10 Bath wide | — → 941 | 0.9 | 2.2 | — → 99 | 116,613 | 184.5 |

**Floor:** 605 fps uncapped (1.6 ms median, 3.2 ms worst p95), about 10× the 60 fps
target. The bedroom, v3's worst case, holds 721 fps.

**Cost and saving:**
- Draw calls fell by up to 66% at the entry, because the modeled sets draw one mesh per
  material.
- Triangles drawn rose to 116k–318k: modeled furniture replaces primitives.
- GPU texture memory on high rose from 145–165 MiB to 181–300 MiB. These are the model
  atlases: the scene's own texture count, canvas plus model atlases, went from 43 to
  231 MiB. Desktop absorbs it easily.

**Lights:** 9, asserted at start-up. v3 had 8; the ninth is the bedroom's window fill.

### Quest tier on the same GPU (1920×1080) — real GPU

605–1,085 fps across the ten views, with 37–212 draw calls. GPU textures come to
123–133 MiB: normal maps are dropped and atlases are quartered.

### Mobile tier — emulation, not a phone measurement

Settings: 390×844 at DPR 3, touch, a mobile UA, the auto tier (resolves to `standard`,
487×1055 canvas) and a 4× CDP CPU throttle. **The GPU is still the RTX 4060.** These
numbers show the CPU and draw-call side of a phone, not a phone GPU's fill rate.

| View | fps | median ms | p95 ms | draw calls | GPU textures (MiB) |
| --- | --- | --- | --- | --- | --- |
| 01 Entry | 410 | 2.2 | 3.8 | 110 | 60.8 |
| 02 Living → brick | 370 | 2.1 | 6.5 | 97 | 57.2 |
| 03 Desk | 487 | 1.9 | 3.2 | 64 | 49.4 |
| 04 Kitchen | 319 | 2.6 | 6.8 | 158 | 64.5 |
| 05 Bedroom | 343 | 2.7 | 6.3 | 123 | 58.3 |
| 06 Mirror | 407 | 2.0 | 5.6 | 51 | 45.3 |
| 07 Mia | 443 | 2.1 | 4.0 | 39 | 51.1 |
| 08 Bedroom far | 291 | 3.2 | 6.0 | 124 | 58.9 |
| 09 Bookshelf | 332 | 2.8 | 5.3 | 47 | 50.2 |
| 10 Bath wide | 296 | 3.0 | 6.5 | 76 | 45.2 |

v3's emulated range was 280–501 fps with 53–227 draw calls; v4's is 291–487 fps with
39–158 draw calls. Every view stays far above the 30 fps floor. The owner's phone test is
still the measurement that counts for real phones.

### WebGL2 fallback (navigator.gpu hidden) — correctness

The entry, bedroom and Mia views render the full v4 room on `webgl2` with no console
errors, including the TSL bulb glow and the window spill.

## Stage 4 frames

The seven §7 viewpoints, before (v3) and after (v4), are in
[renders/before-after/](renders/before-after/). Each has a full-size frame per version
and a side-by-side composite. All are 1920×1080, WebGPU, high tier, with matched
cameras.

**How the cameras were matched:**
- *Before* is `origin/main` 2f6b4f1, served from a detached worktree and shot with the
  pinned-stance hook.
- *After* is this branch, shot the same way.
- A fresh live capture of https://austinmcgaugh.com at the room-bar stances matches
  `main` scene for scene: 555 / 72,115, 332 / 29,707 and 206 / 14,331 draw calls and
  triangles at the entry, kitchen and bedroom, identical to the Stage 0 table. That
  makes the before frames live v3 ([audit/v4/live-v3-crosscheck.json](audit/v4/live-v3-crosscheck.json)).
