const HAND_BONES = {
  Left: ["LeftFinger_1", "LeftFinger_2", "LeftFinger_3", "LeftFinger_4", "LeftFinger_5", "LeftThumb"],
  Right: ["RightFinger_1", "RightFinger_2", "RightFinger_3", "RightFinger_4", "RightFinger_5", "RightThumb"]
};

export class RigController {
  constructor(root) {
    this.bones = new Map();
    root?.traverse?.((node) => {
      if (node.isBone && node.name) this.bones.set(node.name, node);
    });
  }

  setFingerCurl(side, value) {
    const names = HAND_BONES[side];
    if (!names || !Number.isFinite(value)) return 0;
    const angle = Math.max(0, Math.min(1, value)) * 1.15;
    let applied = 0;
    for (const name of names) {
      const bone = this.bones.get(name);
      if (!bone) continue;
      bone.rotation.x = angle;
      applied += 1;
    }
    return applied;
  }

  getDiagnostics() {
    return {
      leftFingerBones: HAND_BONES.Left.filter((name) => this.bones.has(name)).length,
      rightFingerBones: HAND_BONES.Right.filter((name) => this.bones.has(name)).length
    };
  }
}
