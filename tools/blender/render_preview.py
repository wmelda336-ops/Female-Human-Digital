"""Render front and side QA previews of the generated FHD prototype."""
import bpy
import os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "build")
os.makedirs(OUT, exist_ok=True)

body = bpy.data.objects.get("FHD_Human_Body_Prototype")
if body is None or body.type != "MESH":
    raise RuntimeError("FHD_Human_Body_Prototype mesh was not found")

# Use evaluated bounds from the body and all separate hair meshes so the
# scalp cap and strands are included in the complete front/side QA framing.
depsgraph = bpy.context.evaluated_depsgraph_get()
render_objects = [body] + [
    obj for obj in bpy.data.objects
    if obj.type == "MESH" and obj != body and "hair" in obj.name.lower()
]
corners = []
for render_object in render_objects:
    evaluated = render_object.evaluated_get(depsgraph)
    corners.extend(evaluated.matrix_world @ Vector(corner) for corner in evaluated.bound_box)
minimum = Vector(tuple(min(p[i] for p in corners) for i in range(3)))
maximum = Vector(tuple(max(p[i] for p in corners) for i in range(3)))
center = (minimum + maximum) * 0.5
height = max(maximum.z - minimum.z, 1.0)
width = max(maximum.x - minimum.x, 0.5)

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.eevee.taa_render_samples = 32
scene.render.resolution_x = 900
scene.render.resolution_y = 1300
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.film_transparent = False
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "Medium High Contrast"
scene.view_settings.exposure = -1.0
scene.view_settings.gamma = 1

world = bpy.data.worlds.new("FHD_QA_World") if not bpy.data.worlds else bpy.data.worlds[0]
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.12, 0.12, 0.12, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.45

# Neutral studio lighting.
for name in ("FHD_QA_Key", "FHD_QA_Fill", "FHD_QA_Rim"):
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)

def add_area(name, location, energy, size, color, target):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    data.color = color
    light = bpy.data.objects.new(name, data)
    scene.collection.objects.link(light)
    light.location = location
    light.rotation_euler = (Vector(target) - light.location).to_track_quat("-Z", "Y").to_euler()

add_area("FHD_QA_Key", (-3.5, -4.5, center.z + 2.2), 420, 4.0, (1.0, 0.86, 0.76), center)
add_area("FHD_QA_Fill", (3.5, -3.0, center.z + 0.6), 220, 3.5, (0.72, 0.82, 1.0), center)
add_area("FHD_QA_Rim", (0.0, 2.5, center.z + 2.0), 320, 3.0, (1.0, 1.0, 1.0), center)

camera_data = bpy.data.cameras.new("FHD_QA_Camera")
camera = bpy.data.objects.new("FHD_QA_Camera", camera_data)
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"
camera.data.ortho_scale = max(height * 1.12, width * 2.2)
camera.data.lens = 50

def render_view(name, location):
    camera.location = location
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)
    print("FHD_PREVIEW_CREATED:", scene.render.filepath)

render_view("fhd_preview_front.png", center + Vector((0, -6.0, 0)))
render_view("fhd_preview_side.png", center + Vector((6.0, 0, 0)))
print("FHD_PREVIEW_RENDER_COMPLETE")
