# Female Human Digital

[![Project checks](https://github.com/wmelda336-ops/Female-Human-Digital/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wmelda336-ops/Female-Human-Digital/actions/workflows/ci.yml)

A browser-based, single-model 3D human anatomy project. This README is the public-facing project dashboard for tracking what has been built and opening the latest generated test assets.

## View the project and work results

| Destination | What you can see |
|---|---|
| [Repository source](https://github.com/wmelda336-ops/Female-Human-Digital) | Project code and documentation |
| [Latest automated checks](https://github.com/wmelda336-ops/Female-Human-Digital/actions) | Test, build, Blender generation and audit logs |
| [Latest Blender prototype run](https://github.com/wmelda336-ops/Female-Human-Digital/actions/runs/53118907375) | Generation logs and downloadable prototype artifact |
| [Project plan](docs/PROJECT_PLAN.md) | Development roadmap |
| [Anatomy specification](docs/ANATOMY_SPECIFICATION.md) | Scope and anatomy requirements |

**Live interactive website:** Not published yet. The repository is private and GitHub Pages / a web deployment has not been configured. The Actions links above let you inspect the current build results without presenting an unfinished demo as a working website.

## Latest generated prototype

The latest verified GitHub Actions run (1 January 2027) successfully generated and uploaded these files:

- `fhd_base_mesh_prototype.blend` — editable Blender project.
- `fhd_base_mesh_prototype.glb` — browser-oriented 3D export.
- `fhd_blender_asset_audit.json` — structural audit report.

Download them from the [fhd-blender-prototype artifact](https://github.com/wmelda336-ops/Female-Human-Digital/actions/runs/53118907375).

### Structural audit snapshot

| Check | Result |
|---|---:|
| Mesh objects | 1 |
| Vertices | 8,136 |
| Faces | 8,126 |
| UV map | Present |
| Armature | Present |
| Armature modifier | Present |
| Shape keys | 18 required targets present |
| Vertices without weights | 0 |
| Vertices with more than 4 influences | 0 |
| Weight normalization | **Passed — 0 non-normalized vertices** |
| Overall structural asset gate | **Passed** |

The prototype is a technical milestone, not a finished photorealistic or medically validated model. Structural checks now pass, including weight normalization. Deformation behavior, silhouette, topology and visual anatomy still require visual review.

## Project goals

- One persistent adult female digital-human model.
- Four editable age presets: 20–30, 40–50, 51–60, and 61–70.
- Fourteen anatomy modules with manual editing, per-section Lock/Unlock, and reset controls.
- 360° 3D viewing with responsive Android and desktop support.
- Real-time updates driven by a production GLB/GLTF asset, rigging, morph targets, and PBR materials.

## Current development status

| Area | Status |
|---|---|
| Website foundation and automated build | Passing |
| Anatomy module and age-preset configuration | Implemented in project foundation; integration testing continues |
| Blender prototype generation | Generated |
| GLB export | Generated |
| Required 18 morph targets | Present in Blender prototype |
| Armature and UV map | Present |
| Normalized skin weights | Passed structural audit |
| Visual/anatomical quality review | In progress |
| Production model integration | Not complete |
| Public live website | Not deployed |

## Development

See [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) and [docs/ANATOMY_SPECIFICATION.md](docs/ANATOMY_SPECIFICATION.md).

## Blender prototype pipeline

The Blender 4.x generator is available at `tools/blender/build_base_mesh.py`. The audit script is `tools/blender/audit_base_mesh.py`. See [the Blender pipeline guide](docs/BLENDER_BASE_MESH_PIPELINE.md) for checks and known limitations.

Large `.blend` and `.glb` files are distributed as GitHub Actions artifacts during development. They should be stored using Git LFS or GitHub Releases when a durable production asset release is ready.
