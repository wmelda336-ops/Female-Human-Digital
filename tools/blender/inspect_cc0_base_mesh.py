"""Inspect a licensed CC0 female base mesh candidate without changing the production asset."""
import bpy
import json
import os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "build")
SOURCE = os.path.join(OUT, "female_base_mesh_cc0.glb")
os.makedirs(OUT, exist_ok=True)
if not os.path.isfile(SOURCE) or os.path.getsize(SOURCE) < 100000:
    raise RuntimeError("CC0 base mesh download is missing or unexpectedly small")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=SOURCE)

meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
armatures = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
if not meshes or not armatures:
    raise RuntimeError("Candidate must contain both mesh geometry and a rigged armature")

primary = max(meshes, key=lambda o: len(o.data.vertices))
primary.name = "FHD_Human_Body_CC0_Candidate"
depsgraph = bpy.context.evaluated_depsgraph_get()
corners = []
for obj in meshes:
    evaluated = obj.evaluated_get(depsgraph)
    corners.extend(evaluated.matrix_world @ Vector(corner) for corner in evaluated.bound_box)
minimum = Vector(tuple(min(p[i] for p in corners) for i in range(3)))
maximum = Vector(tuple(max(p[i] for p in corners) for i in range(3)))
center = (minimum + maximum) * 0.5
dimensions = maximum - minimum

report = {
    "source": "Innerscene female base mesh, derived from MakeHuman CC0 assets",
    "primaryMesh": primary.name,
    "vertices": len(primary.data.vertices),
    "faces": len(primary.data.polygons),
    "triangles": sum(max(0, len(p.vertices) - 2) for p in primary.data.polygons),
    "shapeKeys": [k.name for k in primary.data.shape_keys.key_blocks] if primary.data.shape_keys else [],
    "uvLayers": [uv.name for uv in primary.data.uv_layers],
    "meshObjects": [o.name for o in meshes],
    "armatureObjects": [o.name for o in armatures],
    "boneNames": [b.name for b in armatures[0].data.bones],
    "dimensions": list(dimensions),
    "materialSlots": len(primary.material_slots),
}
with open(os.path.join(OUT, "female_base_mesh_cc0_report.json"), "w") as handle:
    json.dump(report, handle, indent=2)

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.eevee.taa_render_samples = 48
scene.render.resolution_x = 900
scene.render.resolution_y = 1300
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "Medium High Contrast"
scene.view_settings.exposure = -0.5
world = bpy.data.worlds.new("FHD_Candidate_World") if not bpy.data.worlds else bpy.data.worlds[0]
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.12, 0.12, 0.12, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.5

def add_area(name, location, energy, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    data.color = color
    light = bpy.data.objects.new(name, data)
    scene.collection.objects.link(light)
    light.location = location
    light.rotation_euler = (center - light.location).to_track_quat("-Z", "Y").to_euler()

add_area("FHD_Candidate_Key", center + Vector((-3.5, -4.5, 2.2)), 500, 4.0, (1.0, 0.88, 0.78))
add_area("FHD_Candidate_Fill", center + Vector((3.5, -3.0, 0.5)), 260, 3.5, (0.76, 0.84, 1.0))
add_area("FHD_Candidate_Rim", center + Vector((0.0, 2.5, 2.0)), 360, 3.0, (1.0, 1.0, 1.0))
cam_data = bpy.data.cameras.new("FHD_Candidate_Camera")
camera = bpy.data.objects.new("FHD_Candidate_Camera", cam_data)
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"
camera.data.ortho_scale = max(dimensions.z * 1.12, dimensions.x * 2.0)
for name, direction in (("front", Vector((0, -6, 0))), ("side", Vector((6, 0, 0)))):
    camera.location = center + direction
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, "female_base_mesh_cc0_" + name + ".png")
    bpy.ops.render.render(write_still=True)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "female_base_mesh_cc0_candidate.blend"))
print("FHD_CC0_CANDIDATE_REPORT:", json.dumps({k: v for k, v in report.items() if k != "boneNames"}))
