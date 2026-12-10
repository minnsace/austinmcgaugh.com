# Digital home v3 — validation

Branch `feature/digital-home-v3`. Stage 0 (research) is
[DESIGN-RESEARCH.md](DESIGN-RESEARCH.md). This file is the report for
Stage 1 (the full apartment) and Stage 2 (window, parallax and weather).

## How this was verified — read first

This work was done in a sandbox that could not install npm packages. Both
the cloud workspace and the linked PC's VM got registry refusals (ENOTFOUND
and HTTP 403). That shapes what the evidence below can and cannot claim:

- **Not run:** `npm run check` (astro check), `npm run build`, and
  `node sites/austin/scripts/verify-build.mjs`. All three need Astro and
  the installed workspace. They must be run before this PR leaves draft. The
  verifier's fallback-door assertion was updated from 12 to 16.
- **Run instead:**
  - The real scene code (`room.ts`, `room-apartment.ts`,
    `room-navigation.ts`, `room-surfaces.ts`) was bundled with esbuild
    against the three.js **r181** release build (`three.webgpu.js`). The
    repo pins `^0.181.2`, so this is the same minor line.
  - It was rendered in headless Chrome 158 with SwiftShader, on the
    renderer's real WebGL2 fallback backend. WebGPU had no adapter, so the
    page used the same fallback a phone without WebGPU gets.
  - Every screenshot here comes from that harness. The DOM is the
    `#room-stage` section extracted from `home3d.astro`, with `room.css` and
    the forge-ui stylesheet.
  - A strict `tsc --noEmit` pass (strict, noUnusedLocals,
    noUnusedParameters) over the room scripts and the local `three/webgpu`
    declarations is clean.
  - All Node test suites that need no install pass: site 12/12 (6 of them
    new room-navigation tests), forge-runtime 10/10, forge-ui 3/3.
- **Frame rates are not meaningful here.** SwiftShader renders on the CPU at
  roughly 2–10 fps. Those numbers appear in the raw observation files, but
  they are **not** performance measurements. Tier performance was managed by
  budget (lights, texture MiB, draw-heavy effects gated by tier) and has not
  been measured on a GPU or a phone.

## Stage 1 — the full apartment

### What was built

- The v2 loft is now the **living room**, unchanged in place: the desk and
  gaming setup, poster wall, cross, reading chair and Bible, bookshelf, and
  window wall. The apartment grows east to **12.0 m × 9.0 m**. There is a
  kitchen through a 1.6 m-wide opening, a hall, a bedroom and a bathroom.
  All doorways are open frames with black-steel jambs.
- **Kitchen:**
  - Counter run with cabinets, a brushed-steel sink and a mug beside it,
    plus a kettle, cutting board and herb pots.
  - Stove on the east run, with a hood and one burner glowing low.
  - Fridge with a small glowing screen.
  - Breakfast counter with two stools and two pendants.
  - Under-cabinet warm strip, wall cabinets, and a fruit bowl.
  - The brick backsplash wall carries in from the living room. Black metal
    and steel carry the sci-fi side, with cyan toe-kick strips as the cool
    accent.
- **Bedroom:**
  - Bed in the command position: headboard on the solid east wall, door
    seen diagonally. Dark bedding and a folded rust throw.
  - Two nightstands and one warm lamp (the room's only light).
  - Wardrobe, rug, framed print, a plant, and a window.
- **Bathroom:**
  - Tub with a glass screen, and a vanity with a mirror.
  - Toilet on the far wall, out of the door's line of sight.
  - Towel rail with a towel, plus a wood bath mat and a plant.
  - Tiled walls and floor with a roughness map.
  - Cyan LED strips under the mirror and along the ceiling cove.
  - The mirror carries a glowing UI: time, weather, and today's **Daily
    Verse**, Psalm 119:105 (KJV). The text is static.
- **Mia's cat tree** stands on the window wall beside the entry, with:
  - A sisal-wrapped post, two lower platforms, and an enclosed cubby.
  - A top perch with a pale cushion.
  - Mia sitting upright, her head centre at **1.66 m**. With the camera at
    1.70 m, she meets the player's eyes.
  - The v2 visibility fix: lighter fur, a pale cushion under her, the window
    light moved to rim her from behind, and faint gold eyes.
  - Her hotspot moved with her.
- **Walking:** `room-navigation.ts` now models five room rectangles, five
  doorway frames and 23 furniture footprints. Walking, tap-to-walk floors
  and routed glides all use it. The router gained doorway and room-corner
  waypoints plus a shortcut pass.
- **Named stances:** each room has one (`living`, `kitchen`, `hall`,
  `bedroom`, `bathroom`). A new room bar on the page (Living · Kitchen ·
  Bedroom · Bath) glides to them along the routed path. Dev builds also
  accept `?room-stance=<name>` or `?room-stance=x,z,yaw,pitch`.
- **Lights:** 8 in total, asserted at start-up (the scene throws above
  8). See the header comment in `room.ts`.

### Researched principles that shaped the layout

From [DESIGN-RESEARCH.md](DESIGN-RESEARCH.md) §4:

- **Command positions.** The bed headboard is on the solid east wall, with
  the door diagonal and never in line. The stove is on the east wall, with
  both kitchen openings in view. The sofa keeps a full wall behind it,
  because the kitchen opening is cut north of it.
- **Stove and sink.** They are on perpendicular runs, more than 1.5 m apart,
  and the fridge does not face the stove.
- **Bathroom.** Its door is offset from the bedroom door and clear of the
  kitchen opening. The bathroom is in a corner, not visible from the front
  door, and shares no wall with the kitchen. The toilet is out of the door
  line.
- **Mirrors.** There is one mirror in the whole apartment, in the bathroom.
  It faces neither the bed nor the front door.
- **Entry.** The entry is clear and lit. The cat tree is placed outside the
  door's swing, and the view from the door lands on the cross.
- **Sight lines.** Each doorway frames one focal point: the cross; the
  pendant-lit breakfast counter; the hall print and sconce; the bed and lamp;
  the glowing mirror.
- **Layered light** within 8 lights. The v2 "screens" fill light was cut;
  the screens are emissive.
- **Traffic flow of at least 76 cm** on every path. This is tested.
- **Material contrast in each room.** Brick, stone and steel in the kitchen;
  plaster, wood and textile in the bedroom; gloss tile, towel and glass in
  the bathroom.
- **Five-element balance.** In the kitchen, fire and water are kept apart.
  The bedroom is wood-led with a single lamp. The bathroom's water is
  balanced with wood and stone.

Set aside: the desk's command position (the brief fixes the desk wall), the
bagua, and all symbolic "cures". Reasons are in the research note §5.

### Hotspot → page mapping

All targets are pages that exist on `main` today.

| Hotspot | Page | Note |
| --- | --- | --- |
| Kitchen counter (new) | `/workshop/` | "Coffee first. Then whatever is on the workbench this week." |
| Fridge screen (new) | `/contact/` | "Grocery list, Mia's vet day, and room for a note from you." |
| Bed (new) | `/journal/` | "Lamplight, rain on the glass, and the day written down before sleep." |
| Bathroom mirror (new) | `/projects/` | Should be the Daily Verse project page. `/projects/daily-verse/` is not on `main` yet (it is on the unmerged SEO branch), so it follows the repo's existing rule, the same as the Daily Verse poster: retarget both together when that page lands. |
| Mia (moved) | `/about/` | Unchanged target. The focus stance and copy now match the cat tree. |
| Bible, setup, cross, reading chair, window, six posters | unchanged | Every v2 hotspot still works. The fallback list now has 16 doors. |

### Tier texture totals (measured)

The scene counts every canvas it uploads. Dev builds expose the total as
`data-texture-mib`.

| Tier | v2 budget | v3 Stage 1 measured |
| --- | --- | --- |
| high | < 48 MiB | 42.0 MiB |
| standard | < 18 MiB | 16.4 MiB |
| quest | < 12 MiB | 11.2 MiB (the canvas cap drops from 512 to 384 px on quest to fit) |
| quiet | none | none (no renderer) |

### Interaction checks (harness, WebGL2 backend)

- **Room bar.** Living → Kitchen → Bedroom → Bath → Living: each glide
  arrives at its stance, inside the named room.
- **Hotspots.** Counter, fridge, bed, mirror and Mia: after each glide, a
  pointer hover at screen centre raycast-picks the same hotspot. Each card
  shows the right title and link.
- **Keyboard walk (W).** From the living room facing east, the player
  passes through the living ↔ hall doorway and stops at the hall end wall
  at x = 7.60 (wall 7.80 minus the 0.19 m player radius). From the kitchen
  facing its solid west wall, the player stops at x = 3.02 (wall face 2.82
  plus 0.19).
- No page errors in any run. Raw results:
  [stage1/browser-observations.json](stage1/browser-observations.json).

### Screenshots (Stage 1)

Desktop is 1440×900 on the high tier. Phone is 390×844 on the standard
tier, with touch emulation.

| | Desktop | Phone |
| --- | --- | --- |
| Living room doorway | ![](stage1/desktop-living-doorway.png) | ![](stage1/phone-living-doorway.png) |
| Kitchen | ![](stage1/desktop-kitchen.png) | ![](stage1/phone-kitchen.png) |
| Bedroom | ![](stage1/desktop-bedroom.png) | ![](stage1/phone-bedroom.png) |
| Bathroom | ![](stage1/desktop-bathroom.png) | ![](stage1/phone-bathroom.png) |
| Cat tree from standing height (Mia at eye level) | ![](stage1/desktop-cat-tree.png) | ![](stage1/phone-cat-tree.png) |

### Simplified versus the brief

- **The bedroom window shows the flat v2 city backdrop in Stage 1.** It
  gets the real exterior in Stage 2.
- **There is no hall stance button.** The hall has a named stance, but the
  room bar keeps four buttons so it fits a 390 px phone.
- **The v2 dumbbells were split:** the plates had been under the sofa. The
  set now sits together by the floor lamp, moved off the new hall doorway's
  path.

### Files changed (Stage 1)

| File | Change |
| --- | --- |
| `sites/austin/src/scripts/room-apartment.ts` | **New.** Kitchen, hall, bedroom, bathroom, cat tree and Mia. Wall runs with doorway gaps, per-face materials, world-scale UVs, floors, ceilings, door frames, light-pool and contact decals, and three of the eight lights. |
| `sites/austin/src/scripts/room.ts` | East wall moved into the apartment builder. Kit hand-off. Four new hotspots plus Mia's new focus. Per-room stances, the room bar and dev stance jumps. Screens light cut and window light moved (still 8 total, asserted). Measured texture total. Quest canvas cap set to 384 px. Header comment updated. |
| `sites/austin/src/scripts/room-navigation.ts` | Multi-room collision (rooms, doorways, furniture). Doorway and corner waypoints, path shortcutting, `roomAt()`, and apartment bounds. |
| `sites/austin/src/scripts/room-surfaces.ts` | New plaster, tile, stone and sisal painters. |
| `sites/austin/src/pages/home3d.astro` | 16 fallback doors (12 + 4 new), the room bar, and apartment copy. Still `noindex`. |
| `sites/austin/src/styles/room.css` | Room-bar styles. On phones the bar sits at the bottom, and the card and help lift above it. |
| `sites/austin/src/types/three-webgpu.d.ts` | Adds `RepeatWrapping`. |
| `sites/austin/scripts/verify-build.mjs` | The fallback-door assertion is now 16. The noindex and sitemap assertions are unchanged. |
| `sites/austin/test/room-navigation.test.ts` | Six tests: apartment size, walls and furniture, doorway widths, named stances, all-pairs routing across 18 points, and blocked lines. |
| `docs/room-v3/` | Research note fixes (bed z, clearances), this report, screenshots and observations. |

## Stage 2 — realism: window, parallax and weather

### A real exterior

The flat painted city backdrop (the v2 `city` canvas, 1024²) is gone. In
its place, `room-exterior.ts` builds actual geometry outside both windows:

- **Three layers of building volumes.** Their front faces stand
  **8 m, 18 m and 35 m** from the glass. There are layers both west of the
  living-room glazing and north of the bedroom window.
  - Each layer is merged into one mesh: 3 draw calls in total.
  - A canvas lit-window texture is mapped at real-world scale, one
    1.6 × 3.2 m cell per window, and each block gets a random cell offset.
    Concrete spandrels, curtains, and warm, cool and dark glass break the
    grid.
  - Deeper layers take on the haze colour (aerial perspective).
  - The tallest blocks carry red aviation lights, and alternate near blocks
    carry vertical neon signs with invented names.
- **The apartment is on the eighth floor.** The street is 24 m below its
  floor, so most near roofs sit below the eye line. The middle layer and the
  far towers read above them, which gives three depths and three parallax
  rates.
- **Street level.** A dark wet surface with lamp posts on both streets. Its
  gloss is faked with additive streaks: each lamp and neon sign gets a long
  reflection stretched toward the viewer.
- **Sky.** A dome with a band of city-lit cloud just above the horizon, so
  every roofline reads as a silhouette.
- **The camera's far plane** moved from 40 m to 220 m to reach the far layer
  and the sky.

### Proof of parallax: two positions 1 m apart

Both shots face due west with level gaze, from (−1.0, 1.7, **0.1**) and
(−1.0, 1.7, **1.1**). Same pixel scale: f = 667 px (68° vertical FOV at
900 px tall). For a 1 m sideways move, the expected screen shift of each
depth is f ÷ distance:

| Depth from the eye | Object | Expected shift |
| --- | --- | --- |
| ~1.7 m | Window mullions / bookshelf | ~400 px |
| ~9.7 m | Near building layer (8 m beyond the glass) | ~69 px |
| ~19.7 m | Middle layer (18 m) | ~34 px |
| ~36.7 m | Far towers (35 m) | ~18 px |

The pair shows exactly that ordering. The shelf and mullions jump most of
a pane width; the near facades slide past the middle ones; the far towers
barely move. The bottom row is the same 720×450 crop from both frames.

| Position A (z = 0.1) | Position B (z = 1.1) |
| --- | --- |
| ![](stage2/desktop-parallax-a.png) | ![](stage2/desktop-parallax-b.png) |

![Parallax pair, full frames and matching crops](stage2/parallax-pair-comparison.png)

Phone pair: [A](stage2/phone-parallax-a.png) and [B](stage2/phone-parallax-b.png).

### Water on the glass

- **Micro-droplet layer.** One canvas of a few hundred drops drives three
  maps on each pane:
  - **Colour and opacity** (map alpha): a faint film, dark drop rims, and
    a bright refracted crescent.
  - **The same map as emissive**, so the drops glow with city light.
  - **A matching roughness map:** hazy film at roughness 0.78, drops at
    0.23.

  The texture tiles every 0.6 m of glass, so the drops are millimetre-scale.
  Its canvas is 512 / 256 / 128 px by tier.
- **Running streaks.** These are instanced quads on the inside face of each
  pane, one draw call per window. Each streak follows a simple cycle:
  1. It gathers: the drop swells for 0.4–5.4 s.
  2. It runs down the pane with acceleration, stalling at random.
  3. It leaves a trail of 0.18–0.73 m that thins from the top.
  4. It respawns higher up once it reaches the sill.

  Streaks steer clear of the mullions. Counts by tier (high / standard /
  quest): living room 56 / 32 / 16, bedroom 14 / 8 / 5. There is no
  per-droplet physics: this is texture animation plus matrix updates.
- **The bedroom window** (1.5 × 1.7 m, north wall) reuses the same glass,
  streaks, rain and exterior.
- **The living-room window hotspot still works.** The glass is transparent,
  and transparent meshes are ignored by the picker, so a hidden opaque proxy
  keeps the whole glazing clickable. It was verified by a pointer pick.

### Rain outside

Rain is drawn as scrolling additive sheets parallel to each window, 0.9 m,
2.6 m and 5.5 m beyond the glass. It is **densest and brightest nearest the
window**: opacity 0.34 / 0.24 / 0.16, with texture density falling with
distance. The sheets read against the lit facades. Sheet counts by tier
(high / standard / quest): 3 / 2 / 1. Quiet never starts the renderer, so
it has no rain at all.

### The rest of the realism checklist

- **Tone mapping, verified at runtime.** v2 shipped `AgXToneMapping` at
  exposure 1.32. v3 sets **`ACESFilmicToneMapping` at exposure 1.0**. The
  dev build reports the renderer's live value as `data-tone-mapping`, and
  every Stage 2 capture reads `"aces-filmic@1"`
  ([observations](stage2/browser-observations.json)).
- **Roughness variation on the hero surfaces:**
  - **Brick:** keeps its v2 roughness map.
  - **Wood floor:** new grain-driven roughness map (worn boards shine,
    seams stay matte), 512 / 256 / 128 px.
  - **Counters and vanity top:** stone roughness map.
  - **Bathroom tile:** glossy glaze, rough grout.
  - **Window glass:** drop vs. film.
- **Fake contact shadows and AO:**
  - Contact decals sit under the furniture in every room.
  - New **wall-base AO** runs in every room: a dark gradient up the wall
    and across the floor edge, skipped wherever a doorway opens the wall.
- **Mood (the carried v2 note):**
  - Hemisphere ambient is down from 0.22 to 0.13.
  - Brick is tinted a step deeper (`#cbb5ab` multiplier) and wood too
    (`#c9b6a4`).
  - Practicals were re-balanced for ACES. The kitchen pendant is now 22 cd,
    because at 10 cd the kitchen went black. The bedroom lamp is 9 cd, and
    the bathroom 6.5 cd.

### Other changes in Stage 2

- **Living-room window wall.** It was a single brick plane, which v2's
  opaque backdrop hid. It is now brick strips around the glazing opening,
  so the exterior is actually visible through the glass.
- **Window light and pothos.** The window light moved in from the glass,
  just north of the cat tree, so it catches Mia's edge and cushion. The
  hanging pothos moved north over the reading corner to make room. Its old
  spot put it 0.3 m from that light, and it washed out.
- **The v2 `city` painter was removed** as dead code.

### Tier texture totals (measured, Stage 2 final)

| Tier | v2 budget | v3 measured |
| --- | --- | --- |
| high | < 48 MiB | **43.4 MiB** |
| standard | < 18 MiB | **17.0 MiB** |
| quest | < 12 MiB | **11.5 MiB** |
| quiet | none | none |

Lights: **8**, asserted. Every capture reports `"lights":"8"`.

### Frame rate per tier

**Not measured.** The harness renders on SwiftShader, a CPU rasteriser,
at 1–10 fps whatever the tier. Its fps fields are recorded but describe
the CPU, not the scene. Performance was managed by budget instead:

- 8 lights, unchanged texture budgets, and 3 merged draws for the city.
- One instanced draw per window for the streaks.
- Rain as 1–3 textured quads per window.
- No render targets or postprocessing.

The likeliest standard-tier cost is fill rate when the player stands at
the living-room glass. That view draws the lit, transparent droplet pane
plus two additive rain sheets. If a mid-range phone dips there, the brief's
rule applies: gate it to high rather than cutting it. Rain sheets would go
to 0 on standard (`sheets` in `room-exterior.ts`), and the streak count
would drop (`streakCount` in `room.ts`). **This still needs a real device
on the standard tier, walking the whole apartment.**

### Screenshots (Stage 2 final)

Desktop is 1440×900 on the high tier. Phone is 390×844 on the standard
tier, with touch emulation.

| | Desktop | Phone |
| --- | --- | --- |
| Living room doorway | ![](stage2/desktop-living-doorway.png) | ![](stage2/phone-living-doorway.png) |
| Kitchen | ![](stage2/desktop-kitchen.png) | ![](stage2/phone-kitchen.png) |
| Bedroom | ![](stage2/desktop-bedroom.png) | ![](stage2/phone-bedroom.png) |
| Bathroom | ![](stage2/desktop-bathroom.png) | ![](stage2/phone-bathroom.png) |
| Cat tree from standing height (Mia's head at eye level) | ![](stage2/desktop-cat-tree.png) | ![](stage2/phone-cat-tree.png) |
| Window close-up: droplets and running streaks | ![](stage2/desktop-window-closeup.png) | ![](stage2/phone-window-closeup.png) |
| Bedroom window (same glass and exterior system) | ![](stage2/desktop-bedroom-window.png) | ![](stage2/phone-bedroom-window.png) |

### Simplified versus the brief

- **The reference images were not available to me.** The brief says to
  compare against "the attached references", but no image files came with
  it, only the brief's text. So the lighting recipe was checked against
  its written description: warm tungsten against cool neon/screen light,
  dark and lived-in, not flat. It was also checked against the v2 mood
  notes in `docs/room-v2/README.md`. **A side-by-side against the actual
  references is still owed.**
- **The street's gloss is faked** with additive streak cards, as the brief
  allows. There are no screen-space reflections.
- **Rain is textured sheets**, not individual particles. Density near the
  window comes from opacity and texture density per sheet.
- **There is no real refraction through the droplets.** The "refracted
  crescent" is painted into the droplet texture and lit emissively.
- **The neon sign names on the city blocks ("HOTEL", "NOODLE") are generic
  inventions**, not real businesses.

### Files changed (Stage 2)

| File | Change |
| --- | --- |
| `sites/austin/src/scripts/room-exterior.ts` | **New.** Sky dome, three merged building layers, signs, beacons, wet street with lamps and reflection streaks, tiered rain sheets, the droplet glass and instanced running streaks for every window. |
| `sites/austin/src/scripts/room.ts` | ACES Filmic at exposure 1.0. Hemisphere down to 0.13. Deeper brick and wood tints and a floor roughness map. Window wall cut around the glazing. Hidden pick proxy for the window hotspot. Exterior wired to both windows with per-tier streak counts. Far plane at 220 m. Window light and pothos moved. Dev `data-tone-mapping`. Header comment holds the new totals. |
| `sites/austin/src/scripts/room-apartment.ts` | Stage 1 bedroom backdrop removed (the real exterior replaces it). Wall-base AO in every room. Kitchen, bedroom and bathroom lights re-balanced for ACES. Bedroom window wash. Softer tile glaze. |
| `sites/austin/src/scripts/room-surfaces.ts` | The v2 `city` painter removed. |
| `sites/austin/src/types/three-webgpu.d.ts` | Adds `ACESFilmicToneMapping`, `BackSide`, `BufferAttribute`, `BufferGeometry`, `InstancedMesh` and `Object3D`. |
| `docs/room-v3/` | Stage 2 report, screenshots and observations. |
