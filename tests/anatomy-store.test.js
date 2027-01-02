import test from "node:test";
import assert from "node:assert/strict";
import { AnatomyStore } from "../src/engine/anatomy-store.js";

test("store starts with one model state, 14 modules and default dimensions", () => {
  const store = new AnatomyStore();
  const state = store.getState();
  assert.equal(Object.keys(state.modules).length, 14);
  assert.equal(state.heightCm, 165);
  assert.equal(state.weightKg, 60);
  assert.equal("activeAgePreset" in state, false);
});

test("height and weight can be updated within supported ranges", () => {
  const store = new AnatomyStore();
  store.setDimensions(190, 92);
  assert.equal(store.getState().heightCm, 190);
  assert.equal(store.getState().weightKg, 92);
  store.setDimensions(110, 30);
  assert.equal(store.getState().heightCm, 110);
  assert.equal(store.getState().weightKg, 30);
  store.setDimensions(250, 450);
  assert.equal(store.getState().heightCm, 250);
  assert.equal(store.getState().weightKg, 450);
});

test("height and weight reject values outside the UI ranges", () => {
  const store = new AnatomyStore();
  assert.throws(() => store.setDimensions(109, 60));
  assert.throws(() => store.setDimensions(251, 60));
  assert.throws(() => store.setDimensions(165, 29));
  assert.throws(() => store.setDimensions(165, 451));
  store.setDimensions(165, 450);
  assert.equal(store.getState().weightKg, 450);
});

test("locked module blocks edits unless manual override is enabled", () => {
  const store = new AnatomyStore();
  store.setLocked("face", true);
  assert.equal(store.setParameter("face", "jawWidth", 0.4), false);
  store.setManualOverride("face", true);
  assert.equal(store.setParameter("face", "jawWidth", 0.4), true);
  assert.equal(store.getState().modules.face.parameters.jawWidth, 0.4);
});

test("grouped body parameters update in one state emission", () => {
  const store = new AnatomyStore();
  let emissions = 0;
  store.subscribe(() => emissions++);
  store.setParameters({
    body: { Body_TorsoVolume: 0.7, Body_LegVolume: 0.6 },
    abdomen: { Abdomen_Protrusion: 0.5 }
  });
  const state = store.getState();
  assert.equal(emissions, 1);
  assert.equal(state.modules.body.parameters.Body_TorsoVolume, 0.7);
  assert.equal(state.modules.body.parameters.Body_LegVolume, 0.6);
  assert.equal(state.modules.abdomen.parameters.Abdomen_Protrusion, 0.5);
});

test("locked anatomy is preserved during grouped body parameter updates", () => {
  const store = new AnatomyStore();
  store.setParameter("abdomen", "Abdomen_Protrusion", 0.33);
  store.setLocked("abdomen", true);
  store.setParameters({ abdomen: { Abdomen_Protrusion: 0.9 }, body: { Body_TorsoVolume: 0.8 } });
  assert.equal(store.getState().modules.abdomen.parameters.Abdomen_Protrusion, 0.33);
  assert.equal(store.getState().modules.body.parameters.Body_TorsoVolume, 0.8);
});

test("reset section clears lock and manual override", () => {
  const store = new AnatomyStore();
  store.setLocked("abdomen", true);
  store.setManualOverride("abdomen", true);
  store.resetModule("abdomen");
  const state = store.getState();
  assert.equal(state.modules.abdomen.locked, false);
  assert.equal(state.modules.abdomen.manualOverride, false);
  assert.deepEqual(state.modules.abdomen.parameters, {});
});

test("reset dimensions restores default height and weight without clearing anatomy edits", () => {
  const store = new AnatomyStore();
  store.setDimensions(180, 85);
  store.setParameter("face", "Face_JawWidth", 0.7);
  store.resetDimensions();
  assert.equal(store.getState().heightCm, 165);
  assert.equal(store.getState().weightKg, 60);
  assert.equal(store.getState().modules.face.parameters.Face_JawWidth, 0.7);
});

test("reset all restores default dimensions and clears module edits", () => {
  const store = new AnatomyStore();
  store.setDimensions(180, 85);
  store.setParameter("face", "Face_JawWidth", 0.7);
  store.resetAll();
  assert.equal(store.getState().heightCm, 165);
  assert.equal(store.getState().weightKg, 60);
  assert.deepEqual(store.getState().modules.face.parameters, {});
});

test("hair and finger controls remain independently editable", () => {
  const store = new AnatomyStore();
  store.setParameter("hair", "Hair_Length", 0.8);
  store.setParameter("hands", "LeftThumb_Curl", 0.65);
  store.setParameter("feet", "LeftToe_1_Curl", 0.7);
  store.setDimensions(172, 68);
  const state = store.getState();
  assert.equal(state.modules.hair.parameters.Hair_Length, 0.8);
  assert.equal(state.modules.hands.parameters.LeftThumb_Curl, 0.65);
  assert.equal(state.modules.feet.parameters.LeftToe_1_Curl, 0.7);
});
