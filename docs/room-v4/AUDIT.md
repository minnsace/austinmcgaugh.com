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
