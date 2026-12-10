# Digital home v3 — design research

Stage 0 of `feature/digital-home-v3`. Before the one-room loft grows into a
full apartment, this note records how a real apartment like this one should
be arranged, and which of those rules the build follows. Two bodies of
practice are covered: interior-decorating fundamentals and feng shui
placement. Feng shui is used here only as practical wisdom about how a
space feels and flows. It is not used as a belief system.

Two filters settle every conflict:

1. **Playability wins.** If a placement breaks walking, collision, a
   doorway or a hotspot, it loses.
2. **This is a Christian home.** The plain wooden cross keeps its central
   place on the living-room desk wall. The feng shui pass adds no altar-like
   or devotional objects (crystals, charms, wind chimes, figurines, bagua
   mirrors) that would compete with it.

## 1. Interior decorating fundamentals

### Lighting in layers

Designers build a room's light from three layers. Ambient light is the base
glow. Task light is focused where something is done: reading, cooking,
grooming, under cabinets, beside the bed. Accent light picks out an object
worth looking at. Kitchens lean on task light; living rooms lean on ambient
and accent. One designer works backwards — accent first, then task, then
ambient — and that order suits a night scene. Here the "ambient" layer is
deliberately dim, so the practical lamps and the city glass carry the room.
Accent light is usually around three times brighter than its surroundings.

What this means in a real-time scene with a hard cap of eight lights: each
layer does not need its own light. Ambient is the hemisphere fill plus
tone mapping. Task and accent are mostly **emissive** (glowing screens,
under-cabinet strips, bulbs, the neon), with one real light per room placed
where its pool reads best.

### Sight lines from each doorway

Arrange a room from the door. Decide what the eye lands on first, then fit
everything else around that. The first view should be uncluttered, and
**every doorway should frame one focal point.**

### Focal points

Each room gets exactly one focal point, and nothing else competes with it
from the entry view.

### Scale and proportion

Furniture should suit the room. A 2.1 m bed in a 3 m-wide room leaves
walking space on one side and room for nightstands at the head. A sofa
should not exceed about two-thirds of the wall it sits on. A pendant should
match the counter below it.

### Traffic flow

Most designers keep main walkways **30–36 in (76–91 cm)** clear, and one
spatial designer aims for 90 cm. Less-used paths can drop to about 60 cm.
Around a bed, 60–75 cm is the norm. Traffic runs between entry points
(doors, halls, openings into the kitchen), and movement paths should never
cut through a seating zone. For this build, that becomes a collision rule:
every doorway is at least 0.8 m wide, and every room-to-room path leaves at
least 0.76 m between furniture footprints. The player is 0.38 m wide, so
that leaves a clear margin.

### Texture and material contrast in a dark palette

A dark scheme looks flat when every surface is the same material. In a
moody room, texture is what stops the dark palette collapsing into one
note. Texture also only shows when directional light gives it shadow and
relief. Designers prefer stained timber to flat black paint because the
grain keeps the surface alive. They break up dark walls with metal and
small reflective accents. The practical rule for the scene: **one anchor
material per room, plus at least two contrasting finishes**
(matte/gloss, rough/smooth, warm/cool). Roughness should vary across a
surface rather than being one flat value. Each room also needs at least
one directional practical to rake across its texture.

## 2. Feng shui placement practice

### The command position (bed, desk, sofa — and the stove)

The command position is the core placement rule. The key piece sits with a
**solid wall behind it** and a **clear view of the room's door**, ideally
diagonally opposite. It should never sit **directly in line** with the
door. Sources list the stove as a fourth command-position piece: the cook
should be able to see the door rather than cook with their back to it.

### The bed

The bed should not have its **feet pointing straight at the door** (the
"coffin" position). It should not sit under a window or a beam. Bedroom
lighting should be soft rather than bright, and the space under the bed and
nightstands should be clear.

### Kitchen: stove and sink

The stove and sink should not face each other directly. Practitioners read
that as fire against water. Side by side is acceptable if they are at least
about 45 cm apart. The stove should also not face the refrigerator, and it
should have a solid wall behind it.

### Bathroom placement

The bathroom door should not face the kitchen or a bedroom door. A bathroom
should not sit at the centre of the home, should not be the first thing
seen from the front door, and should not share a wall with the stove.

### Mirrors

Mirrors should not face the bed or the front door. A mirror is not a good
fit for the kitchen. One large mirror is preferred to a collage.

### The entry

The entry should be clear and lit, with nothing in the door's swing. From
the front door, you should not see straight into a kitchen, bathroom or
mirror.

### The five elements

The five elements are wood, fire, earth, metal and water. Each one maps to
materials and colours:

- **Water:** blue, black
- **Wood:** green, and wood itself
- **Fire:** red, orange
- **Earth:** brown, yellow, clay
- **Metal:** white, silver, steel

The aim is balance across the home, not equal amounts in every room. The
existing palette already maps well:

| Element | Carried by |
| --- | --- |
| Earth / fire | Brick, terracotta pots, clay mugs |
| Wood | Plank floor, desk, shelves, plants |
| Metal | Black steel frames, beams, appliances |
| Water | Rainy city glass, dark blue-black textiles, the tub |
| Fire | Neon, tungsten lamps, the stove |

### Decluttered sight lines

Clear the surfaces on the main sight lines. Small rooms read as larger when
the first view is clean.

## 3. The plan this produced

Units are metres, matching the scene: x runs east, z runs south, and the
floor is at y = 0. The living room is unchanged at x −2.7…2.7,
z −2.4…4.2. Its window wall (west), desk/poster wall (north) and front door
(south) all stay where they were. The apartment grows east, and its total
footprint is **12.0 m × 9.0 m** (x −2.7…9.3, z −2.4…6.6).

```
 z=-2.4  ┌──────── window ───────┬─ brick backsplash ─┬──── window ────┐
         │W                      │ fridge  sink       │      plant     │
         │I   desk + cross       │            stove E │ wardrobe    ║  │
         │N   (poster wall N)    ┊  ┌bar┐       wall  │      bed ═══╣  │
         │D   chair  Bible       ┊  └───┘ stools      │ rug         ║  │
         │O              sofa E  │                    │         lamp   │
         │W   shelf              │                    │                │
 z= 2.4  │   cat                 ├────┊┊┊┊─────────────┴──┊┊┊┊──┬───────┘
         │   tree       lamp     ┊   HALL ─────────────────── │ print
 z= 4.2  └──── front door ───────┴─────────┬──┊┊┊──┬──────────┘
                                           │ BATH  mirror│
 z= 6.6                                    │  WC tub     │
                                           └─────────────┘
        x=-2.7              x=2.7     x=6.3   x=7.8     x=9.3
```

| Room | Interior (x, z) | Size |
| --- | --- | --- |
| Living room | −2.70…2.70, −2.40…4.20 | 5.4 × 6.6 |
| Kitchen | 2.82…6.30, −2.40…2.40 | 3.5 × 4.8 |
| Bedroom | 6.42…9.30, −2.40…2.40 | 2.9 × 4.8 |
| Hall | 2.82…7.80, 2.52…4.20 | 5.0 × 1.7 |
| Bathroom | 5.40…9.30, 4.32…6.60 | 3.9 × 2.3 |

Doorways are open frames:

| Doorway | Wall | Span | Width |
| --- | --- | --- | --- |
| Living ↔ kitchen | x = 2.7 | z −2.2…−0.6 | 1.6 (the wide doorway) |
| Living ↔ hall | x = 2.7 | z 2.75…3.95 | 1.2 |
| Kitchen ↔ hall | z = 2.4 | x 3.3…4.5 | 1.2 |
| Bedroom ↔ hall | z = 2.4 | x 6.7…7.6 | 0.9 |
| Bathroom ↔ hall | z = 4.2 | x 5.5…6.3 | 0.8 |

The kitchen has two openings, which makes a loop: living → kitchen → hall
→ living. Nowhere is a dead end except the bedroom and bathroom, which is
right for private rooms.

## 4. Principles applied, and where

| Principle | Where it shaped the build |
| --- | --- |
| Command position — **bed** | The headboard sits on the bedroom's solid east wall (x 9.3), with the bed centred at z −0.3. The door is in the south-west corner, so from the pillow you see it diagonally across the room, never in line. The foot points at the kitchen wall, not the door. The window is on the north wall beside the bed, not over it, and there is no beam above. |
| Command position — **stove** | The stove is on the kitchen's east wall, so the cook faces west with a solid wall behind. Both kitchen openings are diagonally in view (living doorway north-west, hall doorway south-west). |
| Command position — **sofa** | The existing sofa already qualifies: its back is to the solid east wall and the front door is in view diagonally. The new living ↔ kitchen opening is cut north of the sofa (z −2.2…−0.6), so the sofa keeps a full wall behind it. |
| Stove and sink not opposed | The sink is on the north counter run under the brick backsplash. The stove is on the east wall, perpendicular to it and more than 1.5 m away. The fridge is at the west end of the north run, not facing the stove. |
| Bathroom door placement | The bathroom door (x 5.5…6.3, hall south wall) is offset 0.9 m from the bedroom door (x 6.7…7.6, hall north wall), so the two don't face each other. It is 1 m clear of the kitchen ↔ hall opening (x 3.3…4.5). The bathroom sits in the south-east corner, away from the centre of the home and out of sight of the front door. It shares no wall with the kitchen. |
| Toilet out of the door line | The toilet sits against the bathroom's east wall at the far end. The view through the bathroom door lands on the vanity mirror instead. |
| Mirrors | There is one mirror in the apartment: the bathroom vanity mirror, on the south wall. It faces the bathroom door, not the bed (different room) and not the front door. The living room and bedroom have none. |
| Clear, lit entry | The front door (living south wall) keeps its swing clear. Mia's cat tree goes on the window wall, 1.6 m from the door arc. The floor lamp's pool lights the entry. The view from the door lands on the cross and desk, not on the kitchen, bathroom or a mirror. |
| Focal point per room, framed by its doorway | **Living:** the cross above the desk, seen from the front door. **Kitchen:** the pendant-lit breakfast counter, seen from both openings. **Hall:** a lit print and sconce at its east end. **Bedroom:** the bed with its lamp, seen diagonally from the door. **Bathroom:** the glowing mirror, straight ahead from the door. |
| Layered light within the 8-light cap | **Living:** hemisphere (ambient), desk lamp + floor lamp (task), window spill + neon sign (accent). The old "screens" fill light is cut; the screens stay emissive. **Kitchen:** one warm pendant light (task/ambient), plus emissive under-cabinet strips (task) and the fridge screen (accent). **Bedroom:** one warm lamp only (the brief's "lamplight only"), plus the window's cool cast as a decal. **Bathroom:** one cool light over the vanity, plus the cyan LED strip (emissive accent). **Hall:** no light of its own. It uses an emissive sconce, the print, and light-pool decals. Total: hemisphere + 7 point lights = 8. |
| Traffic flow ≥ 76 cm | Every route between stances is tested in `room-navigation.test.ts`. The breakfast bar leaves 0.78 m on its west side and 0.76 m to the stove run. A 0.6 m strip between the wardrobe and the bed keeps the bedroom window reachable. The bed leaves 2 m between its south side and the door. The hall runs 1.68 m wide. |
| Scale and proportion | The bed is 1.6 × 2.1 in a 2.9 m-wide room, with 0.45 m nightstands. The breakfast bar is 1.3 × 0.6 with two stools. The tub is 1.85 m in a 3.9 m bathroom. Counters are 0.9 m high and 0.62 m deep. |
| Texture contrast in the dark palette | **Kitchen:** brick backsplash vs. smooth dark stone counters (with a roughness map) vs. brushed steel. **Bedroom:** matte plaster walls vs. wood grain vs. soft textile (bedding, throw, rug). **Bathroom:** gloss tile (with a roughness map) vs. matte towel vs. glass. **Living:** carried over from v2. |
| Five-element balance | **Kitchen:** fire (stove, pendants) and water (sink) kept apart, earth (brick, stone), metal (steel), wood (floor, fruit bowl, herbs). **Bedroom (restful, yin):** wood-led (bed, floor, wardrobe), water (dark blue bedding, the wet window), earth (warm throw, ceramic lamp), one small fire (the lamp), a plant. **Bathroom (water-heavy):** balanced with wood (bath mat and shelf, a plant) and earth (stone vanity top), with metal limited to the towel rail and taps. **Living:** unchanged; it already carries all five. |
| Decluttered sight lines | The kitchen counter dressing is limited to what the brief lists (kettle, fruit bowl, mug by the sink). Nightstands get one lamp and one book. The bathroom shelf holds two items. The front-door view keeps the v2 desk, which is the lived-in focal point. |

## 5. Principles set aside, and why

| Principle | Why it is set aside |
| --- | --- |
| Command position — **desk** | The desk faces the north poster wall, so Austin works with his back to the room and the front door. The brief fixes the desk wall, poster wall and window wall in place. Turning the desk round would bury the poster-wall hotspots behind the monitors. The usual feng shui "cure" is a mirror to see the door, and that conflicts with the one-mirror plan. Playability wins. |
| Reading chair against the glass | The chair sits in the window corner, with its back to the glass rather than a solid wall. It is the brief's reading spot by the window light, and the Bible hotspot and chair stance depend on it. It stays. |
| Bagua map and compass directions | The bagua assigns life areas to compass directions of a real building. A virtual apartment has no true orientation, and this note treats feng shui as placement and flow only. |
| Cures and symbolic objects | Crystals on red string, wind chimes, mirrors as cures, coins, figures, "prosperity" objects — none are added. Several are quasi-devotional, and the house's one devotional object is the cross. |
| "No mirror in the kitchen" / "mirror behind the stove" | Sources disagree. Some say a mirror behind the stove increases prosperity; others say a kitchen mirror amplifies fire. The kitchen simply has no mirror; the stove already has the door in view. |
| Lighting "not too bright" in the living room | The ambient level is set for the v2 mood note (pulled darker), not by this rule. |
| Bed "raised off the floor" | The bed has a low platform with visible legs, but no under-bed space is modelled. Nothing is stored there, so the "clear under the bed" rule is satisfied trivially. |

## Sources

- [Livingetc — How to create a "command position" layout](https://www.livingetc.com/us/advice/feng-shui-command-position)
- [mindbodygreen — Feng shui for your living room: bed, desk and stove in a command position](https://www.mindbodygreen.com/articles/feng-shui-for-your-living-room-101)
- [Homes & Gardens — Good feng shui furniture placement](https://www.homesandgardens.com/uk/interior-design/feng-shui-furniture-placement)
- [Livingetc — The feng shui "death position"](https://livingetc.com/advice/feng-shui-death-position)
- [Tom's Guide — If your bed faces any of these things](https://www.tomsguide.com/wellness/mattresses/if-your-bed-is-facing-any-of-these-things-experts-advise-moving-it-now-for-better-sleep)
- [Travel China Guide — Feng shui tips for home](https://www.travelchinaguide.com/intro/astrology/fengshui/home-tips.htm)
- [LoveToKnow — Feng shui kitchen cures](https://www.lovetoknow.com/home/design-decor/feng-shui-kitchen-cures)
- [Houzz — How to feng shui your apartment](https://www.houzz.com.au/magazine/in-the-flow-how-to-feng-shui-your-apartment-stsetivw-vs~110556345)
- [Homebody Design — Feng shui, part II](https://homebodydesign.substack.com/p/feng-shui-part-ii)
- [Homes & Gardens — Feng shui design mistakes to avoid](https://homesandgardens.com/interior-design/feng-shui-design-mistakes-to-avoid)
- [Houzz — Feng shui rules for the home](https://www.houzz.in/ideabooks/118841561/thumbs/feng-shui-rules-for-the-home)
- [The Spruce via AOL — The best colors for good feng shui](https://www.aol.com/lifestyle/best-colors-good-feng-shui-162400852.html)
- [Livingetc — How to layer lighting](https://www.livingetc.com/us/advice/layered-lighting)
- [Homes & Gardens — How to layer lighting](https://www.homesandgardens.com/uk/interior-design/how-to-layer-lighting)
- [HGTV — 3 basic types of lighting](https://www.hgtv.com/design/remodel/mechanical-systems/3-basic-types-of-lighting)
- [Houzz India — What is a layered lighting scheme?](https://www.houzz.in/ideabooks/147798796/thumbs/what-is-a-layered-lighting-scheme)
- [Livingetc — How much space between furniture for walking](https://livingetc.com/advice/how-much-space-between-furniture-for-walking)
- [Coohom — Traffic flow in a 14×20 living room](https://www.coohom.com/article/optimizing-traffic-flow-and-furniture-spacing-in-a-14x20-living-room)
- [Design Cafe — Space planning in interior design](https://designcafe.com/blog/home-interiors/space-planning-in-interior-design-guide/)
- [Northern Virginia Magazine — Arranging furniture: flow, function, proportion](https://northernvirginiamag.com/?p=516320)
- [Aura Modern Home — Layering textures in a dark, moody interior](https://auramodernhome.com/blogs/the-modern/how-to-layer-textures-in-a-dark-moody-interior)
- [Livingetc — Decorating with black](https://www.livingetc.com/us/advice/decorating-with-black)
- [Homedit — Dark interior design ideas for 2026](https://www.homedit.com/dark-interior-design-ideas-for-2026-that-make-neutral-spaces-feel-outdated)
