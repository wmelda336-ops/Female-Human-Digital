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
