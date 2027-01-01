export const MORPH_TARGETS = {
  face: ["Face_JawWidth", "Face_CheekVolume", "Face_EyeArea", "Face_LipVolume"],
  body: ["Body_ShoulderWidth", "Body_TorsoVolume", "Body_ArmVolume", "Body_LegVolume"],
  breast: ["Breast_Volume", "Breast_Ptosis", "Breast_AreolaSize", "Breast_NippleProjection", "Breast_NippleSize"],
  abdomen: ["Abdomen_Protrusion", "Abdomen_Laxity", "Abdomen_FoldDepth"],
  "waist-hip": ["Waist_Width", "Hip_Width"],
  buttock: ["Buttock_Projection"],
  identity: ["Skin_FineWrinkle", "Skin_Laxity"],
  neck: ["Neck_Width", "Neck_Length"],
  back: ["Back_UpperVolume", "Back_LumbarCurve"],
  limbs: ["Limb_ArmLength", "Limb_LegLength"],
  hands: ["Hand_Size"],
  feet: ["Foot_Size"],
  intimate: ["Intimate_PubicMound", "Intimate_LabiaVolume", "Intimate_ClitoralContour", "Intimate_PerinealContour", "Intimate_AnalContour"],
  hair: ["Hair_Length", "Hair_Volume"]
};

export class MorphTargetController {
  constructor(root, onStatus = () => {}) {
    this.root = root;
    this.onStatus = onStatus;
    this.bindings = new Map();
    this.diagnostics = { meshes: 0, bound: 0, missing: [], duplicates: [] };
    this.#bind();
  }

  #bind() {
    const seen = new Set();
    this.root.traverse((node) => {
      if (!node.isMesh || !node.morphTargetDictionary || !node.morphTargetInfluences) return;
      this.diagnostics.meshes += 1;
      for (const [name, index] of Object.entries(node.morphTargetDictionary)) {
        if (seen.has(name)) this.diagnostics.duplicates.push(name);
        seen.add(name);
        const entries = this.bindings.get(name) ?? [];
        entries.push({ mesh: node, index });
        this.bindings.set(name, entries);
      }
    });
    const required = Object.values(MORPH_TARGETS).flat();
    this.diagnostics.missing = required.filter((name) => !this.bindings.has(name));
    this.diagnostics.bound = required.length - this.diagnostics.missing.length;
    this.onStatus(this.diagnostics);
  }

  set(name, value) {
    const binding = this.bindings.get(name);
    if (!binding) return false;
    for (const entry of binding) {
      entry.mesh.morphTargetInfluences[entry.index] = Math.max(0, Math.min(1, value));
    }
    return true;
  }

  setModule(moduleId, values = {}) {
    const allowed = MORPH_TARGETS[moduleId] ?? [];
    const results = [];
    for (const [name, value] of Object.entries(values)) {
      if (!allowed.includes(name)) continue;
      results.push({ name, applied: this.set(name, value) });
    }
    return results;
  }

  getDiagnostics() {
    return structuredClone(this.diagnostics);
  }
}
