import test from "node:test";
import assert from "node:assert/strict";
import { calculateBodyMorphs } from "../src/engine/body-profile.js";

test("body morph profile increases with weight at a fixed height", () => {
  const light = calculateBodyMorphs(165, 50);
  const medium = calculateBodyMorphs(165, 100);
  const heavy = calculateBodyMorphs(165, 250);
  for (const key of ["Body_TorsoVolume", "Body_ArmVolume", "Body_LegVolume", "Abdomen_Protrusion", "Waist_Width", "Hip_Width"]) {
    assert.ok(light[key] < medium[key], key);
    assert.ok(medium[key] < heavy[key], key);
  }
});

test("body morph profile responds to height at the same weight", () => {
  const shorter = calculateBodyMorphs(150, 100);
  const taller = calculateBodyMorphs(200, 100);
  assert.ok(shorter.Body_TorsoVolume > taller.Body_TorsoVolume);
  assert.ok(shorter.Abdomen_Protrusion > taller.Abdomen_Protrusion);
});

test("body morph profile supports the full 30–450 kg range", () => {
  const minimum = calculateBodyMorphs(165, 30);
  const veryHeavy = calculateBodyMorphs(165, 250);
  const maximum = calculateBodyMorphs(165, 450);
  assert.ok(maximum.Body_TorsoVolume > minimum.Body_TorsoVolume);
  assert.ok(maximum.Body_TorsoVolume > veryHeavy.Body_TorsoVolume);
  assert.ok(maximum.Abdomen_FoldDepth > veryHeavy.Abdomen_FoldDepth);
  assert.ok(maximum.Abdomen_FoldDepth > minimum.Abdomen_FoldDepth);
});

test("body morph profile rejects out-of-range dimensions", () => {
  assert.throws(() => calculateBodyMorphs(109, 60), RangeError);
  assert.throws(() => calculateBodyMorphs(251, 60), RangeError);
  assert.throws(() => calculateBodyMorphs(165, 29), RangeError);
  assert.throws(() => calculateBodyMorphs(165, 451), RangeError);
});
