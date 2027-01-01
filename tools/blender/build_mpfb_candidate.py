"""Build an isolated, rigged MPFB human candidate for visual comparison with the legacy blockout."""
import bpy
import json
import math
import os
import sys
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

KEYS = [
    ("Face_JawWidth", jaw), ("Face_CheekVolume", cheek),
    ("Face_EyeArea", eye_area), ("Face_LipVolume", lip),
    ("Body_ShoulderWidth", shoulder), ("Body_TorsoVolume", torso),
    ("Body_ArmVolume", arm), ("Body_LegVolume", leg),
    ("Breast_Volume", breast), ("Breast_Ptosis", ptosis),
    ("Abdomen_Protrusion", abdomen_protrusion), ("Abdomen_Laxity", abdomen_laxity),
    ("Abdomen_FoldDepth", abdomen_fold), ("Waist_Width", waist),
    ("Hip_Width", hips), ("Buttock_Projection", buttock),
    ("Skin_FineWrinkle", wrinkle), ("Skin_Laxity", laxity),
    ("Neck_Width", neck_width), ("Neck_Length", neck_length),
    ("Back_UpperVolume", back_upper), ("Back_LumbarCurve", lumbar),
    ("Limb_ArmLength", arm_length), ("Limb_LegLength", leg_length),
    ("Hand_Size", hand_size), ("Foot_Size", foot_size),
]
for name, fn in KEYS:
    add_fhd_key(name, fn)

# Apply a CC0 female skin material when the texture pack is present.
skin_root = os.path.join(OUT, "skins01")
skin_file = None
for folder, _, filenames in os.walk(skin_root):
    for filename in filenames:
        if filename.lower() == "cutoff3d_indian_female_enhanced.mhmat":
            skin_file = os.path.join(folder, filename)
            break
    if skin_file:
        break

skin_material_mode = "procedural_fallback"
if skin_file:
    HumanService.set_character_skin(
        skin_file, body, skin_type="GAMEENGINE", material_instances=False
    )
    skin_material_mode = "CC0_GAMEENGINE_TEXTURE"
else:
    # PBR fallback with restrained color variation and fine surface grain.
    skin = bpy.data.materials.new("FHD_Skin_Surface_MPFB_Candidate")
    skin.use_nodes = True
    skin.diffuse_color = (0.50, 0.31, 0.25, 1.0)
    nodes = skin.node_tree.nodes
    links = skin.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.62
    bsdf.inputs["Subsurface Weight"].default_value = 0.08
    bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.45, 0.25)
    bsdf.inputs["Specular IOR Level"].default_value = 0.28
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    coord = nodes.new("ShaderNodeTexCoord")
    tone_noise = nodes.new("ShaderNodeTexNoise")
    tone_noise.inputs["Scale"].default_value = 5.0
    tone_noise.inputs["Detail"].default_value = 3.0
    links.new(coord.outputs["UV"], tone_noise.inputs["Vector"])
    tone_ramp = nodes.new("ShaderNodeValToRGB")
    tone_ramp.color_ramp.elements[0].color = (0.34, 0.17, 0.13, 1.0)
    tone_ramp.color_ramp.elements[1].color = (0.58, 0.38, 0.30, 1.0)
    links.new(tone_noise.outputs["Fac"], tone_ramp.inputs["Fac"])
    links.new(tone_ramp.outputs["Color"], bsdf.inputs["Base Color"])
    micro = nodes.new("ShaderNodeTexNoise")
    micro.inputs["Scale"].default_value = 240.0
    micro.inputs["Detail"].default_value = 2.0
    links.new(coord.outputs["UV"], micro.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.10
    bump.inputs["Distance"].default_value = 0.002
    links.new(micro.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    body.data.materials.clear()
    body.data.materials.append(skin)
    for poly in body.data.polygons:
        poly.material_index = 0
        poly.use_smooth = True

# Structural checks for the candidate before export.
bone_names = [b.name for b in rig.data.bones]
report = {
    "generator": "MPFB2",\n    "skinMaterial": skin_material_mode,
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
if len(report["fhdShapeKeys"]) != len(KEYS) or len(bone_names) < 40:
    raise RuntimeError("MPFB candidate failed morph or rig structure checks")
with open(os.path.join(OUT, "fhd_mpfb_candidate_report.json"), "w") as handle:
    json.dump(report, handle, indent=2)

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
    scene.eevee.taa_render_samples = 12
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
for view, direction in (("front", Vector((0, -6, 0))), ("side", Vector((6, 0, 0)))):
    camera.location = center + direction
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, "fhd_mpfb_candidate_" + view + ".png")
    bpy.ops.render.render(write_still=True)

bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "fhd_mpfb_candidate.blend"))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "fhd_mpfb_candidate.glb"), export_format="GLB", export_skins=True, export_morph=True, use_selection=True)
print("FHD_MPFB_CANDIDATE_REPORT:", json.dumps({k: v for k, v in report.items() if k != "boneNames"}))
