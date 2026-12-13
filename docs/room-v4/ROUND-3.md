# Apartment walk-through · Round 3

The starting point was main at 20d330b including PR #14. Modeling and baking took place through Blender MCP in room-v4.blend. Owner annotations and Mia’s photos and video stay outside the repository.

## First-person route

Pointer capture previously supported dragging only. Clicking Begin with a mouse now requests pointer lock on the room canvas in that gesture. A free click on empty canvas reacquires it. Use relative mouse motion, WASD, E or click, Escape and the index. Keyboard and touch entry remain available without lock.

The player stands at 1.61 m, down from 1.70 m. Walking speed is 1.65 m/s with a faster stop than start. There is no camera bob. The 2.24 m entry slab, 2.30 m interior openings, 0.92 m counter, 0.77 m desk, roughly 0.5 m sofa seat and 1.639 m perch stayed in scale. The eye sits just below the perch.

Chrome on the production build confirmed room-canvas as the pointer lock element. From (0, 3.65) the player turned and walked to (−0.912, −0.417), opened At the desk, regained pointer lock and walked through the hall to (7.161, 1.646) in Bedroom. Escape released the mouse. The index opened and closed. An independent keyboard pass reached the desk and an outbound link, then opened the index.

## Layout and references

1. **Window wall** — The two steps now have a sill-mounted upright, crossrails and diagonal braces. The books lie flat inside the shelf ends, with their spines aligned.

2. **Front door** — The hard black surround, empty floor and dim door made the corner feel unfinished. I added a lit casing, metal stops, rear skirting and a ribbed threshold mat. The brick now runs to a timber corner post.

3. **One seating axis** — The screen and bezel, sofa, table with its contents and rug now share z = 0.85 m. The table moved 55 cm, the rug 15 cm and the display 15 cm. The sofa stayed put.

4. **Desk and window plant** — The visor has a padded face seal, three optical recesses, side pivots and a head strap. It sits under the lamp, clear of the keyboard. The rolling chair moved 15 cm east to widen the approach. The nook is still compact.

5. **Kitchen** — The counter opening now leads to a recessed basin and drain. The cool line on the floor gave way to warm light under the cabinet overhang.

6. **Bathroom** — A floor-standing toilet with a tapered foot, tank, hinge, layered seat and flush button replaces the grey box. Three folded towels have rounded folds, contrasting hems and a supported shelf.

7. **Bedroom** — The east wall moved 1.05 m and the north wall moved 70 cm. The bed moved east and 35 cm north. The wall-to-bed clearance at the foot grew from 70 cm to 1.75 m. Both side aisles gained 35 cm. The hall and bathroom stayed put.

8. **Mia on the perch** — The darker coat, tapered face, ears and one extended forepaw break up the sleeping outline. The existing tree and upper step both remain available to her.

9. **Above the kitchen doorway** — The old texture began again on every mesh. One projection now lines the brick joints up over the opening and onto the screen wall.

10. **Hall plaster** — The wall now has a quiet, even paint finish across the doorway. Fine grain and real battens take the light below the artwork.

11. **Ceiling hook and window corner** — A plate and eye screw attach to the beam. I lowered the pot 24.5 cm so the three supporting cords are visible. The frame now ends in a timber post with bronze detailing.

## Wall inventory

- **Living room · desk and poster wall** — The large, uniform rectangles and smoky dark patches flattened the wall behind the monitors. New 210 × 75 mm courses combine warm fired clay, scattered pale faces, fine pits, varied roughness and recessed mortar. The desktop light still grazes the brick.
- **Living room · kitchen door and screen** — Each piece of wall used to restart the pattern. World coordinates now carry each bed joint across both jambs and the lintel. The same field covers the screen wall.
- **Living room · hall opening** — The high strip above the second doorway stretched a full run of bricks. It now samples just its own span, with a steel reveal beneath.
- **Living room · front door and cat-tree return** — The nearly black door disappeared against its steel frame. A bronze stop, oiled outer casing, top light, shoe moulding and ribbed mat tie it to the floor. The rear wall uses the same brick scale as the desk.
- **Window · end returns and head** — The end frame looked like a hole, and the short return strips compressed the masonry. Full-height timber posts with bronze faces, collars and shoes close the joints. The head and returns share one projection.
- **Window · sill and lower wall** — The low strip used the entire brick image compressed to sill height. It now carries 36 walnut boards across 6.6 m, with grain, dark joints, edge relief and a solid sill.
- **Kitchen · north backsplash** — The small brick run used a different scale. It now uses the living room’s course dimensions with a continuous horizontal origin. The actual task light reaches the counter.
- **Kitchen · east and west returns** — Oversized mottling competed with the shelves. Fine stipple on a warm, matte ground replaces it on both sides of the galley.
- **Kitchen · west and hall doorway** — The short painted wall pieces now share the same projection and finish. Dark skirting and a recessed ceiling line give the plaster an edge.
- **Hall · gallery and bathroom opening** — Large patches and panel breaks were most visible under the ceiling lights. Fine uniform plaster follows the partition through the lintel, with no second wall skin.
- **Hall · opposite wall and end** — The bedroom and kitchen door heads sat on separately scaled patches. Both faces and the illuminated end use the same matte finish. The narrow dark reveal separates wall and ceiling.
- **Hall · wainscot and rails** — Flat-colour strip faces now carry grain projected in metres across the actual solids. Brass edging, the dark backing and the timber cap give the slats depth.
- **Bedroom · west battens** — The plain brown uprights now show vertical grain and shadow gaps. Two edge lights still frame the relief.
- **Bedroom · headboard and frame** — The flat inset now has separate grained boards. Slats, lamp and artwork moved with the bed. The picture sits in front of the frame and panels.
- **Bedroom · window and wardrobe wall** — Clean warm paint replaces the blotchy blue field. The opening, metal rails, blind, glazing, light and sill all follow the new north wall.
- **Bedroom · south paint and ceiling** — A thin overlay on the old partition could leave a seam at the door. One wall now has separate hall and bedroom faces. Its narrow ceiling trim continues around the larger room.
- **Bathroom · vanity and tub wall** — The large square grid gave the room a flat look. A 300 × 150 mm ceramic module, eased grout lines, small variations in glaze and a separate roughness response soften the reflections.
- **Bathroom · cistern and north wall** — The wall grid now aligns across the bath entrance and around the east return. The boxed-in housing is gone. The glazed pedestal and tank sit against the tiled wall.
- **Bathroom · west return and ceiling** — The same tile spacing continues on the short wall. A perimeter shadow line separates the tiles and ceiling, above the existing brass rail.
- **Ceilings · lounge beams and perimeter** — Thin dark edge rails close the previous abrupt joins. The beam carries a visible eye plate and cords. The pendant and track hardware remain visible.
- **Ceilings · kitchen, hall, bedroom and bath** — A fine, low-gloss finish and continuous perimeter trim meet each room’s wall faces. The longer bedroom light follows the new span. The hall tracks remain over the original passage.

## Depth checks

- **Pot interiors** — The inner ceramic disk and soil shared h − 30 mm. I recessed the disk to h − 45 mm and set soil tops to h − 21 mm. The new 24 mm difference and inset edges apply to every pot built with this profile.
- **Sink, worktop and tap** — The cabinet top and basin rim met at 880 mm. A continuous cabinet also filled the hole, an extra cap spanned the basin and the old light decal crossed it. I cut the sump, modeled the open bowl in rings, tucked its rim under the worktop and removed the overlay. The tap sits on a separate 6 mm gasket. Blender rays hit the drain at 695.5 mm and the adjacent stone at 920 mm.
- **Window grid and corner** — The vertical and horizontal aluminium faces shared a depth at each intersection. The verticals now project 2 mm farther. The end posts cover the frame-to-brick joint.
- **Rugs and floor overlays** — The rug pattern had only 0.5 mm over the binding. Its top is now 13 mm above the floor, 2 mm over the binding and 4 mm above the pile. Light pools and shadows have separate heights. Mia’s contact shadow follows the walking surface, with small independent paw shadows.
- **Bedroom partition and art** — I removed the 11 mm paint skin and its duplicated hidden face. The wall is now one partition with independent materials. The artwork, frame, panelling and backing are at separate depths.
- **Shelves, trim, frames and panels** — I inspected the shelf returns, poster edges, door casing, mirror glass and overlay, vanity, cabinetry and wainscot. The bath shelf has support returns and the lamp and case sit proud of the wall. The wall display sits 2.5 mm forward of its bezel. The mirror overlay has 3 mm of separation. No other visible fighting stood out in the reviewed views. The sweep combined visual checks and targeted geometry measurements. It did not test every possible triangle intersection.

## Mia

The new coat uses darker blue-grey fur and less sheen. A smaller skull tapers from the eyes into a narrower chin and extended muzzle, with wider ear tips and oblique lids. Straight-line walking uses a 36 cm stride and 62% stance, synchronized to displacement. Rear legs have distinct stifles and hocks. Fore elbows fold back. Each paw has its own contact shadow. New tests check support, clearance, lift and recovery.

Lighting still affects her apparent colour. This is a segmented runtime rig with a textured coat. Close views show the limb transitions and the stylized eyes. Footfalls on turns and jumps lack full world-space constraints. The finite brick field, grain and relief are procedural. Near the sill and under grazing light, depth and reflections are approximations.

## Verification

- Node 22.24.0. Astro checked 37 files with zero errors, warnings or hints.
- npm test passed 19 tests across runtime (2), UI (2) and site (15). Production Enter loaded all 17 models in both modes. Preferred WebGPU lit 2,717 of 3,840 sample pixels. Late-failure WebGL2 lit 2,712. Both had range 243.
- Production build and standalone route verification passed. Six pages, 207 links and resources, 27 content rows, 45 shipped files screened for legacy strings, 604,318 triangles and 9,298,748 model bytes. The extra browser sweep clicked 22 of 22 apartment destinations.
- The PR #14 production Enter verifier and Pages workflow are unchanged. The first-person footage uses the production preview. Low-angle cat and material close-ups use the development inspection camera. Reference comparisons remain local.
