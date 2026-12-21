"""Fit the atlas' published map ties using the QGIS ground-control-point engine."""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from xml.etree import ElementTree

from qgis.analysis import QgsGcpTransformerInterface
from qgis.core import (
    Qgis,
    QgsApplication,
    QgsCoordinateReferenceSystem,
    QgsFeature,
    QgsField,
    QgsGeometry,
    QgsMarkerSymbol,
    QgsPointXY,
    QgsProject,
    QgsRasterLayer,
    QgsReferencedRectangle,
    QgsVectorFileWriter,
    QgsVectorLayer,
)
from qgis.PyQt.QtCore import QMetaType


def transform(spec):
    source = [QgsPointXY(*row["pixel"]) for row in spec["controls"]]
    target = [QgsPointXY(*row["target"]) for row in spec["controls"]]
    method = getattr(QgsGcpTransformerInterface.TransformMethod, spec["method"])
    fit = QgsGcpTransformerInterface.createFromParameters(method, source, target)
    if fit is None:
        raise ValueError("QGIS could not fit " + spec["id"])
    return fit


def project_point(fit, point):
    success, x, z = fit.transform(*point)
    if not success or not math.isfinite(x) or not math.isfinite(z):
        raise ValueError("QGIS could not transform " + repr(point))
    return (x, z)


def assess(fit, rows):
    result = []
    for row in rows:
        predicted = project_point(fit, row["pixel"])
        distance = math.dist(predicted, row["target"])
        result.append({**row, "fitted": list(predicted), "residual": distance})
    return result


def rounded(number):
    return round(number, 3)


def city_alignment(fit, source):
    arrow = source["northArrow"]
    tail = project_point(fit, arrow["tail"])
    tip = project_point(fit, arrow["tip"])
    nx = tip[0] - tail[0]
    nz = tip[1] - tail[1]
    magnitude = math.hypot(nx, nz)
    nx, nz = nx / magnitude, nz / magnitude
    hill = next(row for row in source["cityFeatures"] if row["id"] == "majesty-hill")
    origin = project_point(fit, hill["pixel"])

    def align(point, plate):
        x, z = project_point(fit, point) if plate == 3 else point
        dx, dz = x - origin[0], z - origin[1]
        return (-nz * dx + nx * dz, -nx * dx - nz * dz)

    return align


def city_measures(fit, source, align):
    measures = []
    for row in source["cityFeatures"]:
        joined = project_point(fit, row["pixel"]) if row["plate"] == 3 else row["pixel"]
        measures.append({
            **row,
            "joinedPixel": [round(value, 3) for value in joined],
            "northUpFromMajesty": [round(value, 3) for value in align(row["pixel"], row["plate"])],
        })
    return {"eastSouthUnits": "joined plate pixels, aligned to the printed compass", "features": measures}


def plate_layer(output, epub, plate, align):
    """Reference the original JPEG without duplicating the published artwork."""
    left, top, width, height = plate.get("crop", [0, 0, *plate["size"]])
    root = ElementTree.Element("VRTDataset", rasterXSize=str(width), rasterYSize=str(height))
    origin = align((left, top))
    step_x = align((left + 1, top))
    step_y = align((left, top + 1))
    x, z = origin
    transform = [x, step_x[0] - x, step_y[0] - x, -z, z - step_x[1], z - step_y[1]]
    ElementTree.SubElement(root, "GeoTransform").text = ", ".join(str(value) for value in transform)
    source = "/vsizip/{" + str(epub) + "}/" + plate["entry"]
    for band, color in enumerate(("Red", "Green", "Blue", "Alpha"), start=1):
        alpha = color == "Alpha"
        channel = ElementTree.SubElement(root, "VRTRasterBand", dataType="Byte", band=str(band))
        ElementTree.SubElement(channel, "ColorInterp").text = color
        direct = ElementTree.SubElement(channel, "ComplexSource" if alpha else "SimpleSource")
        ElementTree.SubElement(direct, "SourceFilename", relativeToVRT="0").text = source
        ElementTree.SubElement(direct, "SourceBand").text = str(1 if alpha else band)
        ElementTree.SubElement(direct, "SrcRect", xOff=str(left), yOff=str(top), xSize=str(width), ySize=str(height))
        ElementTree.SubElement(direct, "DstRect", xOff="0", yOff="0", xSize=str(width), ySize=str(height))
        if alpha:
            ElementTree.SubElement(direct, "ScaleOffset").text = "255"
            ElementTree.SubElement(direct, "ScaleRatio").text = "0"
    path = output / (plate["id"] + ".vrt")
    ElementTree.indent(root)
    ElementTree.ElementTree(root).write(path, encoding="utf-8", xml_declaration=True)
    layer = QgsRasterLayer(str(path), plate["id"] + " · local edition", "gdal")
    if not layer.isValid():
        raise OSError("Failed to read the georeferenced source image " + plate["entry"])
    return layer


def point_layer(project, path, name, table, rows, first=False):
    layer = QgsVectorLayer("Point", name, "memory")
    layer.setCrs(QgsCoordinateReferenceSystem())
    provider = layer.dataProvider()
    provider.addAttributes([QgsField("label", QMetaType.Type.QString), QgsField("role", QMetaType.Type.QString)])
    layer.updateFields()
    for name, role, position in rows:
        record = QgsFeature(layer.fields())
        record.setAttributes([name, role])
        record.setGeometry(QgsGeometry.fromPointXY(QgsPointXY(position[0], -position[1])))
        provider.addFeatures([record])
    layer.updateExtents()
    options = QgsVectorFileWriter.SaveVectorOptions()
    options.driverName = "GPKG"
    options.layerName = table
    options.actionOnExistingFile = (
        QgsVectorFileWriter.CreateOrOverwriteFile if first else QgsVectorFileWriter.CreateOrOverwriteLayer
    )
    status = QgsVectorFileWriter.writeAsVectorFormatV3(layer, str(path), project.transformContext(), options)
    if status[0] != QgsVectorFileWriter.NoError:
        raise OSError("Failed to write QGIS layer " + table + ": " + str(status))
    saved = QgsVectorLayer(str(path) + "|layername=" + table, layer.name(), "ogr")
    if not saved.isValid():
        raise OSError("Failed to open QGIS layer " + table)
    saved.renderer().setSymbol(QgsMarkerSymbol.createSimple({"color": "#20766d", "outline_color": "#f4e8c7"}))
    project.addMapLayer(saved)
    return saved


def execute(controls, output, epub):
    qgs = QgsApplication([], False)
    qgs.initQgis()
    try:
        output.mkdir(exist_ok=True, parents=True)
        engine = f"QGIS {Qgis.QGIS_VERSION} QgsGcpTransformerInterface"
        report = {"engine": engine, "coordinates": controls["coordinates"], "fits": {}}
        filters = {}
        for spec in controls["fits"]:
            fit = transform(spec)
            filters[spec["id"]] = fit
            tie_rows = assess(fit, spec["controls"])
            check_rows = assess(fit, spec["checks"])
            report["fits"][spec["id"]] = {
                "method": spec["method"],
                "purpose": spec["purpose"],
                "source": spec["source"],
                "target": spec["target"],
                "controlResidualRms": rounded(math.sqrt(sum(row["residual"] ** 2 for row in tie_rows) / len(tie_rows))),
                "controls": tie_rows,
                "checks": check_rows,
            }
        align = city_alignment(filters["city-seam"], controls)
        city = city_measures(filters["city-seam"], controls, align)
        report["city"] = city
        report["chapter-one"] = controls["chapter-one"]
        report["chapter-five"] = controls["chapter-five"]
        (output / "fit-report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

        project = QgsProject.instance()
        project_root = project.layerTreeRoot()
        campaign_group = project_root.addGroup("Campaign extent · local fit around the lake")
        city_group = project_root.addGroup("Joined city plates · printed north up")
        if epub:
            campaign, west, east = controls["plates"]
            for group, plate, mapper in (
                (campaign_group, campaign, lambda point: project_point(filters["campaign-lake"], point)),
                (city_group, west, lambda point: align(point, 2)),
                (city_group, east, lambda point: align(point, 3)),
            ):
                layer = plate_layer(output, epub, plate, mapper)
                project.addMapLayer(layer, False)
                group.addLayer(layer)
        path = output / "plate-ties.gpkg"
        world_rows = [
            (row["label"], "overview anchor", row["target"])
            for row in controls["fits"][0]["controls"] + controls["fits"][0]["checks"]
        ] + [
            (row["label"], "QGIS lake fit", row["fitted"])
            for row in report["fits"]["campaign-lake"]["checks"] if "outside fit area" not in row["label"]
        ]
        world = point_layer(project, path, "World tie checks · chart units", "world_ties", world_rows, first=True)
        city_rows = [(row["label"], row["precision"], row["northUpFromMajesty"]) for row in city["features"]]
        local = point_layer(project, path, "City source points · joined compass-aligned pixels", "city_ties", city_rows)
        for group, layer in ((campaign_group, world), (city_group, local)):
            node = project_root.findLayer(layer.id())
            group.insertChildNode(0, node.clone())
            project_root.removeChildNode(node)
        city_group.setItemVisibilityChecked(False)
        project.viewSettings().setDefaultViewExtent(QgsReferencedRectangle(world.extent(), world.crs()))
        project.setTitle("Malazan map plate alignment and control points")
        if not project.write(str(output / "plate-registration.qgz")):
            raise OSError("Failed to write QGIS project")
        project.clear()
        print(engine + ": " + str(output / "fit-report.json"))
    finally:
        qgs.exitQgis()


def main():
    own_folder = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--epub", type=Path, help="Optional local edition to reference in the project layers")
    options = parser.parse_args()
    controls = json.loads((own_folder / "controls.json").read_text(encoding="utf-8"))
    execute(controls, options.out.resolve(), options.epub.resolve() if options.epub else None)


if __name__ == "__main__":
    main()
