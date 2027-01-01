import fs from "node:fs";
import path from "node:path";

const manifestPath = path.resolve("src/data/production-asset-manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const errors = [];
const blenderScriptPath = path.resolve("tools/blender/build_base_mesh.py");
const blenderScript = fs.readFileSync(blenderScriptPath, "utf8");
const morphBlock = blenderScript.match(/SHAPE_KEY_DEFORMERS\s*=\s*\[([\s\S]*?)\n\]/);

if (manifest.singleModelPolicy !== true) errors.push("singleModelPolicy must be true");
if (manifest.runtimeFormat !== "glb") errors.push("runtimeFormat must be glb");
if (!Array.isArray(manifest.requiredMorphTargets) || manifest.requiredMorphTargets.length === 0) {
  errors.push("requiredMorphTargets must be a non-empty array");
}
if (!morphBlock) {
  errors.push("Blender shape-key registry was not found");
} else {
  const generatedMorphs = [...morphBlock[1].matchAll(/\(\s*"([^"]+)"\s*,/g)].map((match) => match[1]);
  const requiredMorphs = manifest.requiredMorphTargets ?? [];
  const missingFromBlender = requiredMorphs.filter((name) => !generatedMorphs.includes(name));
  const unexpectedInBlender = generatedMorphs.filter((name) => !requiredMorphs.includes(name));
  if (new Set(generatedMorphs).size !== generatedMorphs.length) {
    errors.push("Blender shape-key registry contains duplicate names");
  }
  if (missingFromBlender.length) errors.push(`Missing Blender shape keys: ${missingFromBlender.join(", ")}`);
  if (unexpectedInBlender.length) errors.push(`Unexpected Blender shape keys: ${unexpectedInBlender.join(", ")}`);
  console.log("BLENDER SHAPE KEYS:", generatedMorphs.length);
  console.log("MORPH REGISTRY MATCH:", missingFromBlender.length === 0 && unexpectedInBlender.length === 0 ? "PASS" : "FAIL");
}

const requiredBodyHairLengthLevels = manifest.bodyHairLengthLevels ?? [];
const missingBodyHairLengthLevels = requiredBodyHairLengthLevels.filter((name) => !blenderScript.includes('("' + name + '",'));
if (missingBodyHairLengthLevels.length) errors.push(`Missing body hair length levels: ${missingBodyHairLengthLevels.join(", ")}`);
console.log("BODY HAIR LENGTH LEVELS:", requiredBodyHairLengthLevels.length - missingBodyHairLengthLevels.length, "/", requiredBodyHairLengthLevels.length);

const requiredBodyHairThicknessLevels = manifest.bodyHairThicknessLevels ?? [];
const missingBodyHairThicknessLevels = requiredBodyHairThicknessLevels.filter((name) => !blenderScript.includes('("' + name + '",'));
if (missingBodyHairThicknessLevels.length) errors.push(`Missing body hair thickness levels: ${missingBodyHairThicknessLevels.join(", ")}`);
console.log("BODY HAIR THICKNESS LEVELS:", requiredBodyHairThicknessLevels.length - missingBodyHairThicknessLevels.length, "/", requiredBodyHairThicknessLevels.length);

const requiredBodyHairDensityLevels = manifest.bodyHairDensityLevels ?? [];
const missingBodyHairDensityLevels = requiredBodyHairDensityLevels.filter((name) => !blenderScript.includes('("' + name + '",'));
if (missingBodyHairDensityLevels.length) errors.push(`Missing body hair density levels: ${missingBodyHairDensityLevels.join(", ")}`);
console.log("BODY HAIR DENSITY LEVELS:", requiredBodyHairDensityLevels.length - missingBodyHairDensityLevels.length, "/", requiredBodyHairDensityLevels.length);

const requiredBodyHairTypes = manifest.bodyHairTypes ?? [];
const missingBodyHairTypes = requiredBodyHairTypes.filter((name) => !blenderScript.includes('"FHD_BodyHair_' + name + '"') && !blenderScript.includes('"FHD_BodyHair_' + name + '_" + density_name'));
if (missingBodyHairTypes.length) errors.push(`Missing body hair types: ${missingBodyHairTypes.join(", ")}`);
console.log("BODY HAIR TYPES:", requiredBodyHairTypes.length - missingBodyHairTypes.length, "/", requiredBodyHairTypes.length);

const requiredBreastDetailMorphs = manifest.breastDetailMorphTargets ?? [];
const missingBreastDetailMorphs = requiredBreastDetailMorphs.filter((name) => !blenderScript.includes(name));
if (missingBreastDetailMorphs.length) errors.push(`Missing breast detail morph targets: ${missingBreastDetailMorphs.join(", ")}`);
console.log("BREAST DETAIL MORPHS:", requiredBreastDetailMorphs.length - missingBreastDetailMorphs.length, "/", requiredBreastDetailMorphs.length);

const requiredIntimateMorphs = manifest.intimateMorphTargets ?? [];
const missingIntimateMorphs = requiredIntimateMorphs.filter((name) => !blenderScript.includes(name));
if (missingIntimateMorphs.length) errors.push(`Missing external anatomy morph targets: ${missingIntimateMorphs.join(", ")}`);
console.log("INTIMATE MORPH TARGETS:", requiredIntimateMorphs.length - missingIntimateMorphs.length, "/", requiredIntimateMorphs.length);

const requiredSkinTextureNodes = ["FHD_BaseColor_Texture", "FHD_Normal_Texture", "FHD_Roughness_Texture"];
const missingSkinTextureNodes = requiredSkinTextureNodes.filter((name) => !blenderScript.includes(name));
if (missingSkinTextureNodes.length) errors.push(`Missing generated skin texture nodes: ${missingSkinTextureNodes.join(", ")}`);
console.log("SKIN PBR TEXTURE NODES:", requiredSkinTextureNodes.length - missingSkinTextureNodes.length, "/", requiredSkinTextureNodes.length);

const requiredHairMorphs = manifest.hairMorphTargets ?? [];
const missingHairMorphs = requiredHairMorphs.filter((name) =>
  !blenderScript.includes(`strand_object.shape_key_add(name="${name}"`)
);
if (missingHairMorphs.length) errors.push(`Missing generated hair morph targets: ${missingHairMorphs.join(", ")}`);
console.log("HAIR MORPH TARGETS:", requiredHairMorphs.length - missingHairMorphs.length, "/", requiredHairMorphs.length);

const requiredFunctions = [
  "face_width", "cheek_volume", "eye_area", "lip_volume",
  "shoulder_width", "torso_volume", "arm_volume", "leg_volume",
  "breast_volume", "breast_ptosis", "abdomen_protrusion", "abdomen_laxity",
  "abdomen_fold", "waist_width", "hip_width", "buttock_projection",
  "fine_wrinkle", "skin_laxity", "neck_width", "neck_length", "back_upper_volume", "back_lumbar_curve", "arm_length", "leg_length", "hand_size", "foot_size"
];
if (morphBlock) {
  const missingFunctions = requiredFunctions.filter((name) =>
    !new RegExp(`def\\s+${name}\\s*\\(`).test(blenderScript)
  );
  if (missingFunctions.length) errors.push(`Missing deformation functions: ${missingFunctions.join(", ")}`);
  if (!blenderScript.includes('body.shape_key_add(name="Basis"')) {
    errors.push("Basis shape key creation is missing");
  }
  if (!blenderScript.includes("body.shape_key_add(name=name, from_mix=False)")) {
    errors.push("Shape key creation routine is missing");
  }
  if (!/export_morph\s*=\s*True/.test(blenderScript)) {
    errors.push("GLB export must enable morph targets");
  }
  if (!blenderScript.includes('key.value = 0.0')) {
    errors.push("Generated shape keys must default to zero influence");
  }
  console.log("DEFORMATION FUNCTIONS:", requiredFunctions.length - missingFunctions.length, "/", requiredFunctions.length);
  console.log("MORPH EXPORT ENABLED:", /export_morph\s*=\s*True/.test(blenderScript) ? "YES" : "NO");
}

if (!manifest.requirements?.uvMap) errors.push("UV map requirement is missing");
if (!manifest.requirements?.armature) errors.push("Armature requirement is missing");
if (manifest.requirements?.maximumSkinInfluencesPerVertex !== 4) {
  errors.push("Maximum skin influences must be 4");
}
if (!Array.isArray(manifest.qualityGates) || manifest.qualityGates.length < 7) {
  errors.push("Production quality gates are incomplete");
}

console.log("===== FHD ASSET CONTRACT AUDIT =====");
console.log("MODEL POLICY:", manifest.singleModelPolicy ? "ONE PERSISTENT MODEL" : "INVALID");
console.log("ASSET STATUS:", manifest.assetStatus);
console.log("RUNTIME FORMAT:", manifest.runtimeFormat);
console.log("REQUIRED MORPH TARGETS:", manifest.requiredMorphTargets?.length ?? 0);
console.log("RIG GROUPS:", Object.keys(manifest.rigBoneGroups ?? {}).length);
console.log("TEXTURE MAPS:", manifest.textureMaps?.length ?? 0);
if (errors.length) {
  console.error("FAILED:", errors.join("; "));
  process.exitCode = 1;
} else {
  console.log("CONTRACT STRUCTURE: PASS");
  console.log("NOTE: This checks the manifest only, not an actual GLB asset.");
}
