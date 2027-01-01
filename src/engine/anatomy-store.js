import { ANATOMY_MODULES, AGE_PRESETS, createInitialState } from "../data/anatomy-modules.js";

export class AnatomyStore {
  #state = createInitialState();
  #listeners = new Set();

  getState() {
    return structuredClone(this.#state);
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  #emit() {
    const snapshot = this.getState();
    for (const listener of this.#listeners) listener(snapshot);
  }

  selectModule(moduleId) {
    if (!ANATOMY_MODULES.some((module) => module.id === moduleId)) {
      throw new Error(`Unknown anatomy module: ${moduleId}`);
    }
    this.#state.selectedModule = moduleId;
    this.#emit();
  }

  setAgePreset(preset) {
    if (!AGE_PRESETS.includes(preset)) throw new Error("Unsupported age preset");
    this.#state.activeAgePreset = preset;
    // Preset application to geometry/materials is intentionally deferred until
    // production morph targets and surface maps are connected.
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
    module.parameters[key] = value;
    this.#emit();
    return true;
  }

  resetModule(moduleId) {
    const module = this.#module(moduleId);
    this.#state.modules[moduleId] = {
      locked: false,
      manualOverride: false,
      parameters: {}
    };
    this.#emit();
  }

  resetAge() {
    this.#state.activeAgePreset = "20–30";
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