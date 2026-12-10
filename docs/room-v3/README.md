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
