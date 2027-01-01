# Female Human Digital

A browser-based, single-model 3D human anatomy project.

## Project goals
- One persistent adult female digital-human model.
- Four editable age presets: 20–30, 40–50, 51–60, and 61–70.
- Fourteen anatomy modules with manual editing, per-section Lock/Unlock, and reset controls.
- 360° 3D viewing with responsive Android and desktop support.
- Real-time updates driven by a production GLB/GLTF asset, rigging, morph targets, and PBR materials.

## Current status
This repository is the source-of-truth starting point. The production 3D model is **not yet integrated**. Do not describe the prototype as photorealistic or medically validated until it passes the asset and visual QA gates.

## Development
See docs/PROJECT_PLAN.md and docs/ANATOMY_SPECIFICATION.md.

## Asset policy
Large .blend and .glb files should be stored using Git LFS or GitHub Releases rather than committed as ordinary source files.

## Blender prototype pipeline
A Blender 4.x prototype generator is available at `tools/blender/build_base_mesh.py`. Run it locally in Blender to create a preliminary continuous-surface mesh, starter armature, and GLB export under `build/`. This generated asset is a technical prototype only: inspect topology, silhouette, automatic weights, and deformations before any production use. It is not photorealistic or medically validated.


### Blender asset audit

After generating a Blender prototype, run `blender -b build/fhd_base_mesh_prototype.blend --python tools/blender/audit_base_mesh.py` to produce a structural audit report. See [the Blender pipeline guide](docs/BLENDER_BASE_MESH_PIPELINE.md) for the checks and known prototype limitations.
