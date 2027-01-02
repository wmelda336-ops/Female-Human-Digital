import { ANATOMY_MODULES, createInitialState } from "../data/anatomy-modules.js";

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
  LeftIndex_Curl: "hands", LeftMiddle_Curl: "hands", LeftRing_Curl: "hands", LeftLittle_Curl: "hands",
  RightIndex_Curl: "hands", RightMiddle_Curl: "hands", RightRing_Curl: "hands", RightLittle_Curl: "hands",
  LeftToe_1_Curl: "feet", LeftToe_2_Curl: "feet", LeftToe_3_Curl: "feet", LeftToe_4_Curl: "feet", LeftToe_5_Curl: "feet",
  RightToe_1_Curl: "feet", RightToe_2_Curl: "feet", RightToe_3_Curl: "feet", RightToe_4_Curl: "feet", RightToe_5_Curl: "feet",
  Intimate_PubicMound: "intimate", Intimate_LabiaVolume: "intimate", Intimate_ClitoralContour: "intimate",
  Intimate_PerinealContour: "intimate", Intimate_AnalContour: "intimate"
};

export class AnatomyStore {
  #state = createInitialState();
  #listeners = new Set();

  constructor() {}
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
  setParameters(valuesByModule) {
    for (const [moduleId, values] of Object.entries(valuesByModule)) {
      const module = this.#module(moduleId);
      if (module.locked && !module.manualOverride) continue;
      for (const [key, value] of Object.entries(values)) module.parameters[key] = Math.max(0, Math.min(1, Number(value)));
    }
    this.#emit();
  }
  setDimensions(heightCm, weightKg) {
    if (!Number.isFinite(heightCm) || heightCm < 110 || heightCm > 250) throw new Error("Height must be 110–250 cm");
    if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 180) throw new Error("Weight must be 30–180 kg");
    this.#state.heightCm = Math.round(heightCm);
    this.#state.weightKg = Math.round(weightKg);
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
    this.#emit();
  }
  resetDimensions() {
    this.#state.heightCm = 165;
    this.#state.weightKg = 60;
    this.#emit();
  }
  resetAll() {
    this.#state = createInitialState();
    this.#emit();
  }
  #module(moduleId) {
    const module = this.#state.modules[moduleId];
    if (!module) throw new Error(`Unknown anatomy module: ${moduleId}`);
    return module;
  }
}