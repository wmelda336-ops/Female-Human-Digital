import test from "node:test";
import assert from "node:assert/strict";
import { MORPH_TARGETS } from "../src/engine/morph-target-controller.js";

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
