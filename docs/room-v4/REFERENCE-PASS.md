# Reference pass — Stage 2 (light and mood)

The 8 reference images from the owner (`loft-references.zip`), what the apartment
learned from them, what it deliberately leaves out, and the lighting targets that come
out of that. The comparison section at the end is filled in from the built room's
living-room and desk screenshots once the Stage 2 lighting is in.

## The set

| # | File | What it is | What it teaches |
|---|---|---|---|
| R1 | `image-076edbc6.png` | Poster-dense den: exposed brick, leather sofa, warm table lamp, lit game posters, blue city window | Brick as the backdrop to a lived-in room; one warm lamp is enough to make a sofa the heart of the room |
| R2 | `image-1f25c29a.png` | Double-height loft, full-height glazing onto a neon city, one small red sign, candlelit coffee table | The city is the room's biggest light source at night; interior glow stays small and low |
| R3 | `image-2a464a60.png` | Blue industrial loft: ducting, pendant, one pink neon square, wide rainy window | A single neon accent in a cool room reads as character, not noise |
| R4 | `image-3f5c4ca1.png` | Warm red-amber den with monitors, plants, shelving | Screens as cyan counterpoints inside a warm room; plants soften tech clutter |
| R5 | `image-5f665c64.png` | Concrete loft, fireplace and lanterns, chesterfields, rain and a deep city with depth layers | Warm practicals against a cold window; the city has foreground, mid and far layers |
| R6 | `image-6c40730e.png` | Bedroom with gaming desk, purple "NIGHT MODE" neon, warm string lights, rain on a city window, plaid bedding | **The bedroom model:** warm practicals as key, the window's cool light keeping the bed and far wall readable |
| R7 | `image-7dec126b.png` | Two views of a magenta/cyan living room: blinds, Persian rug, dark leather | Window light shaped by blinds into bands; a patterned rug anchors the floor |
| R8 | `image-fa431483.png` | Brick bedroom, red terminal glow, fairy lights, cyan city through the window, dark bed | Brick in near-darkness still reads when it catches a grazing light; cool window spill across the bed |

## What the apartment takes

- **Brick treatment.** One exposed brick wall in the living room (R1, R8), with real mortar
  depth from normal and roughness maps. Brick earns its read from a *grazing* light: a warm
  wall-washer or the sofa lamp rakes across it so the mortar lines shadow (R8 does this
  with almost no light at all).
- **Sci-fi accent language.** Screens and one MINNSACE neon sign. The neon follows R3: a
  single saturated accent in the living room. Screens give the cyan counterpoint (R4). Every
  glow has a visible source.
- **Window cyan cast.** The city is the main cool light (R2, R5, R8). Each window throws a
  cool cyan-blue spill (about 7000–9000K, low intensity) onto the floor and the nearest
  furniture, falling off within roughly 1.5–2 m of the glass. Rain-streak shadows or
  mullion bands break up the spill where the stack allows (R7). Inside that band, cool wins;
  beyond it, the warm practicals take over. The transition happens in the middle of the room, not
  at the window frame.
- **Warm living light.** 2700–3000K practicals: sofa lamp, desk lamp, kitchen pendants,
  bedroom lamp. Practicals are the key everywhere a person sits.
- **Bedroom fill (the v3 murk fix).** Following R6 and R8: the bedside lamp stays the key;
  the bedroom window adds the faintest cool fill (moonlight or streetlight through glass) so the
  far half reads as *dim* — bed edge, wardrobe front and far wall all distinguishable in
  the "bedroom from the door" viewpoint — never as black. The fill is the window cyan cast
  above, slightly wider and softer, with no visible new fixture.
- **City depth.** Keep the rain on glass and the parallax city; make the depth layers
  (near facades, mid towers, far haze) distinct, as in R5.
- **Textiles and floor.** A patterned rug under the living group (R7), soft bedding with
  real folds (R6).

## What the apartment deliberately leaves out

- **Nightclub saturation.** R1, R4 and R7 wash entire walls in red or magenta. This is a
  home: neon stays restrained to screens and one MINNSACE accent; no coloured ambient fill.
- **Poster walls everywhere.** R1's density is a mood, not a floor plan. The game posters
  stay on their walls; nothing new is added just to fill space.
- **Fantasy architecture.** Double-height glazing (R2), drones and suspended cables (R5)
  and walkways don't fit a real studio apartment. The window and the city get the depth;
  the room keeps its real proportions.
- **Fireplaces, candles, open flame** (R2, R5). There are no such sources in the room, and
  every light must have a source a visitor can point at.

## Comparison

The built room after Stage 2, at the §7 viewpoints (1920×1080, WebGPU, high tier, matched
cameras), against R1, R6 and R8. Full frames, v3 and v4 side by side, are in
[`renders/before-after/`](renders/before-after/).

| View | v3 (live) | v4 (this pass) |
| --- | --- | --- |
| Living room → brick wall | ![](renders/before-after/02-living-brick-before-v3.jpg) | ![](renders/before-after/02-living-brick-after-v4.jpg) |
| Desk / gaming setup | ![](renders/before-after/03-desk-before-v3.jpg) | ![](renders/before-after/03-desk-after-v4.jpg) |
| Entry looking in | ![](renders/before-after/01-entry-before-v3.jpg) | ![](renders/before-after/01-entry-after-v4.jpg) |
| Bedroom from the door | ![](renders/before-after/05-bedroom-before-v3.jpg) | ![](renders/before-after/05-bedroom-after-v4.jpg) |

- **Brick.** The mortar reads at arm's length in the desk view. The desk lamp and the
  sign's pink spill graze the wall, and every course and joint shows in shadow and in
  light, as in R8. The brick canvas, with its bump and roughness maps, is unchanged from
  v3. The light that grazes it is what earns the read.
- **Window cyan cast.** A banded spill now lies on the floor along the whole living-room
  glazing. It is brightest at the glass, broken by the five mullion shadows and faint
  rain streaks, and gone within about 2 m (R7's bands, R2's city-as-light). It hands off
  to the floor lamp's warm pool in the middle of the rug, not at the frame: see the entry
  and brick views. The window light itself became a soft cool-white set between the
  bookshelf and Mia, so it models rather than dyes. In v3 it washed the bookshelf, plant
  pot, cat tree and Mia a flat cyan.
- **Bedroom from the door.** The far half is dim, not void. The wardrobe front, the bed's
  far edge, the pillows and the west wall all separate under a faint cool fill from the
  north window, while the bedside lamp stays the key (R6, R8). No new fixture is visible:
  the fill has the window as its source, and a matching spill decal lies on the floor
  under the glass.
- **Glow discipline.** MINNSACE is the only neon. Every other lit surface has a source a
  visitor can point at:
  - the two monitors and the fridge screen
  - the mirror UI
  - the PC's interior, now cyan through its glass with a small spill on the floor beside it
  - the hob ring, the kitchen toe-kick strips and the bathroom vanity strip
  - the shaded lamps and bulbs

  The Edison bulbs now read as amber glass with a hot core, rather than flat white
  ellipses. Nothing paints a wall a colour without a fixture (R1, R4 and R7's washes stay
  out, as planned above).
- **Adjustments made until the kinship was visible.**
  1. The first window light, low at mid-window, left Mia unlit and the bookshelf flooded.
     It moved to between the shelf and the perch, became cooler-white and dropped from
     16 to 5.5.
  2. The floor lamp's reach grew from 4.1 to 5.0 m so its warmth arrives at Mia.
  3. The bulb glow core was tightened twice, until the glass read amber at the rim.
  4. The spill opacity was set by eye against R7 and R2: 0.30 in the living room, 0.26 in
     the bedroom.

**Kinship, in one line.** The v4 living room is R1's lived-in brick den, lit like R2 and
R8: one warm lamp at the sofa, the city as the cool source, one neon accent. It stays a
home, not a club.
