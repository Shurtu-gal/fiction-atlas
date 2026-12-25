# Central Letheras · sheet 5.2

Both local editions show the same street and water layout. Rotate both images **90° clockwise** to put the printed north arrow at the top. Work on the larger standalone frame. Its Settle Lake centre is near **[629, 311]**, north of the Lether and west of the diagonal Quillas Canal. Both docks and the shipyards are on the river’s north bank. The South Tiers and Peaks are across the river. The southern tip of the Great Drain is close to the north bank. The intervening strip on the plate prevents a confident claim of an open water connection.

| Input in the local EPUB | Printed pixels | North-up pixels |
| --- | ---: | ---: |
| The Complete Malazan Book of the Fallen · `OPS/120.jpg` | 371 × 550 | 550 × 371 |
| Midnight Tides · `OEBPS/Images/Midnight_Tides_04.jpg` | 773 × 1263 | 1263 × 773 |

## Fit and independent checks

I read corresponding features on enlarged grids, using the middle of the drawn water, road or junction. I rechecked ambiguous junctions at higher magnification after the first pass. Seven widely spaced controls were used for both QGIS fits. Eight other points were excluded from both fits, including the lake, the western canal intersection and two points at the river bend. The checks are manual measurements on two printings of the same drawing. They measure agreement between those printings.

| QGIS model | Control RMS | Check RMS | Largest check error |
| --- | ---: | ---: | ---: |
| Helmert, uniform scale and rotation | 1.429 px | 1.374 px | 1.989 px |
| First-order polynomial, affine | 1.249 px | 1.647 px | 2.772 px |

Use the **Helmert** result. It preserves angles and did better on the eight checks. The residual at Settle Lake is 0.604 px. The mismatch in page proportions comes chiefly from the margins. Stretching one full page to the other would displace the landmarks. For illustration, allow roughly three standalone pixels around a traced point inside the control area. That allowance rounds up the largest control or check residual. It gives no scale in metres and no precision for real building boundaries, heights or the city's position on the world map.

Pixel coordinates here start at the upper-left corner of the north-up image and increase east and south. For original pixel-edge coordinates `[u,v]` on an unrotated image of height H, the rotated pair is `[H − v, u]`. For zero-based integer pixel indices, use `H − 1 − v` instead. Given a north-up omnibus point `[x,y]`, its standalone equivalent is approximately

```
X = 2.08640948 x − 0.00641945 y + 22.86161
Y = 0.00641945 x + 2.08640948 y − 11.57183
```

[Control pairs](controls.json) give the landmark, omnibus point and standalone point in that order. The [fit report](fit-report.json) records both matrices and all residuals in standalone pixels. This folder contains measurements and code only.

## Reproduce

I ran [register.py](register.py) with QGIS 3.44.16 on macOS. Set `qgis_app` to the local application bundle. The script checks the SHA-256 digest of each plate directly inside its EPUB before fitting. Omit both book arguments to rerun from the stored measurements alone.

```sh
qgis_app=/Applications/QGIS.app
library="$HOME/Books/Fiction/Malazan Book of the Fallen"
QT_QPA_PLATFORM=offscreen \
  QT_PLUGIN_PATH="$qgis_app/Contents/PlugIns" \
  QGIS_PREFIX_PATH="$qgis_app" \
  PROJ_DATA="$qgis_app/Contents/Resources/qgis/proj" \
  GDAL_DATA="$qgis_app/Contents/Resources/qgis/gdal" \
  QGIS_CUSTOM_CONFIG_PATH="$(mktemp -d)" \
  "$qgis_app/Contents/MacOS/python" register.py \
    --omnibus "$library/The Complete Malazan Book of the Fallen - Steven Erikson.epub" \
    --standalone "$library/05 - Midnight Tides - Steven Erikson.epub" \
    > /tmp/letheras-fit.json
diff -u fit-report.json /tmp/letheras-fit.json
```
