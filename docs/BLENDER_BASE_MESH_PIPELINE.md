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
- Visually validate and refine all generated named morph targets before production use.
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

The audit exits with a non-zero status if any hard gate fails. The current blockout generator creates 26 prototype shape keys. A failed morph/shape-key gate indicates that generation or export needs investigation. A passing structural audit still does not certify anatomy, topology suitability, or deformation quality; those require visual review and pose tests.

## Rig naming contract

The starter armature now uses the runtime contract names for the main chains: `Hips`, `Spine`, `Spine1`, `Spine2`, `Neck`, `Head`, plus `LeftShoulder`, `LeftArm`, `LeftForeArm`, `LeftHand`, `LeftUpLeg`, `LeftLeg`, `LeftFoot`, `LeftToeBase` and the corresponding `Right...` bones. This aligns naming for later pose-controller binding; it does not establish that the rig is production-ready. Bone placement, roll, joint deformation, and weight painting still require Blender review.

## Prototype shape-key library

The generator now creates the 18 named shape keys declared in `src/data/production-asset-manifest.json`: face jaw/cheek/eye/lip blockout controls; shoulder, torso, arm and leg volume; breast volume and ptosis; abdominal protrusion, laxity and fold depth; waist and hip width; buttock projection; and two subtle skin-surface test controls. They are broad Gaussian-based coordinate deformations intended to verify end-to-end morph binding and editor wiring.

These are **not finished anatomical morphs**. The current blockout has a simplified head and body silhouette; the keys need visual inspection, sculpt refinement, bilateral symmetry review and deformation tests. `Skin_FineWrinkle` and `Skin_Laxity` are only placeholder geometry tests; final skin aging should primarily use authored PBR texture maps and carefully controlled displacement where appropriate.

After running the generator, inspect the Shape Keys panel and test each key at 0, 0.5 and 1.0. Then run the structural audit. GitHub Actions has executed the generator and structural audit successfully. This verifies file generation and the declared structural gates only; it does not approve the visual result.


## GitHub Actions Blender run

The GitHub Actions workflow now installs Blender on an Ubuntu runner, executes the headless base-mesh generator, checks that the `.blend` and `.glb` outputs exist, and runs the structural audit. The generated prototype and audit JSON are uploaded as a workflow artifact when available. The audit step is temporarily non-blocking so its report can be inspected while automatic weights and prototype geometry are being refined. This CI run is a technical smoke test, not a visual or anatomical approval.


## Procedural surface prototype update

The generator now assigns a named skin material with a subtle procedural Noise-to-Bump shader and creates a separate scalp-cap mesh plus a low-density set of curved strand meshes. Both hair objects are weighted fully to the `Head` vertex group, have armature modifiers, and are exported with the GLB. The audit checks for normalized hair weights and an armature modifier. The structural audit checks that hair geometry and material slots exist.

These additions are preview foundations only:
- the skin microtexture is shader-generated, not a baked UV base-color/normal/roughness texture set;
- the scalp groom is a sparse prototype and does not represent realistic strand density, hairline refinement, or body-hair distribution; a render review also found that the initial scalp-cap boundary obscured the face, so its coverage is being raised and must be re-rendered;
- the hair meshes are weighted to the `Head` bone for head-following deformation, but still require visual pose testing;
- final visual quality, collisions, topology, and material response require Blender review.
\n\n## Head and scalp-cap preview correction\n\nThe first generated front/side preview showed the scalp cap extending too far down over the head and obscuring the face blockout. The generator now raises the cap boundary and shortens the strand distribution range. The preview camera also includes separate hair meshes in its framing. Re-render and inspect both views before treating this correction as visually accepted.\n

## Silhouette and extremity refinement

The January 2027 refinement narrows the prototype's shoulder/arm and lower-leg masses, shortens the neck blockout, softens the breast-volume ellipsoids, and adds separately weighted finger, thumb and toe meshes. The structural audit now checks that the expected digit geometry is present. These are silhouette improvements only: the hands and feet still need sculpted joints, nails, palm creases, arches, and pose/deformation QA; the face and skin still need production sculpting and authored texture maps.
