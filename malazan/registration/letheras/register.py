"""Check the two printed Central Letheras sheets in local, north-up pixels."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from zipfile import ZipFile

from qgis.analysis import QgsGcpTransformerInterface as GCP
from qgis.core import Qgis, QgsApplication, QgsPointXY

ROOT = Path(__file__).resolve().parent
PICKS = json.loads((ROOT / "controls.json").read_text())


def verify(edition, plate):
    with ZipFile(edition) as archive:
        digest = hashlib.sha256(archive.read(plate["entry"])).hexdigest()
    if digest != plate["sha256"]:
        raise ValueError(f"Unrecognized printing of {plate['entry']}. Check the landmarks again.")


def project(fit, point):
    success, x, y = fit.transform(*point)
    if not success or not (math.isfinite(x) and math.isfinite(y)):
        raise ValueError(f"Cannot transform {point}")
    return x, y


def assess(fit, rows):
    errors = []
    residuals = []
    for label, point, reference in rows:
        prediction = project(fit, point)
        distance = math.dist(prediction, reference)
        errors.append(distance)
        residuals.append([label, round(distance, 3)])
    return {
        "rms_px": round(math.sqrt(sum(e ** 2 for e in errors) / len(errors)), 3),
        "max_px": round(max(errors), 3),
        "residuals_px": residuals,
    }


def estimate(method):
    rows = PICKS["fit"]
    fitted = GCP.createFromParameters(method,
        [QgsPointXY(*p) for _, p, _ in rows],
        [QgsPointXY(*q) for _, _, q in rows])
    if fitted is None:
        raise ValueError(f"Could not fit {method}")
    origin = project(fitted, (0, 0))
    east = project(fitted, (1, 0))
    south = project(fitted, (0, 1))
    matrix = [[round(east[i]-o, 8), round(south[i]-o, 8), round(o, 5)]
              for i, o in enumerate(origin)]
    return {
        "matrix": matrix,
        "fit": assess(fitted, rows),
        "check": assess(fitted, PICKS["check"]),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--omnibus", type=Path)
    parser.add_argument("--standalone", type=Path)
    args = parser.parse_args()
    if bool(args.omnibus) != bool(args.standalone):
        parser.error("Supply both books or neither.")
    if args.omnibus:
        verify(args.omnibus, PICKS["source"])
        verify(args.standalone, PICKS["target"])
    for _, a, b in PICKS["fit"] + PICKS["check"]:
        for (x, y), sheet in ((a, "source"), (b, "target")):
            height, width = PICKS[sheet]["size"]
            if not (0 <= x < width and 0 <= y < height):
                raise ValueError(f"Point outside the rotated {sheet} sheet")
    app = QgsApplication([], False)
    app.initQgis()
    try:
        report = {
            "engine": f"QGIS {Qgis.QGIS_VERSION} QgsGcpTransformerInterface",
            "coordinates": PICKS["coordinates"],
            "units": "Standalone plate pixels. Multiply each matrix by [omnibus x, omnibus y, 1].",
            "fit_count": len(PICKS["fit"]),
            "check_count": len(PICKS["check"]),
            "Helmert": estimate(GCP.TransformMethod.Helmert),
            "PolynomialOrder1": estimate(GCP.TransformMethod.PolynomialOrder1),
        }
        print(json.dumps(report, indent=2, ensure_ascii=False))
    finally:
        app.exitQgis()


if __name__ == "__main__":
    main()
