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

## Comparison (filled after Stage 2 lighting)

Place the built room's **living room toward the brick wall** and **desk/gaming setup**
screenshots (1920×1080, WebGPU, matched to the §7 viewpoints) beside R1, R6 and R8, and
record:

- brick: does mortar read at arm's length under the grazing light?
- window cyan cast: is the spill visible on the floor near the glass, and does it hand off
  to warm before mid-room?
- bedroom from the door: is the far half dim rather than void?
- glow discipline: is MINNSACE the only neon, and does every lit surface have a source?
- the adjustments made until the kinship was visible.
