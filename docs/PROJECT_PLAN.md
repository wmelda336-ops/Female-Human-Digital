# Project Plan

## Product direction
Build one persistent adult female digital-human model in a responsive browser application. The same model is edited across all age presets; presets are starting configurations, not separate profiles or models.

## Core experience
1. Dashboard and model status.
2. 3D viewer: orbit/360-degree rotation, zoom, pan, front/back/left/right views.
3. Age preset selector: 20–30, 40–50, 51–60, 61–70.
4. Fourteen anatomy modules with editable parameters.
5. Material and skin editor, hair editor, and configuration controls.
6. Per-section Lock/Unlock, Manual Override, Reset Section, Reset Age, and Reset All.

## Architecture direction
- Three.js and WebGL for rendering.
- GLB/GLTF as the runtime asset format.
- Rigging and normalized skin weights for articulated movement.
- Morph targets for controlled shape changes.
- PBR materials and UV texture maps for skin and surface detail.
- Data-driven anatomy modules and age presets, separated from rendering.

## Delivery phases
- Phase 1: repository structure, specification, and development checks.
- Phase 2: responsive viewer shell and asset diagnostics.
- Phase 3: integrate and audit a continuous production mesh, UVs, armature, weights, and morph targets.
- Phase 4: connect anatomy controls to visible mesh/material changes.
- Phase 5: age presets, locks, manual overrides, reset behavior, and validation.
- Phase 6: Android/desktop QA and release packaging.

## Quality gates
Do not mark production-ready until the GLB has valid UVs, a usable rig, normalized skin weights, required morph targets, working materials, and successful visual QA. Anatomy and age presets must be reviewed as descriptive editable controls, not universal biological claims.

## Asset storage
Use Git LFS or GitHub Releases for large .blend/.glb assets. Keep source code, JSON configuration, tests, and documentation in normal Git history.
