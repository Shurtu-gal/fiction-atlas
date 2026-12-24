# Goal 2B · Local texture costs

Keep JPEG for this release. Compression on the graphics card could help on lower-memory devices. In the local UASTC trial, nine close-up textures nearly tripled in size before the decoder was included.

## Local files

All 19 JPEGs in [the catalogue](../assets/catalog.json) decoded into populated RGBA8 bitmaps with macOS ImageIO.

| Scans | Dimensions | JPEG bytes | Bitmap bytes |
| --- | --- | ---: | ---: |
| Limestone, tile, cobbles · colour and normals | 6 × 1024² | 5,764,755 | 25,165,824 |
| Grass-rock, forest soil · colour and normals | 4 × 512² | 604,909 | 4,194,304 |
| Plaster, timber, cliff · colour, normals and packed masks | 9 × 512² | 943,968 | 9,437,184 |
| Total | 19 | 7,313,632 | 38,797,312 |

Sequential decoding and drawing of all 19 preloaded files took a median 74.08 ms in ten timed passes after warm-up. The range was 73.28–75.26 ms. This includes bitmap allocation and a pixel check. Browser decoding, GPU uploads and network time are separate costs.

## If every scan were resident at once

These projections include the minimum block at each small mip level. The live reader streams a subset. Actual residency depends on device support and cache behaviour.

| Target format | Base levels | Full mip chains |
| --- | ---: | ---: |
| RGBA8 | 37 MiB | 49.33 MiB |
| 4 × 4 blocks, 16 bytes per block | 9.25 MiB | 12.33 MiB |
| 4 × 4 blocks, 8 bytes per block | 4.625 MiB | 6.17 MiB |

## Startup and quality

The installed Three.js Basis wrapper and WASM total 584,862 bytes, or 259,653 bytes with default Node gzip. That excludes worker and loader code. Six fresh Node VM contexts initialized the in-memory decoder in 34.47 ms on the first run and 13.09–14.07 ms on subsequent runs with process caches available. These times cover initialization only.

## Round trip on the nine new maps

The [official Basis Universal encoder](https://github.com/BinomialLLC/basis_universal/tree/master/webgl/encoder/build) ran only in the local review folder. The JS and WASM Git object IDs were `ce4bb634c2a53c5439be77481978a519d4c96447` and `bcb4d9e00e02d9c80fb664b79b6c6b7ed7bff1ee`. To repeat, put those files in a directory as `basis_encoder.cjs` and `basis_encoder.wasm` and run [the measurement script](../scripts/measure-basis.mjs) with that directory as the argument. It uses ffmpeg to decode the existing JPEGs.

The trial used UASTC with Zstandard, sRGB only for colour, renormalised normals and all ten mip levels. The browser builds its own mips for the JPEG path. Download sizes below compare the actual files needed in each approach. Error compares the decoded top level against the existing JPEG derivative. Higher PSNR means less channel error. Smaller angles mean closer normal directions.

| Surface | JPEG bytes | KTX2 bytes | Colour / normal / mask PSNR in dB | Mean normal error |
|---|---:|---:|---:|---:|
| Timber | 224,495 | 882,778 | 43.54 / 55.66 / 51.89 | 0.14° |
| Cliff | 403,714 | 992,549 | 46.60 / 35.90 / 44.10 | 2.30° |
| Plaster | 315,759 | 952,730 | 48.75 / 50.04 / 40.85 | 0.31° |
| Total | 943,968 | 2,828,057 | | |

The first local trial took 19.53 ms in total to transcode the nine top levels to RGBA8 after initialization. These results apply to this encoding configuration. GPU-specific block formats, actual browser memory and appearance under grazing light still need a target-device trial before adoption. Retain the JPEG path for now.
