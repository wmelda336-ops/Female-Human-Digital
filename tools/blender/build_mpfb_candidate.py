"""Build an isolated, rigged MPFB human candidate for visual comparison with the legacy blockout."""
import bpy
import json
import math
import os
import random
random.seed(20270102)  # Reproducible body-hair placement across builds.
import struct
import sys
import zlib
import numpy as np
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "build")
MPFB_SRC = os.path.join(OUT, "mpfb2", "src")
os.makedirs(OUT, exist_ok=True)
if not os.path.isdir(os.path.join(MPFB_SRC, "mpfb")):
    raise RuntimeError("MPFB source tree was not downloaded")

# MPFB is installed and enabled as a real Blender extension by the CI bootstrap.
import importlib
mpfb = importlib.import_module("bl_ext.user_default.mpfb")
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

macro = TargetService.get_default_macro_info_dict()
macro["gender"] = 0.0
macro["age"] = 0.35
macro["muscle"] = 0.42
macro["weight"] = 0.52
macro["proportions"] = 0.50
macro["height"] = 0.50
macro["cupsize"] = 0.52
macro["firmness"] = 0.58
macro["race"] = {"asian": 0.33, "caucasian": 0.34, "african": 0.33}

body = HumanService.create_human(
    mask_helpers=True,
    detailed_helpers=True,
    extra_vertex_groups=True,
    feet_on_ground=True,
    scale=0.1,
    macro_detail_dict=macro,
)
if body is None or body.type != "MESH":
    raise RuntimeError("MPFB did not return a human base mesh")
rig = HumanService.add_builtin_rig(body, "default", import_weights=True)
if rig is None or rig.type != "ARMATURE":
    raise RuntimeError("MPFB did not create its standard armature")
# Normalize base-mesh face winding before adding shape keys and materials.
# The four-view QA showed a dark, oversized silhouette while the lower legs
# remained lit; repair inconsistent normals on the source mesh at generation.
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")
body.name = "FHD_Human_Body_Prototype"
rig.name = "FHD_Rig"

# Add FHD's module-specific morph names on the MPFB base mesh. These are
# conservative, spatially masked controls layered on top of MPFB's own targets.
coords = [v.co.copy() for v in body.data.vertices]
if not coords:
    raise RuntimeError("MPFB base mesh has no vertices")
minimum = Vector(tuple(min(p[i] for p in coords) for i in range(3)))
maximum = Vector(tuple(max(p[i] for p in coords) for i in range(3)))
height = max(maximum.z - minimum.z, 1e-5)
half_width = max(max(abs(p.x) for p in coords), 1e-5)
half_depth = max(max(abs(p.y) for p in coords), 1e-5)

def g(value, center, width):
    return math.exp(-((value - center) / width) ** 2)

def add_fhd_key(name, deform):
    if body.data.shape_keys and name in body.data.shape_keys.key_blocks:
        return
    key = body.shape_key_add(name=name, from_mix=False)
    for i, p in enumerate(coords):
        x = p.x / half_width
        y = p.y / half_depth
        z = (p.z - minimum.z) / height
        delta = deform(p, x, y, z)
        key.data[i].co = p + delta
    key.value = 0.0

def jaw(p, x, y, z):
    w = g(z, 0.925, 0.035) * g(abs(x), 0.12, 0.10)
    return Vector((p.x * 0.035 * w, 0, 0))
def cheek(p, x, y, z):
    w = g(z, 0.955, 0.025) * g(abs(x), 0.24, 0.11) * g(y, -0.35, 0.55)
    return Vector((0, -0.008 * w, 0.004 * w))
def eye_area(p, x, y, z):
    w = g(z, 0.972, 0.018) * g(abs(x), 0.20, 0.10) * g(y, -0.4, 0.5)
    return Vector((0, -0.003 * w, 0))
def lip(p, x, y, z):
    w = g(z, 0.910, 0.012) * g(x, 0, 0.15) * g(y, -0.45, 0.45)
    return Vector((0, -0.004 * w, 0))
def shoulder(p, x, y, z):
    w = g(z, 0.765, 0.07) * g(abs(x), 0.50, 0.20)
    return Vector((math.copysign(0.035 * w, p.x), 0, 0))
def torso(p, x, y, z):
    w = g(z, 0.64, 0.18) * g(abs(x), 0.30, 0.28)
    return Vector((p.x * 0.025 * w, p.y * 0.025 * w, 0))
def arm(p, x, y, z):
    w = g(abs(x), 0.72, 0.20) * g(z, 0.62, 0.22)
    return Vector((0, p.y * 0.025 * w, 0))
def leg(p, x, y, z):
    w = g(abs(x), 0.25, 0.18) * g(z, 0.28, 0.24)
    return Vector((0, p.y * 0.025 * w, 0))
def breast(p, x, y, z):
    w = g(z, 0.685, 0.055) * g(abs(x), 0.23, 0.13) * g(y, -0.55, 0.5)
    return Vector((0, -0.018 * w, 0.003 * w))
def ptosis(p, x, y, z):
    w = g(z, 0.68, 0.07) * g(abs(x), 0.22, 0.14) * g(y, -0.55, 0.5)
    return Vector((0, 0, -0.012 * w))
def abdomen_protrusion(p, x, y, z):
    w = g(z, 0.52, 0.10) * g(abs(x), 0.28, 0.22) * g(y, -0.55, 0.5)
    return Vector((0, -0.025 * w, 0))
def abdomen_laxity(p, x, y, z):
    w = g(z, 0.50, 0.12) * g(abs(x), 0.28, 0.22) * g(y, -0.55, 0.5)
    return Vector((0, -0.004 * w, -0.008 * w))
def abdomen_fold(p, x, y, z):
    w = g(z, 0.50, 0.12) * g(abs(x), 0.28, 0.22) * g(y, -0.55, 0.5)
    return Vector((0, -0.0015 * math.sin(z * 210.0) * w, 0))
def waist(p, x, y, z):
    w = g(z, 0.57, 0.07) * g(abs(x), 0.25, 0.22)
    return Vector((math.copysign(0.04 * w, p.x), 0, 0))
def hips(p, x, y, z):
    w = g(z, 0.43, 0.08) * g(abs(x), 0.55, 0.25)
    return Vector((math.copysign(0.04 * w, p.x), 0, 0))
def buttock(p, x, y, z):
    w = g(z, 0.43, 0.08) * g(abs(x), 0.42, 0.25) * g(y, 0.45, 0.5)
    return Vector((0, 0.018 * w, 0))
def wrinkle(p, x, y, z):
    w = g(z, 0.51, 0.12) * g(abs(x), 0.25, 0.22) * g(y, -0.55, 0.5)
    return Vector((0, 0.001 * math.sin(z * 180.0 + x * 20.0) * w, 0))
def laxity(p, x, y, z):
    w = g(z, 0.52, 0.17) * g(abs(x), 0.28, 0.22)
    return Vector((0, 0, -0.006 * w))
def neck_width(p, x, y, z):
    w = g(z, 0.875, 0.045) * g(abs(x), 0.13, 0.12)
    return Vector((math.copysign(0.012 * w, p.x), 0, 0))
def neck_length(p, x, y, z):
    w = g(z, 0.86, 0.06) * g(abs(x), 0.14, 0.12)
    return Vector((0, 0, (p.z - (minimum.z + height * 0.86)) * 0.025 * w))
def back_upper(p, x, y, z):
    w = g(z, 0.68, 0.12) * g(abs(x), 0.28, 0.22) * g(y, 0.45, 0.5)
    return Vector((0, 0.012 * w, 0))
def lumbar(p, x, y, z):
    w = g(z, 0.52, 0.08) * g(abs(x), 0.25, 0.22) * g(y, 0.45, 0.5)
    return Vector((0, 0.014 * w, 0))
def arm_length(p, x, y, z):
    w = g(abs(x), 0.72, 0.20) * g(z, 0.60, 0.22)
    return Vector((math.copysign(0.012 * abs(x) * w, p.x), 0, 0))
def leg_length(p, x, y, z):
    w = g(z, 0.25, 0.25) * g(abs(x), 0.25, 0.18)
    return Vector((0, 0, (p.z - (minimum.z + height * 0.25)) * 0.02 * w))
def hand_size(p, x, y, z):
    w = g(abs(x), 0.92, 0.09) * g(z, 0.32, 0.10)
    return Vector((p.x * 0.04 * w, p.y * 0.04 * w, p.z * 0.04 * w))
def foot_size(p, x, y, z):
    w = g(z, 0.035, 0.06) * g(abs(x), 0.25, 0.18)
    return Vector((p.x * 0.035 * w, p.y * 0.04 * w, 0))
def breast_areola(p, x, y, z):
    w = g(z, 0.685, 0.022) * g(abs(x), 0.23, 0.045) * g(y, -0.55, 0.38)
    return Vector((p.x * 0.035 * w, -0.002 * w, 0))
def breast_nipple_projection(p, x, y, z):
    w = g(z, 0.685, 0.012) * g(abs(x), 0.23, 0.022) * g(y, -0.58, 0.30)
    return Vector((0, -0.009 * w, 0))
def breast_nipple_size(p, x, y, z):
    w = g(z, 0.685, 0.012) * g(abs(x), 0.23, 0.025) * g(y, -0.58, 0.30)
    return Vector((p.x * 0.02 * w, -0.002 * w, 0.002 * w))
def intimate_pubic_mound(p, x, y, z):
    w = g(z, 0.405, 0.035) * g(x, 0, 0.13) * g(y, -0.55, 0.35)
    return Vector((0, -0.009 * w, 0))
def intimate_labia(p, x, y, z):
    w = g(z, 0.385, 0.028) * g(abs(x), 0.045, 0.035) * g(y, -0.55, 0.35)
    return Vector((math.copysign(0.004 * w, p.x), -0.006 * w, 0))
def intimate_clitoral(p, x, y, z):
    w = g(z, 0.418, 0.012) * g(x, 0, 0.035) * g(y, -0.58, 0.28)
    return Vector((0, -0.004 * w, 0))
def intimate_perineal(p, x, y, z):
    w = g(z, 0.345, 0.018) * g(x, 0, 0.055) * g(y, -0.38, 0.35)
    return Vector((0, -0.003 * w, 0))
def intimate_anal(p, x, y, z):
    w = g(z, 0.345, 0.018) * g(x, 0, 0.045) * g(y, 0.58, 0.28)
    return Vector((0, 0.003 * w, 0))

KEYS = [
    ("Face_JawWidth", jaw), ("Face_CheekVolume", cheek),
    ("Face_EyeArea", eye_area), ("Face_LipVolume", lip),
    ("Body_ShoulderWidth", shoulder), ("Body_TorsoVolume", torso),
    ("Body_ArmVolume", arm), ("Body_LegVolume", leg),
    ("Breast_Volume", breast), ("Breast_Ptosis", ptosis),
    ("Breast_AreolaSize", breast_areola),
    ("Breast_NippleProjection", breast_nipple_projection),
    ("Breast_NippleSize", breast_nipple_size),
    ("Abdomen_Protrusion", abdomen_protrusion), ("Abdomen_Laxity", abdomen_laxity),
    ("Abdomen_FoldDepth", abdomen_fold), ("Waist_Width", waist),
    ("Hip_Width", hips), ("Buttock_Projection", buttock),
    ("Skin_FineWrinkle", wrinkle), ("Skin_Laxity", laxity),
    ("Neck_Width", neck_width), ("Neck_Length", neck_length),
    ("Back_UpperVolume", back_upper), ("Back_LumbarCurve", lumbar),
    ("Limb_ArmLength", arm_length), ("Limb_LegLength", leg_length),
    ("Hand_Size", hand_size), ("Foot_Size", foot_size),
    ("Intimate_PubicMound", intimate_pubic_mound),
    ("Intimate_LabiaVolume", intimate_labia),
    ("Intimate_ClitoralContour", intimate_clitoral),
    ("Intimate_PerinealContour", intimate_perineal),
    ("Intimate_AnalContour", intimate_anal),
    ("Hair_Length", lambda p, x, y, z: Vector((0, 0, 0.0015 * g(z, 0.985, 0.025)))),
    ("Hair_Volume", lambda p, x, y, z: Vector((p.x * 0.002 * g(z, 0.985, 0.025), 0, 0))),
]
for name, fn in KEYS:
    add_fhd_key(name, fn)

# Bake deterministic procedural skin detail into UV image maps. The glTF
# exporter can carry these PBR images into the browser; raw Blender noise nodes
# alone would be lost during GLB export.
skin_material_mode = "baked_procedural_PBR_textures"
texture_size = 1024
rng = np.random.default_rng(20270101)
axis = np.linspace(0.0, 1.0, texture_size, endpoint=False, dtype=np.float32)
u, v = np.meshgrid(axis, axis)
grain = rng.normal(0.0, 1.0, (texture_size, texture_size)).astype(np.float32)
freq_y = np.fft.fftfreq(texture_size).astype(np.float32)[:, None]
freq_x = np.fft.rfftfreq(texture_size).astype(np.float32)[None, :]

def seamless_skin_noise(cutoff):
    raw = rng.normal(0.0, 1.0, (texture_size, texture_size)).astype(np.float32)
    spectrum = np.fft.rfft2(raw)
    radius = np.sqrt(freq_x * freq_x + freq_y * freq_y)
    filtered = spectrum * np.exp(-((radius * cutoff) ** 2))
    smooth = np.fft.irfft2(filtered, s=(texture_size, texture_size)).real.astype(np.float32)
    return (smooth - smooth.mean()) / (smooth.std() + 1e-6)

coarse = seamless_skin_noise(18.0)
mid = seamless_skin_noise(85.0)
tone = 0.5 + 0.025 * coarse + 0.009 * mid + 0.003 * grain
red = np.clip(0.48 + (tone - 0.5) * 0.22 + mid * 0.002, 0.0, 1.0)
green = np.clip(0.30 + (tone - 0.5) * 0.15 + mid * 0.0015, 0.0, 1.0)
blue = np.clip(0.24 + (tone - 0.5) * 0.12 + mid * 0.001, 0.0, 1.0)
alpha = np.ones_like(red, dtype=np.float32)
base_rgba = np.stack((red, green, blue, alpha), axis=-1).astype(np.float32)

height_field = (0.0016 * mid + 0.00035 * grain).astype(np.float32)
grad_y, grad_x = np.gradient(height_field)
nx = -grad_x * texture_size * 0.10
ny = -grad_y * texture_size * 0.10
nz = np.ones_like(nx, dtype=np.float32)
normal_len = np.sqrt(nx * nx + ny * ny + nz * nz)
normal_rgba = np.stack((
    nx / normal_len * 0.5 + 0.5,
    ny / normal_len * 0.5 + 0.5,
    nz / normal_len * 0.5 + 0.5,
    alpha
), axis=-1).astype(np.float32)

roughness = np.clip(0.60 + 0.035 * mid + grain * 0.012, 0.42, 0.82)
rough_rgba = np.stack((roughness, roughness, roughness, alpha), axis=-1).astype(np.float32)

def write_png_rgb(path, rgb):
    height, width, _ = rgb.shape
    raw = b"".join(b"\x00" + rgb[row].tobytes() for row in range(height))
    def png_chunk(chunk_type, payload):
        return (
            struct.pack(">I", len(payload))
            + chunk_type
            + payload
            + struct.pack(">I", zlib.crc32(chunk_type + payload) & 0xFFFFFFFF)
        )
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png_data = (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", header)
        + png_chunk(b"IDAT", zlib.compress(raw, 6))
        + png_chunk(b"IEND", b"")
    )
    with open(path, "wb") as png_file:
        png_file.write(png_data)

def create_packed_texture(name, rgba, color_space):
    path = os.path.join(OUT, name + ".png")
    rgb = np.clip(rgba[:, :, :3] * 255.0, 0, 255).astype(np.uint8)
    write_png_rgb(path, rgb)
    image = bpy.data.images.load(path, check_existing=False)
    image.name = name
    image.colorspace_settings.name = color_space
    image.pack()
    return image

base_image = create_packed_texture("FHD_Skin_BaseColor_1K", base_rgba, "sRGB")
normal_image = create_packed_texture("FHD_Skin_Normal_1K", normal_rgba, "Non-Color")
roughness_image = create_packed_texture("FHD_Skin_Roughness_1K", rough_rgba, "Non-Color")

skin = bpy.data.materials.new("FHD_Skin_Surface_MPFB_Candidate")
skin.use_nodes = True
skin.diffuse_color = (0.48, 0.30, 0.24, 1.0)
nodes = skin.node_tree.nodes
links = skin.node_tree.links
nodes.clear()
out = nodes.new("ShaderNodeOutputMaterial")
bsdf = nodes.new("ShaderNodeBsdfPrincipled")
bsdf.inputs["Roughness"].default_value = 0.48
bsdf.inputs["Subsurface Weight"].default_value = 0.12
bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.48, 0.30)
bsdf.inputs["Specular IOR Level"].default_value = 0.28
links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

base_tex = nodes.new("ShaderNodeTexImage")
base_tex.name = "FHD_Skin_BaseColor_Texture"
base_tex.image = base_image
links.new(base_tex.outputs["Color"], bsdf.inputs["Base Color"])

rough_tex = nodes.new("ShaderNodeTexImage")
rough_tex.name = "FHD_Skin_Roughness_Texture"
rough_tex.image = roughness_image
links.new(rough_tex.outputs["Color"], bsdf.inputs["Roughness"])

normal_tex = nodes.new("ShaderNodeTexImage")
normal_tex.name = "FHD_Skin_Normal_Texture"
normal_tex.image = normal_image
normal_map = nodes.new("ShaderNodeNormalMap")
normal_map.inputs["Strength"].default_value = 0.38
links.new(normal_tex.outputs["Color"], normal_map.inputs["Color"])
links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])

body.data.materials.clear()
body.data.materials.append(skin)
for poly in body.data.polygons:
    poly.material_index = 0
    poly.use_smooth = True

# Add scalp and eye details in world space. MPFB may keep a non-identity
# object transform after applying its requested human scale, so raw mesh
# coordinates can detach accessories from the rendered body.
bpy.context.view_layer.update()
body_world = body.matrix_world.copy()
body_world_3x3 = body_world.to_3x3()
# Read the evaluated mesh after the armature modifier. Rest-mesh coordinates
# alone can differ from the visible head when MPFB's rig/object transforms are
# non-identity; accessories must be placed against the rendered surface.
depsgraph_for_head = bpy.context.evaluated_depsgraph_get()
evaluated_body = body.evaluated_get(depsgraph_for_head)
evaluated_mesh = evaluated_body.to_mesh()
evaluated_world = evaluated_body.matrix_world.copy()
world_coords = [evaluated_world @ vertex.co for vertex in evaluated_mesh.vertices]
evaluated_body.to_mesh_clear()
if not world_coords:
    raise RuntimeError("Evaluated MPFB body mesh has no world-space vertices")
world_minimum = Vector(tuple(min(p[i] for p in world_coords) for i in range(3)))
world_maximum = Vector(tuple(max(p[i] for p in world_coords) for i in range(3)))
world_height = max(world_maximum.z - world_minimum.z, 1e-5)

# The body remains one continuous MPFB base mesh; these are separate surface
# details placed against its evaluated world-space bounds.
head_points = [p for p in world_coords if p.z > world_maximum.z - world_height * 0.19]
head_min_z = min(p.z for p in head_points)
head_max_z = world_maximum.z
head_center = Vector((
    sum(p.x for p in head_points) / len(head_points),
    sum(p.y for p in head_points) / len(head_points),
    (head_min_z + head_max_z) * 0.5
))
head_rx = max(max(abs(p.x - head_center.x) for p in head_points), 0.04)
head_ry = max(max(abs(p.y - head_center.y) for p in head_points), 0.04)
head_rz = max((head_max_z - head_min_z) * 0.5, 0.05)

hair_mat = bpy.data.materials.new("FHD_Hair_DarkBrown")
hair_mat.diffuse_color = (0.035, 0.018, 0.012, 1.0)
hair_mat.use_nodes = True
hair_bsdf = hair_mat.node_tree.nodes.get("Principled BSDF")
hair_bsdf.inputs["Base Color"].default_value = (0.025, 0.012, 0.008, 1.0)
hair_bsdf.inputs["Roughness"].default_value = 0.58

# Scalp hair is intentionally omitted from this candidate until a topology-fitted
# groom is implemented. This prevents detached curves from forming a dark cap.
hair_obj = None

# Fit each eye to the local evaluated face surface. A single front-most
# point across both eyes accidentally picked the nose tip and pushed both
# eyeballs out of the face in the previous render.
eye_z = head_max_z - head_rz * 0.82
eye_offset = head_rx * 0.25
eye_surface_y = {}
for side, suffix in [(-1, "L"), (1, "R")]:
    center_x = head_center.x + side * eye_offset
    local_eye_band = [
        p for p in head_points
        if abs(p.x - center_x) < head_rx * 0.16
        and abs(p.z - eye_z) < head_rz * 0.10
    ]
    eye_surface_y[suffix] = min(
        (p.y for p in local_eye_band),
        default=head_center.y - head_ry * 0.82
    )

# Add fitted eye geometry; the prior export contained zero eye objects.
eye_objects = []
eye_white = bpy.data.materials.new("FHD_Eye_Sclera")
eye_white.use_nodes = True
eye_white.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.68, 0.57, 0.47, 1.0)
eye_white.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.28
iris_mat = bpy.data.materials.new("FHD_Eye_Iris")
iris_mat.use_nodes = True
iris_mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.12, 0.075, 0.045, 1.0)
pupil_mat = bpy.data.materials.new("FHD_Eye_Pupil")
pupil_mat.use_nodes = True
pupil_mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.008, 0.006, 0.005, 1.0)
for side, suffix in [(-1, "L"), (1, "R")]:
    center_x = head_center.x + side * eye_offset
    band = [p for p in head_points
            if abs(p.x - center_x) < head_rx * 0.16
            and abs(p.z - eye_z) < head_rz * 0.10]
    if not band:
        raise RuntimeError("Unable to locate evaluated eye socket " + suffix)
    surface_y = min(p.y for p in band)
    rx, ry, rz = head_rx * 0.055, head_ry * 0.050, head_rz * 0.038
    center = Vector((center_x, surface_y + ry * 0.28, eye_z))
    for name, loc, scale, material, segments in [
        ("Sclera", center, (rx, ry, rz), eye_white, 24),
        ("Iris", Vector((center_x, center.y - ry * 0.88, eye_z)),
         (rx * 0.52, ry * 0.18, rz * 0.62), iris_mat, 20),
        ("Pupil", Vector((center_x, center.y - ry * 1.02, eye_z)),
         (rx * 0.23, ry * 0.12, rz * 0.30), pupil_mat, 16),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=12, radius=1, location=loc)
        eye = bpy.context.object
        eye.name = "FHD_Eye_" + name + "_" + suffix
        eye.scale = scale
        eye.data.materials.append(material)
        for poly in eye.data.polygons:
            poly.use_smooth = True
        eye_objects.append(eye)

# Bind surviving head accessories to the MPFB head bone while preserving
# their evaluated world transforms. The experimental scalp cap is removed
# above until a topology-fitted version is available.
head_bone_name = next((name for name in ("head", "Head", "head_fk") if name in rig.data.bones), None)
if head_bone_name is None:
    raise RuntimeError("MPFB rig is missing a supported head bone")
def attach_to_bone(obj, bone_name):
    world_matrix = obj.matrix_world.copy()
    obj.parent = rig
    obj.parent_type = "BONE"
    obj.parent_bone = bone_name
    obj.matrix_world = world_matrix

for accessory in eye_objects:
    if accessory.name in bpy.data.objects:
        attach_to_bone(accessory, head_bone_name)

# Keep the eye region clean: no detached brow or lash meshes are exported.
face_hair_objects = []

# Hair strands and eye details use the same head bone and travel with the character rig.
# Structural checks for the candidate before export.
bone_names = [b.name for b in rig.data.bones]
# Build editable body-hair variants for the 14th anatomy module. The viewer
# selects exactly one density/thickness/length variant for each hair type.
body.data.update()
body_hair_objects = []
body_hair_vertex_count = 0
vellus_region = []
pubic_region = []
axilla_region = []
body_z_min = min(vertex.co.z for vertex in body.data.vertices)
body_z_max = max(vertex.co.z for vertex in body.data.vertices)
body_height = max(body_z_max - body_z_min, 1e-6)
for vertex_index, vertex in enumerate(body.data.vertices):
    point = vertex.co
    z_ratio = (point.z - body_z_min) / body_height
    if 0.10 < z_ratio < 0.86 and abs(point.x) < 0.48:
        vellus_region.append(vertex_index)
    if 0.32 < z_ratio < 0.46 and abs(point.x) < 0.18 and point.y < 0:
        pubic_region.append(vertex_index)
    if 0.66 < z_ratio < 0.80 and 0.20 < abs(point.x) < 0.42:
        axilla_region.append(vertex_index)
terminal_region = pubic_region + axilla_region
if len(vellus_region) < 50:
    vellus_region = list(range(len(body.data.vertices)))
if len(terminal_region) < 30:
    terminal_region = [
        i for i, vertex in enumerate(body.data.vertices)
        if 0.30 < (vertex.co.z - body_z_min) / body_height < 0.46 and abs(vertex.co.x) < 0.25
    ]
if len(terminal_region) < 30:
    terminal_region = vellus_region

for hair_kind, region, density_counts, thickness_values, length_values in [
    ("Vellus", vellus_region, {"low": 12, "medium": 24, "high": 40},
     {"fine": 0.00006, "thick": 0.00012}, {"short": 0.0020, "long": 0.0040}),
    ("Terminal", terminal_region, {"low": 8, "medium": 16, "high": 28},
     {"fine": 0.00015, "thick": 0.00028}, {"short": 0.006, "long": 0.012}),
]:
    for density_name, strand_count in density_counts.items():
        for thickness_name, thickness_value in thickness_values.items():
            for length_name, length_value in length_values.items():
                object_name = f"FHD_BodyHair_{hair_kind}_{density_name}_{thickness_name}_{length_name}"
                curve_data = bpy.data.curves.new(object_name + "_Curve", type="CURVE")
                curve_data.dimensions = "3D"
                curve_data.resolution_u = 2
                curve_data.bevel_depth = thickness_value
                curve_data.bevel_resolution = 1
                for strand_index in range(strand_count):
                    vertex = body.data.vertices[random.choice(region)]
                    root = body_world @ vertex.co
                    normal = body_world_3x3 @ vertex.normal
                    if normal.length < 1e-6:
                        normal = Vector((0.0, 0.0, 1.0))
                    else:
                        normal.normalize()
                    direction = (normal + Vector((0.0, 0.0, -0.18))).normalized()
                    lateral = random.uniform(-0.0012, 0.0012)
                    points = [
                        root + normal * 0.0005,
                        root + direction * (length_value * 0.52) + Vector((lateral, 0.0, 0.0)),
                        root + direction * length_value + Vector((lateral * 1.4, 0.0, 0.0)),
                    ]
                    spline = curve_data.splines.new("BEZIER")
                    spline.bezier_points.add(2)
                    for point_index, point in enumerate(points):
                        bezier_point = spline.bezier_points[point_index]
                        bezier_point.co = point
                        bezier_point.handle_left_type = "AUTO"
                        bezier_point.handle_right_type = "AUTO"
                curve_obj = bpy.data.objects.new(object_name, curve_data)
                bpy.context.collection.objects.link(curve_obj)
                curve_obj.data.materials.append(hair_mat)
                bpy.ops.object.select_all(action="DESELECT")
                curve_obj.select_set(True)
                bpy.context.view_layer.objects.active = curve_obj
                bpy.ops.object.convert(target="MESH")
                curve_obj = bpy.context.object
                curve_obj.name = object_name
                for polygon in curve_obj.data.polygons:
                    polygon.use_smooth = True
                body_hair_objects.append(curve_obj)
                body_hair_vertex_count += len(curve_obj.data.vertices)

if len(body_hair_objects) != 24:
    raise RuntimeError("Body hair module requires 24 editable geometry variants")

report = {
    "generator": "MPFB2",
    "skinMaterial": skin_material_mode,
    "skinTextureImages": [base_image.name, normal_image.name, roughness_image.name],
    "hairVertexCount": len(hair_obj.data.vertices) if hair_obj else 0,
    "eyeObjectCount": len(eye_objects),
    "faceHairObjectCount": len(face_hair_objects),
    "bodyHairVariantCount": len(body_hair_objects),
    "bodyHairVertexCount": body_hair_vertex_count,
    "hairMorphTargets": [],
    "assetLicense": "CC0 core human assets; MPFB source code GPLv3+",
    "bodyObject": body.name,
    "vertexCount": len(body.data.vertices),
    "faceCount": len(body.data.polygons),
    "shapeKeyCount": len(body.data.shape_keys.key_blocks) if body.data.shape_keys else 0,
    "fhdShapeKeys": [name for name, _ in KEYS if body.data.shape_keys and name in body.data.shape_keys.key_blocks],
    "uvLayers": [uv.name for uv in body.data.uv_layers],
    "armature": rig.name,
    "boneCount": len(bone_names),
    "boneNames": bone_names,
    "dimensions": list(maximum - minimum),
}
expected_targets = {
    "Face_JawWidth", "Face_CheekVolume", "Face_EyeArea", "Face_LipVolume",
    "Body_ShoulderWidth", "Body_TorsoVolume", "Body_ArmVolume", "Body_LegVolume",
    "Breast_Volume", "Breast_Ptosis", "Breast_AreolaSize", "Breast_NippleProjection", "Breast_NippleSize",
    "Abdomen_Protrusion", "Abdomen_Laxity", "Abdomen_FoldDepth", "Waist_Width", "Hip_Width",
    "Buttock_Projection", "Skin_FineWrinkle", "Skin_Laxity", "Neck_Width", "Neck_Length",
    "Back_UpperVolume", "Back_LumbarCurve", "Limb_ArmLength", "Limb_LegLength", "Hand_Size", "Foot_Size",
    "Intimate_PubicMound", "Intimate_LabiaVolume", "Intimate_ClitoralContour",
    "Intimate_PerinealContour", "Intimate_AnalContour", "Hair_Length", "Hair_Volume"
}
available_targets = set(report["fhdShapeKeys"]) | set(report["hairMorphTargets"])
missing_targets = sorted(expected_targets - available_targets)
if missing_targets or len(bone_names) < 150 or report["eyeObjectCount"] != 6:
    raise RuntimeError("MPFB candidate failed geometry, eye, rig or morph checks: " + ", ".join(missing_targets))
report["sceneObjectInventory"] = [
    {
        "name": obj.name,
        "type": obj.type,
        "dimensions": [round(float(v), 6) for v in obj.dimensions],
        "location": [round(float(v), 6) for v in obj.location],
        "hideRender": bool(obj.hide_render),
        "vertexCount": len(obj.data.vertices) if obj.type == "MESH" else None,
    }
    for obj in bpy.context.scene.objects
]
with open(os.path.join(OUT, "fhd_mpfb_candidate_report.json"), "w") as handle:
    json.dump(report, handle, indent=2)

# Export the usable character before rendering QA previews, so a renderer issue
# cannot discard the verified rigged mesh and its morph targets.
bpy.ops.object.select_all(action="DESELECT")
export_objects = [body, rig] + ([hair_obj] if hair_obj else []) + eye_objects + face_hair_objects + body_hair_objects
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = body
glb_path = os.path.join(OUT, "fhd_mpfb_candidate.glb")
bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", export_skins=True, export_morph=True, use_selection=True)

# Inspect the actual exported GLB, not just the Blender source scene.
with open(glb_path, "rb") as glb_file:
    glb_data = glb_file.read()
magic, glb_version, glb_length = struct.unpack_from("<4sII", glb_data, 0)
if magic != b"glTF" or glb_version != 2 or glb_length != len(glb_data):
    raise RuntimeError("Invalid GLB header or length")
offset = 12
gltf_json = None
while offset < len(glb_data):
    chunk_length, chunk_type = struct.unpack_from("<II", glb_data, offset)
    offset += 8
    chunk_data = glb_data[offset:offset + chunk_length]
    if chunk_type == 0x4E4F534A:
        gltf_json = json.loads(chunk_data.decode("utf-8"))
        break
    offset += chunk_length
if gltf_json is None:
    raise RuntimeError("GLB JSON chunk missing")
image_count = len(gltf_json.get("images", []))
texture_count = len(gltf_json.get("textures", []))
joint_count = max((len(skin_data.get("joints", [])) for skin_data in gltf_json.get("skins", [])), default=0)
morph_counts = [
    len(primitive.get("targets", []))
    for mesh_data in gltf_json.get("meshes", [])
    for primitive in mesh_data.get("primitives", [])
]
max_morph_count = max(morph_counts, default=0)
body_hair_mesh_count = sum(
    1 for mesh_data in gltf_json.get("meshes", [])
    if "bodyhair" in mesh_data.get("name", "").lower()
)
skin_materials = [
    material for material in gltf_json.get("materials", [])
    if "skin" in material.get("name", "").lower()
]
if image_count < 3 or texture_count < 3 or joint_count < 150 or max_morph_count < 50 or body_hair_mesh_count < 24:
    raise RuntimeError(
        f"GLB audit failed: images={image_count}, textures={texture_count}, "
        f"joints={joint_count}, maxMorphTargets={max_morph_count}"
    )
if not any(
    material.get("pbrMetallicRoughness", {}).get("baseColorTexture")
    and material.get("normalTexture")
    for material in skin_materials
):
    raise RuntimeError("Exported skin material is missing base-color or normal texture maps")
report["glbAudit"] = {
    "bytes": len(glb_data),
    "images": image_count,
    "textures": texture_count,
    "joints": joint_count,
    "maxMorphTargetsOnMesh": max_morph_count,
    "bodyHairMeshes": body_hair_mesh_count,
    "scalpHairVertices": report["hairVertexCount"],
    "scalpHairStatus": "disabled_until_topology_fitted_groom"
}
with open(os.path.join(OUT, "fhd_mpfb_candidate_report.json"), "w") as handle:
    json.dump(report, handle, indent=2)

# Render only the default body-hair variant for each type; all 24 remain in the GLB.
for obj in body_hair_objects:
    # Diagnostic isolation: hide all body-hair variants in QA renders.
    # Keep the variants in the GLB while isolating the remaining silhouette artifact.
    obj.hide_render = True

# Studio preview, fitted to the complete rigged body.
corners = []
depsgraph = bpy.context.evaluated_depsgraph_get()
for obj in (body,):
    evaluated = obj.evaluated_get(depsgraph)
    corners.extend(evaluated.matrix_world @ Vector(corner) for corner in evaluated.bound_box)
minimum = Vector(tuple(min(p[i] for p in corners) for i in range(3)))
maximum = Vector(tuple(max(p[i] for p in corners) for i in range(3)))
center = (minimum + maximum) * 0.5
dims = maximum - minimum
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT"
if hasattr(scene, "eevee") and hasattr(scene.eevee, "taa_render_samples"):
    scene.eevee.taa_render_samples = 48
scene.render.resolution_x = 720
scene.render.resolution_y = 1040
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "Medium High Contrast"
scene.view_settings.exposure = -0.5
world = bpy.data.worlds.new("FHD_MPFB_World") if not bpy.data.worlds else bpy.data.worlds[0]
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.12, 0.12, 0.12, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.5
def area(name, loc, energy, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    light = bpy.data.objects.new(name, data)
    scene.collection.objects.link(light)
    light.location = loc
    light.rotation_euler = (center - light.location).to_track_quat("-Z", "Y").to_euler()
area("FHD_MPFB_Key", center + Vector((-3, -4, 2)), 450, 4)
area("FHD_MPFB_Fill", center + Vector((3, -3, 0.5)), 220, 3)
area("FHD_MPFB_Rim", center + Vector((0, 2, 2)), 320, 3)
camera_data = bpy.data.cameras.new("FHD_MPFB_Camera")
camera = bpy.data.objects.new("FHD_MPFB_Camera", camera_data)
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"
camera.data.ortho_scale = max(dims.z * 1.12, dims.x * 2.0)
# Geometry-isolation pass: render the same body with a neutral clay material.
# If the silhouette remains, the fault is in geometry/transforms rather than PBR.
clay = bpy.data.materials.new("FHD_QA_Neutral_Clay")
clay.diffuse_color = (0.62, 0.48, 0.38, 1.0)
clay.use_nodes = True
clay_bsdf = clay.node_tree.nodes.get("Principled BSDF")
clay_bsdf.inputs["Base Color"].default_value = (0.62, 0.48, 0.38, 1.0)
clay_bsdf.inputs["Roughness"].default_value = 0.82
scene.view_settings.look = "Medium High Contrast"
scene.view_layers[0].material_override = clay

# Strict body-only diagnostic: hide every other mesh (including eye accessories),
# assign an emission-only material directly to the body, and render four views.
# This removes lighting, normals, accessory occlusion, and material-slot ambiguity.
body_only_visibility = {obj.name: obj.hide_render for obj in scene.objects}
body_original_materials = list(body.data.materials)
for obj in scene.objects:
    if obj.type == "MESH" and obj != body:
        obj.hide_render = True
body_emission = bpy.data.materials.new("FHD_QA_BodyOnly_Emission")
body_emission.use_nodes = True
body_emission.node_tree.nodes.clear()
emission = body_emission.node_tree.nodes.new("ShaderNodeEmission")
emission.inputs["Color"].default_value = (0.65, 0.42, 0.28, 1.0)
emission.inputs["Strength"].default_value = 0.8
output = body_emission.node_tree.nodes.new("ShaderNodeOutputMaterial")
body_emission.node_tree.links.new(emission.outputs["Emission"], output.inputs["Surface"])
body.data.materials.clear()
body.data.materials.append(body_emission)
scene.view_layers[0].material_override = None
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "Medium High Contrast"
scene.view_settings.exposure = 0.0
for view, direction in (
    ("front", Vector((0, -6, 0))),
    ("side", Vector((6, 0, 0))),
    ("back", Vector((0, 6, 0))),
    ("threequarter", Vector((4.5, -4.5, 0.35))),
):
    camera.location = center + direction
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, "fhd_mpfb_bodyonly_" + view + ".png")
    bpy.ops.render.render(write_still=True)
body.data.materials.clear()
body_clay_direct = bpy.data.materials.new("FHD_QA_BodyOnly_Principled")
body_clay_direct.use_nodes = True
body_clay_bsdf = body_clay_direct.node_tree.nodes.get("Principled BSDF")
body_clay_bsdf.inputs["Base Color"].default_value = (0.62, 0.42, 0.28, 1.0)
body_clay_bsdf.inputs["Roughness"].default_value = 0.82
body.data.materials.append(body_clay_direct)
for view, direction in (
    ("front", Vector((0, -6, 0))),
    ("side", Vector((6, 0, 0))),
    ("back", Vector((0, 6, 0))),
    ("threequarter", Vector((4.5, -4.5, 0.35))),
):
    camera.location = center + direction
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, "fhd_mpfb_bodyclay_" + view + ".png")
    bpy.ops.render.render(write_still=True)

# Isolate the production skin shader without its tangent-space normal map.
# If this pass is clear, the generated normal texture or its UV interpretation
# is the source of the black dome; base color and roughness remain unchanged.
body.data.materials.clear()
for material in body_original_materials:
    body.data.materials.append(material)
normal_links = [
    link for link in skin.node_tree.links
    if link.to_node == bsdf and link.to_socket == bsdf.inputs["Normal"]
]
for link in normal_links:
    skin.node_tree.links.remove(link)
for view, direction in (
    ("front", Vector((0, -6, 0))),
    ("side", Vector((6, 0, 0))),
    ("back", Vector((0, 6, 0))),
    ("threequarter", Vector((4.5, -4.5, 0.35))),
):
    camera.location = center + direction
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, "fhd_mpfb_skin_no_normal_" + view + ".png")
    bpy.ops.render.render(write_still=True)
for link in normal_links:
    skin.node_tree.links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])
for obj in scene.objects:
    if obj.name in body_only_visibility:
        obj.hide_render = body_only_visibility[obj.name]

for view, direction in (
    ("front", Vector((0, -6, 0))),
    ("side", Vector((6, 0, 0))),
    ("back", Vector((0, 6, 0))),
    ("threequarter", Vector((4.5, -4.5, 0.35))),
):
    camera.location = center + direction
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, "fhd_mpfb_clay_" + view + ".png")
    bpy.ops.render.render(write_still=True)

# Restore the production skin material for the normal four-view audit.
scene.view_layers[0].material_override = None
for view, direction in (
    ("front", Vector((0, -6, 0))),
    ("side", Vector((6, 0, 0))),
    ("back", Vector((0, 6, 0))),
    ("threequarter", Vector((4.5, -4.5, 0.35))),
):
    camera.location = center + direction
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, "fhd_mpfb_candidate_" + view + ".png")
    bpy.ops.render.render(write_still=True)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "fhd_mpfb_candidate.blend"))
print("FHD_MPFB_CANDIDATE_REPORT:", json.dumps({k: v for k, v in report.items() if k != "boneNames"}))
