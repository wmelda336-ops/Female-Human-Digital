import { ANATOMY_MODULES, AGE_PRESETS, AGE_PRESET_MORPHS, createInitialState } from "../data/anatomy-modules.js";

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