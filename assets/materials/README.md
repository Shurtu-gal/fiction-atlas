# Architectural surfaces

Source scans downloaded from Poly Haven on 24 December 2026. Each pair contains the original 1K diffuse and OpenGL normal JPEGs. The [Poly Haven asset licence](https://polyhaven.com/license) is CC0. The files are stored locally so the atlas can run offline.

| Material | Source | How the atlas uses it |
| --- | --- | --- |
| Limestone | [Medieval Blocks 02](https://polyhaven.com/a/medieval_blocks_02) | Curtain walls, house facades and tower drums |
| Tile | [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) | Roof tile pattern on hipped roofs and selected tower roofs |
| Paving | [Cobblestone Color](https://polyhaven.com/a/cobblestone_color) | Streets across sloping ground |

The renderer combines the scans with vertex colours, so the same pattern can support several roof pigments. The [asset register](../catalog.json) records each author, licence, source width, repeat scale, colour space and file digest. A second test world shares the limestone. The five drawing batches also include carpentry and vegetation, both coloured procedurally. Texture repetition is specified in city drawing units. The [release check](../../scripts/check-release.mjs) compares each shipped scan with its local source.
