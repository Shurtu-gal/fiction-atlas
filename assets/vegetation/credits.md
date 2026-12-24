# Shared vegetation

The atlas uses original broadleaf, conifer and riparian forms. `forms.ts` defines hand-placed crowns and boughs and authored pigment palettes. The shared renderer builds their meshes and understory in memory using only local data. No models, scans or foliage textures are distributed or downloaded.

Tree coordinates are normalized to a nominal height of one. Vertex colours use sRGB hex palettes converted to linear RGB through Three.js for lighting. Secondary shading is baked into the vertices so small crowns keep some depth under the same directional light as the terrain.
