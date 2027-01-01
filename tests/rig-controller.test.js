import test from "node:test";
import assert from "node:assert/strict";
import { RigController } from "../src/engine/rig-controller.js";

function createRig() {
  const bones = [];
  for (const side of ["Left", "Right"]) {
    for (let index = 1; index <= 5; index++) {
      bones.push({ isBone: true, name: side + "Finger_" + index, rotation: { x: 0 } });
    }
    bones.push({ isBone: true, name: side + "Thumb", rotation: { x: 0 } });
  }
  return { bones, root: { traverse(callback) { bones.forEach(callback); } } };
}

test("finger curl applies to all six digit bones on the selected hand", () => {
  const { bones, root } = createRig();
  const controller = new RigController(root);
  assert.equal(controller.setFingerCurl("Left", 0.5), 6);
  const left = bones.filter((bone) => bone.name.startsWith("Left"));
  const right = bones.filter((bone) => bone.name.startsWith("Right"));
  assert.ok(left.every((bone) => Math.abs(bone.rotation.x - 0.575) < 1e-9));
  assert.ok(right.every((bone) => bone.rotation.x === 0));
});

test("finger curl clamps values and reports missing hands", () => {
  const { bones, root } = createRig();
  const controller = new RigController(root);
  assert.equal(controller.setFingerCurl("Right", 2), 6);
  assert.ok(bones.filter((bone) => bone.name.startsWith("Right")).every((bone) => Math.abs(bone.rotation.x - 1.15) < 1e-9));
  assert.equal(controller.setFingerCurl("Unknown", 0.5), 0);
});


test("individual thumb and finger curl changes only the selected bone", () => {
  const { bones, root } = createRig();
  const controller = new RigController(root);
  assert.equal(controller.setDigitCurl("LeftFinger_3", 0.4), true);
  const selected = bones.find((bone) => bone.name === "LeftFinger_3");
  const other = bones.find((bone) => bone.name === "LeftFinger_2");
  assert.ok(Math.abs(selected.rotation.x - 0.46) < 1e-9);
  assert.equal(other.rotation.x, 0);
  assert.equal(controller.setDigitCurl("MissingBone", 0.5), false);
});


test("toe curl uses the same digit rig controller without changing finger bones", () => {
  const bones = [{ isBone: true, name: "LeftToe_1", rotation: { x: 0 } }, { isBone: true, name: "RightFinger_1", rotation: { x: 0 } }];
  const controller = new RigController({ traverse(callback) { bones.forEach(callback); } });
  assert.equal(controller.setDigitCurl("LeftToe_1", 0.6), true);
  assert.ok(Math.abs(bones[0].rotation.x - 0.69) < 1e-9);
  assert.equal(bones[1].rotation.x, 0);
});


test("MPFB rig curls all three segments for each digit on one hand", () => {
  const bones = [];
  for (const side of ["L", "R"]) {
    for (let digit = 1; digit <= 5; digit++) {
      for (let segment = 1; segment <= 3; segment++) {
        bones.push({ isBone: true, name: `finger${digit}-${segment}.${side}`, rotation: { x: 0 } });
      }
    }
  }
  const controller = new RigController({ traverse(callback) { bones.forEach(callback); } });
  assert.equal(controller.setFingerCurl("Left", 0.5), 15);
  const left = bones.filter((bone) => bone.name.endsWith(".L"));
  const right = bones.filter((bone) => bone.name.endsWith(".R"));
  assert.equal(left.length, 15);
  assert.ok(left.every((bone) => bone.rotation.x > 0));
  assert.ok(right.every((bone) => bone.rotation.x === 0));
  assert.deepEqual(controller.getDiagnostics(), { leftFingerBones: 15, rightFingerBones: 15 });
});


test("MPFB toe controls curl all available segments of the selected toe", () => {
  const bones = [];
  for (const side of ["L", "R"]) {
    for (let segment = 1; segment <= 3; segment++) {
      bones.push({ isBone: true, name: `toe1-${segment}.${side}`, rotation: { x: 0 } });
    }
  }
  const controller = new RigController({ traverse(callback) { bones.forEach(callback); } });
  assert.equal(controller.setDigitCurl("LeftToe_1", 0.5), true);
  assert.ok(bones.filter((bone) => bone.name.endsWith(".L")).every((bone) => bone.rotation.x > 0));
  assert.ok(bones.filter((bone) => bone.name.endsWith(".R")).every((bone) => bone.rotation.x === 0));
});


test("MPFB anatomical finger aliases map to all three digit segments", () => {
  const bones = [];
  for (const side of ["L", "R"]) {
    for (let digit = 1; digit <= 5; digit++) {
      for (let segment = 1; segment <= 3; segment++) {
        bones.push({ isBone: true, name: `finger${digit}-${segment}.${side}`, rotation: { x: 0 } });
      }
    }
  }
  const controller = new RigController({ traverse(callback) { bones.forEach(callback); } });
  assert.equal(controller.setDigitCurl("LeftIndex", 0.5), true);
  assert.ok(bones.filter((bone) => bone.name.startsWith("finger2-") && bone.name.endsWith(".L")).every((bone) => bone.rotation.x > 0));
  assert.ok(bones.filter((bone) => bone.name.endsWith(".R")).every((bone) => bone.rotation.x === 0));
});
