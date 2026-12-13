# The apartment is the front door

The site opens at / with Austin’s name, a way into the apartment and an accessible directory. The production build has four content routes, a résumé, 404 and the root. The 22 objects are available from the floor plan. The workshop lives at the counter and on Work, the published journal on Work, and the former projects on Games. Personal details and contact are on the fridge and in the directory.

## Room and resident

The measured floor plan and fourteen existing model sets remain. New finishes, lighting, poster art and a game rack extend all four rooms. Mia’s Blender model has a blue-gray coat, a subtly lighter muzzle and separate moving head, eyes, ears, limbs and tail. The lounge and striped mouse sit on the tree. Five needs inform her schedule, with rest feedback and local dawn and dusk weighting. Four seeded runs of the decision and travel code at half-second intervals yielded 70.05%, 69.99%, 70.13% and 70.17% rest.

## Navigation and weather

The first door explains the controls. The apartment has keyboard and touch movement, prompt and visited states, a discovery toggle, comfort controls, deep links and session restoration. Panels label destinations and new tabs. Steam’s official widget lives in the two Deadlight Tavern entry points. The portrait gate allows an override and defers the room download. Local counters cover exposure, rotation, consent and leaving.

The KC clock uses America/Chicago. The sun is calculated locally, using radians clockwise from north. NWS observations, hourly forecast, cached weather with age and a sun-only fallback cover eight conditions. The weather snapshot in the owner evidence shows 6:17 PM Central on December 12, partly cloudy, 43°F. A separate sunset preview uses 4:55 PM.

## Measurements

17 GLBs total 573,650 triangles and 9,051,584 bytes. Results from the ten fixed review cameras use six-second uncapped Chrome 158 WebGPU samples after six seconds of warm-up on an RTX 4060. The camera travel and startup polish came after these static measurements. See rebuild/before, rebuild/after, rebuild/mobile-before and rebuild/mobile-after for the raw pairs.

| Tier | Mean fps range | Peak calls by view | Texture MiB estimate | p95 frame ms |
| --- | ---: | ---: | ---: | ---: |
| High, 1920 × 1080 | 554.7–968.0 | 43–133 | 180.8–311.9 | 1.3–2.2 |
| Touch emulation, 844 × 390, DPR 3, CPU 4× slower | 62.5–400.8 | 41–146 | 45.6–89 | 3.4–80.9 |

## Gates

- Node 22.24.0 and npm 10.9.9. `npm run check` passed with zero errors, warnings or hints in 33 files. `npm test` passed 15 of 15 and ran build plus verification. `npm run build` completed. Vite flags the 984.95 kB lazy room bundle, 287.61 kB gzip. `node sites/austin/scripts/verify-build.mjs` passed 6 pages, 207 links and resources, 27 mapped rows and full project and journal body comparisons.
- Production Chrome passed the no-JS, WebGL-disabled, WebGL2, keyboard, phone gate and cache checks. The index and corresponding marker returned the expected panel for all 22 IDs. Fourteen more clicks landed on seven poster surfaces, 70 pixels either side of their markers. The phone test downloaded zero models before the gate and 17 after. The keyboard path opened the desk, focused GitHub without leaving and opened the index.
- Run `node docs/room-v4/tools/schedule.cjs` from the repo root. Browser scripts need a separately available Playwright and Chrome. Use `node docs/room-v4/tools/browser.mjs http://127.0.0.1:4322 <output-folder>` against a local preview. Run capture.mjs against local dev with --perf --tier=high or --perf --mobile. See CONTENT-MAP.md, AUDIT.md, REMOVALS.md and ASSET-MANIFEST.md.

## Limits

The site stays local for owner review. Existing furniture, shell, baked shading and parts of the fallback renderer remain. The model pipeline uses WebP and Meshopt. KTX2 and full moving cast shadows are absent. Mia’s eyes, joints and several poses remain stylized. The walk and jumps use authored timing. Simulated rest and scripted review cues do not verify every encounter. Emulation shows slow frames despite high means. Physical phones, thermal endurance and assistive technology still need real-world review. The résumé contains only the roles and projects supported by the starting repo. No live-site comparison, external action or publication was performed.
