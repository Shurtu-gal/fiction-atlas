# Published map alignment

This research project covers the three front-matter plates in the local *Gardens of the Moon* edition. Open [plate-registration.qgz](plate-registration.qgz) in QGIS to inspect the campaign map and the joined city sheets. The campaign view starts around the checked region. To inspect the city join, toggle the layer groups and zoom to the city source points. The VRT layers read the original JPEGs directly from the local EPUB. [Edition and geography sources](../SOURCES.md)

## What the measurements support

| Fit | Result | Atlas decision |
| --- | --- | --- |
| Campaign plate to the lake tips | The two independent city marks land 1.36 and 2.31 chart units from their schematic placements. The southern lake edge check lands 3.34 units away. The distant harbour is 58.32 units away under this local fit. | Keep the Chapter 5 anchor at `[708, 232]` and use separate schematic placement for the distant harbour. |
| Campaign plate over the long corridor | Using the harbour and southern city as controls gives residuals of 4.78 to 12.67 chart units at the three intermediate checks. | Read the campaign plate as a local layout. Keep regional alignments at the precision supported by the overview sources. |
| Split city sheets | Four crossings fit with 14.82 pixels RMS residual, with a maximum of 21.32 pixels on the tier road. The printed compass puts K’rul’s Hill southeast of Majesty Hill and the Phoenix Inn roughly to the south. The Maiten crossing lies northwest of Two Ox Gate. | Keep those directions and show the waterfront below the city tiers. The exact Chapter 5 viewpoint and district outlines are illustrative. |

The Chapter 1 coast is outside the three plates. Its overview anchor `[530, 293]` retains the broad placement from the early map references. The road reaches a crest, dips and rises to a promontory in Chapter 1, scene 2, paragraph 110. Paragraphs 168–169 place the path at the cliff and describe the beach and shelf below. Chapter 5, scene 2, paragraph 41 supplies the uphill relationship between the wharf and Majesty Hill. Heights and distances in the atlas are schematic. [Edition passage locators](../opening-evidence.md)

## Reproduce the audit

[controls.json](controls.json) records the source pixel picks, target anchors and independent checks. [fit-report.json](fit-report.json) records each transformed point and its residual in chart units or joined plate pixels. QGIS 3.44.16 fitted a Helmert transform in each case. The city ties lie along the join, so rotation and uniform scale are sufficient to compare the seam. Both workspaces use local coordinate units. [QGIS transformation methods](https://docs.qgis.org/3.44/en/docs/user_manual/managing_data_source/georeferencer.html)

From this directory, run with a copy of QGIS that includes PyQGIS. Adjust the `qgis_app` path if QGIS is elsewhere. Skip `--epub` to create the control layers alone.

```sh
qgis_app=/Applications/QGIS.app
QT_QPA_PLATFORM=offscreen \
  QT_PLUGIN_PATH="$qgis_app/Contents/PlugIns" \
  QGIS_PREFIX_PATH="$qgis_app" \
  PROJ_DATA="$qgis_app/Contents/Resources/qgis/proj" \
  GDAL_DATA="$qgis_app/Contents/Resources/qgis/gdal" \
  QGIS_CUSTOM_CONFIG_PATH="$(mktemp -d)" \
  "$qgis_app/Contents/MacOS/python" register.py \
  --epub "$HOME/Books/Fiction/Malazan Book of the Fallen/01 - Gardens of the Moon - Steven Erikson.epub" \
  --out /tmp/malazan-registration
```
