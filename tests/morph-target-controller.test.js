import test from "node:test";
import assert from "node:assert/strict";
import { MORPH_TARGETS, MorphTargetController } from "../src/engine/morph-target-controller.js";

test("morph registry contains the required core anatomy groups", () => {
  for (const key of ["face", "body", "breast", "abdomen", "waist-hip", "buttock"]) {
    assert.ok(Array.isArray(MORPH_TARGETS[key]));
  }
});

test("morph target names are unique", () => {
  const all = Object.values(MORPH_TARGETS).flat();
  assert.equal(new Set(all).size, all.length);
});

test("every registered target has a module owner", () => {
  assert.ok(MORPH_TARGETS.abdomen.includes("Abdomen_Protrusion"));
  assert.ok(MORPH_TARGETS.breast.includes("Breast_Volume"));
  assert.ok(MORPH_TARGETS.face.includes("Face_JawWidth"));
});

test("controller applies a morph to every mesh exposing the same target", () => {
  const makeMesh = () => ({
    isMesh: true,
    morphTargetDictionary: { Face_JawWidth: 0 },
    morphTargetInfluences: [0]
  });
  const first = makeMesh();
  const second = makeMesh();
  const root = { traverse(callback) { callback(first); callback(second); } };
  const controller = new MorphTargetController(root);
  assert.equal(controller.set("Face_JawWidth", 0.65), true);
  assert.equal(first.morphTargetInfluences[0], 0.65);
  assert.equal(second.morphTargetInfluences[0], 0.65);
});


test("identity module exposes the age-related skin morph controls", () => {
  assert.deepEqual(MORPH_TARGETS.identity, ["Skin_FineWrinkle", "Skin_Laxity"]);
});

test("skin morph controls bind and update loaded meshes", () => {
  const mesh = {
    isMesh: true,
    morphTargetDictionary: { Skin_FineWrinkle: 0, Skin_Laxity: 1 },
    morphTargetInfluences: [0, 0]
  };
  const root = { traverse(callback) { callback(mesh); } };
  const controller = new MorphTargetController(root);
  assert.equal(controller.set("Skin_FineWrinkle", 0.3), true);
  assert.equal(controller.set("Skin_Laxity", 0.6), true);
  assert.deepEqual(mesh.morphTargetInfluences, [0.3, 0.6]);
});


test("neck, back, limbs, hands and feet expose prototype deformation controls", () => {
  assert.deepEqual(MORPH_TARGETS.neck, ["Neck_Width", "Neck_Length"]);
  assert.deepEqual(MORPH_TARGETS.back, ["Back_UpperVolume", "Back_LumbarCurve"]);
  assert.deepEqual(MORPH_TARGETS.limbs, ["Limb_ArmLength", "Limb_LegLength"]);
  assert.deepEqual(MORPH_TARGETS.hands, ["Hand_Size"]);
  assert.deepEqual(MORPH_TARGETS.feet, ["Foot_Size"]);
});

test("controller binds new extremity and torso targets", () => {
  const names = [
    "Neck_Width", "Neck_Length", "Back_UpperVolume", "Back_LumbarCurve",
    "Limb_ArmLength", "Limb_LegLength", "Hand_Size", "Foot_Size"
  ];
  const dictionary = Object.fromEntries(names.map((name, index) => [name, index]));
  const mesh = { isMesh: true, morphTargetDictionary: dictionary, morphTargetInfluences: names.map(() => 0) };
  const root = { traverse(callback) { callback(mesh); } };
  const controller = new MorphTargetController(root);
  names.forEach((name, index) => assert.equal(controller.set(name, (index + 1) / 10), true));
  assert.deepEqual(mesh.morphTargetInfluences, names.map((_, index) => (index + 1) / 10));
});


test("hair module exposes length and volume controls backed by morph targets", () => {
  assert.deepEqual(MORPH_TARGETS.hair, ["Hair_Length", "Hair_Volume"]);
  const mesh = {
    isMesh: true,
    morphTargetDictionary: { Hair_Length: 0, Hair_Volume: 1 },
    morphTargetInfluences: [0, 0]
  };
  const controller = new MorphTargetController({ traverse(callback) { callback(mesh); } });
  assert.equal(controller.setModule("hair", { Hair_Length: 0.7, Hair_Volume: 0.4 }).every((item) => item.applied), true);
  assert.deepEqual(mesh.morphTargetInfluences, [0.7, 0.4]);
});


test("intimate module exposes the five external anatomy prototype morphs", () => {
  assert.deepEqual(MORPH_TARGETS.intimate, [
    "Intimate_PubicMound", "Intimate_LabiaVolume", "Intimate_ClitoralContour",
    "Intimate_PerinealContour", "Intimate_AnalContour"
  ]);
  const names = MORPH_TARGETS.intimate;
  const dictionary = Object.fromEntries(names.map((name, index) => [name, index]));
  const mesh = { isMesh: true, morphTargetDictionary: dictionary, morphTargetInfluences: names.map(() => 0) };
  const controller = new MorphTargetController({ traverse(callback) { callback(mesh); } });
  assert.equal(controller.set("Intimate_LabiaVolume", 0.6), true);
  assert.equal(mesh.morphTargetInfluences[1], 0.6);
});


test("breast module exposes areola and nipple anatomy morph controls", () => {
  assert.ok(MORPH_TARGETS.breast.includes("Breast_AreolaSize"));
  assert.ok(MORPH_TARGETS.breast.includes("Breast_NippleProjection"));
  assert.ok(MORPH_TARGETS.breast.includes("Breast_NippleSize"));
  const names = ["Breast_AreolaSize", "Breast_NippleProjection", "Breast_NippleSize"];
  const mesh = {
    isMesh: true,
    morphTargetDictionary: Object.fromEntries(names.map((name, index) => [name, index])),
    morphTargetInfluences: [0, 0, 0]
  };
  const controller = new MorphTargetController({ traverse(callback) { callback(mesh); } });
  assert.equal(controller.set("Breast_AreolaSize", 0.4), true);
  assert.equal(mesh.morphTargetInfluences[0], 0.4);
});
