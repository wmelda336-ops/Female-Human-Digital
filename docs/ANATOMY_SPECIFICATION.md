# Anatomy Specification

## Model policy
- One persistent adult female digital-human model.
- Full-body, head-to-toe presentation.
- General Indonesian appearance without assigning a specific ethnicity or regional identity.
- Four age presets: 20–30, 40–50, 51–60, and 61–70.
- Presets are editable starting points; natural individual variation must remain possible.
- Every section remains manually editable after a preset is applied.

## Shared controls
- Age Preset
- Anatomy Editor
- Manual Override
- Lock / Unlock per section
- Real-Time Preview
- Reset Section
- Reset Age
- Reset All

## Anatomy modules
1. Identity & Base Characteristics
2. Facial Anatomy
3. Body Anatomy
4. Breast Anatomy, including nipple and areola
5. Abdominal Anatomy
6. Waist & Hip Anatomy
7. Neck Anatomy
8. Back Anatomy
9. Buttock Anatomy
10. Arm & Leg Anatomy
11. Hand Anatomy
12. Foot Anatomy
13. Intimate External Anatomy, including vulva and anus/perianal submodule
14. Hair & Body Hair Anatomy

## Editing principles
- Provide independent controls where anatomically appropriate, including right/left controls for paired structures.
- Preserve coherent anatomical relationships and avoid mesh intersections or implausible deformations.
- Skin tone should harmonize across face and body while allowing natural regional variation.
- Skin surface controls may include pores, fine wrinkles, folds, pigmentation, stretch marks, scars, and roughness.
- Hair controls may include visibility, density, length, thickness, color, texture, direction, and distribution by region.
- Intimate anatomy represents adult external anatomy and natural variation; do not impose a single ideal appearance or infer details not supported by the model asset.

## Viewer requirements
- 360-degree rotation, zoom, pan, and front/back/side views.
- Responsive operation on Android and desktop.
- Runtime changes must be visibly connected to mesh, morph, rig, or material controls; state-only sliders do not count as completed anatomy editing.

## Validation
- Preset application and manual override behavior.
- Lock/unlock protection against automatic changes.
- Reset Section, Reset Age, and Reset All behavior.
- Bilateral control behavior.
- Mesh topology, UV, rig, skin weights, morph targets, materials, and visual deformation QA.
- Responsive performance and WebGL recovery.
