"""Audit a generated Female Human Digital Blender asset without modifying it.

Run:
  blender -b build/fhd_base_mesh_prototype.blend --python tools/blender/audit_base_mesh.py

Writes build/fhd_blender_asset_audit.json and exits non-zero when hard gates fail.
The audit is structural; it cannot replace visual deformation/anatomy QA.
"""
import bpy
import json
import os
import sys
from collections import Counter

REQUIRED_SHAPE_KEYS = [
    "Face_JawWidth", "Face_CheekVolume", "Face_EyeArea", "Face_LipVolume",
    "Body_ShoulderWidth", "Body_TorsoVolume", "Body_ArmVolume", "Body_LegVolume",
    "Breast_Volume", "Breast_Ptosis", "Abdomen_Protrusion", "Abdomen_Laxity",
    "Abdomen_FoldDepth", "Waist_Width", "Hip_Width", "Buttock_Projection",
    "Skin_FineWrinkle", "Skin_Laxity", "Neck_Width", "Neck_Length",
    "Back_UpperVolume", "Back_LumbarCurve", "Limb_ArmLength", "Limb_LegLength",
    "Hand_Size", "Foot_Size",
]

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(ROOT, "build")
os.makedirs(OUT_DIR, exist_ok=True)

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
armatures = [o for o in bpy.data.objects if o.type == "ARMATURE"]
report = {
    "schemaVersion": 1,
    "blendFile": bpy.data.filepath,
    "meshObjectCount": len(meshes),
    "armatureCount": len(armatures),
    "meshes": [],
    "hardGates": {},
    "warnings": [],
}

for obj in meshes:
    mesh = obj.data
    group_names = {g.index: g.name for g in obj.vertex_groups}
    unweighted = 0
    over_influenced = 0
    non_normalized = 0
    influence_histogram = Counter()
    for vertex in mesh.vertices:
        weights = [g.weight for g in vertex.groups if g.weight > 1e-8]
        count = len(weights)
        influence_histogram[str(count)] += 1
        if count == 0:
            unweighted += 1
        if count > 4:
            over_influenced += 1
        total = sum(weights)
        if count and abs(total - 1.0) > 1e-3:
            non_normalized += 1

    armature_modifiers = [
        m.name for m in obj.modifiers
        if m.type == "ARMATURE" and m.object and m.object.type == "ARMATURE"
    ]
    shape_keys = []
    if mesh.shape_keys:
        shape_keys = [key.name for key in mesh.shape_keys.key_blocks]
    report["meshes"].append({
        "object": obj.name,
        "vertices": len(mesh.vertices),
        "edges": len(mesh.edges),
        "faces": len(mesh.polygons),
        "uvLayers": [layer.name for layer in mesh.uv_layers],
        "materialSlots": len(obj.material_slots),
        "armatureModifiers": armature_modifiers,
        "shapeKeys": shape_keys,
        "unweightedVertices": unweighted,
        "verticesOverFourInfluences": over_influenced,
        "nonNormalizedWeightedVertices": non_normalized,
        "influenceHistogram": dict(influence_histogram),
    })

# The anatomical body is the morph-target host. Hair strands may contain
# more vertices than the body after grooming-density changes, so never select
# the primary mesh by raw vertex count.
primary = bpy.data.objects.get("FHD_Human_Body_Prototype")
if primary is None or primary.type != "MESH":
    primary = max(meshes, key=lambda o: len(o.data.vertices), default=None)
if primary:
    data = next(item for item in report["meshes"] if item["object"] == primary.name)
    report["primaryMesh"] = primary.name
    texture_nodes = set()
    for slot in primary.material_slots:
        material = slot.material
        if not material or not material.use_nodes:
            continue
        for node in material.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image:
                texture_nodes.add(node.name)
    report["skinTextureNodes"] = sorted(texture_nodes)
    report["hardGates"] = {
        "meshPresent": True,
        "armatureObjectPresent": len(armatures) > 0,
        "uvPresent": len(primary.data.uv_layers) > 0,
        "armatureModifierPresent": bool(data["armatureModifiers"]),
        "weightsPresent": data["unweightedVertices"] == 0,
        "weightsNormalized": data["nonNormalizedWeightedVertices"] == 0,
        "maxFourInfluences": data["verticesOverFourInfluences"] == 0,
        "shapeKeysPresent": all(name in data["shapeKeys"] for name in REQUIRED_SHAPE_KEYS),
        "materialPresent": data["materialSlots"] > 0,
        "skinBaseColorTexturePresent": "FHD_BaseColor_Texture" in texture_nodes,
        "skinNormalTexturePresent": "FHD_Normal_Texture" in texture_nodes,
        "skinRoughnessTexturePresent": "FHD_Roughness_Texture" in texture_nodes,
    }
else:
    report["hardGates"] = {
        "meshPresent": False,
        "armatureObjectPresent": False,
        "uvPresent": False,
        "armatureModifierPresent": False,
        "weightsPresent": False,
        "weightsNormalized": False,
        "maxFourInfluences": False,
        "shapeKeysPresent": False,
        "materialPresent": False,
    }

body_hair_meshes = [o for o in meshes if o.name.startswith("FHD_BodyHair_")]
report["bodyHair"] = {
    "meshObjects": [o.name for o in body_hair_meshes],
    "vertexCount": sum(len(o.data.vertices) for o in body_hair_meshes),
    "typesPresent": sorted({o.name.split("_")[2] for o in body_hair_meshes}),
    "densityLevels": sorted({o.name.split("_")[-3] for o in body_hair_meshes}),
    "thicknessLevels": sorted({o.name.split("_")[-2] for o in body_hair_meshes}),
    "lengthLevels": sorted({o.name.split("_")[-1] for o in body_hair_meshes}),
}
report["hardGates"]["bodyHairGeometryPresent"] = (
    {"Vellus", "Terminal"}.issubset(set(report["bodyHair"]["typesPresent"]))
    and report["bodyHair"]["vertexCount"] > 0
)
report["hardGates"]["bodyHairDensityLevelsPresent"] = {"Low", "Medium", "High"}.issubset(set(report["bodyHair"]["densityLevels"]))
report["hardGates"]["bodyHairThicknessLevelsPresent"] = {"Fine", "Thick"}.issubset(set(report["bodyHair"]["thicknessLevels"]))
report["hardGates"]["bodyHairLengthLevelsPresent"] = {"Short", "Long"}.issubset(set(report["bodyHair"]["lengthLevels"]))
report["hardGates"]["bodyHairRigPresent"] = bool(body_hair_meshes) and all(
    bool({group.name for group in obj.vertex_groups}.intersection({"Hips", "Spine1"}))
    and any(mod.type == "ARMATURE" and mod.object in armatures for mod in obj.modifiers)
    for obj in body_hair_meshes
)
if not report["hardGates"]["bodyHairGeometryPresent"] or not report["hardGates"]["bodyHairRigPresent"]:
    report["warnings"].append("Vellus/terminal body hair geometry or rig binding is incomplete.")

hair_meshes = [o for o in meshes if "hair" in o.name.lower()]
report["hairGeometry"] = {
    "meshObjects": [o.name for o in hair_meshes],
    "vertexCount": sum(len(o.data.vertices) for o in hair_meshes),
    "materialSlots": sum(len(o.material_slots) for o in hair_meshes),
}
report["hardGates"]["hairGeometryPresent"] = bool(hair_meshes) and report["hairGeometry"]["vertexCount"] > 0
report["hardGates"]["hairMaterialPresent"] = bool(hair_meshes) and all(len(o.material_slots) > 0 for o in hair_meshes)
hair_strands = bpy.data.objects.get("FHD_Hair_Strands_Prototype")
hair_shape_keys = [key.name for key in hair_strands.data.shape_keys.key_blocks] if hair_strands and hair_strands.data.shape_keys else []
report["hairMorphTargets"] = hair_shape_keys
report["hardGates"]["hairMorphTargetsPresent"] = all(name in hair_shape_keys for name in ("Hair_Length", "Hair_Volume"))
if not report["hardGates"]["hairMorphTargetsPresent"]:
    report["warnings"].append("Hair length/volume morph targets are missing from the generated strand mesh.")
report["hardGates"]["hairHeadSkinningPresent"] = bool(hair_meshes) and all(
    next((item for item in report["meshes"] if item["object"] == obj.name), {}).get("unweightedVertices", 1) == 0
    and bool(next((item for item in report["meshes"] if item["object"] == obj.name), {}).get("armatureModifiers"))
    and next((item for item in report["meshes"] if item["object"] == obj.name), {}).get("nonNormalizedWeightedVertices", 1) == 0
    and next((item for item in report["meshes"] if item["object"] == obj.name), {}).get("verticesOverFourInfluences", 1) == 0
    for obj in hair_meshes
)
if not report["hardGates"]["hairHeadSkinningPresent"]:
    report["warnings"].append("Hair meshes must have normalized vertex weights and an armature modifier.")
breast_detail_meshes = [o for o in meshes if o.name.startswith(("FHD_Areola_", "FHD_Nipple_"))]
required_breast_detail_targets = ["Breast_AreolaSize", "Breast_NippleProjection", "Breast_NippleSize"]
breast_detail_keys = {
    key.name
    for obj in breast_detail_meshes
    if obj.data.shape_keys
    for key in obj.data.shape_keys.key_blocks
}
breast_detail_rigged = all(
    "Spine2" in {group.name for group in obj.vertex_groups}
    and any(mod.type == "ARMATURE" and mod.object in armatures for mod in obj.modifiers)
    for obj in breast_detail_meshes
)
report["breastDetails"] = {
    "meshObjects": [obj.name for obj in breast_detail_meshes],
    "morphTargetsPresent": sorted(breast_detail_keys.intersection(required_breast_detail_targets)),
    "requiredMorphTargets": required_breast_detail_targets,
    "riggedToSpine2": breast_detail_rigged,
}
report["hardGates"]["breastDetailGeometryPresent"] = len(breast_detail_meshes) >= 4
report["hardGates"]["breastDetailMorphTargetsPresent"] = all(name in breast_detail_keys for name in required_breast_detail_targets)
report["hardGates"]["breastDetailRigPresent"] = bool(breast_detail_meshes) and breast_detail_rigged
if not report["hardGates"]["breastDetailGeometryPresent"] or not report["hardGates"]["breastDetailMorphTargetsPresent"] or not report["hardGates"]["breastDetailRigPresent"]:
    report["warnings"].append("Areola/nipple geometry, morph targets or Spine2 rig binding is incomplete.")

intimate_meshes = [o for o in meshes if o.name.startswith((
    "FHD_Mons_", "FHD_Labia_", "FHD_Clitoral_", "FHD_Perineum", "FHD_Anal_"
))]
required_intimate_targets = [
    "Intimate_PubicMound", "Intimate_LabiaVolume", "Intimate_ClitoralContour",
    "Intimate_PerinealContour", "Intimate_AnalContour",
]
intimate_keys = {
    key.name
    for obj in intimate_meshes
    if obj.data.shape_keys
    for key in obj.data.shape_keys.key_blocks
}
intimate_rigged = all(
    "Hips" in {group.name for group in obj.vertex_groups}
    and any(mod.type == "ARMATURE" and mod.object in armatures for mod in obj.modifiers)
    for obj in intimate_meshes
)
report["intimateAnatomy"] = {
    "meshObjects": [obj.name for obj in intimate_meshes],
    "morphTargetsPresent": sorted(intimate_keys.intersection(required_intimate_targets)),
    "requiredMorphTargets": required_intimate_targets,
    "riggedToHips": intimate_rigged,
}
report["hardGates"]["intimateGeometryPresent"] = len(intimate_meshes) >= 7
report["hardGates"]["intimateMorphTargetsPresent"] = all(name in intimate_keys for name in required_intimate_targets)
report["hardGates"]["intimateRigPresent"] = bool(intimate_meshes) and intimate_rigged
if not report["hardGates"]["intimateGeometryPresent"] or not report["hardGates"]["intimateMorphTargetsPresent"] or not report["hardGates"]["intimateRigPresent"]:
    report["warnings"].append("External anatomy geometry, morph targets or Hips rig binding is incomplete.")
report["warnings"].append("External anatomy is a simplified educational blockout and requires anatomical review.")

digit_meshes = [o for o in meshes if o.name.startswith("FHD_Finger_") or o.name.startswith("FHD_Thumb_") or o.name.startswith("FHD_Toe_")]
report["handFootDigits"] = {
    "meshObjects": [o.name for o in digit_meshes],
    "vertexCount": sum(len(o.data.vertices) for o in digit_meshes),
    "expectedMinimumObjects": 22,
}
report["hardGates"]["handFootDigitsPresent"] = len(digit_meshes) >= 22 and report["handFootDigits"]["vertexCount"] > 0

required_digit_bones = []
for side in ("Left", "Right"):
    required_digit_bones.extend([side + "Finger_" + str(index) for index in range(1, 6)])
    required_digit_bones.append(side + "Thumb")
    required_digit_bones.extend([side + "Toe_" + str(index) for index in range(1, 6)])
available_bones = {bone.name for armature in armatures for bone in armature.data.bones}
digit_group_bindings = []
for digit in digit_meshes:
    parts = digit.name.split("_")
    kind = parts[1] if len(parts) > 1 else ""
    side = "Left" if len(parts) > 2 and parts[2] == "L" else "Right"
    if kind == "Thumb":
        expected_bone = side + "Thumb"
    elif kind in ("Finger", "Toe") and len(parts) > 3:
        expected_bone = side + kind + "_" + parts[3]
    else:
        expected_bone = ""
    group_names = {group.name for group in digit.vertex_groups}
    has_armature = any(mod.type == "ARMATURE" and mod.object in armatures for mod in digit.modifiers)
    digit_group_bindings.append({
        "object": digit.name,
        "expectedBone": expected_bone,
        "bonePresent": expected_bone in available_bones,
        "vertexGroupPresent": expected_bone in group_names,
        "armatureModifierPresent": has_armature,
    })
report["digitRig"] = {
    "requiredBoneCount": len(required_digit_bones),
    "presentBoneCount": sum(name in available_bones for name in required_digit_bones),
    "fullyBoundDigitObjects": sum(
        item["bonePresent"] and item["vertexGroupPresent"] and item["armatureModifierPresent"]
        for item in digit_group_bindings
    ),
    "bindings": digit_group_bindings,
}
report["hardGates"]["digitRigPresent"] = (
    all(name in available_bones for name in required_digit_bones)
    and len(digit_meshes) >= 22
    and all(item["bonePresent"] and item["vertexGroupPresent"] and item["armatureModifierPresent"] for item in digit_group_bindings)
)
if not report["hardGates"]["handFootDigitsPresent"]:
    report["warnings"].append("Separate finger, thumb and toe geometry is incomplete.")
if not report["hardGates"]["digitRigPresent"]:
    report["warnings"].append("Finger/thumb/toe meshes are not completely bound to their individual rig bones.")

report["passed"] = all(report["hardGates"].values())
if not armatures:
    report["warnings"].append("No armature object found.")
if not report["hardGates"].get("shapeKeysPresent"):
    report["warnings"].append("One or more required morph targets are missing from the primary body mesh.")
report["warnings"].append("Procedural scalp and strand geometry is a low-density groom prototype, not production hair.")
report["warnings"].append("Skin base-color, normal and roughness maps are procedural, not scanned photographic maps; an AO map is not included.")
report["warnings"].append("Structural checks do not prove anatomical accuracy or deformation quality.")

path = os.path.join(OUT_DIR, "fhd_blender_asset_audit.json")
with open(path, "w", encoding="utf-8") as handle:
    json.dump(report, handle, indent=2)
print("===== FHD BLENDER ASSET AUDIT =====")
print(json.dumps(report, indent=2))
print("AUDIT_JSON:", path)
if not report["passed"]:
    print("FHD_ASSET_AUDIT_FAILED")
    sys.exit(1)
print("FHD_ASSET_AUDIT_PASSED")
