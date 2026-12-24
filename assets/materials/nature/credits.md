# Shared ground scans

[Poly Haven releases both textures under CC0 1.0](https://polyhaven.com/license). The reader ships local derivatives of the provider's 1K JPEG files. These repeat on a chart-registered diagram scale. The source dimensions below describe the real-world scans.

| Source | Author | Source width | Runtime use |
| --- | --- | --- | --- |
| [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) | Rob Tuytel | 15 m | Grass, moss and exposed stone |
| [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) | Rob Tuytel, with adjustments by Rico Cilliers | 3.2 m | Soil, gravel and worn shoulders |

Diffuse maps are sRGB. OpenGL tangent normals are data and are sampled without an sRGB transform. All four derivatives were downsampled to 512 × 512 and saved with macOS `sips -Z 512 -s format jpeg -s formatOptions 84`. The renderer generates trilinear mipmaps and caps anisotropy at four samples or the device limit. These are conventional JPEG downloads with GPU mipmaps.

| Source 1K JPEG | Source SHA-256 |
| --- | --- |
| [Aerial Grass Rock diffuse](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/aerial_grass_rock/aerial_grass_rock_diff_1k.jpg) | `57b8041bfe0d0f01430e4dbaad45e7ddddf0a9fc97317f90dbc51f7b0d9e1b5d` |
| [Aerial Grass Rock normal](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/aerial_grass_rock/aerial_grass_rock_nor_gl_1k.jpg) | `1aa3e23bff453f152e089b9f83aa36b4901651e019f7e2ca01d5331a9bbbda78` |
| [Forest Ground 04 diffuse](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/forest_ground_04/forest_ground_04_diff_1k.jpg) | `50a4dda30875020c64385261aa7e00e2155b592302fa6794165f58fae73cbd2c` |
| [Forest Ground 04 normal](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/forest_ground_04/forest_ground_04_nor_gl_1k.jpg) | `9c3a0200e02ce40edffbbf9f5f623ef08ea9b1b7812b556182ec978f88887151` |
