# Goal 2B · Medieval art direction and rendering quality

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

Approved 24 December 2026 · [All goals](ROADMAP.md) · [Shared engine evidence](../goal2-verification.md)

Transform Fiction Atlas into a continuous illustrated 3D map. Keep a painterly miniature landscape as the dominant identity. Borrow pen-and-ink clarity for the distant chart and material realism at close range. Use the three reader-supplied views of Darujhistan as art direction. Follow the published plates for geography.

Preserve the current camera, reader controls, saved progress and chapter boundaries. Changes in scale must never change the location or identity of a place. Use a single canvas without style tabs. Keep the running build accessible, retain the partial Goal 3 work, and resume the twenty-sheet pass after visual verification.

## One drawing at four distances

| View | Reference | What the reader should see |
| --- | --- | --- |
| World | B · illustrated cartography | Painted forest masses, inked mountains, smooth coastal contours, parchment tones and uncluttered water |
| Region | A · painterly 3D | Sculpted hills, clusters of trees, winding roads, harbours and distinguishable settlements |
| City | A with selected C detail | Districts, gateways, gardens, dimensional roofs, streets with legible edges and shadows |
| Close | C · material realism | Masonry joints, worn timber, individual grass patches, roof edges, wet banks and controlled reflections |

Move between them progressively. Match colour, registration and the horizon throughout a descent and return. Keep lines and text clear of the selected route. Allow direct rotation and reduced motion. Use geometry for silhouettes, texture for small surface relief and lighting for depth.

## Water

Restore fine, curved sea lines around the coasts. Use the smooth distant treatment of Lake Azur as the quality bar. Space the depth bands according to their projected size, keep major lakes visible and reduce rivers to antialiased strokes at distance. Let bands fade where a strait cannot accommodate them. Avoid interior rings in small lakes. Blend into shallow-water colour, restrained foam, ripples and reflections near shore. Anchor brushwork to geography. Check seams, flicker on slow reversals, disconnected channels, pixelation and the return to the same light. Share the treatment across worlds.

## Shared materials

Goal 2 ended with five families and ten JPEGs. Limestone, clay tile, cobbles, grass with rock and forest soil each have colour and normal maps. Add families when the benchmark scenes show a gap. Aim for 25–40 useful families over the life of the library. Distinguish reusable variants from independent scans. A larger download alone earns no credit.

| Category | Candidate materials |
| --- | --- |
| Masonry | Limestone, sandstone, granite, slate, brick, weathered stone |
| Buildings | Plaster, limewash, timber beams, wooden planks, exposed brick |
| Roofs | Terracotta, slate, copper, thatch, wooden shingles |
| Roads | Cobbles, gravel, packed earth, worn paving, muddy tracks |
| Terrain | Meadow, dry grass, moss, soil, sand, cliffs, snow, volcanic rock |
| Vegetation | Bark, foliage, grass blades, shrubs, reeds, farmland |
| Water | Deep ocean, coastal shallows, lakes, rivers, foam, wet rocks |
| Details | Iron, bronze, fabric, glass, ropes, banners |

Record source, redistribution terms, author, scale, colour space, processing and file digests. Reuse immutable assets with independent transforms and seasonal or regional choices. Gate plot-specific variants before lookup or preload. Base colour conveys the pigment. Normal maps provide small surface relief. Use roughness for reflection spread, occlusion for crevices, height where displacement earns its cost and opacity for fine plant edges. Consider packed masks and baked shading. Keep suitable JPEGs. Evaluate KTX2 / Basis Universal for GPU memory and transfer, including decoder costs and visual error.

## Vegetation and architecture

Make varied woodland edges, internal clearings, paths and dense groves. At region scale group individual forms by habitat, moisture, elevation and slope. At close range give trees branches, layered foliage, visible trunks, understory, varied height, colour and grounded shadows. Avoid buildings, roadways and open water. Use deterministic placement, offline models or Blender where advantageous, instancing and simplified distant silhouettes.

Separate shared parts from local construction rules. Stone arches, walls, stairs, timber frames and roof modules can be shared. Supply each series with palettes, proportion, street and district rules. Each major city should still be recognizable without surface maps. Keep illustrative buildings distinguishable from verified landmarks in the evidence.

## Rendering approach

Use Three.js for interactive presentation. Blend grass, earth, bank and rock by terrain. Use triplanar projection on steep faces where stretching is visible. Introduce small normals only as they become resolvable. Break repetitive patterns with stable low-cost variation. Use baked occlusion, contact shadows, atmospheric depth and directional lighting. Measure adaptive detail, instancing, resolution and memory. Prefer offline preparation for expensive generation.

The [Shadertoy example](https://www.shadertoy.com/view/ldScDh) is a visual lead only. It was unavailable to the research browser. Do not copy its shader. See [Three.js material controls](https://threejs.org/docs/pages/MeshStandardMaterial.html), [KTX2 support](https://threejs.org/docs/pages/KTX2Loader.html) and the [Khronos texture guide](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXDeveloperGuide.md).

## Verification and handoff

1. Freeze the existing build. Capture the same poses before and after at desktop and split widths. Use local browser evidence and keep image generation out of the review.
2. Follow Darujhistan from Lake Azur to the waterfront, gate, bridge and hillside. Inspect Genabaris as a working harbour, Greenwater as a wooded landscape and Capustan as a contrasting walled city. Verify published relationships and the boundaries of schematic detail.
3. Inspect overhead and oblique views, slow reversal at the detail thresholds, off-centre zoom, return, reduced motion and texture fallback. Reject floating structures, seams, popping, repeated patterns, unreadable routes, shadow drift and unsupported positions. Iterate on observed failures.
4. Measure cold transfer, frame intervals, draw calls, triangles and resource stability on repeated journeys. Investigate a p95 regression above 10% on the same hardware. Check production release, saved readings, cloud discovery, rewinds, switching and asset isolation.
5. Save findings, actual limitations, paths to evidence and a working build. Continue with Goal 3 under the original shared credit cap and stage rules. Recheck the remaining allowance before further batches.
