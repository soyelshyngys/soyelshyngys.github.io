"""Build the sports watch in mm, then export a single glTF mesh in metres with Blender 4.5."""

import gzip
import json
import struct
import tempfile
from math import cos, exp, pi, sin
from pathlib import Path

import bpy
from blender_materials import material
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
assets = Path(__file__).resolve().parents[1] / "docs" / "assets"


titanium = material("Brushed titanium", "9FA2A4", 0.34, 0.87)
silver = material("Polished edge", "DAE1E1", 0.2, 0.86)
graphite = material("Gunmetal", "424855", 0.32, 0.8)
resin = material("Glass-filled nylon", "23262C", 0.58, 0.07)
seal = material("Seal", "101217", 0.61)
orange = material("Vermilion", "FF5620", 0.56)
white = material("Ceramic", "E1ECFF", 0.48)


def finish(obj, mat, edge=0, segments=2):
    if mat:
        obj.data.materials.append(mat)
    if edge:
        bevel = obj.modifiers.new("Rolled edges", "BEVEL")
        bevel.width = edge
        bevel.segments = segments
        bevel.harden_normals = True
        obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
        bpy.ops.object.convert(target="MESH")
    return obj


def block(loc, size, mat=None, edge=0, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.z = angle
    return finish(obj, mat, edge)


def rod(a, b, r, mat, edge=0, n=24):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=n, radius=r, depth=(b - a).length, location=(a + b) / 2
    )
    obj = bpy.context.object
    obj.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    for p in obj.data.polygons:
        p.use_smooth = abs(p.normal.z) < 0.5 and n > 6
    return finish(obj, mat, edge)


def lathe(profile):
    # Traverse upwards from the outside and down inside the bezel.
    n = 96
    verts, faces, surfaces = [], [], []
    for j, (r, h, mat) in enumerate(profile):
        for i in range(n):
            angle = i * 2 * pi / n
            verts.append((r * cos(angle), r * sin(angle), h))
            if j:
                k = (j - 1) * n + i
                q = (j - 1) * n + (i + 1) % n
                faces.append((k, q, q + n, k + n))
                surfaces.append(mat)
    data = bpy.data.meshes.new("Turned case")
    data.from_pydata(verts, [], faces)
    for mat in dict.fromkeys(surfaces):
        data.materials.append(mat)
    for face, mat in zip(data.polygons, surfaces):
        face.material_index = data.materials.find(mat.name)
        face.use_smooth = True
    data.update()
    obj = bpy.data.objects.new("Bezel", data)
    scene.collection.objects.link(obj)
    for edge in data.edges:
        edge.use_edge_sharp = edge.vertices[0] // n == edge.vertices[1] // n


def join(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    return objects[0]


def strap(sign, length):
    # Pierce the silicone while flat. Deform the closed solid over the spring bars.
    first = 24
    holes = []
    for y in range(35, length - 5, 6):
        for x in (-8.1, 8.1):
            holes.append(block((x, y * sign, 0), (2.8, 3.2, 7), edge=1.2))
        if sign == -1:
            holes.append(block((0, -y, 0), (5.5, 3.2, 7), edge=1.1))
    cutter = join(holes)
    band = block((0, sign * (length + first) / 2, 0), (25, length - first, 3.4))
    punch = band.modifiers.new("Ventilation", "BOOLEAN")
    punch.object = cutter
    punch.operation = "DIFFERENCE"
    bpy.ops.object.modifier_apply(modifier=punch.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    finish(band, orange, 0.42, 1)
    # Split the entire solid between each pair of vents. Otherwise Blender
    # triangulates the long top face across the curved bend like a tent.
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(band.data)
    for y in [26, 29, *range(32, length - 1, 6)]:
        bmesh.ops.bisect_plane(
            bm,
            geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
            plane_co=(0, y * sign - band.location.y, 0),
            plane_no=(0, 1, 0),
            dist=0.0001,
        )
    bm.to_mesh(band.data)
    bm.free()
    for p in band.data.vertices:
        y = abs(p.co.y + band.location.y)
        p.co.x *= 1 - 0.11 * min((y - first) / 55, 1)
        if sign < 0 and y > length - 5:
            p.co.x *= 1 - 0.38 * ((y - length + 6) / 6) ** 2
        p.co.z += 1.7 + 5.7 * exp(-(((y - first) / 16) ** 2))
        if sign > 0:
            p.co.z += 1.3 * exp(-(((y - length) / 24) ** 2))
    band.data.update()
    # Captive spring bar, raised shoulder and lug bolts.
    rod((-12.55, sign * 25, 7.3), (12.55, sign * 25, 7.3), 2.75, orange, 0.35)
    for x in (-1, 1):
        block((x * 14.5, sign * 20.9, 7.8), (3.8, 14, 9.7), resin, 1.7)
        block((x * 14.6, sign * 20.2, 12.4), (3.8, 14.4, 2.4), graphite, 0.8)
        rod((x * 16, sign * 25, 7.4), (x * 16.7, sign * 25, 7.4), 1.65, titanium, 0.14)
        rod((x * 16.7, sign * 25, 7.4), (x * 16.8, sign * 25, 7.4), 0.83, seal, n=6)
    for y in (28, 30, 32):
        z = 3.4 + 5.7 * exp(-(((y - first) / 16) ** 2))
        block((0, y * sign, z), (23.4, 0.88, 0.8), orange, 0.34)


def pusher(degrees, mat):
    a = degrees * pi / 180

    def pos(r):
        return (r * cos(a), r * sin(a), 7.8)

    rod(pos(23), pos(25.4), 3.86, graphite, 0.45)
    rod(pos(25.35), pos(25.95), 3.3, seal, 0.1)
    rod(pos(25.9), pos(27.45), 3.12, mat, 0.2)
    rod(pos(27.43), pos(27.8), 2.57, graphite, 0.12)
    for j in range(14):
        t = pi * j / 7
        x, y, z = pos(26.65)
        block(
            (x - sin(a) * 3.12 * sin(t), y + cos(a) * 3.12 * sin(t), z + 3.12 * cos(t)),
            (0.94, 0.34, 0.34),
            mat,
            angle=a,
        )


def quantize(glb):
    # Round normal and position components onto power-of-two grids before
    # deflating. The GLB remains native to the browser loader, no decoder.
    size = struct.unpack_from("<I", glb, 12)[0]
    meta = json.loads(glb[20 : 20 + size])
    for prim in meta["meshes"][0]["primitives"]:
        for attr, grid in [("POSITION", 2**17), ("NORMAL", 2**9)]:
            acc = meta["accessors"][prim["attributes"][attr]]
            view = meta["bufferViews"][acc["bufferView"]]
            assert acc["componentType"] == 5126 and view.get("byteStride", 12) == 12
            start = 28 + size + view.get("byteOffset", 0) + acc.get("byteOffset", 0)
            values = memoryview(glb)[start : start + 12 * acc["count"]].cast("f")
            for i, v in enumerate(values):
                values[i] = round(v * grid) / grid
            for limit in ["min", "max"]:
                if limit in acc:
                    acc[limit] = [round(v * grid) / grid for v in acc[limit]]
    header = json.dumps(meta, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    packed = glb[:20] + header + glb[20 + size :]
    struct.pack_into("<II", packed, 8, len(packed), len(header))
    return packed


strap(1, 97)
strap(-1, 142)
# Double keepers, brushed buckle and tang.
for y in (72, 80):
    block((0, y, 3.1), (25.6, 5.6, 6.2), resin, 1)
for x in (-12.6, 12.6):
    block((x, 100.6, 3), (2.8, 15, 4), titanium, 1.1)
block((0, 107, 3), (27.6, 3.9, 4.8), titanium, 1.3)
rod((-13, 95, 3), (13, 95, 3), 1.3, silver, 0.2)
rod((0, 95, 3), (0, 107, 6), 1.37, graphite, 0.55)

rod((0, 0, 0), (0, 0, 2.6), 15, seal, 0.7, 64)
rod((0, 0, 1.6), (0, 0, 12.9), 24.65, resin, 1.3, 96)
lathe(
    [
        (23.5, 2, None),
        (25, 2.7, graphite),
        (25, 3.7, titanium),
        (24, 4, graphite),
        (24, 10.6, resin),
        (25.3, 10.85, seal),
        (25.3, 11.6, graphite),
        (24.8, 11.8, silver),
        (24.8, 12.3, seal),
        (25.6, 12.6, titanium),
        (25.6, 14.45, graphite),
        (24.75, 15.2, silver),
        (21, 15.2, titanium),
        (20.6, 15.05, graphite),
        (20.35, 14.8, silver),
        (20.1, 14.25, seal),
        (18.65, 14.21, graphite),
        (18.55, 14.1, silver),
        (18.4, 12.8, seal),
    ]
)
# Knurled start button, pusher guards and four smaller pushers.
for angle in (30, -30, 150, 180, 210):
    pusher(angle, orange if angle == 30 else titanium)
for i in range(60):
    a = pi * i / 30
    major = i % 5 == 0
    block(
        (19.35 * cos(a), 19.35 * sin(a), 14.28),
        (1.2 if major else 0.64, 0.36 if major else 0.15, 0.09),
        orange if i % 15 == 0 else white,
        angle=a,
    )
for deg in (45, 135, 225, 315, 270):
    a = deg * pi / 180
    x, y = 22.85 * cos(a), 22.85 * sin(a)
    rod((x, y, 15.18), (x, y, 15.25), 1.42, seal)
    rod((x, y, 15.24), (x, y, 15.39), 1.18, graphite, 0.06)
    rod((x, y, 15.38), (x, y, 15.41), 0.65, seal, n=6)
block((0, 22.65, 15.26), (4.7, 1.3, 0.16), orange, 0.06)
# Preserve mm precision until all bevels and intersections have been applied.
watch = join(list(scene.objects))
watch.name = "Endurance"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
watch.scale = (0.001,) * 3
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp) / "watch.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        use_selection=True,
        export_format="GLB",
        export_texcoords=False,
        export_yup=True,
    )
    packed = quantize(bytearray(path.read_bytes()))
    data = gzip.compress(packed, compresslevel=9, mtime=0)
    print("Size before compression", len(packed))
    (assets / "watch.bin").write_bytes(data)
    print("watch.bin", len(data), "bytes")
