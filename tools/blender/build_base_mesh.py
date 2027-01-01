"""
Female Human Digital — Blender base-mesh generator (prototype).
Run with Blender 4.x:
  blender -b --python tools/blender/build_base_mesh.py
Outputs: build/fhd_base_mesh_prototype.blend and .glb
This is a neutral topology/rigging prototype, not a photorealistic or medically validated asset.
"""
import bpy
import math
import os
import numpy as np
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "build")
os.makedirs(OUT, exist_ok=True)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Metaball union produces one connected surface from overlapping anatomical volumes.
meta = bpy.data.metaballs.new("FHD_ContinuousBody_Meta")

meta.resolution = 0.025
meta.render_resolution = 0.018
meta.threshold = 0.52
obj = bpy.data.objects.new("FHD_Body_Meta", meta)
bpy.context.collection.objects.link(obj)

def blob(name, loc, scale, radius=1.0):
    e = meta.elements.new()
    e.type = "ELLIPSOID"
    e.co = loc
    e.radius = radius
    e.size_x, e.size_y, e.size_z = scale

# Coordinates: Z up, front toward -Y.
# Torso and pelvis volumes overlap intentionally for a unified surface.
blob("pelvis", (0, 0.005, 0.99), (0.485, 0.285, 0.405))
blob("abdomen", (0, -0.025, 1.315), (0.325, 0.232, 0.425))
blob("ribcage", (0, 0.005, 1.73), (0.345, 0.225, 0.43))
blob("chest", (0, -0.015, 1.91), (0.355, 0.220, 0.225))
# Paired breast volumes blend into the chest wall to establish a readable
# adult female torso silhouette without imposing a single ideal shape.
for sign in (-1, 1):
    blob("breast_volume", (sign*0.160, -0.165, 1.865), (0.148, 0.090, 0.112))
# Gluteal volumes add posterior pelvic contour and connect into the thighs.
for sign in (-1, 1):
    blob("gluteal_volume", (sign*0.195, 0.155, 0.99), (0.235, 0.185, 0.225))
blob("neck", (0, 0.002, 2.205), (0.168, 0.145, 0.145))
blob("neck_base", (0, 0.005, 2.075), (0.195, 0.155, 0.135))
blob("head", (0, -0.005, 2.445), (0.305, 0.245, 0.325))
# Facial blockout: integrated nose, cheeks, chin, ears, eye forms and lips.
# Eye and mouth forms remain simplified landmarks pending detailed sculpt/texture work.
blob("nose_bridge", (0, -0.145, 2.43), (0.027, 0.040, 0.070))
blob("nose_tip", (0, -0.174, 2.385), (0.032, 0.034, 0.026))
blob("chin", (0, -0.120, 2.278), (0.100, 0.072, 0.052))
blob("upper_lip", (0, -0.166, 2.325), (0.065, 0.035, 0.018))
blob("lower_lip", (0, -0.164, 2.305), (0.060, 0.035, 0.018))
for sign in (-1, 1):
    blob("cheek", (sign*0.105, -0.112, 2.385), (0.035, 0.030, 0.032))
    blob("ear", (sign*0.158, -0.005, 2.405), (0.034, 0.040, 0.060))
    blob("eye", (sign*0.075, -0.150, 2.475), (0.032, 0.026, 0.023))
    blob("brow", (sign*0.075, -0.145, 2.515), (0.052, 0.028, 0.014))
# arms, shoulders, elbows, wrists
for sign in (-1, 1):
    # Overlapping limb volumes deliberately extend into the torso so the
    # remeshed result forms continuous shoulder-to-hand geometry.
    blob("shoulder", (sign*0.315, 0, 1.91), (0.145, 0.145, 0.150))
    blob("upper_arm", (sign*0.395, 0, 1.66), (0.116, 0.112, 0.345))
    blob("forearm", (sign*0.455, -0.005, 1.35), (0.092, 0.094, 0.325))
    blob("hand", (sign*0.475, -0.040, 1.085), (0.112, 0.078, 0.132))
    # Five narrower, more clearly spaced finger blockout volumes.
    # The thumb is angled slightly away; detailed joints/nails remain future sculpt work.
    # Finger geometry is added as articulated meshes below; omitting duplicate
    # metaball fingers avoids a fused mitten-like silhouette.
    # legs with overlap into pelvis
    blob("thigh", (sign*0.205, 0.015, 0.60), (0.185, 0.180, 0.52))
    blob("knee", (sign*0.205, 0.005, 0.39), (0.135, 0.148, 0.155))
    blob("calf", (sign*0.205, 0.025, 0.10), (0.118, 0.125, 0.425))
    blob("foot", (sign*0.205, -0.165, -0.145), (0.132, 0.245, 0.115))

bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.convert(target="MESH")
body = bpy.context.object
body.name = "FHD_Human_Body_Prototype"
body.data.name = "FHD_Continuous_Surface_Prototype"
for poly in body.data.polygons:
    poly.use_smooth = True

# Remesh modifier creates a single watertight surface from metaball conversion.
remesh = body.modifiers.new("FHD_Voxel_Unify", "REMESH")
remesh.mode = "VOXEL"
remesh.voxel_size = 0.0075
remesh.use_smooth_shade = True
bpy.context.view_layer.objects.active = body
bpy.ops.object.modifier_apply(modifier=remesh.name)
smooth = body.modifiers.new("FHD_Surface_Smooth", "SMOOTH")
smooth.factor = 0.22
smooth.iterations = 3
bpy.ops.object.modifier_apply(modifier=smooth.name)

# UV unwrap prototype.
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(island_margin=0.02)
bpy.ops.object.mode_set(mode="OBJECT")

# Generate packed UV PBR maps so skin detail survives GLB export.
# These maps are a neutral procedural base, not a scanned/photographic skin atlas.
texture_size = 1024
rng_texture = np.random.default_rng(20270101)

def smooth_noise(grid_size):
    grid = rng_texture.random((grid_size, grid_size), dtype=np.float32)
    coordinates = np.linspace(0, grid_size - 1, texture_size, dtype=np.float32)
    lower = np.floor(coordinates).astype(np.int32)
    upper = np.minimum(lower + 1, grid_size - 1)
    blend = (coordinates - lower)[None, :]
    horizontal = grid[:, lower] * (1.0 - blend) + grid[:, upper] * blend
    vertical_blend = (coordinates - lower)[:, None]
    return horizontal[lower, :] * (1.0 - vertical_blend) + horizontal[upper, :] * vertical_blend

coarse_noise = smooth_noise(32)
medium_noise = smooth_noise(128)
fine_noise = smooth_noise(512)
tone = 0.58 * coarse_noise + 0.29 * medium_noise + 0.13 * fine_noise

base_pixels = np.ones((texture_size, texture_size, 4), dtype=np.float32)
base_pixels[:, :, 0] = np.clip(0.52 + (tone - 0.5) * 0.10, 0.0, 1.0)
base_pixels[:, :, 1] = np.clip(0.32 + (tone - 0.5) * 0.075, 0.0, 1.0)
base_pixels[:, :, 2] = np.clip(0.24 + (tone - 0.5) * 0.055, 0.0, 1.0)

rough_value = np.clip(0.68 + (medium_noise - 0.5) * 0.12 + (fine_noise - 0.5) * 0.025, 0.35, 0.95)
rough_pixels = np.ones_like(base_pixels)
rough_pixels[:, :, :3] = rough_value[:, :, None]

height_field = (fine_noise - 0.5) * 0.00035
gradient_y, gradient_x = np.gradient(height_field)
normal_x = -gradient_x * 90.0
normal_y = -gradient_y * 90.0
normal_z = np.ones_like(normal_x)
normal_length = np.sqrt(normal_x * normal_x + normal_y * normal_y + normal_z * normal_z)
normal_pixels = np.ones_like(base_pixels)
normal_pixels[:, :, 0] = normal_x / normal_length * 0.5 + 0.5
normal_pixels[:, :, 1] = normal_y / normal_length * 0.5 + 0.5
normal_pixels[:, :, 2] = normal_z / normal_length * 0.5 + 0.5

def make_packed_texture(name, filename, pixels, color_space):
    image = bpy.data.images.new(name, width=texture_size, height=texture_size, alpha=True, float_buffer=False)
    image.colorspace_settings.name = color_space
    image.pixels.foreach_set(pixels.astype(np.float32, copy=False).ravel())
    image.filepath_raw = os.path.join(OUT, filename)
    image.file_format = "PNG"
    image.save()
    image.pack()
    return image

skin_base_image = make_packed_texture("FHD_Skin_BaseColor_Image", "fhd_skin_basecolor.png", base_pixels, "sRGB")
skin_rough_image = make_packed_texture("FHD_Skin_Roughness_Image", "fhd_skin_roughness.png", rough_pixels, "Non-Color")
skin_normal_image = make_packed_texture("FHD_Skin_Normal_Image", "fhd_skin_normal.png", normal_pixels, "Non-Color")

mat = bpy.data.materials.new("FHD_Skin_Surface_Procedural")
mat.diffuse_color = (0.52, 0.32, 0.24, 1.0)
mat.use_nodes = True
nodes = mat.node_tree.nodes
links = mat.node_tree.links
nodes.clear()
principled = nodes.new("ShaderNodeBsdfPrincipled")
principled.location = (0, 0)
principled.inputs["Roughness"].default_value = 0.68
principled.inputs["Subsurface Weight"].default_value = 0.075
principled.inputs["Subsurface Radius"].default_value = (1.0, 0.42, 0.22)
output = nodes.new("ShaderNodeOutputMaterial")
output.location = (420, 0)
links.new(principled.outputs["BSDF"], output.inputs["Surface"])

base_texture = nodes.new("ShaderNodeTexImage")
base_texture.name = "FHD_BaseColor_Texture"
base_texture.label = "FHD Base Color"
base_texture.image = skin_base_image
base_texture.location = (-620, 180)
# Low-frequency melanin/vascular color variation, kept intentionally subtle.
skin_color_noise = nodes.new("ShaderNodeTexNoise")
skin_color_noise.name = "FHD_Skin_Tone_Variation"
skin_color_noise.label = "Subtle skin tone variation"
skin_color_noise.location = (-820, 180)
skin_color_noise.inputs["Scale"].default_value = 5.5
skin_color_noise.inputs["Detail"].default_value = 3.0
skin_color_noise.inputs["Roughness"].default_value = 0.72
links.new(texcoord.outputs["UV"], skin_color_noise.inputs["Vector"])

skin_tone_ramp = nodes.new("ShaderNodeValToRGB")
skin_tone_ramp.name = "FHD_Skin_Tone_Range"
skin_tone_ramp.location = (-600, 180)
skin_tone_ramp.color_ramp.elements[0].position = 0.18
skin_tone_ramp.color_ramp.elements[0].color = (0.88, 0.80, 0.76, 1.0)
skin_tone_ramp.color_ramp.elements[1].position = 0.82
skin_tone_ramp.color_ramp.elements[1].color = (1.0, 0.97, 0.94, 1.0)
links.new(skin_color_noise.outputs["Fac"], skin_tone_ramp.inputs["Fac"])

skin_color_mix = nodes.new("ShaderNodeMixRGB")
skin_color_mix.name = "FHD_Skin_Color_Mottle"
skin_color_mix.label = "Subtle natural color breakup"
skin_color_mix.blend_type = "MULTIPLY"
skin_color_mix.location = (-250, 180)
skin_color_mix.inputs["Fac"].default_value = 0.14
links.new(base_texture.outputs["Color"], skin_color_mix.inputs["Color1"])
links.new(skin_tone_ramp.outputs["Color"], skin_color_mix.inputs["Color2"])
links.new(skin_color_mix.outputs["Color"], principled.inputs["Base Color"])

rough_texture = nodes.new("ShaderNodeTexImage")
rough_texture.name = "FHD_Roughness_Texture"
rough_texture.label = "FHD Roughness"
rough_texture.image = skin_rough_image
rough_texture.location = (-620, -40)
links.new(rough_texture.outputs["Color"], principled.inputs["Roughness"])

normal_texture = nodes.new("ShaderNodeTexImage")
normal_texture.name = "FHD_Normal_Texture"
normal_texture.label = "FHD Normal"
normal_texture.image = skin_normal_image
normal_texture.location = (-620, -260)
normal_map = nodes.new("ShaderNodeNormalMap")
normal_map.location = (-280, -260)
links.new(normal_texture.outputs["Color"], normal_map.inputs["Color"])
links.new(normal_map.outputs["Normal"], principled.inputs["Normal"])

# Add a restrained, scale-aware micro-surface layer. The existing packed maps
# remain the base; this procedural layer adds fine skin grain and pore breakup
# without pretending to be a scanned skin texture.
texcoord = nodes.new("ShaderNodeTexCoord")
texcoord.location = (-1050, -520)

pore_noise = nodes.new("ShaderNodeTexNoise")
pore_noise.name = "FHD_Skin_Micrograin"
pore_noise.label = "Fine skin micrograin"
pore_noise.location = (-820, -520)
pore_noise.inputs["Scale"].default_value = 235.0
pore_noise.inputs["Detail"].default_value = 2.0
pore_noise.inputs["Roughness"].default_value = 0.68
links.new(texcoord.outputs["UV"], pore_noise.inputs["Vector"])

pore_bump = nodes.new("ShaderNodeBump")
pore_bump.name = "FHD_Skin_Pore_Bump"
pore_bump.label = "Subtle pore relief"
pore_bump.location = (-40, -340)
pore_bump.inputs["Strength"].default_value = 0.12
pore_bump.inputs["Distance"].default_value = 0.003
links.new(pore_noise.outputs["Fac"], pore_bump.inputs["Height"])
links.new(normal_map.outputs["Normal"], pore_bump.inputs["Normal"])
links.new(pore_bump.outputs["Normal"], principled.inputs["Normal"])

principled.inputs["Specular IOR Level"].default_value = 0.28

body.data.materials.append(mat)

# Procedural scalp cap and short strand groom. This is a geometry prototype,
# not a production hair system; strands are intentionally low density.
hair_mat = bpy.data.materials.new("FHD_Hair_Surface_Prototype")
hair_mat.diffuse_color = (0.035, 0.022, 0.016, 1.0)
hair_mat.use_nodes = True
hair_bsdf = hair_mat.node_tree.nodes.get("Principled BSDF")
if hair_bsdf:
    hair_bsdf.inputs["Base Color"].default_value = (0.035, 0.022, 0.016, 1.0)
    hair_bsdf.inputs["Roughness"].default_value = 0.68

hair_mesh = bpy.data.meshes.new("FHD_Scalp_Cap_Mesh")
hair_vertices = []
hair_faces = []
ring_count, segment_count = 16, 64
for ring in range(ring_count + 1):
    ring_t = ring / ring_count
    for segment in range(segment_count):
        theta = 2.0 * math.pi * segment / segment_count
        # Raise the hairline over the forehead while allowing the cap to
        # descend naturally around the temples and back of the head.
        front = max(0.0, -math.sin(theta))
        phi_max = 1.42 - 0.36 * front
        phi = 0.035 + (phi_max * ring_t)
        hair_vertices.append((
            0.196 * math.sin(phi) * math.cos(theta),
            -0.005 + 0.186 * math.sin(phi) * math.sin(theta),
            2.43 + 0.273 * math.cos(phi)
        ))
for ring in range(ring_count):
    for segment in range(segment_count):
        a = ring * segment_count + segment
        b = ring * segment_count + (segment + 1) % segment_count
        c = (ring + 1) * segment_count + (segment + 1) % segment_count
        d = (ring + 1) * segment_count + segment
        hair_faces.append((a, b, c, d))
hair_mesh.from_pydata(hair_vertices, [], hair_faces)
hair_mesh.update()
scalp = bpy.data.objects.new("FHD_Hair_Scalp_Cap", hair_mesh)
bpy.context.collection.objects.link(scalp)
scalp.data.materials.append(hair_mat)
for polygon in scalp.data.polygons:
    polygon.use_smooth = True

# Curved, tapered-looking low-poly strands following the scalp toward the back.
hair_curve = bpy.data.curves.new("FHD_Hair_Strands_Curve", type="CURVE")
hair_curve.dimensions = "3D"
hair_curve.resolution_u = 1
hair_curve.bevel_depth = 0.0010
hair_curve.bevel_resolution = 1
rng = __import__("random").Random(20270101)
for strand_index in range(950):
    theta = rng.uniform(0.0, 2.0 * math.pi)
    front = max(0.0, -math.sin(theta))
    back = max(0.0, math.sin(theta))
    side = abs(math.cos(theta))
    phi = rng.uniform(0.12, 1.42 - 0.42 * front)
    # Shorter fringe at the forehead, longer fall at the sides and back.
    strand_length = 0.08 + 0.38 * back + 0.14 * side * (1.0 - front)
    spline = hair_curve.splines.new("POLY")
    spline.points.add(6)
    for point_index in range(7):
        t = point_index / 6.0
        p = phi + 0.12 * t
        a = theta + 0.055 * t
        radius = 1.0 + 0.14 * t
        wave = math.sin(t * math.pi * 2.0 + strand_index * 0.17) * 0.008 * t
        x = 0.196 * radius * math.sin(p) * math.cos(a) + wave
        y = -0.005 + 0.186 * radius * math.sin(p) * math.sin(a) + 0.035 * t + 0.20 * back * t
        z = 2.43 + 0.273 * radius * math.cos(p) - strand_length * t
        spline.points[point_index].co = (x, y, z, 1.0)
strand_object = bpy.data.objects.new("FHD_Hair_Strands_Prototype", hair_curve)
bpy.context.collection.objects.link(strand_object)
strand_object.data.materials.append(hair_mat)
bpy.ops.object.select_all(action="DESELECT")
strand_object.select_set(True)
bpy.context.view_layer.objects.active = strand_object
bpy.ops.object.convert(target="MESH")
strand_object = bpy.context.object
strand_object.name = "FHD_Hair_Strands_Prototype"
for polygon in strand_object.data.polygons:
    polygon.use_smooth = True

# Hair strand morphs provide real length and volume controls on the strand mesh.
hair_basis = strand_object.shape_key_add(name="Basis", from_mix=False)
hair_length_key = strand_object.shape_key_add(name="Hair_Length", from_mix=False)
hair_volume_key = strand_object.shape_key_add(name="Hair_Volume", from_mix=False)
for index, vertex in enumerate(strand_object.data.vertices):
    co = vertex.co.copy()
    hair_length_key.data[index].co.z = 2.43 + (co.z - 2.43) * 1.45
    hair_length_key.data[index].co.y = co.y + max(0.0, co.z - 2.43) * 0.08
    hair_volume_key.data[index].co.x = co.x * 1.18
    hair_volume_key.data[index].co.y = co.y * 1.12

# Fine vellus hair on the torso and short terminal hair on the mons pubis.
# These are subtle geometry prototypes, separate from scalp grooming.
body_hair_objects = []
def make_body_hair_object(name, filter_fn, strand_count, strand_length, seed, strand_thickness=0.00045):
    candidates = [vertex for vertex in body.data.vertices if filter_fn(vertex.co)]
    if not candidates:
        return None
    local_rng = __import__("random").Random(seed)
    curve_data = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 1
    curve_data.bevel_depth = strand_thickness
    curve_data.bevel_resolution = 1
    for strand_index in range(min(strand_count, len(candidates))):
        vertex = local_rng.choice(candidates)
        root = vertex.co.copy()
        normal = vertex.normal.normalized()
        spline = curve_data.splines.new("POLY")
        spline.points.add(1)
        start = root + normal * 0.001
        end = root + normal * strand_length
        spline.points[0].co = (start.x, start.y, start.z, 1.0)
        spline.points[1].co = (end.x, end.y, end.z, 1.0)
    curve_object = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(curve_object)
    curve_object.data.materials.append(hair_mat)
    bpy.ops.object.select_all(action="DESELECT")
    curve_object.select_set(True)
    bpy.context.view_layer.objects.active = curve_object
    bpy.ops.object.convert(target="MESH")
    mesh_object = bpy.context.object
    mesh_object.name = name
    for polygon in mesh_object.data.polygons:
        polygon.use_smooth = True
    body_hair_objects.append(mesh_object)
    return mesh_object

for length_name, vellus_length, terminal_length in (("Short", 0.004, 0.014), ("Long", 0.008, 0.025)):
    for thickness_name, thickness_value in (("Fine", 0.00015), ("Thick", 0.00030)):
        for density_name, strand_count in (("Low", 120), ("Medium", 240), ("High", 360)):
            make_body_hair_object(
                "FHD_BodyHair_Vellus_" + density_name + "_" + thickness_name + "_" + length_name,
                lambda p: 1.15 < p.z < 1.90 and abs(p.x) < 0.27 and abs(p.y) > 0.12,
                strand_count, vellus_length, 20270102 + strand_count, thickness_value
            )
        for density_name, strand_count in (("Low", 35), ("Medium", 70), ("High", 110)):
            make_body_hair_object(
                "FHD_BodyHair_Terminal_" + density_name + "_" + thickness_name + "_" + length_name,
                lambda p: 0.60 < p.z < 0.95 and abs(p.x) < 0.22 and p.y < -0.05,
                strand_count, terminal_length, 20270103 + strand_count, thickness_value * 1.25
            )

print("FHD_HAIR_GEOMETRY_CREATED:", len(scalp.data.vertices), "cap vertices;", len(strand_object.data.vertices), "strand vertices; 2 hair morphs")

# Distinct facial landmark meshes make the face readable in the viewport.
# These are intentionally simple blockout forms; eyelids, lashes, tear ducts,
# teeth, tongue and production facial topology remain future sculpt tasks.
eye_white = bpy.data.materials.new("FHD_Eye_Sclera_Prototype")
eye_white.diffuse_color = (0.88, 0.82, 0.72, 1.0)
eye_white.use_nodes = True
eye_white.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.88, 0.82, 0.72, 1.0)
iris_mat = bpy.data.materials.new("FHD_Iris_Prototype")
iris_mat.diffuse_color = (0.20, 0.085, 0.035, 1.0)
iris_mat.use_nodes = True
iris_mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.20, 0.085, 0.035, 1.0)
pupil_mat = bpy.data.materials.new("FHD_Pupil_Prototype")
pupil_mat.diffuse_color = (0.012, 0.009, 0.008, 1.0)
pupil_mat.use_nodes = True
pupil_mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.012, 0.009, 0.008, 1.0)

face_objects = []
def make_face_sphere(name, location, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=location)
    part = bpy.context.object
    part.name = name
    part.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    part.data.materials.append(material)
    for polygon in part.data.polygons:
        polygon.use_smooth = True
    face_objects.append(part)
    return part

for side, suffix in [(-1, "L"), (1, "R")]:
    cx = side * 0.075
    make_face_sphere("FHD_Eyeball_" + suffix, (cx, -0.164, 2.475), (0.022, 0.010, 0.011), eye_white)
    make_face_sphere("FHD_Iris_" + suffix, (cx, -0.181, 2.475), (0.008, 0.0035, 0.008), iris_mat)
    make_face_sphere("FHD_Pupil_" + suffix, (cx, -0.185, 2.475), (0.0035, 0.0018, 0.0038), pupil_mat)

print("FHD_FACE_LANDMARKS_CREATED:", len(face_objects), "separate eye/iris/pupil meshes")

# Additional readable facial landmarks, kept as separate skinned meshes.
# The first pass used only shallow metaball forms that blended into the face
# in the preview. These ellipsoids give the nose, nostrils, lips and ears
# distinct silhouettes while remaining attached to the shared Head bone.
skin_detail_mat = bpy.data.materials.new("FHD_Facial_Detail_Skin")
skin_detail_mat.diffuse_color = (0.52, 0.32, 0.24, 1.0)
skin_detail_mat.use_nodes = True
skin_detail_mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.52, 0.32, 0.24, 1.0)
mouth_mat = bpy.data.materials.new("FHD_Mouth_Line_Prototype")
mouth_mat.diffuse_color = (0.16, 0.055, 0.045, 1.0)
mouth_mat.use_nodes = True
mouth_mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.16, 0.055, 0.045, 1.0)

# Non-sexual external anatomy blockout for educational visualization.
# Separate objects carry their own morph keys and are weighted to the shared Hips bone.
intimate_objects = []
def make_intimate_sphere(name, location, scale, morph_name, strength=0.18, material=mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, location=location)
    part = bpy.context.object
    part.name = name
    part.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    part.data.materials.append(material)
    for polygon in part.data.polygons:
        polygon.use_smooth = True
    part.shape_key_add(name="Basis", from_mix=False)
    key = part.shape_key_add(name=morph_name, from_mix=False)
    for index, vertex in enumerate(part.data.vertices):
        key.data[index].co = vertex.co * (1.0 + strength)
    intimate_objects.append(part)
    return part

make_intimate_sphere("FHD_Mons_Pubis", (0.0, -0.212, 0.815), (0.055, 0.016, 0.035), "Intimate_PubicMound", 0.22)
for side, suffix in [(-1, "L"), (1, "R")]:
    make_intimate_sphere("FHD_Labia_Majora_" + suffix, (side * 0.025, -0.185, 0.755), (0.022, 0.010, 0.044), "Intimate_LabiaVolume", 0.24)
    make_intimate_sphere("FHD_Labia_Minora_" + suffix, (side * 0.012, -0.194, 0.755), (0.009, 0.006, 0.036), "Intimate_LabiaVolume", 0.24)
make_intimate_sphere("FHD_Clitoral_Hood", (0.0, -0.216, 0.815), (0.009, 0.006, 0.010), "Intimate_ClitoralContour", 0.20)
make_intimate_sphere("FHD_Perineum", (0.0, -0.102, 0.650), (0.012, 0.004, 0.010), "Intimate_PerinealContour", 0.18)

perianal_mat = bpy.data.materials.new("FHD_Perianal_Tone_Prototype")
perianal_mat.diffuse_color = (0.34, 0.20, 0.17, 1.0)
perianal_mat.use_nodes = True
perianal_mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.34, 0.20, 0.17, 1.0)
bpy.ops.mesh.primitive_torus_add(
    major_radius=0.020, minor_radius=0.004, major_segments=32, minor_segments=10,
    location=(0.0, 0.235, 0.785), rotation=(-math.pi / 2.0, 0.0, 0.0)
)
anal_ring = bpy.context.object
anal_ring.name = "FHD_Anal_Perianal_Ring"
anal_ring.data.materials.append(perianal_mat)
for polygon in anal_ring.data.polygons:
    polygon.use_smooth = True
anal_ring.shape_key_add(name="Basis", from_mix=False)
anal_key = anal_ring.shape_key_add(name="Intimate_AnalContour", from_mix=False)
for index, vertex in enumerate(anal_ring.data.vertices):
    anal_key.data[index].co = vertex.co * 1.18
intimate_objects.append(anal_ring)

# Nipple and areola details for the Breast Anatomy submodule.
breast_detail_objects = []
areola_mat = bpy.data.materials.new("FHD_Areola_Surface_Prototype")
areola_mat.diffuse_color = (0.22, 0.11, 0.09, 1.0)
areola_mat.use_nodes = True
areola_mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.22, 0.11, 0.09, 1.0)

def make_breast_detail(name, location, scale, material, morph_specs):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, location=location)
    part = bpy.context.object
    part.name = name
    part.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    part.data.materials.append(material)
    for polygon in part.data.polygons:
        polygon.use_smooth = True
    part.shape_key_add(name="Basis", from_mix=False)
    for morph_name, morph_fn in morph_specs:
        key = part.shape_key_add(name=morph_name, from_mix=False)
        for index, vertex in enumerate(part.data.vertices):
            key.data[index].co = morph_fn(vertex.co.copy())
    breast_detail_objects.append(part)
    return part

for side, suffix in [(-1, "L"), (1, "R")]:
    make_breast_detail(
        "FHD_Areola_" + suffix,
        (side * 0.165, -0.235, 1.865),
        (0.028, 0.003, 0.024),
        areola_mat,
        [("Breast_AreolaSize", lambda co: co * 1.25)]
    )
    make_breast_detail(
        "FHD_Nipple_" + suffix,
        (side * 0.165, -0.240, 1.865),
        (0.009, 0.008, 0.009),
        mat,
        [
            ("Breast_NippleProjection", lambda co: Vector((co.x, co.y * 1.55, co.z))),
            ("Breast_NippleSize", lambda co: co * 1.25)
        ]
    )

facial_detail_objects = []
def make_facial_detail(name, location, scale, material):
    part = make_face_sphere(name, location, scale, material)
    facial_detail_objects.append(part)
    return part

# Nose bridge and tip project forward from the facial plane (-Y).
make_facial_detail("FHD_Nose_Bridge_Detail", (0.0, -0.151, 2.435), (0.015, 0.020, 0.046), skin_detail_mat)
make_facial_detail("FHD_Nose_Tip_Detail", (0.0, -0.169, 2.385), (0.019, 0.015, 0.015), skin_detail_mat)
for side, suffix in [(-1, "L"), (1, "R")]:
    make_facial_detail("FHD_Nostril_" + suffix, (side * 0.018, -0.218, 2.370), (0.007, 0.004, 0.005), mouth_mat)
    make_facial_detail("FHD_Ear_Detail_" + suffix, (side * 0.151, -0.006, 2.405), (0.020, 0.020, 0.040), skin_detail_mat)
# Upper and lower lip forms plus a narrow mouth line for a readable expression.
make_facial_detail("FHD_Upper_Lip_Detail", (0.0, -0.151, 2.326), (0.036, 0.009, 0.007), skin_detail_mat)
make_facial_detail("FHD_Lower_Lip_Detail", (0.0, -0.149, 2.307), (0.034, 0.008, 0.006), skin_detail_mat)
make_facial_detail("FHD_Mouth_Line", (0.0, -0.160, 2.316), (0.029, 0.0018, 0.0015), mouth_mat)
print("FHD_FACIAL_DETAILS_CREATED:", len(facial_detail_objects), "nose/lips/ears/nostrils")

# Thin upper/lower eyelid rims give the eyeballs a more integrated facial
# transition. Curves are converted to meshes so they export and skin with Head.
def make_eyelid_curve(name, center_x, upper=True):
    curve = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 2
    curve.bevel_depth = 0.0026
    curve.bevel_resolution = 3
    spline = curve.splines.new("POLY")
    point_count = 17
    spline.points.add(point_count - 1)
    for index in range(point_count):
        t = index / (point_count - 1)
        angle = math.pi * t
        x = center_x + 0.029 * math.cos(angle)
        arc = math.sin(angle)
        z = 2.475 + (0.011 if upper else -0.0075) * arc
        y = -0.175 - 0.003 * arc
        spline.points[index].co = (x, y, z, 1.0)
    eyelid = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(eyelid)
    eyelid.data.materials.append(skin_detail_mat)
    bpy.ops.object.select_all(action="DESELECT")
    eyelid.select_set(True)
    bpy.context.view_layer.objects.active = eyelid
    bpy.ops.object.convert(target="MESH")
    eyelid = bpy.context.object
    eyelid.name = name
    for polygon in eyelid.data.polygons:
        polygon.use_smooth = True
    face_objects.append(eyelid)
    return eyelid

for side, suffix in [(-1, "L"), (1, "R")]:
    eye_x = side * 0.075
    make_eyelid_curve("FHD_Upper_Eyelid_" + suffix, eye_x, True)
    make_eyelid_curve("FHD_Lower_Eyelid_" + suffix, eye_x, False)
print("FHD_EYELID_RIMS_CREATED: 4")





# Named shape keys for the first interactive deformation prototype.
# These are deliberately broad, low-amplitude blockout controls, not anatomical finals.
body.shape_key_add(name="Basis", from_mix=False)

def gaussian(value, center, width):
    return math.exp(-((value - center) / width) ** 2)

def add_shape_key(name, displacement):
    key = body.shape_key_add(name=name, from_mix=False)
    for index, vertex in enumerate(body.data.vertices):
        base = vertex.co.copy()
        delta = displacement(base)
        key.data[index].co = base + delta
    key.value = 0.0
    return key

def vec(x=0.0, y=0.0, z=0.0):
    return Vector((x, y, z))

def face_width(p):
    w = gaussian(p.z, 2.32, 0.16) * gaussian(p.y, -0.005, 0.20)
    return vec(p.x * 0.10 * w, 0, 0)

def cheek_volume(p):
    w = gaussian(abs(p.x), 0.115, 0.075) * gaussian(p.z, 2.43, 0.09)
    return vec(0, -0.035 * w, 0.012 * w)

def eye_area(p):
    w = gaussian(abs(p.x), 0.075, 0.045) * gaussian(p.z, 2.49, 0.045)
    return vec(0, -0.012 * w, 0)

def lip_volume(p):
    w = gaussian(p.z, 2.34, 0.035) * gaussian(p.x, 0, 0.085)
    return vec(0, -0.018 * w, 0)

def shoulder_width(p):
    w = gaussian(p.z, 1.96, 0.20) * gaussian(abs(p.x), 0.39, 0.20)
    return vec((1 if p.x >= 0 else -1) * 0.055 * w, 0, 0)

def torso_volume(p):
    w = gaussian(p.z, 1.66, 0.42) * gaussian(abs(p.x), 0.25, 0.25)
    return vec(p.x * 0.08 * w, p.y * 0.08 * w, 0)

def arm_volume(p):
    w = (gaussian(abs(p.x), 0.55, 0.16) * gaussian(p.z, 1.52, 0.43))
    return vec(0, p.y * 0.12 * w, (p.z - 1.5) * 0.07 * w)

def leg_volume(p):
    w = gaussian(abs(p.x), 0.20, 0.16) * gaussian(p.z, 0.38, 0.52)
    return vec(0, p.y * 0.12 * w, (p.z - 0.38) * 0.035 * w)

def breast_volume(p):
    w = sum(gaussian(p.x, side * 0.17, 0.105) for side in (-1, 1))
    w *= gaussian(p.z, 1.91, 0.12) * gaussian(p.y, -0.12, 0.18)
    return vec(0, -0.065 * w, 0.012 * w)

def breast_ptosis(p):
    w = sum(gaussian(p.x, side * 0.17, 0.11) for side in (-1, 1))
    w *= gaussian(p.z, 1.84, 0.16) * gaussian(p.y, -0.14, 0.18)
    return vec(0, -0.018 * w, -0.035 * w)

def abdomen_protrusion(p):
    w = gaussian(p.z, 1.27, 0.29) * gaussian(p.x, 0, 0.29)
    return vec(0, -0.085 * w, -0.006 * w)

def abdomen_laxity(p):
    w = gaussian(p.z, 1.15, 0.25) * gaussian(p.x, 0, 0.28)
    return vec(0, -0.018 * w, -0.025 * w)

def abdomen_fold(p):
    w = gaussian(p.z, 1.18, 0.22) * gaussian(p.x, 0, 0.25)
    ripple = math.sin((p.z - 1.0) * 38.0) * 0.004
    return vec(0, -ripple * w, 0)

def waist_width(p):
    w = gaussian(p.z, 1.48, 0.18) * gaussian(p.x, 0, 0.34)
    return vec(p.x * 0.14 * w, 0, 0)

def hip_width(p):
    w = gaussian(p.z, 1.00, 0.24) * gaussian(abs(p.x), 0.31, 0.24)
    return vec((1 if p.x >= 0 else -1) * 0.070 * w, 0, 0)

def buttock_projection(p):
    w = gaussian(p.z, 0.99, 0.22) * gaussian(abs(p.x), 0.20, 0.18)
    return vec(0, 0.055 * w, 0)

def fine_wrinkle(p):
    # Subtle geometric test only; final wrinkles should use authored normal/roughness maps.
    w = gaussian(p.z, 1.25, 0.35) * gaussian(p.x, 0, 0.30)
    ripple = math.sin(p.z * 95.0 + p.x * 14.0) * 0.0015
    return vec(0, ripple * w, 0)

def skin_laxity(p):
    w = gaussian(p.z, 1.20, 0.38) * gaussian(p.x, 0, 0.31)
    return vec(0, -0.008 * w, -0.012 * w)

def neck_width(p):
    w = gaussian(p.z, 2.16, 0.17) * gaussian(abs(p.x), 0.075, 0.10)
    return vec((1 if p.x >= 0 else -1) * 0.025 * w, 0, 0)

def neck_length(p):
    w = gaussian(p.z, 2.17, 0.19) * gaussian(p.x, 0, 0.14)
    return vec(0, 0, (p.z - 2.17) * 0.08 * w)

def back_upper_volume(p):
    w = gaussian(p.z, 1.72, 0.34) * gaussian(abs(p.x), 0.20, 0.24) * gaussian(p.y, 0.16, 0.16)
    return vec(0, 0.025 * w, 0)

def back_lumbar_curve(p):
    w = gaussian(p.z, 1.28, 0.22) * gaussian(p.x, 0, 0.22) * gaussian(p.y, 0.16, 0.16)
    return vec(0, 0.035 * w, 0)

def arm_length(p):
    w = gaussian(abs(p.x), 0.45, 0.16) * gaussian(p.z, 1.48, 0.48)
    return vec(0, 0, (p.z - 1.55) * 0.07 * w)

def leg_length(p):
    w = gaussian(abs(p.x), 0.20, 0.17) * gaussian(p.z, 0.32, 0.62)
    return vec(0, 0, (p.z - 0.55) * 0.07 * w)

def hand_size(p):
    total = vec()
    for side in (-1, 1):
        w = gaussian(p.x, side * 0.49, 0.12) * gaussian(p.z, 1.06, 0.18)
        total += vec((p.x - side * 0.49) * 0.10 * w, (p.y + 0.025) * 0.10 * w, (p.z - 1.06) * 0.10 * w)
    return total

def foot_size(p):
    total = vec()
    for side in (-1, 1):
        w = gaussian(p.x, side * 0.20, 0.15) * gaussian(p.z, -0.23, 0.12) * gaussian(p.y, -0.12, 0.24)
        total += vec((p.x - side * 0.20) * 0.10 * w, (p.y + 0.12) * 0.12 * w, (p.z + 0.23) * 0.08 * w)
    return total

SHAPE_KEY_DEFORMERS = [
    ("Face_JawWidth", face_width),
    ("Face_CheekVolume", cheek_volume),
    ("Face_EyeArea", eye_area),
    ("Face_LipVolume", lip_volume),
    ("Body_ShoulderWidth", shoulder_width),
    ("Body_TorsoVolume", torso_volume),
    ("Body_ArmVolume", arm_volume),
    ("Body_LegVolume", leg_volume),
    ("Breast_Volume", breast_volume),
    ("Breast_Ptosis", breast_ptosis),
    ("Abdomen_Protrusion", abdomen_protrusion),
    ("Abdomen_Laxity", abdomen_laxity),
    ("Abdomen_FoldDepth", abdomen_fold),
    ("Waist_Width", waist_width),
    ("Hip_Width", hip_width),
    ("Buttock_Projection", buttock_projection),
    ("Skin_FineWrinkle", fine_wrinkle),
    ("Skin_Laxity", skin_laxity),
    ("Neck_Width", neck_width),
    ("Neck_Length", neck_length),
    ("Back_UpperVolume", back_upper_volume),
    ("Back_LumbarCurve", back_lumbar_curve),
    ("Limb_ArmLength", arm_length),
    ("Limb_LegLength", leg_length),
    ("Hand_Size", hand_size),
    ("Foot_Size", foot_size),
]
for key_name, deformer in SHAPE_KEY_DEFORMERS:
    add_shape_key(key_name, deformer)
print("FHD_SHAPE_KEYS_CREATED:", len(SHAPE_KEY_DEFORMERS))

# Starter armature; weights are generated automatically and must be audited/refined.
arm_data = bpy.data.armatures.new("FHD_Rig")
rig = bpy.data.objects.new("FHD_Rig", arm_data)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bones = [
    ("Hips", (0,0,0.82), (0,0,1.10), None),
    ("Spine", (0,0,1.10), (0,0,1.48), "Hips"),
    ("Spine1", (0,0,1.48), (0,0,1.72), "Spine"),
    ("Spine2", (0,0,1.72), (0,0,1.92), "Spine1"),
    ("Neck", (0,0,1.92), (0,0,2.22), "Spine2"),
    ("Head", (0,0,2.22), (0,0,2.65), "Neck"),
]
for sign, side in [(-1,"L"),(1,"R")]:
    bones += [
      (("Left" if side == "L" else "Right")+"UpLeg",(sign*.20,0,.98),(sign*.20,0,.43),"Hips"),
      (("Left" if side == "L" else "Right")+"Leg",(sign*.20,0,.43),(sign*.20,0,-.12),(("Left" if side == "L" else "Right")+"UpLeg")),
      (("Left" if side == "L" else "Right")+"Foot",(sign*.20,0,-.12),(sign*.20,-.24,-.22),(("Left" if side == "L" else "Right")+"Leg")),
      (("Left" if side == "L" else "Right")+"ToeBase",(sign*.20,-.20,-.22),(sign*.20,-.34,-.22),(("Left" if side == "L" else "Right")+"Foot")),
      (("Left" if side == "L" else "Right")+"Shoulder",(sign*.27,0,1.98),(sign*.38,0,1.84),"Spine2"),
      (("Left" if side == "L" else "Right")+"Arm",(sign*.38,0,1.84),(sign*.43,0,1.55),(("Left" if side == "L" else "Right")+"Shoulder")),
      (("Left" if side == "L" else "Right")+"ForeArm",(sign*.43,0,1.55),(sign*.48,0,1.22),(("Left" if side == "L" else "Right")+"Arm")),
      (("Left" if side == "L" else "Right")+"Hand",(sign*.48,0,1.22),(sign*.50,-.10,1.05),(("Left" if side == "L" else "Right")+"ForeArm"))
    ]
# Add articulated finger and toe bones so digit meshes are not rigidly tied to the palm/foot.
for sign, side in [(-1, "L"), (1, "R")]:
    prefix = "Left" if side == "L" else "Right"
    for index, offset in enumerate([-0.050, -0.025, 0.0, 0.025, 0.050]):
        bone_name = prefix + "Finger_" + str(index + 1)
        x = sign * (0.49 + offset)
        bones.append((bone_name, (x, -0.075, 1.065), (x, -0.085, 0.925), prefix + "Hand"))
    bones.append((prefix + "Thumb", (sign * 0.565, -0.075, 1.105), (sign * 0.565, -0.090, 1.005), prefix + "Hand"))
    for index in range(5):
        medial_offset = -(0.035 - index * 0.018) * sign
        x = sign * 0.20 + medial_offset
        bone_name = prefix + "Toe_" + str(index + 1)
        bones.append((bone_name, (x, -0.275, -0.225), (x, -0.390, -0.225), prefix + "Foot"))

edit = {}
for name, head, tail, parent in bones:
    b = arm_data.edit_bones.new(name)
    b.head, b.tail = head, tail
    edit[name] = b
for name, head, tail, parent in bones:
    if parent:
        edit[name].parent = edit[parent]
bpy.ops.object.mode_set(mode="OBJECT")

# Attach the separate hair meshes to the shared rig object and weight every
# scalp/strand vertex to Head so the groom follows head motion in the GLB.
for hair_object in (scalp, strand_object, *face_objects):
    hair_object.parent = rig
    head_group = hair_object.vertex_groups.new(name="Head")
    head_group.add(list(range(len(hair_object.data.vertices))), 1.0, "REPLACE")
    hair_armature = hair_object.modifiers.new("FHD_Hair_Head_Armature", "ARMATURE")
    hair_armature.object = rig

for breast_detail in breast_detail_objects:
    breast_detail.parent = rig
    chest_group = breast_detail.vertex_groups.new(name="Spine2")
    chest_group.add(list(range(len(breast_detail.data.vertices))), 1.0, "REPLACE")
    chest_armature = breast_detail.modifiers.new("FHD_Breast_Detail_Armature", "ARMATURE")
    chest_armature.object = rig

for intimate_object in intimate_objects:
    intimate_object.parent = rig
    hips_group = intimate_object.vertex_groups.new(name="Hips")
    hips_group.add(list(range(len(intimate_object.data.vertices))), 1.0, "REPLACE")
    hips_armature = intimate_object.modifiers.new("FHD_Intimate_Hips_Armature", "ARMATURE")
    hips_armature.object = rig

for body_hair in body_hair_objects:
    body_hair.parent = rig
    hips_group = body_hair.vertex_groups.new(name="Hips")
    spine_group = body_hair.vertex_groups.new(name="Spine1")
    for vertex in body_hair.data.vertices:
        group = hips_group if vertex.co.z < 1.42 else spine_group
        group.add([vertex.index], 1.0, "REPLACE")
    body_hair_armature = body_hair.modifiers.new("FHD_BodyHair_Armature", "ARMATURE")
    body_hair_armature.object = rig

# Separate, articulated-looking digit meshes improve the hand and foot silhouette.
# They are deliberately separate from the remeshed body so fingers and toes remain readable.
digit_objects = []
def make_digit(name, location, scale, bone_name, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=location)
    part = bpy.context.object
    part.name = name
    part.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    part.data.materials.append(material)
    for polygon in part.data.polygons:
        polygon.use_smooth = True
    part.parent = rig
    group = part.vertex_groups.new(name=bone_name)
    group.add(list(range(len(part.data.vertices))), 1.0, "REPLACE")
    modifier = part.modifiers.new("FHD_Digit_Armature", "ARMATURE")
    modifier.object = rig
    digit_objects.append(part)
    return part

for side, suffix in [(-1, "L"), (1, "R")]:
    # Five tapered finger forms, aligned with the palm and spaced to avoid a mitten silhouette.
    finger_offsets = [-0.050, -0.025, 0.0, 0.025, 0.050]
    finger_lengths = [0.075, 0.090, 0.100, 0.094, 0.078]
    for index, (offset, length) in enumerate(zip(finger_offsets, finger_lengths)):
        make_digit(
            "FHD_Finger_{}_{}".format(suffix, index + 1),
            (side * (0.475 + offset), -0.095, 1.025 - length * 0.18),
            (0.014 if index else 0.016, 0.017, length),
            ("Left" if side < 0 else "Right") + "Finger_" + str(index + 1),
            mat
        )
    make_digit(
        "FHD_Thumb_" + suffix,
        (side * 0.555, -0.092, 1.075),
        (0.016, 0.016, 0.055),
        ("Left" if side < 0 else "Right") + "Thumb",
        mat
    )
    # Toe forms follow the foot's forward (-Y) direction; big toe sits medially.
    for index in range(5):
        medial_offset = -(0.035 - index * 0.018) * side
        toe_length = 0.070 if index == 0 else 0.052 - index * 0.003
        make_digit(
            "FHD_Toe_{}_{}".format(suffix, index + 1),
            (side * 0.20 + medial_offset, -0.325 - (0.012 if index == 0 else 0.0), -0.235),
            (0.020 if index == 0 else 0.014, toe_length * 0.82, 0.017),
            ("Left" if side < 0 else "Right") + "Toe_" + str(index + 1),
            mat
        )

print("FHD_HAND_FOOT_DIGITS_CREATED:", len(digit_objects), "separate finger/thumb/toe meshes")

# Parent the primary body with automatic weights. This is a starter only; validate deformation in Blender.
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
try:
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
except Exception as exc:
    raise RuntimeError("Automatic armature weighting failed; refusing to export an invalid rig.") from exc

# Keep the four strongest influences per vertex and normalize their sum to 1.
# This makes the exported skinning data deterministic and audit-friendly.
if not body.vertex_groups:
    raise RuntimeError("Automatic weighting created no vertex groups.")

groups = list(body.vertex_groups)
for vertex in body.data.vertices:
    memberships = []
    for assignment in vertex.groups:
        if assignment.weight > 1e-8:
            memberships.append((assignment.group, assignment.weight))
    memberships.sort(key=lambda item: item[1], reverse=True)
    memberships = memberships[:4]
    total = sum(weight for _, weight in memberships)
    if total <= 1e-8:
        # Small facial/hand landmark islands may not receive automatic weights.
        # Assign each such vertex to the nearest existing rig bone so the export
        # remains fully weighted; deformation quality is still a later QA task.
        co = vertex.co
        nearest = min(
            arm_data.bones,
            key=lambda bone: (((Vector(bone.head_local) + Vector(bone.tail_local)) * 0.5) - co).length_squared
        )
        fallback = next((g for g in groups if g.name == nearest.name), None)
        if fallback is None:
            raise RuntimeError("No matching vertex group for fallback bone: {}".format(nearest.name))
        memberships = [(fallback.index, 1.0)]
        total = 1.0

    # Remove this vertex from every group before writing the normalized set.
    for group in groups:
        try:
            group.remove([vertex.index])
        except RuntimeError:
            pass
    for group_index, weight in memberships:
        groups[group_index].add([vertex.index], weight / total, "REPLACE")

print("FHD_VERTEX_WEIGHTS_NORMALIZED:", len(body.data.vertices))

# Export and save.
bpy.ops.object.select_all(action="DESELECT")
for export_object in (body, rig, scalp, strand_object, *body_hair_objects, *face_objects, *breast_detail_objects, *intimate_objects, *digit_objects):
    export_object.select_set(True)
bpy.context.view_layer.objects.active = body
blend_path = os.path.join(OUT, "fhd_base_mesh_prototype.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
glb_path = os.path.join(OUT, "fhd_base_mesh_prototype.glb")
bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", export_skins=True, export_morph=True)
print("FHD_BASE_MESH_PROTOTYPE_CREATED")
print("BLEND:", blend_path)
print("GLB:", glb_path)
print("WARNING: Prototype topology, weights, silhouette, and anatomy require visual QA.")
