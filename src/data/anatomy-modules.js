export const ANATOMY_MODULES = [
  { id: "identity", name: "Identity & Base Characteristics", group: "Foundation" },
  { id: "face", name: "Facial Anatomy", group: "Head & Neck" },
  { id: "body", name: "Body Anatomy", group: "Body" },
  { id: "breast", name: "Breast Anatomy", group: "Body" },
  { id: "abdomen", name: "Abdominal Anatomy", group: "Body" },
  { id: "waist-hip", name: "Waist & Hip Anatomy", group: "Body" },
  { id: "neck", name: "Neck Anatomy", group: "Head & Neck" },
  { id: "back", name: "Back Anatomy", group: "Body" },
  { id: "buttock", name: "Buttock Anatomy", group: "Body" },
  { id: "limbs", name: "Arm & Leg Anatomy", group: "Limbs" },
  { id: "hands", name: "Hand Anatomy", group: "Limbs" },
  { id: "feet", name: "Foot Anatomy", group: "Limbs" },
  { id: "intimate", name: "Intimate External Anatomy", group: "Specialized" },
  { id: "hair", name: "Hair & Body Hair Anatomy", group: "Surface" }
];

export const AGE_PRESETS = ["20–30", "40–50", "51–60", "61–70"];

// Illustrative starting values, not biological rules or predictions.
// Values map to the prototype's available morph targets (0..1).
export const AGE_PRESET_MORPHS = {
  "20–30": {},
  "40–50": {
    Face_CheekVolume: 0.08,
    Breast_Ptosis: 0.12,
    Abdomen_Protrusion: 0.08,
    Abdomen_Laxity: 0.10,
    Abdomen_FoldDepth: 0.06,
    Skin_FineWrinkle: 0.08,
    Skin_Laxity: 0.10
  },
  "51–60": {
    Face_CheekVolume: 0.14,
    Breast_Ptosis: 0.24,
    Abdomen_Protrusion: 0.14,
    Abdomen_Laxity: 0.22,
    Abdomen_FoldDepth: 0.14,
    Skin_FineWrinkle: 0.18,
    Skin_Laxity: 0.22
  },
  "61–70": {
    Face_CheekVolume: 0.20,
    Breast_Ptosis: 0.36,
    Abdomen_Protrusion: 0.18,
    Abdomen_Laxity: 0.34,
    Abdomen_FoldDepth: 0.22,
    Skin_FineWrinkle: 0.30,
    Skin_Laxity: 0.34
  }
};

export function createInitialState() {
  return {
    activeAgePreset: "20–30",
    selectedModule: "identity",
    modules: Object.fromEntries(ANATOMY_MODULES.map(({ id }) => [
      id,
      { locked: false, manualOverride: false, parameters: {} }
    ]))
  };
}