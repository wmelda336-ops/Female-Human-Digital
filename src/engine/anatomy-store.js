import { ANATOMY_MODULES, AGE_PRESETS, AGE_PRESET_MORPHS, createInitialState } from "../data/anatomy-modules.js";

const TARGET_MODULE = {
  Face_JawWidth: "face", Face_CheekVolume: "face", Face_EyeArea: "face", Face_LipVolume: "face",
  Body_ShoulderWidth: "body", Body_TorsoVolume: "body", Body_ArmVolume: "body", Body_LegVolume: "body",
  Breast_Volume: "breast", Breast_Ptosis: "breast",
  Breast_AreolaSize: "breast", Breast_NippleProjection: "breast", Breast_NippleSize: "breast",
  Abdomen_Protrusion: "abdomen", Abdomen_Laxity: "abdomen", Abdomen_FoldDepth: "abdomen",
  Waist_Width: "waist-hip", Hip_Width: "waist-hip", Buttock_Projection: "buttock",
  Skin_FineWrinkle: "identity", Skin_Laxity: "identity",
  Neck_Width: "neck", Neck_Length: "neck",
  Back_UpperVolume: "back", Back_LumbarCurve: "back",
  Limb_ArmLength: "limbs", Limb_LegLength: "limbs",
  Hand_Size: "hands", Foot_Size: "feet",
  Hair_Length: "hair", Hair_Volume: "hair",
  LeftFingerCurl: "hands", RightFingerCurl: "hands",
  LeftThumb_Curl: "hands", RightThumb_Curl: "hands",
  LeftFinger_1_Curl: "hands", LeftFinger_2_Curl: "hands", LeftFinger_3_Curl: "hands", LeftFinger_4_Curl: "hands", LeftFinger_5_Curl: "hands",
  RightFinger_1_Curl: "hands", RightFinger_2_Curl: "hands", RightFinger_3_Curl: "hands", RightFinger_4_Curl: "hands", RightFinger_5_Curl: "hands",
  LeftToe_1_Curl: "feet", LeftToe_2_Curl: "feet", LeftToe_3_Curl: "feet", LeftToe_4_Curl: "feet", LeftToe_5_Curl: "feet",
  RightToe_1_Curl: "feet", RightToe_2_Curl: "feet", RightToe_3_Curl: "feet", RightToe_4_Curl: "feet", RightToe_5_Curl: "feet",
  Intimate_PubicMound: "intimate", Intimate_LabiaVolume: "intimate", Intimate_ClitoralContour: "intimate",
  Intimate_PerinealContour: "intimate", Intimate_AnalContour: "intimate"
};

export class AnatomyStore {
  #state = createInitialState();
  #listeners = new Set();

  constructor() {
    this.#applyAgePreset("20–30");
  }

  getState() { return structuredClone(this.#state); }
  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
  #emit() {
    const snapshot = this.getState();
    for (const listener of this.#listeners) listener(snapshot);
  }

  selectModule(moduleId) {
    if (!ANATOMY_MODULES.some((module) => module.id === moduleId)) throw new Error(`Unknown anatomy module: ${moduleId}`);
    this.#state.selectedModule = moduleId;
    this.#emit();
  }

  #applyAgePreset(preset) {
    const values = AGE_PRESET_MORPHS[preset] ?? {};
    for (const [target, moduleId] of Object.entries(TARGET_MODULE)) {
      const module = this.#state.modules[moduleId];
      if (module.locked) continue;
      // Hair grooming is an independent manual choice, not an age rule.
      if ((moduleId === "hair" || moduleId === "intimate" || target.startsWith("Breast_Areola") || target.startsWith("Breast_Nipple") || target.endsWith("Curl")) && !Object.hasOwn(values, target)) continue;
      module.parameters[target] = values[target] ?? 0;
    }
  }

  setAgePreset(preset) {
    if (!AGE_PRESETS.includes(preset)) throw new Error("Unsupported age preset");
    this.#state.activeAgePreset = preset;
    this.#applyAgePreset(preset);
    this.#emit();
  }

  setLocked(moduleId, locked) {
    this.#module(moduleId).locked = Boolean(locked);
    this.#emit();
  }
  setManualOverride(moduleId, enabled) {
    this.#module(moduleId).manualOverride = Boolean(enabled);
    this.#emit();
  }
  setParameter(moduleId, key, value) {
    const module = this.#module(moduleId);
    if (module.locked && !module.manualOverride) return false;
    if (!key || typeof key !== "string") throw new Error("Parameter key is required");
    if (!Number.isFinite(value)) throw new Error("Parameter value must be finite");
    module.parameters[key] = Math.max(0, Math.min(1, value));
    this.#emit();
    return true;
  }
  resetModule(moduleId) {
    this.#module(moduleId);
    this.#state.modules[moduleId] = { locked: false, manualOverride: false, parameters: {} };
    const values = AGE_PRESET_MORPHS[this.#state.activeAgePreset] ?? {};
    for (const [target, owner] of Object.entries(TARGET_MODULE)) {
      if (owner === moduleId) this.#state.modules[moduleId].parameters[target] = values[target] ?? 0;
    }
    this.#emit();
  }
  resetAge() {
    // Reapply the currently selected age preset; do not silently switch age.
    this.#applyAgePreset(this.#state.activeAgePreset);
    this.#emit();
  }
  resetAll() {
    this.#state = createInitialState();
    this.#applyAgePreset(this.#state.activeAgePreset);
    this.#emit();
  }
  #module(moduleId) {
    const module = this.#state.modules[moduleId];
    if (!module) throw new Error(`Unknown anatomy module: ${moduleId}`);
    return module;
  }
}