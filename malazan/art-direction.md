# Atlas art direction

The [central Letheras plan](registration/letheras/README.md) sets the river bend, lake, canal junctions, two markets, shipyards and two groups of docks. Building axes follow the local waterways, with covered stalls in the market squares and timber stages below the quays. The regional view uses the broad river valley. On descent, the city’s own watercourses shape the ground and the sites available for buildings. [Compare the two layouts](../.review/compare.html) by choosing **Open geography · Letheras**.

The [printed names](research/book-plates.md) follow the shapes of rivers, roads and ridgelines. Letter spacing distinguishes a district from an individual hill. Text is projected onto a curve at the current camera angle, kept upright and measured against the available room. A name can move along its own feature to dodge a pin or a card. When the remaining space is too small, zooming closer or using search brings the name into view. [City example](../.review/names/desktop-city-start.png) · [Split-window regional example](../.review/names/split-range.png)

The city’s outer roads are coloured into the ground so they follow the slope. The water surface uses the same river cuts as the terrain. Each close view retains at least two samples across the channel. This keeps rivers visible from an oblique angle between the regional and city scales.

The optional cloud layer is drawn from the same map coordinates as the relief. The visible gaps depend only on the selected book’s opening maps and the immediate surroundings of verified scenes. The cloud pattern carries no future event data. It fades on descent and returns on zooming out.

The [city survey](research/city-sites.md) distinguishes river, island, coastal, lakeside, ridge and inland sites. Near the water, street layouts follow the sampled bank. A landing requires dry footing and water beyond it. Genabaris has a custom curved quay with docked craft, a supply yard and several inland blocks. Its outer streets follow the descending ground. The city remains available before the Prologue, without its chapter-specific sightings.

The illustrated overview establishes coastlines, mountain chains and permanent settlements. The north-up regional view brings in smaller places, waterways and buildings. The camera keeps its destination in frame as it pitches toward the terrain. The physical world is open from the start. The reading checkpoint controls the story markers. [Compare matched camera stops](../.review/compare.html).

The world drawing follows the [geographic references](research/world-geography.md). Blender supplies the coastal relief and city tiers. Malaz City, Pale, Unta and Genabaris have additional handmade compounds, fortifications or waterfronts. The remaining city layouts use seeded street and roof patterns, constrained to dry land. Their street plans and individual buildings are illustrative. All stay in the shared scene as chapter-specific events come and go.

Fine colour washes follow the same map coordinates across the distant and close terrain meshes. They fade as the reader pulls back, so the coast and mountain chains remain legible overhead. The water uses separate glints and shallow-water ink lines that follow the actual shoreline during the descent.

| Reference | Applied to this atlas |
| --- | --- |
| [Designed to Scale](https://designed-to-scale.vercel.app/#/pubsub/1) and [Monument Valley](https://ustwo.com/work/monument-valley/) | Distinct forms and contact shadows. A few roof silhouettes, piers and figures establish the scale of each featured scene. |
| [Swisstopo terrain depiction](https://www.swisstopo.admin.ch/en/depicting-switzerlands-terrain) | Northwest hillshade and subtle contour ink keep relief readable from overhead. A quieter water surface separates the shoreline from the land. |
| [River Runner creator’s walkthrough](https://www.mapbox.com/blog/river-runner-how-i-built-it) | A continuous camera keeps the area of interest in view while the surrounding terrain changes scale. |
| [Interactive Roshar map](https://roshar.17thshard.com/#/en-US/locations/shinovar) | Persistent labels for places and direct navigation from the map. |
| [Diamond Islands mapmaking thread](https://www.reddit.com/r/mapmaking/comments/h9lgg6/anterra_topographical_map_of_the_diamond_islands/) | Draw the major land shapes and ridge directions first. Add procedural surface variation after they read at atlas scale. |
| [Diorambo](https://diorambo.org/) | Small varied roof masses and legible streets build up the shape of a district. |

QGIS aligns the book’s plates and checks relative positions. Blender supplies authored relief and original artwork for the two featured descents. Three.js places that artwork on the regional terrain and joins its apron to the overview mesh. Terrain heights, representative trees and small buildings are schematic. [Plate alignment](registration/README.md) · [Blender scene notes](art/README.md)
