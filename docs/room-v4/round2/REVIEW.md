# Round 2 production review · December 12, 2026

The working branch was clean at 4c03718. The verified remote main commit be465b64805d7028f295d9d6f2a5b09aa02a64c9 was fast-forwarded via FETCH_HEAD before source edits. The final application commit for these checks is a030c96. No push or deployment.

## Entry and routing

A fresh live Chrome session at about 6:55 PM CT rendered both Enter and the Games shelf. Both loads had the merged build's JavaScript names, WebGPU, one canvas and 17 model responses. The exact reported failure was not reproducible. The zero-canvas page and the reported pair of buttons do not match the original compiled document.

The merged build did have a late startup failure. Throwing during GPUCanvasContext.configure reached _getDefaultRenderPassDescriptor, beginRender and _renderScene without a working retry. In the updated build a new canvas and renderer recovered in WebGL2. Adapter rejection, device rejection and absent WebGPU also reached WebGL2. The old rig produced Missing part Head, a transient 503 produced Mia asset unavailable and damaged storage broke the camera restore. Model fingerprinting, validation, one fresh model request and restore guards address these separate cases.

Both distributions were searched across all 45 files. Zero plaza names or retired phrases in either. No new deletion was necessary. The query on directory links gives the current root a new cache key without replacing legacy hashes. This cannot control an already cached visitor document.

## Repeatable checks

Run at the repository root under Node v22.24.0 with local Chrome installed.

- npm run check completed across 35 files with no errors, warnings or hints.
- npm test passed 2 runtime, 2 UI and 11 site tests. It now also runs the production build, route verifier and production Enter checks. Normal WebGPU and injected first-frame failure → WebGL2 each returned a rendered room with 17 unique sets, 2,625/3,840 central samples above 20 and a 248-level spread.
- npm run build emitted six pages. Vite warned about the 991.66 kB room chunk (290.54 kB gzip).
- node sites/austin/scripts/verify-build.mjs passed 207 link/resource checks, 27 content-map lines and 17 models.
- node sites/austin/scripts/verify-enter.mjs --links clicked all 22 object links and matched the URL and title for each.
- Browser review passed all eight groups, including no JS, graphics unavailable, keyboard walk to the desk and index, 22 pins, 14 offset poster clicks, phone gate, offline WebGL2, rescue and uncaught exceptions. Extra touch and weather checks passed.

## Rendering

Blender 5.3.1 via MCP. The authored GLBs use the existing weld, WebP and medium meshopt pipeline. Desk color and packed textures use WebP 78, normals 92. A high-compression trial on finishes caused a metallic scratcher in the browser, resolved by replacing only that file. Color plates keep their tier size. Packed maps use half and normals 56.25 percent of the tier dimensions. The cross stance moved 32 cm away from the turned chair after an all-pairs route test failure.

The fixed audit used noon clear, 4:55 PM partly cloudy and 9 PM rain in Kansas City. Three rounds of 15 views per state were compared and nine bathroom frames repeated after the last mirror adjustment. The live observation at 7:26 PM was overcast and 41°F. The controlled states use stored samples. Cat path clips use restored state and shipping animation.

Lighting visibility passes 40/45. The night console, desk, refrigerator flank and low book shelf lose separation. The desk also fails at dusk. The hall's share of pixels below 10/255 at night fell from 81.84 to 11.93 percent. The bedroom side view fell from 71.56 to 2.78 percent. The scene has 30 world-space lights including sky and sun. Only the desk task spot has a cached shadow map. Most light lacks geometry occlusion. The loft references still exceed these frames for material detail, reflected light, cloth, animal contours and city depth.

| Tier | Mean fps range | Draws | Estimated texture MiB | p95 ms |
| --- | --- | --- | --- | --- |
| R1 desktop | 554.7–968 | 43–133 | 180.8–311.9 | 1.3–2.2 |
| R2 desktop | 211.4–409.7 | 46–127 | 284.9–299.6 | 3.6–8.1 |
| R1 phone emulation | 62.5–400.8 | 41–146 | 45.6–89 | 3.4–80.9 |
| R2 phone emulation | 53.7–292.7 | 44–137 | 78.7–84.8 | 4.6–87.5 |

Chrome 158, RTX 4060, WebGPU, no vsync, 6 seconds each of warm-up and measurement per position. Phone emulation uses 4× CPU slowdown and a 1055 × 487 buffer. Mobile timing preceded the final mirror uniform adjustment. Production throughput meets minimums but falls below the earlier development run. Mobile long frames remain. R2 has 563,574 triangles and 9,037,484 bytes against 573,650 and 9,051,584 previously.

The private review contains the owner references, side-by-side comparisons, recordings and raw logs. They stay outside this checkout.
