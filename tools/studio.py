"""Build the Astana room's static furniture and bake diffuse light with Blender 4.5."""
import gzip
import sys
import tempfile
from math import cos, sin, pi, exp
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector, Matrix

assets = Path(__file__).resolve().parents[1] / 'docs' / 'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.max_bounces = 3
scene.cycles.use_adaptive_sampling = False
scene.cycles.seed = 573
scene.world = bpy.data.worlds.new('Winter sky')
scene.world.color = (.22, .26, .38)
# Model in room coordinates (Y up, +Z towards the viewer), in metres.
def world(p):
    x, y, z = p
    return Vector((x, -z, y))


def material(name, hexcode, roughness, metal=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    rgb = tuple((int(hexcode[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4))
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    return mat


brass = material('Brushed brass', 'd9a25c', .32, .79)
dark = material('Anodised bronze', '3b3030', .28, .67)
rubber = material('Neoprene', '161218', .84)
linen = material('Petrol linen', '304353', .97)
trim = material('Flax piping', 'd6a969', .68)
oak = material('Walnut veneer', 'ffffff', .48)
shadow = material('Oiled end grain', '45241d', .57)
wool = material('Knotted wool', 'ffffff', .94)
lamp_parts, interior = [], []


def finish(obj, mat, group, bevel=0):
    obj.data.materials.append(mat)
    if bevel:
        fillet = obj.modifiers.new('Milled edges', 'BEVEL')
        fillet.width, fillet.segments = bevel, 3
        fillet.harden_normals = True
        obj.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
        bpy.ops.object.convert(target='MESH')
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
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=(a-b).length,
                                        location=(a+b)*.5, end_fill_type='NGON')
    obj = bpy.context.object
    obj.rotation_euler = (b-a).to_track_quat('Z', 'Y').to_euler()
    for poly in obj.data.polygons:
        poly.use_smooth = abs(poly.normal.z) < .5
    return finish(obj, mat, group, bevel)


def panel(name, nu, nv, sample, mat, group=interior):
    verts = [world(sample(i/nu, j/nv)) for j in range(nv+1) for i in range(nu+1)]
    faces = [(k, k+1, k+nu+2, k+nu+1) for j in range(nv) for i in range(nu)
             for k in [j*(nu+1)+i]]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new()
    for loop in mesh.loops:
        y, x = divmod(loop.vertex_index, nu+1)
        uv.data[loop.index].uv = (x/nu, y/nv)
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return finish(obj, mat, group)


def lamp():
    origin = Vector((-1.024, .735, .209))

    def rod(a, b, radius, mat, bevel=.00045, n=32):
        shaft(origin+Vector(a), origin+Vector(b), radius, mat, bevel, n, lamp_parts)

    # Counterweight, thin brass reveals, inset top and rotary dimmer.
    for y, top, r, mat, b in [
        (0, .004, .108, rubber, .001), (.004, .009, .116, brass, .001),
        (.008, .024, .117, dark, .002), (.024, .026, .114, brass, .0005),
        (.026, .029, .111, dark, .001)]:
        rod((0,y,0), (0,top,0), r, mat, b, 80)
    for y, top, r, mat in [(.029,.031,.016,rubber),(.031,.044,.014,brass),(.044,.045,.012,dark)]:
        rod((.061,y,.053), (.061,top,.053), r, mat)
    for i in range(32):
        x, z = .061+.014*cos(i*pi/16), .053+.014*sin(i*pi/16)
        rod((x,.032,z), (x,.043,z), .00045, brass, 0, 6)
    rod((.061,.045,.053),(.061,.045,.063),.0007,trim,0,8)
    # Machine the ring as a turned profile around the existing luminous strip.
    rot = Matrix.Rotation(.666, 3, 'Z') @ Matrix.Rotation(-1.17, 3, 'X')
    center = Vector((.044,.254,0))

    def ring_point(a, radius, depth):
        return center + rot @ Vector((cos(a)*radius, sin(a)*radius, depth))

    for r1, r2, d1, d2, mat in [
        (.152,.156,.01,.008,brass),(.156,.156,.008,-.008,dark),
        (.156,.152,-.008,-.01,brass),(.152,.148,-.01,-.01,brass),
        (.148,.148,-.01,.01,brass),(.148,.152,.01,.01,brass)]:
        panel('Halo', 96, 1, lambda u,v: origin + ring_point(
            -u*2*pi, r1+v*(r2-r1), d1+v*(d2-d1)), mat, lamp_parts)
    pivot = ring_point(3.56,.163,0)
    foot = Vector((-.036,.029,.01))
    rod(foot, foot+Vector((0,.016,0)), .019, brass, .002)
    rod(foot, pivot, .0095, dark)
    rod(foot.lerp(pivot,.16), foot.lerp(pivot,.27), .0103, brass)
    axis = rot @ Vector((0,0,1))
    for length, r, mat in [(.017,.016,brass),(.019,.011,dark),(.02,.005,brass)]:
        rod(pivot-axis*length, pivot+axis*length, r, mat)


def drapes(side):
    # Gather the cloth toward the jamb at waist height, releasing the fullness
    # into wider folds below it. Sew a double welt along the leading edge.
    def cloth(u, v, offset=0):
        s = u if side > 0 else 1-u
        pinch = exp(-((v-.435)/.202)**2)
        sweep = .087*pinch - .056*v**3
        inner = (1.202 if side > 0 else 1.15) + sweep
        outer = 1.576 if side > 0 else 1.894
        phase = 2*pi*(s*(3.48 if side > 0 else 5.7)+.117*sin(6*v+s*10)+.042*sin(s*21+side*v))
        radius = .048-.018*pinch+.014*(1-v)**5
        fold = radius*(cos(phase)+.18*sin(2*phase+.72))
        x = side*(inner+(outer-inner)*s+.007*sin(phase*2+v))
        y = .02 + 2.505*v + (.012*sin(phase+.4)+.007*cos(s*13))*(1-v)**7
        z = -1.337 + fold + .012*sin(9*v+4*s) + .004*sin(42*v+32*s)*pinch + offset
        return (x, y, z)

    panel('Pinch pleats', 80, 44, cloth, linen)
    for start, width in [(.009,.009),(.027,.0035)]:
        u0 = start if side > 0 else 1-start-width
        panel('Welt', 1, 44, lambda u,v: cloth(u0+width*u,v,.0028), trim)
    # Brass hardware and a curved tieback around each gathered panel.
    for v in [.421,.427]:
        panel('Holdback', 36, 3, lambda u,t: (cloth(u,v)[0],
              2.505*v+.012*t+.048*(u-.5)**2,
              -1.29+.04*sin(pi*u)+.003*sin(pi*t)), brass)
    shaft((side*.001,2.544,-1.337),(side*1.91,2.544,-1.337),.013,brass)
    for i in range(8):
        x, y, z = cloth(i/7,1)
        shaft((x,2.51,z),(x,2.55,-1.337),.009,dark,n=12)


def drawers():
    # Suspended pedestal, tucked between the left steel leg and the seat.
    x = -.958
    block((x,.422,.355),(.378,.51,.566),shadow,.006)
    for s in [-1,1]:
        block((x+s*.181,.422,.361),(.018,.51,.59),oak,.003)
    block((x,.179,.366),(.366,.024,.575),oak,.003)
    for y, h in [(.591,.141),(.443,.144),(.279,.174)]:
        block((x,y,.645),(.337,h,.021),oak,.004)
        for i in range(-13,14):
            # Fluted fronts, a small reveal between each rounded reeding.
            panel('Reed', 7, 5, lambda u,v: (
                x+i*.0124-.00597*cos(pi*u), y+(v-.5)*(h-.006),
                .655+.0058*sin(pi*u)*(1-(v*2-1)**10)), oak)
        for d in [-.051,.051]:
            shaft((x+d,y+.009,.653),(x+d,y+.009,.677),.0054,brass,.001,16)
        shaft((x-.066,y+.009,.677),(x+.066,y+.009,.677),.005,brass,.001,24)


def carpet():
    def knot(u,v):
        edge = (2*u-1)**32 + (2*v-1)**32
        return (-1.63+1.84*u,.0057-.002*edge,-.123+1.34*(1-v))
    panel('Kilim', 46, 34, knot, wool)
    for side in (0,1):
        panel('Binding', 1, 34, lambda u,v: (-1.63+1.84*side,
              .004*(u if side else 1-u),-.123+1.34*(1-v)),shadow)


def combine(parts, name):
    bpy.ops.object.select_all(action='DESELECT')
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
            uv.data[idx].uv = veneer_uv(point,face.normal)
    mesh.color_attributes.new(name='Bounce', type='FLOAT_COLOR', domain='POINT')
    return obj


def lighting():
    # Proxy surfaces contribute contact shadows and reflected colour only.
    for p, size, mat in [
        ((-.55,.706,.378),(1.514,.058,.801),shadow),
        ((-1.88,1,-.726),(.75,2,.27),shadow),
        ((0,-.045,.2),(6.2,.09,6),shadow),
        ((-.447,1.093,.107),(.856,.49,.027),rubber),
        ((0,2.8,0),(5,.17,4),trim)]:
        block(p,size,mat,group=None)
    for x in [-1.209,.153]:
        for z in [.036,.701]:
            block((x,.34,z),(.046,.68,.055),rubber,group=None)
    for pos, target, color, power, size in [
        ((.32,1.6,-1.57), (0,.6,0), (.46,.71,1), 54, 2.1),
        ((-.93,1.08,.21), (-1,.52,.48), (1,.59,.29), 5,.29),
        ((1.86,2.48,.6), (1.38,.72,-.8), (1,.68,.41), 24,1.1),
        ((-.57,1.91,1.86), (-.8,.4,.12), (1,.76,.55), 36,1.6)]:
        bpy.ops.object.light_add(type='AREA',location=world(pos))
        light = bpy.context.object
        light.data.color, light.data.energy, light.data.size = color, power, size
        light.rotation_euler = (world(target)-world(pos)).to_track_quat('-Z','Y').to_euler()


def bake(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    scene.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT','INDIRECT'})
    for obj in objects:
        colors = obj.data.color_attributes['Bounce'].data
        pixels = np.empty(len(colors)*4,dtype=np.float32)
        colors.foreach_get('color', pixels)
        rgb = pixels.reshape(-1,4)[:,:3]
        print(obj.name, len(colors), 'irradiance quantiles', np.percentile(rgb,[5,50,95]))
        # Leave specular highlights and the actual lamp dimmer to Three.js.
        rgb[:] = np.clip(.17 + .83*(np.maximum(rgb,0)/.6)**.66,.17,1)
        if obj.name == 'Studio':
            # The drawer backs and recessed side panels sit in deep shadow.
            xyz = np.empty(len(colors)*3, dtype=np.float32)
            obj.data.vertices.foreach_get('co', xyz)
            x, y, z = xyz.reshape(-1,3).T
            cabinet = (x<-.74) & (z>.16) & (z<.68) & (y<0)
            shade = .25+.45*np.clip((-y-.2)/.48,0,1)**2
            rgb[cabinet] *= shade[cabinet,None]
        rgb[:] = np.round(rgb*127)/127
        pixels[3::4] = 1
        colors.foreach_set('color', pixels)


def save_source(path):
    # Keep construction pieces separate for editing. Only the browser export
    # is joined by material. Pack the web textures for a portable source file.
    for mat, name in [(oak, 'walnut'), (wool, 'kilim')]:
        nodes = mat.node_tree.nodes
        tex = nodes.new('ShaderNodeTexImage')
        tex.location = (-580,240)
        tex.image = bpy.data.images.load(str(assets / (name+'.webp')))
        tex.image.pack()
        shader = nodes.get('Principled BSDF')
        mat.node_tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
    for group, parts in [('Orbit lamp',lamp_parts),('Window and furniture',interior)]:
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
                        mesh.uv_layers.active.data[idx].uv = veneer_uv(obj.matrix_world @ pt,face.normal)
    lighting()
    proxies = bpy.data.collections.new('Bake proxies')
    scene.collection.children.link(proxies)
    for obj in list(scene.collection.objects):
        if obj.type == 'MESH':
            proxies.objects.link(obj)
            scene.collection.objects.unlink(obj)
    proxies.hide_viewport = True
    bpy.ops.object.select_all(action='DESELECT')
    scene.render.filepath = '//renders/'
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()),compress=True)


def veneer_uv(point,normal):
    x,y,z = point
    return ((y if abs(normal.x)>.92 and y>-.654 else x)*1.48, z*1.8)


lamp()
drapes(-1)
drapes(1)
drawers()
carpet()
if len(sys.argv)==3 and sys.argv[1]=='--blend':
    save_source(Path(sys.argv[2]))
else:
    objects = [combine(lamp_parts,'Orbit'), combine(interior,'Studio')]
    lighting()
    bake(objects)
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp)/'studio.glb'
        bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True, export_format='GLB',
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                                  export_materials='EXPORT', export_yup=True)
        data = gzip.compress(path.read_bytes(), compresslevel=9, mtime=0)
        (assets/'studio.bin').write_bytes(data)
        print('studio.bin', len(data), 'bytes')
