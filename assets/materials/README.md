# Architectural surfaces

Source scans downloaded from Poly Haven on 24 December 2026. Each pair contains the original 1K diffuse and OpenGL normal JPEGs. The [Poly Haven asset licence](https://polyhaven.com/license) is CC0. The files are stored locally so the atlas can run offline.

| Material | Source | How the atlas uses it |
| --- | --- | --- |
| Limestone | [Medieval Blocks 02](https://polyhaven.com/a/medieval_blocks_02) | Curtain walls, house facades and tower drums |
| Tile | [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) | Roof tile pattern on hipped roofs and selected tower roofs |
| Paving | [Cobblestone Color](https://polyhaven.com/a/cobblestone_color) | Streets across sloping ground |

The renderer combines the scans with vertex colours, so the same pattern can support several roof pigments. The [asset register](../catalog.json) records each author, licence, source width, repeat scale, colour space and file digest. A second test world shares the limestone. The five drawing batches also include carpentry and vegetation, both coloured procedurally. Texture repetition is specified in city drawing units. The [release check](../../scripts/check-release.mjs) compares each shipped scan with its local source.

## Goal 2B · close materials

The timber, plaster and rock sets include a third linear map packing ambient occlusion in red, roughness in green and metalness in blue. Timber and plaster use the first two channels. Rock uses surface angle to blend three projections, with detail normals, roughness and occlusion across exposed slopes. The rock and ground scans leave with the local view. All three surfaces are non-metallic.

| Asset and CC0 provenance | Author | Scan span | Purpose |
| --- | --- | ---: | --- |
| [Rough Plaster Broken](https://polyhaven.com/a/rough_plaster_broken) | Rob Tuytel | 1.5 m | Limewashed upper storeys above stone plinths |
| [Wood Planks Dirt](https://polyhaven.com/a/wood_planks_dirt) | Rob Tuytel | 2 m | Doors, timber trim, eaves and waterfront carpentry |
| [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi and Rico Cilliers | 2.7 m | Exposed uplands and ledges |

The [register](../catalog.json) includes each original 1K JPEG URL and digest, derivative digest, colour space and drawing scale. All nine 512 px derivatives together take 943,968 bytes. They are prepared with macOS sips at quality 87. Scan measurements describe the photographs. The atlas uses illustrated proportions.

## Castle stone, slate and thatch

These CC0 sets use local 512 px diffuse, OpenGL normal and packed AO/roughness maps. The register includes the original and shipped file hashes. The terrain view loads the appropriate finish on demand.

| Material | Author | Source width | Use |
| --- | --- | ---: | --- |
| [Castle Brick 07](https://polyhaven.com/a/castle_brick_07) | Rob Tuytel | 2.5 m | Rough courses on northern and river fortifications |
| [Roof Slates 02](https://polyhaven.com/a/roof_slates_02) | Rob Tuytel | 3 m | Slates on towers, highland roofs and sloping galleries |
| [Thatch Roof Angled](https://polyhaven.com/a/thatch_roof_angled) | Rob Tuytel and Dimitrios Savva | 0.54 m | Pasture dwellings and Carvahall's hipped roofs |

The planted walk uses [Grass 001](https://ambientcg.com/view?id=Grass001) by ambientCG under [CC0](https://docs.ambientcg.com/license/). The diffuse and OpenGL normal maps share a continuous projection across the terrace triangles.
