"""Build the two permanent relief scenes with Blender.

Run Blender in background mode with --python-exit-code 1 --python on this file.
Set the scene render output from the saved .blend to render a preview.
"""
import json
import math
import random
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "series" / "malazan" / "art"
COLUMNS, ROWS = 121, 91
# The working mesh extends around the in-game sample so camera shots have a horizon.
MARGIN_X, MARGIN_Z = 69, 60
ROADS = (
    ((75, 49), (68, 51), (58, 54), (50, 53), (41, 51), (36, 55)),
    ((62, 46), (59, 39), (55, 35), (47, 31), (39, 25)),
)
DETAIL_MESHES = {
    "Low gable roof", "Peaked belfry roof", "Representative woodland canopy",
    "Site architecture", "Timber decking along the wharf", "Wharf pilings",
    "Conical roof", "Terrace eaves", "Street paving", "Blue shutters", "Stone threshold",
}

# Anonymous roads on the neutral city sheet. The gate, lakefront and hill
# contours guide the layout. Their exact turns and block widths are illustrative.
LANES = (
    [(73,27.4),(75.1,31.2),(79,38),(82,42.4),(86,47.5),(92.5,49.6),(97.6,49.2),(101,48),(105,46),(109,45)],
    [(103,40),(101,48),(99.7,50.3),(100.4,53.2),(102.6,56.8),(103.9,62),(103,66)],
    [(63,37),(70,35),(77,35),(83,34),(89,33.5),(97,36)],
    [(71,51),(81,51),(86,47.5),(88,44),(92,42)],
    [(82,42.4),(78,46),(71,47),(62,45),(53,45)],
    [(72,65),(81,63),(84,58),(82,55),(81,51)],
    [(92.5,49.6),(93.1,53),(97,56),(102.6,56.8),(108,59)],
    [(92,66),(97.2,64),(103.9,62),(109,60)],
)


def atlas_panels():
    command = """import { panels } from './series/malazan/maps.ts';
import { laterPanels } from './series/malazan/through-five.ts';
process.stdout.write(JSON.stringify([...panels, ...laterPanels]
  .filter(panel => panel.profile === 'coast' || panel.profile === 'city')));"""
    result = subprocess.run(
        ["node", "--input-type=module", "-e", command],
        cwd=ROOT, check=True, capture_output=True, text=True,
    )
    return {panel["profile"]: panel for panel in json.loads(result.stdout)}


def clamp(value, low=0.0, high=1.0):
    return min(high, max(low, value))


def smooth(value):
    value = clamp(value)
    return value * value * (3 - 2 * value)


def mix(first, second, t):
    return first + (second - first) * t


def pigment(first, second, t):
    return tuple(mix(a, b, clamp(t)) for a, b in zip(first, second))


def rgb(value):
    return tuple(int(value[offset:offset + 2], 16) / 255 for offset in (0, 2, 4))


def hex_rgb(color):
    return "".join(format(round(clamp(component) * 255), "02x") for component in color)


def linear(color):
    return tuple(c / 12.92 if c <= 0.04045 else ((c + .055) / 1.055) ** 2.4 for c in color)


def srgb(color):
    return tuple(c * 12.92 if c <= .0031308 else 1.055 * c ** (1 / 2.4) - .055 for c in color)


def fractal(x, z, seed):
    base = noise.noise(Vector((x * .094, z * .094, seed)))
    details = noise.noise(Vector((x * .29, z * .29, seed + 12.1)))
    grain = noise.noise(Vector((x * .89, z * .89, seed + 49.1)))
    return .63 * base + .28 * details + .09 * grain


def point_in_polygon(shape, x, z):
    inside = False
    for (x1, z1), (x2, z2) in zip(shape, shape[1:] + shape[:1]):
        if (z1 > z) != (z2 > z) and x < x1 + (x2 - x1) * (z - z1) / (z2 - z1):
            inside = not inside
    return inside


def segment_distance_squared(x, z, start, end):
    dx = end[0] - start[0]
    dz = end[1] - start[1]
    fraction = clamp(((x - start[0]) * dx + (z - start[1]) * dz) / (dx * dx + dz * dz))
    return (x - start[0] - dx * fraction) ** 2 + (z - start[1] - dz * fraction) ** 2, fraction


def ridge(x, z, points, breadth):
    """An elongated relief with a rounded crest, broad shoulders and a tapered end."""
    nearest = math.inf
    crown = 0.0
    for start, end in zip(points, points[1:]):
        distance, along = segment_distance_squared(x, z, start, end)
        if distance < nearest:
            nearest, crown = distance, mix(start[2], end[2], along)
    return crown * math.exp(-nearest / (breadth * breadth))


def shoreline(points, x):
    # Interpolate the authored shore with a monotone cubic across each interval.
    if x <= points[0][0]:
        return points[0][1]
    if x >= points[-1][0]:
        return points[-1][1]
    for i, ((left, a), (right, b)) in enumerate(zip(points, points[1:])):
        if x > right:
            continue
        p = points[max(0, i - 1)]
        q = points[min(len(points) - 1, i + 2)]
        before = (b - p[1]) / (right - p[0])
        after = (q[1] - a) / (q[0] - left)
        t = (x - left) / (right - left)
        t2, t3 = t * t, t * t * t
        value = (2*t3 - 3*t2 + 1)*a + (t3 - 2*t2 + t)*before*(right-left)
        value += (-2*t3 + 3*t2)*b + (t3 - t2)*after*(right-left)
        return clamp(value, min(a, b), max(a, b))
    raise ValueError("Could not evaluate shoreline")


def coast_formation(x, z):
    # Inland terrain ties both road crests to the same longer ground form.
    spine = ridge(x, z, [(5, 22, 3.2), (25, 20, 4.4), (44, 23, 4.1),
                         (64, 29, 3.7), (87, 30, 4.0), (119, 35, 2.1)], 13.2)
    approach = ridge(x, z, [(88, 27, .3), (79, 38, 3.3), (74, 47, 5.3),
                            (72, 52, 4.8), (68, 59, .8)], 8.6)
    bluff = ridge(x, z, [(49, 31, .9), (45, 42, 3.3), (41, 49, 6.15),
                         (38, 55, 6.55), (35, 62, 4.9), (36, 67, 1.6)], 7.8)
    shoulder = ridge(x, z, [(6, 34, 1.4), (23, 37, 2.4), (33, 48, 1.7),
                            (24, 58, .22)], 9.8)
    low = ridge(x, z, [(62, 44, .3), (58, 54, .46), (57, 63, .21)], 5.3)
    return spine + approach + bluff + shoulder - low


def city_formation(x, z):
    # Twin hills join broader developed ground instead of rising as separate cones.
    spine = ridge(x, z, [(53, 42, .15), (69, 42, 1.3), (85, 40, 4.0),
                         (92, 38, 6.7), (108, 40, 3.1), (133, 46, 2.4)], 11.5)
    crown = ridge(x, z, [(78, 39, .45), (85, 38, 2.9), (91, 38, 5.3),
                         (98, 36, 2.1)], 7.0)
    inner = ridge(x, z, [(78, 57, .4), (94, 58, 2.72), (103, 58, 5.2),
                         (112, 61, 4.5), (132, 71, 2.2)], 11.1)
    slope = ridge(x, z, [(50, 40, .1), (62, 49, .6), (73, 55, 1.8),
                         (89, 53, 2.1), (107, 53, 1.6)], 17.0)
    return spine + crown + inner + slope


class Landscape:
    def __init__(self, panel):
        self.kind = panel["profile"]
        self.tiles = panel["terrain"]
        coast = next(tile["shape"] for tile in self.tiles if tile["tone"] == "land")
        if self.kind == "coast":
            self.coast = sorted(tuple(point) for point in coast if point[1] > 50)
        else:
            self.coast = [tuple(point) for point in coast[:-2]]
        self.rivers = [tile["shape"] for tile in self.tiles if tile["tone"] == "river"]
        self.fields = [tile["shape"] for tile in self.tiles if tile["tone"] == "field"]
        self.lots = [tile for tile in self.tiles if tile["tone"] == "building"]
        self.seed = 1.12 if self.kind == "coast" else 7.93
        self.grades = []
        if self.kind == "city":
            for lot in self.lots:
                shape = lot["shape"]
                x = sum(point[0] for point in shape) / len(shape)
                z = sum(point[1] for point in shape) / len(shape)
                width = max(abs(px - x) for px, _ in shape) + 1.5
                depth = max(abs(pz - z) for _, pz in shape) + 1.5
                level = self.ground_height(x, z)
                if level > .20:
                    self.grades.append((x, z, width, depth, level))

    def inland(self, x, z):
        separation = shoreline(self.coast, x) - z
        return separation if self.kind == "coast" else -separation

    def watercourse(self, x, z):
        return any(point_in_polygon(shape, x, z) for shape in self.rivers)

    def ground_height(self, x, z):
        inland = self.inland(x, z)
        if inland <= 0:
            depth = -mix(.08, 4.4, smooth(-inland / 24))
            if self.kind == "coast":
                # A shallow reef offshore appears in the source view below the bluff.
                reef = math.exp(-(((x - 40 - .29 * inland) / 11.8) ** 2 + ((inland + 10) / 2.7) ** 2))
                return min(-.08, depth + reef * 1.13)
            return depth
        if self.watercourse(x, z):
            return -.65

        formation = coast_formation(x, z) if self.kind == "coast" else city_formation(x, z)
        base = .25 + .018 * min(inland, 58)
        variation = fractal(x, z, self.seed)
        if self.kind == "coast":
            cliff = math.exp(-((x - 36) / 11.5) ** 2)
            shore_run = mix(7.4, 2.0, cliff)
            rise = smooth(inland / shore_run)
            return .13 + rise * (base + formation + (.23 + .085 * formation) * variation)

        # Strengthen the ridge tiers while retaining a connected land profile.
        ramp = smooth(inland / 6.5)
        terracing = .14 * math.sin(formation * 3.8)
        waterfront = smooth((x - 59) / 21)
        return .16 + ramp * (base + formation + terracing + .30 * variation * waterfront)

    def height(self, x, z):
        height = self.ground_height(x, z)
        if height < .18 or not self.grades:
            return height
        total = 0.0
        weight = 0.0
        for a, b, width, depth, level in self.grades:
            nx, nz = (x - a) / width, (z - b) / depth
            if abs(nx) >= 1.4 or abs(nz) >= 1.4:
                continue
            influence = 1 - smooth((math.hypot(nx, nz) - .66) / .72)
            weight += influence
            total += level * influence
        return mix(height, total / weight, min(.93, weight)) if weight else height

    def color(self, x, z, elevation):
        inland = self.inland(x, z)
        grain = fractal(x, z, self.seed + 33.2)
        if elevation < 0:
            near = smooth((elevation + 3.2) / 3.0)
            maritime = pigment(rgb("245369"), rgb("69a69c"), near)
            return pigment(maritime, rgb("9fbaa7"), max(0, grain + .25) * near * .28)

        derivative_x = self.height(x + .38, z) - self.height(x - .38, z)
        derivative_z = self.height(x, z + .38) - self.height(x, z - .38)
        slope = math.hypot(derivative_x, derivative_z) / .76
        if self.kind == "coast":
            grassy = pigment(rgb("64835d"), rgb("b4aa71"), .42 + .63 * grain)
            on_field = any(point_in_polygon(shape, x, z) for shape in self.fields)
            if on_field:
                patchwork = .14 + .47 * (.5 + .5 * math.sin(x * .94 + z * .34))
                grassy = pigment(grassy, rgb("c5af73"), patchwork)
            moor = math.exp(-(((x - 73) / 13) ** 2 + ((z - 46) / 8.8) ** 2))
            grassy = pigment(grassy, rgb("918160"), moor * (.27 + .45 * grain))
            stone = pigment(rgb("9d866d"), rgb("c4b390"), .45 + .38 * grain)
            banding = .037 * math.sin(elevation * 5.9 + grain * 1.93)
            stone = tuple(clamp(component + banding) for component in stone)
            rock = smooth((slope - .27) / 1.16)
            ground = pigment(grassy, stone, rock * .92)
            exposed = math.exp(-((x - 36) / 10.8) ** 2) * (1 - smooth(inland / 7))
            beach = pigment(rgb("d7bd8c"), rgb("4a5650"), exposed * .91)
            return pigment(beach, ground, smooth((inland - .45) / 4.5))
        sand = pigment(rgb("a49d76"), rgb("d1a477"), .5 + .86 * grain)
        slope_stone = pigment(rgb("a99b79"), rgb("d3c6a8"), .46 + .69 * grain)
        ground = pigment(sand, slope_stone, smooth((slope - .30) / .94))
        if any(point_in_polygon(shape, x, z) for shape in self.fields):
            ground = pigment(ground, rgb("a7997d"), .27 + .21 * grain)
        return pigment(rgb("dbc49f"), ground, smooth(inland / 3.7))


def material(name, tint, roughness):
    surface = bpy.data.materials.new(name)
    surface.diffuse_color = (*linear(rgb(tint)), 1)
    if surface.node_tree is None:
        surface.use_nodes = True
    shader = surface.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = surface.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return surface


def flood_material(name, water=False):
    surface = material(name, "a29577" if not water else "648f89", .91 if not water else .53)
    nodes = surface.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shades = nodes.new("ShaderNodeVertexColor")
    shades.layer_name = "Pigment"
    surface.node_tree.links.new(shades.outputs["Color"], shader.inputs["Base Color"])
    texture = nodes.new("ShaderNodeTexNoise")
    texture.inputs["Scale"].default_value = 43 if water else 82
    texture.inputs["Detail"].default_value = 2.7
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .17 if water else .29
    bump.inputs["Distance"].default_value = .26 if water else .12
    surface.node_tree.links.new(texture.outputs["Fac"], bump.inputs["Height"])
    surface.node_tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return surface


def mesh_object(name, vertices, faces, surface):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    body = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(body)
    body.data.materials.append(surface)
    return body


def terrain_mesh(landscape):
    vertices = []
    colors = []
    faces = []
    total_columns = COLUMNS + MARGIN_X * 2
    total_rows = ROWS + MARGIN_Z * 2
    for row in range(total_rows):
        z = row - MARGIN_Z
        for column in range(total_columns):
            x = column - MARGIN_X
            elevation = landscape.height(x, z)
            vertices.append((x, -z, elevation))
            colors.append(landscape.color(x, z, elevation))
    for row in range(total_rows - 1):
        for column in range(total_columns - 1):
            start = row * total_columns + column
            faces.append((start + total_columns, start + total_columns + 1, start + 1, start))
    body = mesh_object("Connected site relief", vertices, faces, flood_material("Field pigments and stone"))
    attr = body.data.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
    for value, color in zip(attr.data, colors):
        value.color = (*linear(color), 1.0)
    for face in body.data.polygons:
        face.use_smooth = True
    viewport_grid = [
        (row + MARGIN_Z) * total_columns + column + MARGIN_X
        for row in range(ROWS) for column in range(COLUMNS)
    ]
    version = {
        "columns": COLUMNS, "rows": ROWS,
        "heights": [round(body.data.vertices[index].co.z, 3) for index in viewport_grid],
        "colors": [hex_rgb(colors[index]) for index in viewport_grid],
    }
    return version


def water_sheet(landscape):
    # Cut sheets at the same positions sampled by the shoreline throughout the mesh.
    low_z, high_z = -MARGIN_Z, ROWS + MARGIN_Z - 1
    start_x, stop_x = -MARGIN_X, COLUMNS + MARGIN_X - 1
    vertices = []
    colors = []
    faces = []
    depths = 44
    for x in range(start_x, stop_x + 1):
        bank = shoreline(landscape.coast, x)
        far = high_z if landscape.kind == "coast" else low_z
        for step in range(depths + 1):
            z = mix(bank, far, (step / depths) ** 1.45)
            vertices.append((x, -z, .037))
            colors.append(landscape.color(x, z, min(-.05, landscape.height(x, z))))
    for x in range(stop_x - start_x):
        for depth in range(depths):
            point = x * (depths + 1) + depth
            cells = (point, point + 1, point + depths + 2, point + depths + 1)
            faces.append(cells if landscape.kind == "coast" else cells[::-1])
    water = mesh_object("Sea or lake surface", vertices, faces, flood_material("Water pigment", water=True))
    attr = water.data.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
    for value, color in zip(attr.data, colors):
        value.color = (*linear(color), 1.0)
    for face in water.data.polygons:
        face.use_smooth = True


def drawn_lines(name, paths, surface, width):
    geometry = bpy.data.curves.new(name, "CURVE")
    geometry.dimensions = "3D"
    geometry.resolution_u = 1
    geometry.bevel_depth = width
    geometry.bevel_resolution = 0
    for path in paths:
        line = geometry.splines.new("POLY")
        line.points.add(len(path) - 1)
        for point, (x, z, elevation) in zip(line.points, path):
            point.co = (x, -z, elevation, 1.0)
    drawn = bpy.data.objects.new(name, geometry)
    bpy.context.collection.objects.link(drawn)
    drawn.data.materials.append(surface)


def shore_ink(landscape):
    direction = 1 if landscape.kind == "coast" else -1
    surf = material("Surf ink", "bed0a8", .62)
    depth_ink = material("Shallow-water ink", "7ca69c", .67)
    minimum = -MARGIN_X
    maximum = COLUMNS - 1 + MARGIN_X
    for distance, shade, width in ((.82, surf, .026), (2.72, depth_ink, .034), (5.5, depth_ink, .030)):
        wave = []
        for step in range(2 * (maximum - minimum) + 1):
            x = minimum + step * .5
            bank = shoreline(landscape.coast, x)
            ripples = .32 * math.sin(x * .34 + distance)
            wave.append((x, bank + direction * (distance + ripples), .078))
        fragments = []
        for start in range(0, len(wave), 49):
            run = wave[start:start + 41]
            if len(run) > 1:
                fragments.append(run)
        drawn_lines("Broken shore contours", fragments, shade, width)


def contour_ink(landscape):
    spacing = 1.28
    left, right = -MARGIN_X + 1, COLUMNS + MARGIN_X - 2
    near, far = -MARGIN_Z + 1, ROWS + MARGIN_Z - 2
    rows = math.ceil((far - near) / spacing)
    columns = math.ceil((right - left) / spacing)
    samples = [
        [landscape.height(left + x * spacing, near + z * spacing) for x in range(columns + 1)]
        for z in range(rows + 1)
    ]
    shade = material("Relief ink", "70816b" if landscape.kind == "coast" else "a68d69", .95)
    paths = []
    for level in (1.65, 2.90, 4.15, 5.40, 6.65, 7.90, 9.15, 10.40, 11.65):
        for row in range(rows):
            for column in range(columns):
                corner = ((column, row), (column + 1, row), (column + 1, row + 1), (column, row + 1))
                values = [samples[z][x] for x, z in corner]
                if min(values) > level or max(values) < level:
                    continue
                crossings = []
                for i, ((x, z), a) in enumerate(zip(corner, values)):
                    nx, nz = corner[(i + 1) % 4]
                    b = values[(i + 1) % 4]
                    if (a < level) == (b < level):
                        continue
                    blend = (level - a) / (b - a)
                    px, pz = left + mix(x, nx, blend) * spacing, near + mix(z, nz, blend) * spacing
                    crossings.append((px, pz, landscape.height(px, pz) + .047))
                for index in range(0, len(crossings) - 1, 2):
                    paths.append(crossings[index:index + 2])
    drawn_lines("Ink contours following the mesh", paths, shade, .031)


def road_ribbon(landscape, positions, surface, width, name="Schematic ground track"):
    vertices = []
    for (x, z), (tx, tz) in zip(positions, positions[1:]):
        length = math.hypot(tx - x, tz - z)
        samples = math.ceil(length * 3)
        dx, dz = (z - tz) / length * width, (tx - x) / length * width
        for step in range(samples):
            t = step / samples
            sx, sz = mix(x, tx, t), mix(z, tz, t)
            for px, pz in ((sx - dx, sz - dz), (sx + dx, sz + dz)):
                vertices.append((px, -pz, landscape.height(px, pz) + .073))
    faces = [(i, i + 1, i + 3, i + 2) for i in range(0, len(vertices) - 3, 2)]
    mesh_object(name, vertices, faces, surface)


def building(landscape, footprint, height, wall, roof, pitched=False):
    center = tuple(sum(point[i] for point in footprint) / len(footprint) for i in (0, 1))
    ground = [landscape.height(x, z) for x, z in (*footprint, center)]
    floor = min(ground) - .10
    top = max(ground) + height
    points = [(x, -z) for x, z in footprint]
    signed_area = sum(a * d - b * c for (a, b), (c, d) in zip(points, points[1:] + points[:1]))
    if signed_area < 0:
        points.reverse()
    sides = len(points)
    vertices = [(x, y, level) for level in (floor, top) for x, y in points]
    faces = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
    faces.append(tuple(range(sides, sides * 2)))
    house = mesh_object("Site architecture", vertices, faces, wall)
    house.data.materials.append(roof)
    house.data.polygons[-1].material_index = 1
    if landscape.kind=="city" and sides==4 and center[0]>68 and max(ground)-min(ground)<1.3:
        # Recesses are drawn flush with the facade. The small offset keeps the
        # two surfaces from flickering at street scale.
        tint=bpy.data.materials.get("Deep blue shutters")
        if tint is None: tint=material("Deep blue shutters","3c4c52",.92)
        for edge in (0,1,2,3):
            ax,ay=points[edge]
            bx,by=points[(edge+1)%4]
            length=math.hypot(bx-ax,by-ay)
            if length < .82: continue
            dx,dy=(by-ay)/length*.018,(ax-bx)/length*.018
            if dy>.1e-2 or dx<-.1e-2: continue
            for u in (.26,.74):
                elev=top-.17
                h=min(.28,.3*height)
                frame=[(mix(ax,bx,t)+dx,mix(ay,by,t)+dy,k)
                       for t,k in [(u-.073,elev-h),(u+.073,elev-h),(u+.073,elev),(u-.073,elev)]]
                mesh_object("Blue shutters",frame,[(0,1,2,3)],tint)
    if not pitched:
        return
    overhang = .12
    left = min(point[0] for point in points) - overhang
    right = max(point[0] for point in points) + overhang
    bottom = min(point[1] for point in points) - overhang
    lid = max(point[1] for point in points) + overhang
    middle = (bottom + lid) * .5
    ridge_height = top + .47
    mesh_object("Low gable roof", [
        (left, bottom, top), (right, bottom, top), (left, middle, ridge_height),
        (right, middle, ridge_height), (left, lid, top), (right, lid, top),
    ], [(0, 1, 3, 2), (2, 3, 5, 4), (0, 2, 4), (1, 5, 3)], roof)


def wooded_approach(landscape):
    rng = random.Random(3676)
    boughs = [material("Woodland pigment", tint, .97) for tint in ("567356", "647650", "6d815d")]
    groups = [([], []) for _ in boughs]
    # The denser stands are inland, before the road opens into heather.
    # At x=108 and z=23 the surface starts joining the lower world mesh.
    # Keep a full crown inside the model so the trees have solid ground.
    for _ in range(395):
        x, z = rng.uniform(64, 107.2), rng.uniform(23.8, 62)
        chance = smooth((x - 66) / 26) * (1 - smooth((z - 33) / 27))
        if rng.random() >= chance or landscape.inland(x, z) < 4:
            continue
        if any(segment_distance_squared(x, z, a, b)[0] < 3.0 for a, b in zip(ROADS[0], ROADS[0][1:])):
            continue
        y = landscape.height(x, z) - .06
        radius = rng.uniform(.34, .73)
        height = rng.uniform(.85, 1.55)
        angle = rng.uniform(0, math.tau)
        vertices, faces = rng.choice(groups)
        base = len(vertices)
        for vertex in range(5):
            rotation = angle + vertex / 5 * math.tau
            dx = math.cos(rotation) * radius
            dz = math.sin(rotation) * radius
            vertices.append((x + dx * .51, -z + dz * .51, y))
            vertices.append((x + dx, -z + dz, y + height * .49))
        vertices.append((x + radius * .15, -z - radius * .27, y + height))
        for vertex in range(5):
            a = base + vertex * 2
            b = base + ((vertex + 1) % 5) * 2
            faces.extend(((a, b, b + 1, a + 1), (a + 1, b + 1, base + 10)))
    for surface, (vertices, faces) in zip(boughs, groups):
        mesh_object("Representative woodland canopy", vertices, faces, surface)


def waterfront_pier(landscape):
    boards = material("Wharf timbers", "85725d", .92)
    stringers = material("Wet piling timber", "605446", .95)
    vertices = []
    faces = []

    def timber(left, right, start, end, high, low):
        offset = len(vertices)
        vertices.extend((x, -z, y) for y in (low, high) for x, z in
                        ((left, start), (right, start), (right, end), (left, end)))
        faces.extend(tuple(offset + i for i in face) for face in
                     ((4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)))

    posts = []
    for x in (46.6, 52.3, 55.0):
        bank = shoreline(landscape.coast, x)
        for z_offset in range(11):
            start = bank + .23 - z_offset * .27
            timber(x-.55, x+.55, start-.235, start, .31, .21)
        for depth in (.15, 1.15, 2.5):
            for px in (x - .46, x + .46):
                z = bank - depth
                posts.append((px-.063, px+.063, z-.063, z+.063, .48, -.56))
    mesh_object("Timber decking along the wharf", vertices, faces, boards)
    vertices, faces = [], []
    for post in posts:
        timber(*post)
    mesh_object("Wharf pilings", vertices, faces, stringers)


def tower(landscape, x, z, radius, height, wall, roof):
    sides = 8
    ring = [(x + radius * math.cos(i * math.tau / sides), z + radius * math.sin(i * math.tau / sides))
            for i in range(sides)]
    building(landscape, ring, height, wall, roof)
    top = max(landscape.height(a, b) for a, b in [*ring, (x, z)]) + height
    brim = [(mix(x, a, 1.20), -mix(z, b, 1.20), top + .025) for a, b in ring]
    mesh_object("Conical roof", [*brim, (x, -z, top + radius * 1.91)],
                [(i, sides, (i + 1) % sides) for i in range(sides)], roof)


def city_lane(px,pz):
    return any(segment_distance_squared(px,pz,a,b)[0]<1.43**2
               for road in LANES for a,b in zip(road,road[1:]))


def city_roofline(landscape, wall, roofs):
    rng = random.Random(59)
    # Add anonymous massing within the existing city shape to make the tiers legible.
    occupied = [tile["shape"] for tile in landscape.lots]
    # Chapter 5, scene 2, paragraph 41. Keep the stepped silhouette crowded,
    # leaving the major sightline and a few crooked lanes open between groups.
    for x in range(30, 112, 2):
        for z in range(29, 71, 2):
            px = x + .54 * math.sin(z * .43 + x * .16) + rng.uniform(-.20, .20)
            pz = z + .59 * math.sin(x * .37) + rng.uniform(-.22, .22)
            width = rng.uniform(.58, .91)
            depth = rng.uniform(.58, .91)
            lot = [(px - width, pz - depth), (px + width, pz - depth),
                   (px + width, pz + depth), (px - width, pz + depth)]
            if not any(all(point_in_polygon(shape, a, b) for a, b in lot) for shape in landscape.fields):
                continue
            if any(point_in_polygon(shape, a, b) for shape in occupied for a, b in [(px, pz), *lot]):
                continue
            if any(landscape.height(a, b) < .20 for a, b in lot):
                continue
            if abs(pz - (34.9 + .145 * (px - 55))) < 1.08:
                continue
            if abs(px - 62 - 2 * math.sin(pz / 4)) < .88 or abs(pz - 51 - 1.35 * math.sin(px / 5)) < .80:
                continue
            height = rng.uniform(.50, 1.26)
            style = rng.random()
            if city_lane(px,pz):
                rng.choice(roofs[2:] if style < .076 else roofs)
                continue
            if style < .076:
                tower(landscape, px, pz, min(width, depth), height + 1.13, wall, rng.choice(roofs[2:]))
            else:
                building(landscape, lot, height, wall, rng.choice(roofs), pitched=style > .65)


def architecture(landscape):
    wall = material("Weathered limestone", "b5a384", .91)
    roofs = [material("Roof pigments", color, .83) for color in ["8b6957", "a38163", "8b8c76", "a89879"]]
    if landscape.kind == "coast":
        for lot in landscape.lots:
            shape = lot["shape"]
            x = min(point[0] for point in shape)
            z = sum(point[1] for point in shape) / len(shape)
            # Representative silhouettes remain within the existing settlement envelope.
            for index in range(4):
                cx = x + 1.8 + 2.24 * index
                cz = z + .5 * math.sin(index * 1.44)
                size = .58 + .09 * (index % 3)
                footprint = [
                    (cx - size, cz - .59), (cx + size, cz - .59),
                    (cx + size, cz + .59), (cx - size, cz + .59),
                ]
                if all(point_in_polygon(shape, px, pz) for px, pz in footprint):
                    building(landscape, footprint, .65, wall, roofs[index % 4], pitched=True)
        trail = material("Road dust", "c6ad7d", 1.0)
        for index, road in enumerate(ROADS):
            road_ribbon(landscape, road, trail, .47 if index == 0 else .36)
        wooded_approach(landscape)
        return

    wall = material("Warm city stone", "d7c49f", .94)
    roofs = [material("Sunlit roof", color, .88) for color in
             ("945142", "b46a47", "3d6768", "647977", "826550", "c6996f")]
    waterfront_pier(landscape)
    sandstone=material("Pale paving","d2b784",.98)
    for i,lane in enumerate(LANES):
        road_ribbon(landscape,lane,sandstone,.65 if i<2 else .48,"Street paving")
    city_roofline(landscape, wall, roofs)
    for index, tile in enumerate(landscape.lots):
        footprint = tile["shape"]
        center = tuple(sum(point[i] for point in footprint) / len(footprint) for i in (0, 1))
        if tile["source"]["paragraph"] == 62:
            # The belfry is an identifiable skyline form in the passage. Keep the
            # towers inside its authored footprint and use the referenced materials.
            bronze = material("Weathered green bronze", "507569", .67)
            marble = material("Rose stone corner posts", "ad796e", .81)
            x, z = center
            base = landscape.height(x, z)
            height = 2.20
            inner = [(mix(x, px, .62), mix(z, pz, .62)) for px, pz in footprint]
            building(landscape, inner, height, wall, bronze)
            for px, pz in inner:
                size = .13
                post = [(px-size, pz-size), (px+size, pz-size), (px+size, pz+size), (px-size, pz+size)]
                building(landscape, post, height + .16, marble, marble)
            roof = [(mix(x, px, .76), -mix(z, pz, .76), base + height + .31) for px, pz in footprint]
            tip = len(roof)
            roof.append((x, -z, base + height + 1.41))
            mesh_object("Peaked belfry roof", roof, [(i, tip, (i+1) % tip) for i in range(tip)], bronze)
        elif (tile.get("height") or 0) >= 5.5:
            # The outlined public and religious masses keep their sourced relative position.
            height = tile["height"] * .35
            building(landscape, footprint, height, wall, roofs[index % 4])
            if tile["height"] > 6:
                inner = [(mix(center[0], x, .76), mix(center[1], z, .76)) for x, z in footprint]
                building(landscape, inner, height + .56, wall, roofs[2])
                # An overhanging stone course separates the two tiers at map scale.
                eaves = [(mix(center[0], x, 1.04), mix(center[1], z, 1.04)) for x, z in footprint]
                level = max(landscape.height(x, z) for x, z in [*footprint, center]) + height
                edge = [(x, -z, top) for top in (level - .29, level - .1) for x, z in eaves]
                n = len(eaves)
                mesh_object("Terrace eaves", edge,
                            [(i, n+i, n+(i+1)%n, (i+1)%n) for i in range(n)] + [tuple(reversed(range(n, 2*n)))],
                            wall)
        else:
            # Use low block silhouettes inside the recorded terraces and waterfront.
            left, right = min(x for x, _ in footprint), max(x for x, _ in footprint)
            shore, inland = min(z for _, z in footprint), max(z for _, z in footprint)
            column_count = max(1, round((right - left) / 1.72))
            row_count = max(1, round((inland - shore) / 1.8))
            width, depth = (right - left) / column_count, (inland - shore) / row_count
            for row in range(row_count):
                for column in range(column_count):
                    x, z = left + (column + .5) * width, shore + (row + .5) * depth
                    inset = .37
                    lot = [(x - width * inset, z - depth * inset), (x + width * inset, z - depth * inset),
                           (x + width * inset, z + depth * inset), (x - width * inset, z + depth * inset)]
                    if all(point_in_polygon(footprint, px, pz) for px, pz in lot):
                        if city_lane(x,z): continue
                        level = .50 + .11 * ((row + column * 3 + index) % 4)
                        building(landscape, lot, level, wall, roofs[(index + column) % len(roofs)],
                                 pitched=(index + row + column) % 3 == 0)


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def scene_appearance(landscape, output):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 14
    scene.cycles.use_denoising = True
    scene.cycles.adaptive_threshold = .055
    scene.cycles.max_bounces = 3
    scene.render.resolution_x = 1120
    scene.render.resolution_y = 780
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = "//" + output.name
    if scene.world is None:
        scene.world = bpy.data.worlds.new("Cool skylight")
    if scene.world.node_tree is None:
        scene.world.use_nodes = True
    environment = scene.world.node_tree.nodes.get("Background")
    environment.inputs["Color"].default_value = (.49, .61, .77, 1)
    environment.inputs["Strength"].default_value = .39
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = .35

    light_data = bpy.data.lights.new("Warm northwest key", "SUN")
    light_data.energy = 3.2
    light_data.angle = math.radians(7)
    light_data.color = (1.0, .865, .72)
    light = bpy.data.objects.new("Warm northwest key", light_data)
    bpy.context.collection.objects.link(light)
    light.location = (-38, 64, 99)
    aim(light, (45, -41, 0))

    camera_data = bpy.data.cameras.new("Reader approach")
    camera = bpy.data.objects.new("Reader approach", camera_data)
    bpy.context.collection.objects.link(camera)
    if landscape.kind == "coast":
        camera.location = (53, -110, 73)
        aim(camera, (56, -49, 2.3))
        camera_data.type = "ORTHO"
        camera_data.ortho_scale = 106
    else:
        camera.location = (24, -12, 51)
        aim(camera, (74, -40, 4.9))
        camera_data.lens = 32
    scene.camera = camera


def export_details(chapter):
    batches = {}
    vertices_by_color = {}
    for obj in sorted(bpy.context.scene.objects, key=lambda mesh: mesh.name):
        if obj.type != "MESH" or obj.name.partition(".")[0] not in DETAIL_MESHES:
            continue
        mesh = obj.data
        mesh.calc_loop_triangles()
        coords = [obj.matrix_world @ vertex.co for vertex in mesh.vertices]
        positions = [(round(x, 3), round(z, 3), round(-y, 3)) for x, y, z in coords]
        colors = [hex_rgb(srgb(surface.diffuse_color[:3])) for surface in mesh.materials]
        for triangle in mesh.loop_triangles:
            points = [positions[index] for index in triangle.vertices]
            if any(x < 0 or x > COLUMNS - 1 or z < 0 or z > ROWS - 1 for x, _, z in points):
                continue
            color = colors[triangle.material_index]
            batch = batches.setdefault(color, {"color": color, "positions": [], "indices": []})
            vertices = vertices_by_color.setdefault(color, {})
            for point in points:
                if point not in vertices:
                    vertices[point] = len(batch["positions"]) // 3
                    batch["positions"].extend(point)
                batch["indices"].append(vertices[point])
    if not batches:
        raise ValueError(f"No detail meshes in Chapter {chapter}")
    path = ART / f"details-{chapter}.json"
    path.write_text(json.dumps(list(batches.values()), separators=(",", ":")) + "\n", encoding="utf-8")


def build(panel, chapter):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    landscape = Landscape(panel)
    version = terrain_mesh(landscape)
    ART.mkdir(parents=True, exist_ok=True)
    path = ART / f"relief-{chapter}.json"
    path.write_text(json.dumps(version, separators=(",", ":")) + "\n", encoding="utf-8")
    water_sheet(landscape)
    architecture(landscape)
    contour_ink(landscape)
    shore_ink(landscape)
    scene_appearance(landscape, ART / f"relief-{chapter}.png")
    bpy.context.preferences.filepaths.save_version = 0
    target = ART / f"relief-{chapter}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)
    export_details(chapter)


def main():
    if "--" in sys.argv and sys.argv[sys.argv.index("--") + 1:] == ["--export-details"]:
        for chapter in (1, 5):
            bpy.ops.wm.open_mainfile(filepath=str(ART / f"relief-{chapter}.blend"))
            export_details(chapter)
        return
    panels = atlas_panels()
    if "--" in sys.argv and "--city-only" in sys.argv:
        build(panels["city"], 5)
        bpy.context.scene.cycles.samples=6
        bpy.ops.render.render(write_still=True)
        return
    build(panels["coast"], 1)
    if "--" in sys.argv and "--coast-only" in sys.argv:
        return
    build(panels["city"], 5)


if __name__ == "__main__":
    main()
