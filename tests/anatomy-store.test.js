import test from "node:test";
import assert from "node:assert/strict";
import { AnatomyStore } from "../src/engine/anatomy-store.js";

test("store starts with one model state and 14 modules", () => {
  const store = new AnatomyStore();
  const state = store.getState();
  assert.equal(Object.keys(state.modules).length, 14);
  assert.equal(state.activeAgePreset, "20–30");
});

test("locked module blocks edits unless manual override is enabled", () => {
  const store = new AnatomyStore();
  store.setLocked("face", true);
  assert.equal(store.setParameter("face", "jawWidth", 0.4), false);
  store.setManualOverride("face", true);
  assert.equal(store.setParameter("face", "jawWidth", 0.4), true);
  assert.equal(store.getState().modules.face.parameters.jawWidth, 0.4);
});

test("reset section clears lock and override without changing selected age", () => {
  const store = new AnatomyStore();
  store.setAgePreset("51–60");
  store.setLocked("abdomen", true);
  store.setManualOverride("abdomen", true);
  store.resetModule("abdomen");
  const state = store.getState();
  assert.equal(state.activeAgePreset, "51–60");
  assert.equal(state.modules.abdomen.locked, false);
  assert.equal(state.modules.abdomen.manualOverride, false);
});