/**
 * Maps supported height and weight values to normalized anatomy morphs.
 * BMI is used only as a geometric control signal, not as a body-composition estimate.
 */
export function calculateBodyMorphs(heightCm, weightKg) {
  if (!Number.isFinite(heightCm) || heightCm < 110 || heightCm > 250) throw new RangeError("Height must be 110–250 cm");
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 450) throw new RangeError("Weight must be 30–450 kg");
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const t = Math.max(0, Math.min(1, (bmi - 17) / 130));
  const fullness = t * t * (3 - 2 * t);
  const abdominalBias = Math.max(0, Math.min(1, (bmi - 24) / 110));
  return {
    Body_TorsoVolume: 0.10 + fullness * 0.78,
    Body_ArmVolume: 0.10 + fullness * 0.70,
    Body_LegVolume: 0.14 + fullness * 0.72,
    Abdomen_Protrusion: 0.04 + fullness * 0.82,
    Abdomen_Laxity: 0.03 + abdominalBias * 0.58,
    Abdomen_FoldDepth: 0.02 + abdominalBias * 0.62,
    Waist_Width: 0.16 + fullness * 0.80,
    Hip_Width: 0.24 + fullness * 0.70,
    Breast_Volume: 0.18 + fullness * 0.62,
    Buttock_Projection: 0.16 + fullness * 0.68
  };
}
