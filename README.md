# Female Human Digital

[![Project checks](https://github.com/wmelda336-ops/Female-Human-Digital/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wmelda336-ops/Female-Human-Digital/actions/workflows/ci.yml)

A browser-based, single-model 3D human anatomy project. This README is the project dashboard for tracking development and opening the preview when deployment is available.

## View the project and work results

| Destination | What you can see |
|---|---|
| [Preview website](https://wmelda336-ops.github.io/Female-Human-Digital/) | GitHub Pages preview; deployment must complete successfully before it becomes available |
| [Repository source](https://github.com/wmelda336-ops/Female-Human-Digital) | Project code and documentation |
| [Latest automated checks](https://github.com/wmelda336-ops/Female-Human-Digital/actions) | Test, build, Blender generation and deployment logs |
| [Project plan](docs/PROJECT_PLAN.md) | Development roadmap |
| [Anatomy specification](docs/ANATOMY_SPECIFICATION.md) | Scope and anatomy requirements |

**Preview status:** GitHub Actions is configured to build and deploy the preview from the `main` branch after the validation job passes. The preview is an unfinished development version, not a production-ready anatomy application.

## Project goals

- One persistent adult female digital-human model.
- Four editable age presets: 20–30, 40–50, 51–60, and 61–70.
- Fourteen anatomy modules with manual editing, per-section Lock/Unlock, and reset controls.
- 360° 3D viewing with responsive Android and desktop support.
- Real-time updates driven by a production GLB/GLTF asset, rigging, morph targets, and PBR materials.

## Current development status

| Area | Status |
|---|---|
| Website foundation and automated build | Implemented; CI validation required |
| Anatomy module and age-preset configuration | Implemented in project foundation; integration testing continues |
| Blender prototype generation | Generated |
| GLB export | Generated |
| Required morph targets, armature and UV map | Present in prototype; visual deformation review remains |
| Visual/anatomical quality review | In progress |
| Production model integration | Not complete |
| Public live preview | Deployment configured; awaiting successful GitHub Actions deployment |

The prototype is a technical milestone, not a finished photorealistic or medically validated model. Structural checks do not guarantee realistic anatomy or deformation quality.

## Development

See [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) and [docs/ANATOMY_SPECIFICATION.md](docs/ANATOMY_SPECIFICATION.md).

## Blender prototype pipeline

The Blender 4.x generator is available at `tools/blender/build_base_mesh.py`. The audit script is `tools/blender/audit_base_mesh.py`. See [the Blender pipeline guide](docs/BLENDER_BASE_MESH_PIPELINE.md) for checks and known limitations.

Large `.blend` and `.glb` files are distributed as GitHub Actions artifacts during development. They should be stored using Git LFS or GitHub Releases when a durable production asset release is ready.
