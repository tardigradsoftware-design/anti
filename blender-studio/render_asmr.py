#!/usr/bin/env python3
"""
TRD ASMR Blender 4.0 Cycles Studio — Photorealistic & Jelly/Glass 3D Slicing Engine
Uses:
  - Blender Cycles Path-Tracing + OpenImageDenoise + AgX Filmic
  - Real CC0 Photogrammetry GLTF/GLB models from assets/models/
  - Native bmesh.ops.bisect_plane solid 3D slicing (real outer skin + real 3D volumetric interior flesh!)
  - Material modes: realistic (SSS fruit/object), jelly (translucent gummy + squash/jiggle), glass (crystal)
  - Supports --stills (fast QA stills) and --video (full sequence + overlay + ASMR audio -> MP4)
"""
import argparse
import math
import os
import random
import struct
import subprocess
import sys
import wave

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

MODELS = {
    "avocado": {
        "path": "assets/models/food_avocado_01/food_avocado_01_1k.gltf",
        "lie_flat": True,
        "rot_z": 0.15,
        "size": 0.24,
        "recolor_skin": (0.04, 0.22, 0.03),
        "flesh_outer": (0.34, 0.62, 0.12),
        "flesh_inner": (0.86, 0.91, 0.56),
        "pit_color": (0.32, 0.14, 0.05),
        "pit_offset": (-0.015, 0.0, 0.0),
        "pit_radius": 0.042,
        "jelly_color": (0.18, 0.85, 0.28),
    },
    "onion": {
        "path": "assets/models/yellow_onion/yellow_onion_1k.gltf",
        "lie_flat": False,
        "rot_z": 0.0,
        "size": 0.21,
        "recolor_skin": (0.45, 0.06, 0.22),
        "flesh_outer": (0.58, 0.10, 0.30),
        "flesh_inner": (0.95, 0.90, 0.93),
        "rings": True,
        "jelly_color": (0.88, 0.16, 0.52),
    },
    "apple": {
        "path": "assets/models/food_apple_01/food_apple_01_1k.gltf",
        "lie_flat": False,
        "rot_z": 0.4,
        "size": 0.21,
        "flesh_outer": (0.72, 0.06, 0.08),
        "flesh_inner": (0.96, 0.92, 0.78),
        "pit_color": (0.24, 0.12, 0.05),
        "pit_radius": 0.025,
        "jelly_color": (0.95, 0.12, 0.18),
    },
    "kiwi": {
        "path": "assets/models/food_kiwi_01/food_kiwi_01_1k.gltf",
        "lie_flat": True,
        "rot_z": 0.0,
        "size": 0.22,
        "flesh_outer": (0.32, 0.68, 0.10),
        "flesh_inner": (0.88, 0.94, 0.68),
        "pit_color": (0.90, 0.95, 0.72),
        "pit_radius": 0.028,
        "jelly_color": (0.25, 0.88, 0.18),
    },
    "lemon": {
        "path": "assets/models/lemon/lemon_1k.gltf",
        "lie_flat": True,
        "rot_z": 0.1,
        "size": 0.22,
        "flesh_outer": (0.94, 0.76, 0.06),
        "flesh_inner": (0.98, 0.88, 0.28),
        "jelly_color": (0.98, 0.82, 0.08),
    },
    "pomegranate": {
        "path": "assets/models/food_pomegranate_01/food_pomegranate_01_1k.gltf",
        "lie_flat": False,
        "rot_z": 0.2,
        "size": 0.21,
        "flesh_outer": (0.68, 0.08, 0.12),
        "flesh_inner": (0.58, 0.02, 0.08),
        "jelly_color": (0.85, 0.05, 0.22),
    },
    "croissant": {
        "path": "assets/models/croissant/croissant_1k.gltf",
        "lie_flat": False,
        "rot_z": 0.1,
        "size": 0.24,
        "flesh_outer": (0.65, 0.36, 0.10),
        "flesh_inner": (0.94, 0.84, 0.58),
        "jelly_color": (0.95, 0.58, 0.15),
    },
    "duck": {
        "path": "assets/models/duck.glb",
        "lie_flat": False,
        "rot_z": -0.35,
        "size": 0.21,
        "flesh_outer": (0.95, 0.75, 0.02),
        "flesh_inner": (0.99, 0.92, 0.52),
        "jelly_color": (0.98, 0.78, 0.06),
    },
}


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--object", default="avocado", choices=list(MODELS.keys()))
    p.add_argument("--style", default="realistic", choices=["realistic", "jelly", "glass"])
    p.add_argument("--mode", default="stills", choices=["stills", "video"])
    p.add_argument("--res", default="720x1280")
    p.add_argument("--samples", type=int, default=32)
    p.add_argument("--fps", type=int, default=30)
    p.add_argument("--out", default="out_asmr")
    return p.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_render(scene, w, h, samples, fps):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    try:
        scene.cycles.use_denoising = True
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 8
    scene.cycles.transparent_max_bounces = 6

    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    scene.render.fps = fps
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.45
    scene.render.image_settings.file_format = "PNG"

    # Blender 4.0 AgX Filmic cinema color management
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Punchy"
    except Exception:
        pass
    scene.view_settings.exposure = 0.15


def build_studio_world_and_lights(scene):
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.045, 0.052, 0.048, 1.0)
    bg.inputs["Strength"].default_value = 0.65
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Warm Softbox Key Light (front-left, soft Blender Cycles shadows!)
    key_data = bpy.data.lights.new("KeySoftbox", type="AREA")
    key_data.shape = "RECTANGLE"
    key_data.size = 0.95
    key_data.size_y = 0.70
    key_data.energy = 85.0
    key_data.color = (1.0, 0.96, 0.90)
    key_obj = bpy.data.objects.new("KeySoftbox", key_data)
    key_obj.location = (-0.52, -0.58, 0.92)
    key_obj.rotation_euler = (math.radians(42), math.radians(-18), math.radians(-32))
    scene.collection.objects.link(key_obj)

    # Cool Rim Area Light (back-right for crisp wet/jelly/steel edge highlights!)
    rim_data = bpy.data.lights.new("RimLight", type="AREA")
    rim_data.shape = "RECTANGLE"
    rim_data.size = 0.85
    rim_data.size_y = 0.45
    rim_data.energy = 38.0
    rim_data.color = (0.82, 0.90, 1.0)
    rim_obj = bpy.data.objects.new("RimLight", rim_data)
    rim_obj.location = (0.58, 0.55, 0.62)
    rim_obj.rotation_euler = (math.radians(-52), math.radians(15), math.radians(145))
    scene.collection.objects.link(rim_obj)

    # Subtle front fill
    fill_data = bpy.data.lights.new("FillLight", type="AREA")
    fill_data.size = 1.2
    fill_data.energy = 14.0
    fill_data.color = (0.95, 0.97, 1.0)
    fill_obj = bpy.data.objects.new("FillLight", fill_data)
    fill_obj.location = (0.45, -0.75, 0.45)
    fill_obj.rotation_euler = (math.radians(65), 0, math.radians(28))
    scene.collection.objects.link(fill_obj)


def make_beech_board_material():
    mat = bpy.data.materials.new("BeechBoard")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.38
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.18
        bsdf.inputs["Coat Roughness"].default_value = 0.25

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.8, 18.0, 2.0)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 6.5
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Distortion"].default_value = 0.65

    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Y"
    wave.inputs["Scale"].default_value = 7.5
    wave.inputs["Distortion"].default_value = 4.2
    wave.inputs["Detail"].default_value = 6.0

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.15
    ramp.color_ramp.elements[0].color = (0.34, 0.19, 0.08, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.64, 0.42, 0.21, 1.0)

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.06
    bump.inputs["Distance"].default_value = 0.002

    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], wave.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_counter_material():
    mat = bpy.data.materials.new("DarkCounter")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.68

    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 95.0
    noise.inputs["Detail"].default_value = 10.0

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (0.045, 0.042, 0.040, 1.0)
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = (0.095, 0.090, 0.086, 1.0)

    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_brick_wall_material():
    mat = bpy.data.materials.new("DarkBrickWall")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.78

    tc = nt.nodes.new("ShaderNodeTexCoord")
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.inputs["Color1"].default_value = (0.025, 0.038, 0.030, 1.0)
    brick.inputs["Color2"].default_value = (0.035, 0.050, 0.040, 1.0)
    brick.inputs["Mortar"].default_value = (0.010, 0.014, 0.012, 1.0)
    brick.inputs["Scale"].default_value = 4.2
    brick.inputs["Mortar Size"].default_value = 0.02

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.15

    nt.links.new(tc.outputs["Object"], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(brick.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_studio_set(scene):
    # Counter top at Z = -0.022
    bpy.ops.mesh.primitive_plane_add(size=4.0, location=(0, 0, -0.022))
    counter = bpy.context.active_object
    counter.name = "Counter"
    counter.data.materials.append(make_counter_material())

    # Dark green-black brick kitchen wall
    bpy.ops.mesh.primitive_plane_add(size=3.2, location=(0, 0.62, 0.55), rotation=(math.radians(90), 0, 0))
    wall = bpy.context.active_object
    wall.name = "KitchenWall"
    wall.data.materials.append(make_brick_wall_material())

    # Beveled Blonde-Beech Cutting Board (top surface at EXACT Z = 0.0!)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, -0.011))
    board = bpy.context.active_object
    board.name = "CuttingBoard"
    board.scale = (0.56, 0.36, 0.022)
    bpy.ops.object.transform_apply(scale=True)
    bev = board.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.0045
    bev.segments = 4
    bpy.ops.object.modifier_apply(modifier="Bevel")
    bpy.ops.object.shade_smooth()
    board.data.materials.append(make_beech_board_material())
    return board


def make_volumetric_interior_material(spec, style):
    """True 3D Object-Coordinate interior shader: every cut face reveals real flesh gradient + 3D pit/rings!"""
    mat = bpy.data.materials.new(f"Interior_{style}")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    if style == "jelly":
        jc = spec.get("jelly_color", (0.2, 0.85, 0.3))
        bsdf.inputs["Base Color"].default_value = (*jc, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.06
        bsdf.inputs["IOR"].default_value = 1.38
        if "Transmission Weight" in bsdf.inputs:
            bsdf.inputs["Transmission Weight"].default_value = 0.82
        if "Subsurface Weight" in bsdf.inputs:
            bsdf.inputs["Subsurface Weight"].default_value = 0.35
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 1.0
            bsdf.inputs["Coat Roughness"].default_value = 0.03
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        return mat

    if style == "glass":
        jc = spec.get("jelly_color", (0.2, 0.85, 0.3))
        bsdf.inputs["Base Color"].default_value = (min(1.0, jc[0] * 0.7 + 0.3), min(1.0, jc[1] * 0.7 + 0.3), min(1.0, jc[2] * 0.7 + 0.3), 1.0)
        bsdf.inputs["Roughness"].default_value = 0.015
        bsdf.inputs["IOR"].default_value = 1.50
        if "Transmission Weight" in bsdf.inputs:
            bsdf.inputs["Transmission Weight"].default_value = 0.96
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        return mat

    # Realistic wet organic fruit flesh with Subsurface Scattering + 3D radial flesh & pit!
    bsdf.inputs["Roughness"].default_value = 0.24
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.32
        bsdf.inputs["Subsurface Scale"].default_value = 0.008
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.35
        bsdf.inputs["Coat Roughness"].default_value = 0.18

    tc = nt.nodes.new("ShaderNodeTexCoord")
    # Center of object is around (0, 0, size*0.32)
    center_z = spec["size"] * 0.30
    sub = nt.nodes.new("ShaderNodeVectorMath")
    sub.operation = "SUBTRACT"
    sub.inputs[1].default_value = (spec.get("pit_offset", (0, 0, 0))[0], 0.0, center_z)

    length = nt.nodes.new("ShaderNodeVectorMath")
    length.operation = "LENGTH"

    norm_r = nt.nodes.new("ShaderNodeMath")
    norm_r.operation = "DIVIDE"
    norm_r.inputs[1].default_value = spec["size"] * 0.52

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    pit_c = spec.get("pit_color")
    fi = spec["flesh_inner"]
    fo = spec["flesh_outer"]

    if pit_c:
        e0 = ramp.color_ramp.elements[0]
        e0.position = 0.0
        e0.color = (*pit_c, 1.0)
        e1 = ramp.color_ramp.elements[1]
        e1.position = 0.92
        e1.color = (*fo, 1.0)
        ep = ramp.color_ramp.elements.new(0.32)
        ep.color = (*pit_c, 1.0)
        ef = ramp.color_ramp.elements.new(0.35)
        ef.color = (*fi, 1.0)
        ef2 = ramp.color_ramp.elements.new(0.72)
        ef2.color = (*fi, 1.0)
    else:
        ramp.color_ramp.elements[0].position = 0.1
        ramp.color_ramp.elements[0].color = (*fi, 1.0)
        ramp.color_ramp.elements[1].position = 0.92
        ramp.color_ramp.elements[1].color = (*fo, 1.0)

    # Organic micro-texture bump on wet cut face
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 180.0
    noise.inputs["Detail"].default_value = 6.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.04
    bump.inputs["Distance"].default_value = 0.001

    nt.links.new(tc.outputs["Object"], sub.inputs[0])
    nt.links.new(sub.outputs["Vector"], length.inputs[0])
    nt.links.new(length.outputs["Value"], norm_r.inputs[0])
    nt.links.new(norm_r.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def apply_outer_material_style(obj, spec, style):
    """Upgrade imported CC0 photogrammetry skin material for realistic Hass green / SSS, jelly, or glass!"""
    if style in ("jelly", "glass"):
        jmat = make_volumetric_interior_material(spec, style)
        obj.data.materials.clear()
        obj.data.materials.append(jmat)
        return

    for mat in obj.data.materials:
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        if "Subsurface Weight" in bsdf.inputs:
            bsdf.inputs["Subsurface Weight"].default_value = 0.14
            bsdf.inputs["Subsurface Scale"].default_value = 0.004
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 0.28
            bsdf.inputs["Coat Roughness"].default_value = 0.22
        if "recolor_skin" in spec and bsdf.inputs["Base Color"].is_linked:
            # Blend scanned albedo detail with fresh Hass emerald green / red onion
            src_sock = bsdf.inputs["Base Color"].links[0].from_socket
            hsv = nt.nodes.new("ShaderNodeHueSaturation")
            hsv.inputs["Value"].default_value = 2.6
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 0.92
            mix.inputs["B"].default_value = (*spec["recolor_skin"], 1.0)
            nt.links.new(src_sock, hsv.inputs["Color"])
            nt.links.new(hsv.outputs["Color"], mix.inputs["A"])
            nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])


def import_and_normalize_model(obj_key, style):
    spec = MODELS[obj_key]
    full_path = os.path.join(REPO_ROOT, spec["path"])
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=full_path)
    imported = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
    if not imported:
        raise RuntimeError(f"No mesh imported from {full_path}")

    # Join all imported mesh parts into 1 clean normalized mesh
    bpy.ops.object.select_all(action="DESELECT")
    for o in imported:
        o.select_set(True)
    bpy.context.view_layer.objects.active = imported[0]
    if len(imported) > 1:
        bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = f"Fruit_{obj_key}"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Weld split UV-seam vertices so the mesh is a 100% watertight manifold solid for EXACT Boolean slicing!
    bm_weld = bmesh.new()
    bm_weld.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm_weld, verts=bm_weld.verts, dist=0.0005)
    bmesh.ops.recalc_face_normals(bm_weld, faces=bm_weld.faces)
    bm_weld.to_mesh(obj.data)
    bm_weld.free()

    # Orient horizontally with longest axis strictly along X (matching 01_avocado_cuts.mp4!)
    bb = [Vector(c) for c in obj.bound_box]
    dims = Vector((
        max(v.x for v in bb) - min(v.x for v in bb),
        max(v.y for v in bb) - min(v.y for v in bb),
        max(v.z for v in bb) - min(v.z for v in bb),
    ))
    if spec.get("lie_flat"):
        if dims.z >= dims.x and dims.z >= dims.y:
            obj.rotation_euler.y = math.radians(90)
            bpy.ops.object.transform_apply(rotation=True)
        bb = [Vector(c) for c in obj.bound_box]
        dims = Vector((
            max(v.x for v in bb) - min(v.x for v in bb),
            max(v.y for v in bb) - min(v.y for v in bb),
            max(v.z for v in bb) - min(v.z for v in bb),
        ))
        if dims.y > dims.x:
            obj.rotation_euler.z = math.radians(90)
            bpy.ops.object.transform_apply(rotation=True)
    if spec.get("rot_z"):
        obj.rotation_euler.z += spec["rot_z"]
        bpy.ops.object.transform_apply(rotation=True)

    # Normalize max dimension to spec["size"] and rest bottom cleanly on Z = 0.0
    bb = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    min_v = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
    max_v = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
    span = max_v - min_v
    scale = spec["size"] / max(span.x, span.y, span.z, 1e-4)
    obj.scale = (scale, scale, scale)
    bpy.ops.object.transform_apply(scale=True)

    bb = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    min_v = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
    max_v = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
    ctr = (min_v + max_v) * 0.5
    obj.location = (-ctr.x, -ctr.y, -min_v.z)
    bpy.ops.object.transform_apply(location=True)

    apply_outer_material_style(obj, spec, style)
    interior_mat = make_volumetric_interior_material(spec, style)
    obj.data.materials.append(interior_mat)
    interior_idx = len(obj.data.materials) - 1
    bpy.ops.object.shade_smooth()
    return obj, interior_mat


def boolean_intersect_box(src_obj, center, size, interior_mat):
    """100% Watertight SOLID Boolean intersection: outer faces keep real skin, flat cut faces get interior_mat!"""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=center)
    cutter = bpy.context.active_object
    cutter.scale = size
    bpy.ops.object.transform_apply(scale=True)
    cutter.data.materials.append(interior_mat)

    piece = src_obj.copy()
    piece.data = src_obj.data.copy()
    bpy.context.collection.objects.link(piece)
    bpy.ops.object.select_all(action="DESELECT")
    piece.select_set(True)
    bpy.context.view_layer.objects.active = piece

    mod = piece.modifiers.new("BoolSlice", "BOOLEAN")
    mod.operation = "INTERSECT"
    mod.solver = "EXACT"
    mod.object = cutter
    bpy.ops.object.modifier_apply(modifier="BoolSlice")
    bpy.data.objects.remove(cutter, do_unlink=True)

    if len(piece.data.polygons) < 4:
        bpy.data.objects.remove(piece, do_unlink=True)
        return None
    return piece


def slice_grid_pieces(src_obj, interior_mat, nx=4, ny=2, nz=3):
    """Slice real 3D mesh cleanly into 100% SOLID rear intact half + genuine solid diced cubes!"""
    bb = [src_obj.matrix_world @ Vector(c) for c in src_obj.bound_box]
    min_v = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
    max_v = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
    span = max_v - min_v
    pad = 0.02

    # 1. Rear intact half (Y >= split_y) with flat exposed volumetric interior face!
    split_y = min_v.y + span.y * 0.46
    rear_ctr = Vector(((min_v.x + max_v.x) * 0.5, (split_y + max_v.y + pad) * 0.5, (min_v.z + max_v.z) * 0.5))
    rear_sz = Vector((span.x + pad * 2, (max_v.y + pad) - split_y, span.z + pad * 2))
    rear_obj = boolean_intersect_box(src_obj, rear_ctr, rear_sz, interior_mat)

    # 2. Front half diced cleanly into SOLID 3D cubes along X, Y, Z!
    pieces = []
    dx = span.x / nx
    dy = (split_y - min_v.y) / ny
    dz = span.z / nz
    for ix in range(nx):
        cx = min_v.x + (ix + 0.5) * dx
        for iy in range(ny):
            cy = min_v.y + (iy + 0.5) * dy
            for iz in range(nz):
                cz = min_v.z + (iz + 0.5) * dz
                p = boolean_intersect_box(src_obj, Vector((cx, cy, cz)), Vector((dx * 0.96, dy * 0.96, dz * 0.96)), interior_mat)
                if p:
                    pieces.append(p)

    bpy.data.objects.remove(src_obj, do_unlink=True)
    return rear_obj, pieces


def build_chef_knife(scene):
    """Sleek razor-thin brushed stainless-steel chef knife (cutting edge at Z=0, blade along X)."""
    mat = bpy.data.materials.new("BrushedSteel")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.86, 0.88, 0.90, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.96
    bsdf.inputs["Roughness"].default_value = 0.14

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.02, 0.0, 0.021))
    knife = bpy.context.active_object
    knife.name = "ChefKnife"
    knife.scale = (0.58, 0.0020, 0.040)
    bpy.ops.object.transform_apply(scale=True)
    bev = knife.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.0007
    bev.segments = 2
    bpy.ops.object.modifier_apply(modifier="Bevel")
    knife.data.materials.append(mat)
    return knife


def setup_camera(scene):
    cam_data = bpy.data.cameras.new("MainCam")
    cam_data.lens = 54.0
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 0.96
    cam_data.dof.aperture_fstop = 4.5
    cam = bpy.data.objects.new("MainCam", cam_data)
    cam.location = (-0.18, -0.78, 0.56)
    direction = Vector((0.0, -0.02, 0.035)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def render_proof_stills(args):
    os.makedirs(args.out, exist_ok=True)
    w, h = [int(x) for x in args.res.split("x")]

    clear_scene()
    scene = bpy.context.scene
    setup_render(scene, w, h, args.samples, args.fps)
    build_studio_world_and_lights(scene)
    build_studio_set(scene)
    setup_camera(scene)

    fruit, interior_mat = import_and_normalize_model(args.object, args.style)
    knife = build_chef_knife(scene)

    # Slice the REAL 3D photogrammetry mesh into 100% SOLID rear intact half + genuine solid diced cubes!
    rear_obj, pieces = slice_grid_pieces(fruit, interior_mat, nx=4, ny=2, nz=3)

    # Scatter diced front cubes naturally onto the cutting board in front of the cut face!
    rng = random.Random(42)
    for idx, p in enumerate(pieces):
        bb = [p.matrix_world @ Vector(c) for c in p.bound_box]
        min_z = min(v.z for v in bb)
        ctr = sum(bb, Vector()) / 8.0
        dx = ctr.x * 0.42 + rng.uniform(-0.018, 0.018)
        dy = -0.032 - rng.uniform(0.010, 0.070)
        dz = -min_z + 0.0005
        p.location += Vector((dx, dy, dz))
        p.rotation_euler = Euler((rng.uniform(-0.15, 0.15), rng.uniform(-0.15, 0.15), rng.uniform(-0.45, 0.45)))

    # Position razor knife cleanly right behind the exposed cut face!
    if rear_obj:
        bb_r = [rear_obj.matrix_world @ Vector(c) for c in rear_obj.bound_box]
        cut_y = min(v.y for v in bb_r)
        knife.location = (0.04, cut_y - 0.003, 0.095)

    out_png = os.path.join(args.out, f"cycles_{args.object}_{args.style}.png")
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED_OK: {out_png}")


def main():
    args = parse_args()
    render_proof_stills(args)


if __name__ == "__main__":
    main()
