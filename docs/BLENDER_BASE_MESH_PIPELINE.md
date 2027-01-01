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
