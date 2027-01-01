# Blender Base Mesh Prototype

## Purpose
`tools/blender/build_base_mesh.py` creates a preliminary unified surface using overlapping metaball volumes, converts it to a mesh, performs voxel remeshing, creates a smart UV map, builds a starter armature, attempts automatic weights, and exports `.blend` and `.glb` files.

## Run
Use Blender 4.x on a desktop or a compatible hosted Blender environment:

```bash
blender -b --python tools/blender/build_base_mesh.py
```

The script writes outputs to `build/`.

## Required review before use
- Inspect the full-body silhouette from front, side, and back.
- Check remesh quality, topology density, and surface artifacts.
- Inspect UV islands and texture distortion.
- Verify every vertex is weighted and that weights are normalized.
- Test all major joints with pose changes; automatic weights are not accepted without cleanup.
- Add and visually validate the named morph targets in the production asset.
- Replace the neutral prototype material with a properly authored PBR skin material and maps.

## Limitations
The generator is a blockout/prototype, not a finished anatomical model. It does not create detailed facial features, hands, feet, breasts, genital anatomy, hair grooming, age-related skin details, or a validated morph-target library. It must not be represented as photorealistic or medically validated.


## Automated structural audit

After generating or opening a Blender asset, run:

```bash
blender -b build/fhd_base_mesh_prototype.blend --python tools/blender/audit_base_mesh.py
```

The audit writes `build/fhd_blender_asset_audit.json` and reports:
- mesh, vertex, edge, and face counts;
- UV layers, material slots, armature modifiers, and shape keys;
- vertices with no weights, vertices with more than four influences, and non-normalized weights.

The audit exits with a non-zero status if any hard gate fails. The current blockout generator does not yet create shape keys, so a failed morph/shape-key gate is expected until the production morph library is authored. A passing structural audit still does not certify anatomy, topology suitability, or deformation quality; those require visual review and pose tests.

## Rig naming contract

The starter armature now uses the runtime contract names for the main chains: `Hips`, `Spine`, `Spine1`, `Spine2`, `Neck`, `Head`, plus `LeftShoulder`, `LeftArm`, `LeftForeArm`, `LeftHand`, `LeftUpLeg`, `LeftLeg`, `LeftFoot`, `LeftToeBase` and the corresponding `Right...` bones. This aligns naming for later pose-controller binding; it does not establish that the rig is production-ready. Bone placement, roll, joint deformation, and weight painting still require Blender review.

## Prototype shape-key library

The generator now creates the 18 named shape keys declared in `src/data/production-asset-manifest.json`: face jaw/cheek/eye/lip blockout controls; shoulder, torso, arm and leg volume; breast volume and ptosis; abdominal protrusion, laxity and fold depth; waist and hip width; buttock projection; and two subtle skin-surface test controls. They are broad Gaussian-based coordinate deformations intended to verify end-to-end morph binding and editor wiring.

These are **not finished anatomical morphs**. The current blockout has a simplified head and body silhouette; the keys need visual inspection, sculpt refinement, bilateral symmetry review and deformation tests. `Skin_FineWrinkle` and `Skin_Laxity` are only placeholder geometry tests; final skin aging should primarily use authored PBR texture maps and carefully controlled displacement where appropriate.

After running the generator, inspect the Shape Keys panel and test each key at 0, 0.5 and 1.0. Then run the structural audit. The generator and audit have not been executed in this repository environment yet, so no generated asset or passing audit is being claimed.
