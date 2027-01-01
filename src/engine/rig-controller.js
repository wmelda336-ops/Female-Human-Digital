const LEGACY_HAND_BONES = {
  Left: ["LeftFinger_1", "LeftFinger_2", "LeftFinger_3", "LeftFinger_4", "LeftFinger_5", "LeftThumb"],
  Right: ["RightFinger_1", "RightFinger_2", "RightFinger_3", "RightFinger_4", "RightFinger_5", "RightThumb"]
};

// MPFB standard rig: finger1 is the thumb; finger2-5 are index through little finger.
const MPFB_HAND_BONES = {
  Left: [
    ["finger1-1.L", "finger1-2.L", "finger1-3.L"],
    ["finger2-1.L", "finger2-2.L", "finger2-3.L"],
    ["finger3-1.L", "finger3-2.L", "finger3-3.L"],
    ["finger4-1.L", "finger4-2.L", "finger4-3.L"],
    ["finger5-1.L", "finger5-2.L", "finger5-3.L"]
  ],
  Right: [
    ["finger1-1.R", "finger1-2.R", "finger1-3.R"],
    ["finger2-1.R", "finger2-2.R", "finger2-3.R"],
    ["finger3-1.R", "finger3-2.R", "finger3-3.R"],
    ["finger4-1.R", "finger4-2.R", "finger4-3.R"],
    ["finger5-1.R", "finger5-2.R", "finger5-3.R"]
  ]
};

const MPFB_DIGIT_ALIASES = {
  LeftThumb: ["finger1-1.L", "finger1-2.L", "finger1-3.L"],
  LeftIndex: ["finger2-1.L", "finger2-2.L", "finger2-3.L"],
  LeftMiddle: ["finger3-1.L", "finger3-2.L", "finger3-3.L"],
  LeftRing: ["finger4-1.L", "finger4-2.L", "finger4-3.L"],
  LeftLittle: ["finger5-1.L", "finger5-2.L", "finger5-3.L"],
  RightThumb: ["finger1-1.R", "finger1-2.R", "finger1-3.R"],
  RightIndex: ["finger2-1.R", "finger2-2.R", "finger2-3.R"],
  RightMiddle: ["finger3-1.R", "finger3-2.R", "finger3-3.R"],
  RightRing: ["finger4-1.R", "finger4-2.R", "finger4-3.R"],
  RightLittle: ["finger5-1.R", "finger5-2.R", "finger5-3.R"],
  LeftFinger_1: ["finger2-1.L", "finger2-2.L", "finger2-3.L"],
  LeftFinger_2: ["finger3-1.L", "finger3-2.L", "finger3-3.L"],
  LeftFinger_3: ["finger4-1.L", "finger4-2.L", "finger4-3.L"],
  LeftFinger_4: ["finger5-1.L", "finger5-2.L", "finger5-3.L"],
  RightFinger_1: ["finger2-1.R", "finger2-2.R", "finger2-3.R"],
  RightFinger_2: ["finger3-1.R", "finger3-2.R", "finger3-3.R"],
  RightFinger_3: ["finger4-1.R", "finger4-2.R", "finger4-3.R"],
  RightFinger_4: ["finger5-1.R", "finger5-2.R", "finger5-3.R"]
};

export class RigController {
  constructor(root) {
    this.bones = new Map();
    root?.traverse?.((node) => {
      if (node.isBone && node.name) this.bones.set(node.name, node);
    });
  }

  setDigitCurl(boneName, value, multiplier = 1) {
    if (!Number.isFinite(value)) return false;
    const amount = Math.max(0, Math.min(1, value)) * 1.15 * multiplier;
    const direct = this.bones.get(boneName);
    if (direct) {
      direct.rotation.x = amount;
      return true;
    }
    const toeMatch = /^(Left|Right)Toe_([1-5])$/.exec(boneName);
    const names = MPFB_DIGIT_ALIASES[boneName] ?? (toeMatch
      ? [`toe${toeMatch[2]}-1.${toeMatch[1] === "Left" ? "L" : "R"}`, `toe${toeMatch[2]}-2.${toeMatch[1] === "Left" ? "L" : "R"}`, `toe${toeMatch[2]}-3.${toeMatch[1] === "Left" ? "L" : "R"}`]
      : []);
    let applied = 0;
    names.forEach((name, index) => {
      const segment = this.bones.get(name);
      if (!segment) return;
      segment.rotation.x = amount * [0.72, 0.9, 1.0][index];
      applied += 1;
    });
    return applied > 0;
  }

  setFingerCurl(side, value) {
    if (!Number.isFinite(value) || !LEGACY_HAND_BONES[side]) return 0;
    const mpfbGroups = MPFB_HAND_BONES[side];
    const hasMpfbBones = mpfbGroups.some((group) => group.some((name) => this.bones.has(name)));
    if (hasMpfbBones) {
      let count = 0;
      mpfbGroups.forEach((group, digitIndex) => {
        group.forEach((name, segmentIndex) => {
          const segmentMultiplier = digitIndex === 0 ? 0.72 : [0.72, 0.9, 1.0][segmentIndex];
          count += this.setDigitCurl(name, value, segmentMultiplier) ? 1 : 0;
        });
      });
      return count;
    }
    return LEGACY_HAND_BONES[side].reduce(
      (count, name) => count + (this.setDigitCurl(name, value) ? 1 : 0),
      0
    );
  }

  getDiagnostics() {
    const countAvailable = (side) => {
      const mpfb = MPFB_HAND_BONES[side].flat().filter((name) => this.bones.has(name)).length;
      return mpfb || LEGACY_HAND_BONES[side].filter((name) => this.bones.has(name)).length;
    };
    return {
      leftFingerBones: countAvailable("Left"),
      rightFingerBones: countAvailable("Right")
    };
  }
}
