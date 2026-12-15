"""Build the Astana room's static furniture and bake diffuse light with Blender 4.5."""

import gzip
import sys
import tempfile
from functools import partial
from math import cos, exp, pi, sin
from pathlib import Path

import bpy
import numpy as np
from blender_materials import material
from mathutils import Matrix, Vector

assets = Path(__file__).resolve().parents[1] / "docs" / "assets"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.cycles.max_bounces = 3
scene.cycles.use_adaptive_sampling = False
scene.cycles.seed = 573
scene.world = bpy.data.worlds.new("Winter sky")
scene.world.color = (0.22, 0.26, 0.38)


# Model in room coordinates (Y up, +Z towards the viewer), in metres.
def world(p):
    x, y, z = p
    return Vector((x, -z, y))


brass = material("Brushed brass", "d9a25c", 0.32, 0.79)
dark = material("Anodised bronze", "3b3030", 0.28, 0.67)
rubber = material("Neoprene", "161218", 0.84)
linen = material("Petrol linen", "304353", 0.97)
trim = material("Flax piping", "d6a969", 0.68)
oak = material("Walnut veneer", "ffffff", 0.48)
shadow = material("Oiled end grain", "45241d", 0.57)
wool = material("Knotted wool", "ffffff", 0.94)
lamp_parts, interior = [], []


def finish(obj, mat, group, bevel=0):
    obj.data.materials.append(mat)
    if bevel:
        fillet = obj.modifiers.new("Milled edges", "BEVEL")
        fillet.width, fillet.segments = bevel, 3
        fillet.harden_normals = True
        obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
        bpy.ops.object.convert(target="MESH")
    if group is not None:
        group.append(obj)
    return obj


def block(pos, size, mat, bevel=0, group=interior):
    bpy.ops.mesh.primitive_cube_add(size=1, location=world(pos))
    obj = bpy.context.object
    obj.dimensions = tuple(abs(x) for x in world(size))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, mat, group, bevel)


def shaft(a, b, r, mat, bevel=0, n=32, group=interior):
    a, b = world(a), world(b)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=n,
        radius=r,
        depth=(a - b).length,
        location=(a + b) * 0.5,
        end_fill_type="NGON",
    )
    obj = bpy.context.object
    obj.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    for poly in obj.data.polygons:
        poly.use_smooth = abs(poly.normal.z) < 0.5
    return finish(obj, mat, group, bevel)


def panel(name, nu, nv, sample, mat, group=interior):
    verts = [
        world(sample(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)
    ]
    faces = []
    for j in range(nv):
        for i in range(nu):
            k = j * (nu + 1) + i
            faces.append((k, k + 1, k + nu + 2, k + nu + 1))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new()
    for loop in mesh.loops:
        y, x = divmod(loop.vertex_index, nu + 1)
        uv.data[loop.index].uv = (x / nu, y / nv)
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return finish(obj, mat, group)


def lamp():
    origin = Vector((-1.024, 0.735, 0.209))

    def rod(a, b, radius, mat, bevel=0.00045, n=32):
        shaft(origin + Vector(a), origin + Vector(b), radius, mat, bevel, n, lamp_parts)

    # Counterweight, thin brass reveals, inset top and rotary dimmer.
    for y, top, r, mat, b in [
        (0, 0.004, 0.108, rubber, 0.001),
        (0.004, 0.009, 0.116, brass, 0.001),
        (0.008, 0.024, 0.117, dark, 0.002),
        (0.024, 0.026, 0.114, brass, 0.0005),
        (0.026, 0.029, 0.111, dark, 0.001),
    ]:
        rod((0, y, 0), (0, top, 0), r, mat, b, 80)
    for y, top, r, mat in [
        (0.029, 0.031, 0.016, rubber),
        (0.031, 0.044, 0.014, brass),
        (0.044, 0.045, 0.012, dark),
    ]:
        rod((0.061, y, 0.053), (0.061, top, 0.053), r, mat)
    for i in range(32):
        x, z = 0.061 + 0.014 * cos(i * pi / 16), 0.053 + 0.014 * sin(i * pi / 16)
        rod((x, 0.032, z), (x, 0.043, z), 0.00045, brass, 0, 6)
    rod((0.061, 0.045, 0.053), (0.061, 0.045, 0.063), 0.0007, trim, 0, 8)
    # Machine the ring as a turned profile around the existing luminous strip.
    rot = Matrix.Rotation(0.666, 3, "Z") @ Matrix.Rotation(-1.17, 3, "X")
    center = Vector((0.044, 0.254, 0))

    def ring_point(a, radius, depth):
        return center + rot @ Vector((cos(a) * radius, sin(a) * radius, depth))

    def ring_surface(u, v, *, r1, r2, d1, d2):
        radius = r1 + v * (r2 - r1)
        depth = d1 + v * (d2 - d1)
        return origin + ring_point(-u * 2 * pi, radius, depth)

    for r1, r2, d1, d2, mat in [
        (0.152, 0.156, 0.01, 0.008, brass),
        (0.156, 0.156, 0.008, -0.008, dark),
        (0.156, 0.152, -0.008, -0.01, brass),
        (0.152, 0.148, -0.01, -0.01, brass),
        (0.148, 0.148, -0.01, 0.01, brass),
        (0.148, 0.152, 0.01, 0.01, brass),
    ]:
        sample = partial(ring_surface, r1=r1, r2=r2, d1=d1, d2=d2)
        panel("Halo", 96, 1, sample, mat, lamp_parts)
    pivot = ring_point(3.56, 0.163, 0)
    foot = Vector((-0.036, 0.029, 0.01))
    rod(foot, foot + Vector((0, 0.016, 0)), 0.019, brass, 0.002)
    rod(foot, pivot, 0.0095, dark)
    rod(foot.lerp(pivot, 0.16), foot.lerp(pivot, 0.27), 0.0103, brass)
    axis = rot @ Vector((0, 0, 1))
    for length, r, mat in [
        (0.017, 0.016, brass),
        (0.019, 0.011, dark),
        (0.02, 0.005, brass),
    ]:
        rod(pivot - axis * length, pivot + axis * length, r, mat)


def drapes(side):
    # Gather the cloth toward the jamb at waist height, releasing the fullness
    # into wider folds below it. Sew a double welt along the leading edge.
    def cloth(u, v, offset=0):
        s = u if side > 0 else 1 - u
        pinch = exp(-(((v - 0.435) / 0.202) ** 2))
        sweep = 0.087 * pinch - 0.056 * v**3
        inner = (1.202 if side > 0 else 1.15) + sweep
        outer = 1.576 if side > 0 else 1.894
        phase = (
            2
            * pi
            * (
                s * (3.48 if side > 0 else 5.7)
                + 0.117 * sin(6 * v + s * 10)
                + 0.042 * sin(s * 21 + side * v)
            )
        )
        radius = 0.048 - 0.018 * pinch + 0.014 * (1 - v) ** 5
        fold = radius * (cos(phase) + 0.18 * sin(2 * phase + 0.72))
        x = side * (inner + (outer - inner) * s + 0.007 * sin(phase * 2 + v))
        y = (
            0.02
            + 2.505 * v
            + (0.012 * sin(phase + 0.4) + 0.007 * cos(s * 13)) * (1 - v) ** 7
        )
        z = (
            -1.337
            + fold
            + 0.012 * sin(9 * v + 4 * s)
            + 0.004 * sin(42 * v + 32 * s) * pinch
            + offset
        )
        return (x, y, z)

    def welt(u, v, *, start, width):
        return cloth(start + width * u, v, 0.0028)

    def holdback(u, t, *, height):
        return (
            cloth(u, height)[0],
            2.505 * height + 0.012 * t + 0.048 * (u - 0.5) ** 2,
            -1.29 + 0.04 * sin(pi * u) + 0.003 * sin(pi * t),
        )

    panel("Pinch pleats", 80, 44, cloth, linen)
    for start, width in [(0.009, 0.009), (0.027, 0.0035)]:
        u0 = start if side > 0 else 1 - start - width
        panel("Welt", 1, 44, partial(welt, start=u0, width=width), trim)
    # Brass hardware and a curved tieback around each gathered panel.
    for v in [0.421, 0.427]:
        panel("Holdback", 36, 3, partial(holdback, height=v), brass)
    shaft((side * 0.001, 2.544, -1.337), (side * 1.91, 2.544, -1.337), 0.013, brass)
    for i in range(8):
        x, _, z = cloth(i / 7, 1)
        shaft((x, 2.51, z), (x, 2.55, -1.337), 0.009, dark, n=12)


def drawers():
    # Suspended pedestal, tucked between the left steel leg and the seat.
    def reed(u, v, *, center, height, offset):
        return (
            x + offset - 0.00597 * cos(pi * u),
            center + (v - 0.5) * (height - 0.006),
            0.655 + 0.0058 * sin(pi * u) * (1 - (v * 2 - 1) ** 10),
        )

    x = -0.958
    block((x, 0.422, 0.355), (0.378, 0.51, 0.566), shadow, 0.006)
    for s in [-1, 1]:
        block((x + s * 0.181, 0.422, 0.361), (0.018, 0.51, 0.59), oak, 0.003)
    block((x, 0.179, 0.366), (0.366, 0.024, 0.575), oak, 0.003)
    for y, h in [(0.591, 0.141), (0.443, 0.144), (0.279, 0.174)]:
        block((x, y, 0.645), (0.337, h, 0.021), oak, 0.004)
        for i in range(-13, 14):
            # Fluted fronts, a small reveal between each rounded reeding.
            profile = partial(reed, center=y, height=h, offset=i * 0.0124)
            panel("Reed", 7, 5, profile, oak)
        for d in [-0.051, 0.051]:
            shaft(
                (x + d, y + 0.009, 0.653),
                (x + d, y + 0.009, 0.677),
                0.0054,
                brass,
                0.001,
                16,
            )
        shaft(
            (x - 0.066, y + 0.009, 0.677),
            (x + 0.066, y + 0.009, 0.677),
            0.005,
            brass,
            0.001,
            24,
        )


def carpet():
    def knot(u, v):
        edge = (2 * u - 1) ** 32 + (2 * v - 1) ** 32
        return (-1.63 + 1.84 * u, 0.0057 - 0.002 * edge, -0.123 + 1.34 * (1 - v))

    def binding(u, v, *, side):
        return (
            -1.63 + 1.84 * side,
            0.004 * (u if side else 1 - u),
            -0.123 + 1.34 * (1 - v),
        )

    panel("Kilim", 46, 34, knot, wool)
    for side in (0, 1):
        panel("Binding", 1, 34, partial(binding, side=side), shadow)


def combine(parts, name):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # Real-world texture scale across each drawer's fluted face and edges.
    mesh = obj.data
    uv = mesh.uv_layers.active
    for face in mesh.polygons:
        if mesh.materials[face.material_index] != oak:
            continue
        for idx in face.loop_indices:
            point = mesh.vertices[mesh.loops[idx].vertex_index].co
            uv.data[idx].uv = veneer_uv(point, face.normal)
    mesh.color_attributes.new(name="Bounce", type="FLOAT_COLOR", domain="POINT")
    return obj


def lighting():
    # Proxy surfaces contribute contact shadows and reflected colour only.
    for p, size, mat in [
        ((-0.55, 0.706, 0.378), (1.514, 0.058, 0.801), shadow),
        ((-1.88, 1, -0.726), (0.75, 2, 0.27), shadow),
        ((0, -0.045, 0.2), (6.2, 0.09, 6), shadow),
        ((-0.447, 1.093, 0.107), (0.856, 0.49, 0.027), rubber),
        ((0, 2.8, 0), (5, 0.17, 4), trim),
    ]:
        block(p, size, mat, group=None)
    for x in [-1.209, 0.153]:
        for z in [0.036, 0.701]:
            block((x, 0.34, z), (0.046, 0.68, 0.055), rubber, group=None)
    for pos, target, color, power, size in [
        ((0.32, 1.6, -1.57), (0, 0.6, 0), (0.46, 0.71, 1), 54, 2.1),
        ((-0.93, 1.08, 0.21), (-1, 0.52, 0.48), (1, 0.59, 0.29), 5, 0.29),
        ((1.86, 2.48, 0.6), (1.38, 0.72, -0.8), (1, 0.68, 0.41), 24, 1.1),
        ((-0.57, 1.91, 1.86), (-0.8, 0.4, 0.12), (1, 0.76, 0.55), 36, 1.6),
    ]:
        bpy.ops.object.light_add(type="AREA", location=world(pos))
        light = bpy.context.object
        light.data.color, light.data.energy, light.data.size = color, power, size
        light.rotation_euler = (
            (world(target) - world(pos)).to_track_quat("-Z", "Y").to_euler()
        )


def bake(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    scene.render.bake.target = "VERTEX_COLORS"
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
    for obj in objects:
        colors = obj.data.color_attributes["Bounce"].data
        pixels = np.empty(len(colors) * 4, dtype=np.float32)
        colors.foreach_get("color", pixels)
        rgb = pixels.reshape(-1, 4)[:, :3]
        print(
            obj.name,
            len(colors),
            "irradiance quantiles",
            np.percentile(rgb, [5, 50, 95]),
        )
        # Leave specular highlights and the actual lamp dimmer to Three.js.
        rgb[:] = np.clip(0.17 + 0.83 * (np.maximum(rgb, 0) / 0.6) ** 0.66, 0.17, 1)
        if obj.name == "Studio":
            # The drawer backs and recessed side panels sit in deep shadow.
            xyz = np.empty(len(colors) * 3, dtype=np.float32)
            obj.data.vertices.foreach_get("co", xyz)
            x, y, z = xyz.reshape(-1, 3).T
            cabinet = (x < -0.74) & (z > 0.16) & (z < 0.68) & (y < 0)
            shade = 0.25 + 0.45 * np.clip((-y - 0.2) / 0.48, 0, 1) ** 2
            rgb[cabinet] *= shade[cabinet, None]
        rgb[:] = np.round(rgb * 127) / 127
        pixels[3::4] = 1
        colors.foreach_set("color", pixels)


def save_source(path):
    # Keep construction pieces separate for editing. Only the browser export
    # is joined by material. Pack the web textures for a portable source file.
    for mat, name in [(oak, "walnut"), (wool, "kilim")]:
        nodes = mat.node_tree.nodes
        tex = nodes.new("ShaderNodeTexImage")
        tex.location = (-580, 240)
        tex.image = bpy.data.images.load(str(assets / (name + ".webp")))
        tex.image.pack()
        shader = nodes.get("Principled BSDF")
        mat.node_tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    for group, parts in [
        ("Orbit lamp", lamp_parts),
        ("Window and furniture", interior),
    ]:
        collection = bpy.data.collections.new(group)
        scene.collection.children.link(collection)
        for obj in parts:
            collection.objects.link(obj)
            scene.collection.objects.unlink(obj)
            if obj.active_material == oak:
                mesh = obj.data
                for face in mesh.polygons:
                    for idx in face.loop_indices:
                        pt = mesh.vertices[mesh.loops[idx].vertex_index].co
                        mesh.uv_layers.active.data[idx].uv = veneer_uv(
                            obj.matrix_world @ pt, face.normal
                        )
    lighting()
    proxies = bpy.data.collections.new("Bake proxies")
    scene.collection.children.link(proxies)
    for obj in list(scene.collection.objects):
        if obj.type == "MESH":
            proxies.objects.link(obj)
            scene.collection.objects.unlink(obj)
    proxies.hide_viewport = True
    bpy.ops.object.select_all(action="DESELECT")
    scene.render.filepath = "//renders/"
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)


def veneer_uv(point, normal):
    x, y, z = point
    return ((y if abs(normal.x) > 0.92 and y > -0.654 else x) * 1.48, z * 1.8)


lamp()
drapes(-1)
drapes(1)
drawers()
carpet()
if len(sys.argv) == 3 and sys.argv[1] == "--blend":
    save_source(Path(sys.argv[2]))
else:
    objects = [combine(lamp_parts, "Orbit"), combine(interior, "Studio")]
    lighting()
    bake(objects)
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "studio.glb"
        bpy.ops.export_scene.gltf(
            filepath=str(path),
            use_selection=True,
            export_format="GLB",
            export_vertex_color="ACTIVE",
            export_all_vertex_colors=False,
            export_materials="EXPORT",
            export_yup=True,
        )
        data = gzip.compress(path.read_bytes(), compresslevel=9, mtime=0)
        (assets / "studio.bin").write_bytes(data)
        print("studio.bin", len(data), "bytes")
