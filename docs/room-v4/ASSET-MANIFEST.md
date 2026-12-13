# Digital home v4 — asset manifest

Every piece modeled in Blender for v4. This file was written before any modeling. The
**Status**, **Measured** and **Size** columns are filled in as each set ships.

## Conventions

- **Scale.** Units are metres, real-world size.
- **Placement.** Each set is modeled at its true apartment position, so a GLB is added
  to the scene at the origin with no transform.
  - Blender (x, y, z) = three.js (x, −z, y). glTF export converts Z-up to Y-up.
  - Apartment coordinates: x east, z south, y up. The floor is y = 0. Room rectangles
    are in `room-navigation.ts`.
- **Bevels on every hard edge.** Nothing in a home is a perfect sharp box. Furniture
  carcasses get 3–6 mm, small objects 1–2 mm, upholstery is soft-modeled.
- **Materials** are authored as Principled BSDF node trees with roughness variation and
  procedural detail.
  - Each set is UV-unwrapped into **one atlas** and baked to three maps: base colour
    (with baked AO multiplied in), normal, and ORM (R = 1, G = roughness, B = metalness).
  - So a set ships as **one opaque material**, plus separate small materials only for
    emissive, transparent or canvas-driven parts (screens, lamp shades, glass).
- **Fabric and fur** also carry `KHR_materials_sheen`.
- **Named hooks.** Meshes the room code must find are named in the GLB, for example
  `screen_main`, `screen_side`, `pc_glow`, `mirror_ui`, `fridge_screen`, `poster_art_*`
  and `lampshade_*`. The code swaps in canvas or emissive materials by name.
- **Render-check.** Every set is rendered in Blender inside a reference shell of its room
  (walls, floor, a warm 2700–3000 K practical). The camera stands where a visitor
  actually stands, at 1.70 m eye height. Nothing ships without that render.
- **Export and optimise.** GLB export, then `gltf-transform`:
  1. `resize` to the texture budget
  2. `webp` texture compression
  3. `meshopt` geometry compression with quantisation

  Before and after sizes are recorded below.
- **Per-tier textures.** Textures are resized at load, before GPU upload. The source is
  always the high-tier file.

  | Tier | Textures at load |
  | --- | --- |
  | high | as shipped |
  | standard | half size |
  | quest | quarter size, normal maps dropped |

## Budgets (hard)

| Budget | Limit | How it is measured |
| --- | --- | --- |
| Modeled triangles, whole room | **≤ 1,500,000**. The design target is ≈ 550k, so phones keep headroom. | Sum of `gltf-transform inspect` render triangles over all shipped GLBs |
| Largest single texture | **≤ 2048²**. The design caps are hero 1024², small 512². | `gltf-transform inspect` |
| Modeled-asset payload | **≤ 25 MB**, read as the shipped GLB files on disk before HTTP transport compression. The raw Blender export size is recorded too. | `du` of `public/models/room/` |

If a piece cannot meet its budget, the piece is simplified, not the budget.

### Texture plan per set

| Class | Base colour | Normal | ORM |
| --- | --- | --- | --- |
| Hero (seen within arm's length) | 1024² | 1024² | 512² |
| Small (seen from ≥ 1 m) | 512² | 512² | 256² |

Expected GPU texture memory for the modeled sets (RGBA8 plus mips):

| Tier | Model textures | Plus v3 canvas textures |
| --- | --- | --- |
| high | ≈ 120 MiB | 43 MiB |
| standard | ≈ 28 MiB | 17 MiB |
| quest | ≈ 5 MiB | 11.5 MiB |

The v3 tier budgets (high < 48, standard < 18, quest < 12 MiB) covered canvas
textures only. v4 states its totals honestly against the v3 baseline in the Stage 3
report.

## The sets

The order is the brief's priority order. Positions are three.js apartment coordinates;
size is W × D × H in metres.

| # | Set (file) | Room | Pieces | Position, size | Materials | Tri budget | Textures |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Sofa** (`sofa.glb`) | Living | 3-seat sofa: frame, seat and back cushions, rolled arms, walnut legs; one throw pillow; folded wool throw | Back to the east wall, faces the glass. Centre (2.16, 0.85). 2.30 long (z) × 0.95 deep × 0.82 high, seat 0.45 | Worn cognac leather with crease and wear roughness; walnut; wool | 40k | Hero |
| 2 | **Bed** (`bed.glb`) | Bedroom | Low walnut platform frame, upholstered headboard, mattress, rumpled duvet, 2 pillows, folded throw at the foot; 2 nightstands with drawers; ceramic bedside lamp (shade = `lampshade_bed`) | Headboard on the east wall. Bed centre (8.2, −0.29), 2.02 × 1.76 × 1.05 (headboard). Nightstands (9.03, −1.43) and (9.03, 0.85), 0.44 × 0.42 × 0.52 | Cotton percale, linen, wool, walnut, glazed ceramic | 50k | Hero |
| 3 | **Desk and gaming setup** (`desk.glb`) | Living | Desk (oak top, steel legs); gaming chair; main 27″ monitor and portrait side monitor (`screen_main`, `screen_side`); keyboard with real keycaps; mouse and pad; PC tower with a tempered-glass side panel and lit interior (`pc_glow`: GPU, fans, RGB strip); desk lamp (`lampshade_desk`); headset on a stand; 2 bookshelf speakers | Desk centre (−0.95, −2.0), 1.70 × 0.72 × 0.75. Tower at (0.22, −2.05). Chair at (−0.95, −1.42) | Oak, powder-coated steel, ABS plastic, mesh fabric, glass, aluminium | 70k | Hero |
| 4 | **Kitchen run** (`kitchen.glb`) | Kitchen | North run: base cabinets with shaker doors and drawers, stone top, undermount steel sink, mixer tap, wall cabinets. East run: base cabinets, induction hob, oven, steel hood and flue. Fridge (`fridge_screen`). Breakfast counter (the apartment's dining place, as built) with 2 bar stools and 2 pendant shades. Small items: kettle, mug, cutting board, jars, plates, fruit bowl | North run x 3.63–6.29, z −2.4 to −1.8. East run x 5.7–6.3, z −1.76 to 0.7. Fridge (3.23, −2.04), 0.74 × 0.68 × 1.95. Counter 1.30 × 0.62 × 1.03 at (4.25, 0.61) | Painted MDF (matte charcoal), honed stone, brushed steel, black glass, oak, ceramic | 90k | Hero, base colour 2048² |
| 5 | **Cat tree** (`cattree.glb`) | Living | Weighted base, sisal posts, enclosed cubby, 2 platforms, top perch with a bolster cushion | Centre (−2.32, 3.29), base 0.66², top perch raised to 1.52 m so Mia sits at eye level | Sisal rope, faux-fur carpet, pale fleece cushion | 20k | Small (base 1024² for the sisal) |
| 6 | **Mia** (`mia.glb`) | Living | A curled, sleeping domestic shorthair: body coil, head tucked on the forepaws, ears, closed eyes, tail wrapped around to the nose | On the top perch. About 0.36 × 0.30 × 0.15 high, body top ≈ 1.66 m. Render-checked from three angles | Short fur: grey coat with a paler bib and muzzle, as v3 established. Fur-direction normal, sheen, soft roughness. | 30k | Hero |
| 7 | **Dining** | Kitchen | Covered by the breakfast counter and stools in set 4. The apartment as built has no separate dining table, and there is no floor area for one without breaking the 76 cm traffic rule. | — | — | — | — |
| 8 | **Bookshelf** (`bookshelf.glb`) | Living | Walnut open shelf, 4 boards; about 40 books of varied height, thickness, lean and wear; a few horizontal stacks; 2 objects | Against the window wall, centre (−2.42, 1.35), 0.94 (z) × 0.28 × 1.80 | Walnut, cloth and paper bindings, matte paper edges | 30k | Hero |
| 9 | **Bathroom** (`bath.glb`) | Bathroom | Wall-hung oak vanity with a stone top and ceramic vessel basin, tap; mirror cabinet frame (`mirror_glass` and `mirror_ui` stay code-side); built-in tub with a tiled apron and glass screen; wall-hung toilet; towel rail with a draped towel; slatted bath mat; soap and tumbler | Vanity (6.15, 6.34), 0.86 × 0.48. Tub (8.33, 6.21), 1.86 × 0.76 × 0.54. Toilet (8.92, 4.76) | Glazed ceramic, oak, honed stone, chrome, terry cotton, glass | 45k | Hero |
| 10 | **Lamps** (`lamps.glb`) | Living, kitchen | Arc floor lamp with a linen drum shade (`lampshade_floor`); 3 Edison pendants with brass caps and cloth cord, each with a small cage; 2 kitchen pendant shades | Floor lamp (1.70, 2.35), 1.85 high. Pendants as in v3 | Brass, black steel, linen, cloth cord | 20k | Small |
| 11 | **Plants** (`plants.glb`) | All | Living-room fiddle-leaf fig in a ceramic pot; hanging pothos in a macramé hanger; bedroom snake plant; bathroom fern; 3 kitchen herb pots | Positions as in v3 | Leaf (waxy, colour-varied), terracotta, glazed ceramic, cotton cord | 60k | Small |
| 12 | **Rugs** (`rugs.glb`) | Living, bedroom, kitchen, hall | Living rug with a bound edge, bedroom rug with a fringe, kitchen runner, hall runner. Real thickness and rounded edges. | v3 positions and sizes | Wool pile (normal + roughness), cotton binding | 4k | Small; base 1024² atlas for all four |
| 13 | **Frames and wall art** (`frames.glb`) | Living, hall, bedroom | Six poster frames (black ash, mat board, glass); hall and bedroom print frames; MINNSACE plaque | v3 positions | Ash wood, mat board, glass. **Poster art stays as generated canvas textures** on `poster_art_*` meshes. | 6k | Small |
| 14 | **Living-room smalls** (`living.glb`) | Living | Reading armchair (leather, tufted); round side table; the Bible (gilt edges, ribbon); coffee table (oak and steel) with books, mug, magazine and remote; dumbbell pair; front door with handle | v3 positions | Leather, oak, paper, ceramic, cast iron, painted steel | 45k | Hero |
| 15 | **Wardrobe** (`wardrobe.glb`) | Bedroom | Two-door wardrobe with a plinth, shadow gaps and pulls | (6.87, −2.1), 0.88 × 0.58 × 2.10 | Walnut veneer, brushed steel | 6k | Small |

**Design total:** ≈ 516k triangles, about a third of the hard cap.

### Kept as v3 (not modeled, by design)

- **Architecture:** walls, floors, ceilings, skirting, door frames, ceiling beams and
  conduit. Flat planes are the correct geometry for a wall.
- **Everything outside the glass:** buildings, street, sky and rain.
- **Glass droplets and streaks.**
- **Canvas UI and poster art:** screens, fridge UI, mirror UI, posters, prints, the
  neon sign. The brief keeps poster art as generated textures.
- **Light pools and contact decals.** Contact decals are re-sized to the new
  footprints.

## Status and measurements

Measured with `gltf-transform inspect` on the shipped files in `public/models/room/`. Render checks are
Blender (EEVEE) renders of the baked asset in a reference shell of its room, in [`renders/`](renders/).

| # | Set | Status | Measured tris | Textures shipped (colour + normal, ORM) | Raw export (bytes) | Shipped GLB (bytes) | Render-check |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Sofa | shipped | 50,152 (target 40k) | 1024² colour + normal, 512² ORM | 4,810,444 | 801,684 | sofa_baked_close.jpg, sofa_baked_visitor.jpg |
| 2 | Bed | shipped | 54,986 (target 50k) | 1024² + 1024², 512² | 4,399,404 | 714,416 | bed_baked_visitor.jpg |
| 3 | Desk and gaming | shipped | 35,800 | 1024² + 1024², 512² | 3,661,160 | 584,632 | desk_baked.jpg, desk_baked_close.jpg, desk_lamp_check.jpg |
| 4 | Kitchen | shipped | 73,812 | 2048² + 2048², 1024² | 7,985,908 | 1,381,524 | kitchen_baked_v1.jpg, kitchen_baked_sink.jpg |
| 5 | Cat tree | shipped | 12,568 | 1024² + 1024², 512² | 3,493,280 | 525,140 | cattree_baked.jpg |
| 6 | Mia | shipped (re-sculpted in Stage 2) | 11,794 | 1024² + 1024², 512² | 3,179,676 | 487,508 | mia_v4_A_visitor.jpg, mia_v4_B_front_left.jpg, mia_v4_C_top_right.jpg, mia_v4_beauty.jpg |
| 8 | Bookshelf | shipped (linen bins in Stage 2) | 33,100 | 1024² + 1024², 512² | 3,593,284 | 703,232 | bookshelf_baked.jpg, bookshelf_v4_bins.jpg |
| 9 | Bathroom | shipped | 49,400 (target 45k) | 1024² + 1024², 512² | 3,770,796 | 690,292 | bath_baked.jpg |
| 10 | Lamps | shipped | 24,852 (target 20k) | 512² + 512², 256² | 1,294,120 | 253,528 | lamps_lounge.jpg, lamps_kitchen.jpg |
| 11 | Plants | shipped | 42,752 | 1024² + 1024², 256² | 4,131,544 | 785,592 | plants_fig.jpg, plants_pothos.jpg, plants_snake.jpg, plants_basil.jpg |
| 12 | Rugs | shipped | 15,320 (target 4k) | 1024² + 1024², 256² | 3,643,816 | 500,588 | rug_bed_baked.jpg |
| 13 | Frames | shipped | 7,520 (target 6k) | 512² + 512², 256² | 748,728 | 116,456 | frames_baked.jpg |
| 14 | Living smalls | shipped; the front door became set 16 | 26,296 | 1024² + 1024², 512² | 3,832,696 | 534,892 | living_baked_bible.jpg, living_baked_table.jpg |
| 15 | Wardrobe | shipped | 2,068 | 512² + 512², 256² | 606,152 | 50,772 | wardrobe_baked.jpg |
| 16 | Front door (`door.glb`) | shipped (Stage 2) | 8,264 | 1024² + 1024², 512² | 1,904,236 | 152,536 | door_v4_visitor.jpg, door_v4_hardware.jpg |
| | **Whole room** | | **448,684** (ceiling 1,500,000; design target ≈ 550k) | largest 2048² (kitchen) | 51,055,244 | **8,282,792** (budget 25 MB) | |

### Where the shipped sets differ from the plan above

- **Per-set triangle targets.** Six sets came in over their own targets: sofa, bed, bathroom, lamps,
  rugs (the bedroom rug's fringe is most of its count) and frames. The whole room stays under the
  design target and well under the ceiling, so they shipped as modeled.
- **Front door: fixed in Stage 2, now set 16.** Stage 1 read v3 as having no front door, but v3 has a
  plain slab with jambs and a knob at the hall's end, the first thing seen from the doorway view. It
  is now modeled: a painted four-panel door in a black steel frame, with a brass lever, deadbolt
  thumb-turn, peephole, three hinges, kick plate and an oak threshold. v3's slab remains only as the
  fallback if the GLB fails to load.
- **Floor lamp (set 10): kept.** Upright with a drum shade rather than an arc, so the shade stays on
  the v3 practical light. A visitor sees a lamp with a lit shade beside the sofa. Nothing in the room
  reads as missing an arc, and the reach of its light was raised to carry warmth to Mia's perch.
- **Frames (set 13): kept.** Black-ash mouldings with a back board, no cover glass or mat board. The
  room has no environment reflections, so glass would show nothing and only add draw calls. The
  MINNSACE plaque stays v3.
- **Mia (set 6), re-sculpted in Stage 2.** Stage 1's coil hid her face and the paler bib in the curl,
  so from the room she read as a flat grey loaf. She is now a C-curl, with her head raised on her
  forepaws above the bed's rim, real-sized ears and the tail tucked low. The muzzle, chin, bib and
  front paws are pale (`#c4bcb0`) against a `#66636c` coat, visible from the visitor's eye line.
  Render checks cover three angles plus a close beauty shot.
- **Bookshelf (set 8): linen bins.** The two woven boxes on top aliased at the set's atlas density at
  any strand width that read as woven. They are now linen storage bins with a bound rim and leather
  pulls, which hold up at arm's length.
- **Bake encoding.** In Blender 5.3.1, the EMIT bake into a byte sRGB image already encodes on write.
  `lib.bake_set` now bakes base colour into a float target, applies AO in linear and encodes once, so
  a bake is exact whichever way Blender converts. The shipped Stage 1 atlases were checked against
  their authored colours (for example the kitchen cabinets) and were not affected. Only the sets
  rebaked in Stage 2 went through the new path.
- **Plants (set 11).** The bathroom plant is a small rubber plant, and the pothos hangs on three jute
  cords rather than a macramé hanger.
- **Rugs (set 12).** The modeled bodies carry thickness, the bound edge and the fringe; the woven
  pattern stays as the v3 canvas texture, lifted onto each body.

## Living Mia · December 12 design

Replace set 6 with an articulated short-haired blue-gray loaf, 0.38 m curled length, ~0.25 m width, ~0.29 m standing shoulder height. Separate ears, head, eyes, legs, torso and tail. Chin slightly lighter, full coat on chest and paws. Yellow-green irises. Target 165k triangles, 2.5 MB shipped, one 512² coat texture. Corrugated lounge and striped mouse at eye level on the tree, plus small apartment furnishings, allowance 100k triangles and 1.5 MB. Full room limits 1.5M and 25 MB.

| Resident assets | Triangles | Raw bytes | Meshopt bytes |
| --- | ---: | ---: | ---: |
| Mia, two 512² maps | 108,236 | 3,867,956 | 1,029,056 |
| Lounge and striped toy | 3,668 | 135,520 | 36,208 |

See rebuild/mia for the three pre-export Cycles angles. The sleep pose is the bind pose. The runtime poses the individual mesh nodes around local pivots.
The final head uses a second 512² fur projection to shade the remeshed chin, whisker pads and brow. This raises the original one-map allowance by one 512² texture.

Finish carpentry and smalls · 24,856 triangles · 749,132 raw bytes · 191,036 optimized bytes. Case lettering and poster prints share artwork.
Round 2 · Mia · 78,140 triangles · 3,182,376 raw bytes · 848,036 shipped bytes. The head and its pivots scale by 0.848. Two 512² coat maps and a 128² radial iris. The torso now has a narrower waist and a maximum hindquarter width of 192 mm. The feet are continuous, furrowed surfaces.
Round 2 · Desk · 38,704 triangles · 3,721,384 raw bytes · 638,628 shipped bytes. 1.70 × 0.72 m at 770 mm. 598 × 337 mm and 299 × 530 mm active screens, 19.05 mm key pitch, 480 mm chair cushion centre, 1.175 m seated review eye. PC relocated from the game console to below the right edge of the desk.
