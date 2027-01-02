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

// Default physical dimensions for the editable model; BMI is only a broad indicator.
export function createInitialState() {
  return {
    heightCm: 165,
    weightKg: 60,
    selectedModule: "identity",
    modules: Object.fromEntries(ANATOMY_MODULES.map(({ id }) => [
      id,
      { locked: false, manualOverride: false, parameters: {} }
    ]))
  };
}