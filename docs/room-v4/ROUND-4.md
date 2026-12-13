# Round 4 · apartment review

Built on the PR #15 merge d07c655. The owner’s seven annotations and cat photos stay out of the public site. The private review file includes all seven paired views, inspection details, two lighting comparisons, slow walking clips and a production walkthrough.

## Changes

- Wait for a successful first render before showing Explore or a linked panel. A modal could previously accept input before a failed WebGPU context was replaced. Both fresh and restored sessions request pointer lock on the live canvas before object picking. Alt-click retains direct picking. Escape releases the mouse.
- Fold the throw on the left sofa seat and separate the green cushion from the back. The lamp pole already cleared the arm. Use a common 110 mm walnut board and 12 mm cap cut at the doors.
- Move the armchair 437 mm out of the corner and turn it toward the aisle. Move and narrow the Bible table. Update room targets, footprints, contact shadows and route tests.
- Fit the door into a stopped jamb, adjust the head and threshold and keep a narrow reveal around the slab. Replace two overlapping upright plates on the open shelf with a fourth sealed canister.
- Add the bedroom dresser, lamp, prints and a bolstered window bench with storage. Both original routes around the bed still pass.
- Support the corrugated lounge on a braced tray with a padded perimeter. Pad the window steps. Put the food by the window and water against the brick wall, 4.10 m apart. Route snack visits to the food dish.
- Lift the coat towards mid blue-grey. Each leg uses a welded 40-ring surface, deformed on the CPU along a quadratic spline through the hip, knee, hock, heel and paw. Each limb owns its deformation buffers, even when mesh optimization shares the bind geometry. Stance holds a world position until lift, with each foot sampling rug height. The walking cycle advances once per 36 cm travelled.

## Verification on Chrome

- Astro checked 40 files with zero errors, warnings or hints. All 21 tests passed, including approach routes and independent leg geometry.
- Production build and route verification passed. Six pages, 207 links and resources, 27 mapped entries, 45 shipped files screened. All 22 apartment links opened the expected panel.
- The existing production Enter check and Pages workflow are unchanged. Both the preferred WebGPU and late-failure WebGL2 runs loaded all 17 models, with 3,242 of 3,840 pixels lit and a range of 237 on each in npm test.
- Run `node sites/austin/scripts/verify-look.mjs <preview-origin>` on a production HTTP preview. All six paths passed in both modes. Enter then Explore, canvas re-lock, restored auto-entry, index to desk to canvas, bed deep link to canvas and the explicit mouse button each locked the active canvas, hid the cursor, changed the saved view with unpressed mouse movement and released on Escape.
- Keyboard, no JavaScript, no WebGL, phone rotation and portrait opt-in, offline WebGL2 fallback and the directory rescue link passed. The production walk used the mouse and W, opened the desk with E, re-locked, walked through the hall to the bedroom and opened the index after Escape.
- Model payload fell from 9,298,748 to 9,162,504 bytes and from 604,318 to 599,978 triangles. 30 lights. Model textures were estimated at 207.1 MiB desktop and 67.2 MiB mobile. A six-second uncapped WebGPU sample facing the tree averaged 475.3 fps on desktop and 82.2 fps in phone emulation with 4× CPU throttling. The respective p95 frame times were 2.8 and 70.8 ms. Emulation showed occasional slow frames and does not establish hardware phone performance.

The seven views were reconstructed visually at 1.61 m. Details and 0.4× walking footage use an inspection camera. The cat clips use a seeded straight path and the regular gait. The skin joins a separate torso. Abrupt turns and landings can still appear stylized. Colour comparisons are visual under different lighting.
