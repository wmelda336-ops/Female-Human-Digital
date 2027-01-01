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

test("age presets update mapped morph parameters on the same model state", () => {
  const store = new AnatomyStore();
  store.setAgePreset("61–70");
  const state = store.getState();
  assert.equal(state.modules.face.parameters.Face_CheekVolume, 0.20);
  assert.equal(state.modules.abdomen.parameters.Abdomen_Laxity, 0.34);
  assert.equal(state.modules.identity.parameters.Skin_FineWrinkle, 0.30);
});

test("locked anatomy is preserved when an age preset changes", () => {
  const store = new AnatomyStore();
  store.setParameter("abdomen", "Abdomen_Laxity", 0.47);
  store.setLocked("abdomen", true);
  store.setAgePreset("61–70");
  assert.equal(store.getState().modules.abdomen.parameters.Abdomen_Laxity, 0.47);
  store.setLocked("abdomen", false);
  store.setAgePreset("40–50");
  assert.equal(store.getState().modules.abdomen.parameters.Abdomen_Laxity, 0.10);
});


test("reset age reapplies the selected preset instead of switching to the youngest preset", () => {
  const store = new AnatomyStore();
  store.setAgePreset("61–70");
  store.setParameter("abdomen", "Abdomen_Laxity", 0.02);
  store.resetAge();
  const state = store.getState();
  assert.equal(state.activeAgePreset, "61–70");
  assert.equal(state.modules.abdomen.parameters.Abdomen_Laxity, 0.34);
});

test("reset section restores that section to the active age preset baseline", () => {
  const store = new AnatomyStore();
  store.setAgePreset("51–60");
  store.setParameter("abdomen", "Abdomen_Laxity", 0.91);
  store.setLocked("abdomen", true);
  store.resetModule("abdomen");
  const module = store.getState().modules.abdomen;
  assert.equal(module.parameters.Abdomen_Laxity, 0.22);
  assert.equal(module.locked, false);
  assert.equal(module.manualOverride, false);
});


test("hair parameters belong to the hair module and reset with its active baseline", () => {
  const store = new AnatomyStore();
  store.setParameter("hair", "Hair_Length", 0.8);
  store.setParameter("hair", "Hair_Volume", 0.6);
  store.resetModule("hair");
  assert.equal(store.getState().modules.hair.parameters.Hair_Length, 0);
  assert.equal(store.getState().modules.hair.parameters.Hair_Volume, 0);
});


test("age presets do not overwrite independently edited hair grooming", () => {
  const store = new AnatomyStore();
  store.setParameter("hair", "Hair_Length", 0.73);
  store.setParameter("hair", "Hair_Volume", 0.42);
  store.setAgePreset("61–70");
  const hair = store.getState().modules.hair.parameters;
  assert.equal(hair.Hair_Length, 0.73);
  assert.equal(hair.Hair_Volume, 0.42);
});


test("manual finger pose is preserved when changing age presets", () => {
  const store = new AnatomyStore();
  store.setParameter("hands", "LeftFingerCurl", 0.65);
  store.setParameter("hands", "RightFingerCurl", 0.35);
  store.setAgePreset("61–70");
  const hands = store.getState().modules.hands.parameters;
  assert.equal(hands.LeftFingerCurl, 0.65);
  assert.equal(hands.RightFingerCurl, 0.35);
});


test("individual finger curl parameters remain independently editable", () => {
  const store = new AnatomyStore();
  store.setParameter("hands", "LeftFinger_2_Curl", 0.81);
  store.setParameter("hands", "RightThumb_Curl", 0.24);
  store.setAgePreset("40–50");
  const hands = store.getState().modules.hands.parameters;
  assert.equal(hands.LeftFinger_2_Curl, 0.81);
  assert.equal(hands.RightThumb_Curl, 0.24);
});


test("individual toe pose parameters are stored in the feet module", () => {
  const store = new AnatomyStore();
  store.setParameter("feet", "LeftToe_1_Curl", 0.7);
  store.setParameter("feet", "RightToe_5_Curl", 0.2);
  store.setAgePreset("51–60");
  const feet = store.getState().modules.feet.parameters;
  assert.equal(feet.LeftToe_1_Curl, 0.7);
  assert.equal(feet.RightToe_5_Curl, 0.2);
});


test("external anatomy morph parameters persist independently across age presets", () => {
  const store = new AnatomyStore();
  store.setParameter("intimate", "Intimate_LabiaVolume", 0.52);
  store.setParameter("intimate", "Intimate_AnalContour", 0.31);
  store.setAgePreset("61–70");
  const intimate = store.getState().modules.intimate.parameters;
  assert.equal(intimate.Intimate_LabiaVolume, 0.52);
  assert.equal(intimate.Intimate_AnalContour, 0.31);
});


test("manual areola and nipple settings persist across age presets", () => {
  const store = new AnatomyStore();
  store.setParameter("breast", "Breast_AreolaSize", 0.44);
  store.setParameter("breast", "Breast_NippleProjection", 0.62);
  store.setAgePreset("61–70");
  const breast = store.getState().modules.breast.parameters;
  assert.equal(breast.Breast_AreolaSize, 0.44);
  assert.equal(breast.Breast_NippleProjection, 0.62);
});
