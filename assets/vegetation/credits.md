# Shared vegetation

The atlas uses original broadleaf, conifer and riparian forms. `forms.ts` defines the crown and bough profiles and pigment palettes. The shared renderer builds the meshes and understory in memory from these local sources.

Tree coordinates are normalized to a nominal height of one. Vertex colours use sRGB hex palettes converted to linear RGB through Three.js for lighting, with deeper greens in the crown interior and warmer greens around lit shoulders. Overlapping crown lobes and connected bough tiers carry the silhouette from the aerial models through to the rooted models. The rooted models add forks, smaller foliage lobes and soft contact shadows sampled against the terrain.

For projected regional and close views, `sprays.ts` paints original needle and leaf clusters in memory from deterministic strokes. The same cutouts shape the visible sprays and their cast shadows. Tapered stems support curved, overlapping sprays. Nearby trees add root flares, twig forks and additional sprays. No external imagery is used.
