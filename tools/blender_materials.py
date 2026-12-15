"""Common material setup for the studio and watch meshes."""

import bpy


def material(name, hexcode, roughness, metal=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    rgb = tuple((int(hexcode[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    return mat
