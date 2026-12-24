# Opening terrain studies

The Chapter 1 and Chapter 5 scenes are original Blender models. The `.blend` documents contain the site geometry, sea or lake surface, illustrative buildings, and the lighting and camera used for the previews. Local artwork is schematic. The shoreline, ridges, wharf-to-hill relationship, and road grades express relationships in the source notes. Heights, surface colour, and building massing are illustrative.

The Chapter 1 model follows the wooded approach and the rise, dip and second rise in scene 2, paragraphs 86, 102 and 110. The trail, rock, reef and shelf interpretation uses paragraphs 167–170. The Chapter 5 model follows the waterfront and rising city tiers described in scene 2, paragraphs 41–44. Scene 3, paragraphs 61–63 informs the belfry and its position above nearby roofs. The jetties, woodland and roof masses depict the setting generally. Their counts and individual positions are illustrative. See [the recorded geographic evidence](../opening-evidence.md).

The grid exports contain 121 columns by 91 rows. Rows run in increasing atlas z, with x increasing across each row. The Blender mesh uses north-up coordinates, with atlas z mapping to negative Blender y. The zeros mark the illustrative water level. The pigment values are sRGB. Preview filenames identify the chapter that describes each setting. The physical landscape and anonymous city blocks are available before the Prologue. Reading progress controls the scene labels, journey, sightline and any changes to that landscape.

The Chapter 5 roof study takes its mix of flat roofs, gables, platforms and conical towers from scene 2, paragraph 41. It leaves gaps between groups so the slope remains legible. These anonymous roof clusters and gaps are illustrative. They carry no assertion about particular buildings, streets or journeys. The near lake surface shares its outline with the neutral chart, then follows the registered terrain at the waterfront.

The detail exports contain indexed triangles batched by sRGB surface colour. Coordinates are east, up and south, already grounded against their matching relief mesh. The Chapter 1 export replaces the two building mass envelopes on the coastal panel and adds a representative wooded approach. The Chapter 5 export replaces the city panel's building mass envelopes, including the belfry and the building below it. It also models wharf decking and anonymous roof tiers. The original Chapter 5 detail export remains a modelling study. The browser uses its relief grid with the [new city architecture](../research/darujhistan-art.md) and [local materials](materials/README.md). Only the Chapter 1 detail export still ships with its shared grid.

To rebuild from the current map shapes and generate the Blender documents, run this command from the atlas project.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/terrain-blender.py
```

Refresh the detail exports alone from the saved scenes.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/terrain-blender.py -- --export-details
```

Render each document in Cycles to refresh its preview.

```sh
blender --background --factory-startup series/malazan/art/relief-1.blend --python-expr 'import bpy; bpy.ops.render.render(write_still=True)'
blender --background --factory-startup series/malazan/art/relief-5.blend --python-expr 'import bpy; bpy.ops.render.render(write_still=True)'
```

## Later volumes

The following scenes contain protected artwork. Open the [terrain registry](../story-sites.ts) for the precise scene and paragraph references and the [story annotations](../story/) for the individual local positions. Each script exports an editable Blender scene, a preview, the elevation grid and the surface triangles. Run it from the project root with the same background Blender command used above, replacing the script name.

| Export number | First supported view | Builder | What the drawing establishes |
| --- | --- | --- | --- |
| 220 | Book 2, Chapter 20 | [Avenue](../../../scripts/avenue-blender.py) | Descent along the road, double planting, eastern mounds and the framed entrance |
| 224 | Book 2, Chapter 24 | [Avenue](../../../scripts/avenue-blender.py) with `-- --later` | The same ground heights and city gate. Only the village end changes, following the view from the crest in ¶34–38. |
| 3 | Book 3, Chapter 15 | [Valley](../../../scripts/valley-blender.py) | A local cross-section with a rock formation and a ridge, without a world coordinate |
| 324 | Book 3, Chapter 24 | [Approach](../../../scripts/approach-blender.py) | Mountain west of the road, ditch, bridge and rise |
| 424 and 426 | Book 4, Chapters 24 and 26 | [Basin](../../../scripts/basin-blender.py) | Two surfaces with the same frame and a shared ridge. Rewinding restores the earlier surface. |
| 10 | Book 10, Chapter 5 | [Headland](../../../scripts/headland-blender.py) | Narrow connection to land, rising stair, cliff and water to the right of the ascent |
| 1023 | Book 10, Chapter 23 | [Headland](../../../scripts/headland-blender.py) with `-- --scorched` | Changed lower stone, thawing ice, standing quartzite platform and darkened, passable steps |
| 1025 | Book 10, Epilogue I | [Headland](../../../scripts/headland-blender.py) with `-- --later` | Fissures and four symbolic earthworks. The later ice extent is unknown and omitted. |

In Book 10 Chapter 23, scene 36 ¶937–939 and scene 52 ¶1130–1132 establish the ice and the start of the thaw. Scene 60 ¶1276–1289 establishes bare burnt rock and scene 61 ¶1301–1311 the broken ice. The summit is still usable in scene 64 ¶1346–1350. Scene 69 ¶1411–1416 and scene 70 ¶1427–1430 support the exposed altar and passable steps. Chapter 24 ¶803–805 recalls the earlier view. Epilogue I, scene 1 ¶92 specifies the three larger mounds and the separate smaller one. Scene 2 ¶140 gives its round shape and scene 3 ¶178 makes it clear the spacing is considerable. The three earthworks in another valley are excluded from this view. No geographic bearing, permanent ice cover or collapse of the platform is asserted.

Rebuild the terraced city alone with `-- --city-only` after the original terrain script. The neutral street grid reserves space between the anonymous roof clusters. Only the selected checkpoint supplies directions, journeys and sightings.

The road widths, tree counts, roof profiles, relief exaggeration and distances are illustrative. Keep the later meshes out of the permanent world bundle. A report about a site does not authorize its model.
