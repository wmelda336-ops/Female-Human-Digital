import fs from "node:fs";
import path from "node:path";

const manifestPath = path.resolve("src/data/production-asset-manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const errors = [];

if (manifest.singleModelPolicy !== true) errors.push("singleModelPolicy must be true");
if (manifest.runtimeFormat !== "glb") errors.push("runtimeFormat must be glb");
if (!Array.isArray(manifest.requiredMorphTargets) || manifest.requiredMorphTargets.length === 0) {
  errors.push("requiredMorphTargets must be a non-empty array");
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
