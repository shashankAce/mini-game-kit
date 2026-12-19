# Local external skills

These are pinned, reviewed copies of selected external Agent Skills. Each source folder records
the upstream repository and commit used.

| Local copy | Upstream | Pinned commit |
|---|---|---|
| [three-best-practices](three-best-practices/) | [emalorenzo/three-agent-skills](https://github.com/emalorenzo/three-agent-skills) | `f950f95ae3b13581546e6d6d8b2f88a08eb3e577` |
| [eachlabs-image-edit](eachlabs-image-edit/) | [eachlabs/skills](https://github.com/eachlabs/skills) | `649110cd6a2d4d171dff8556c7c8a601500140e2` |
| [game-feel](game-feel/) | [yverse-studio/claude-setup](https://github.com/yverse-studio/claude-setup) | `d0303705a25bee044346d7031222f244887311b6` |
| [isometric-game-skills](isometric-game-skills/) | [0xheycat/isometric-game-skills](https://github.com/0xheycat/isometric-game-skills) | `6d2ddb08f2aac81005b62a3e5ebc9caeefc4dd8d` |
| [gameplay-design](gameplay-design/) (trimmed) | [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) | `def2d5b2525bde4cfc1a4f4be33049f7a09c60c9` |
| [directing-game-visuals](directing-game-visuals/) | [abagames/agentic-gamedev-skills](https://github.com/abagames/agentic-gamedev-skills) | `23cc9763a2538f66eb0af1b727dcf877b44f07c6` |
| [level-design](level-design/) (trimmed) | [Scouten2/LevelDesignSkill](https://github.com/Scouten2/LevelDesignSkill) | `98608ee943e27617d2db07e75add5714418072b9` |

The upstream links are kept for review and updates. The pinned commit is the version that was
vendored; do not silently replace these files.

The isometric skills are written for ComfyUI/SDXL, Canvas2D, and Godot—not Mini Game Engine.
Use their art workflow as guidance only; consult the engine's guide before writing engine
code. The upstream examples mention named commercial games as style references; do not imitate
those styles. `build_workflow.py` writes to a fixed `/data/` path, and `build_assets.py` removes
stale PNGs from its cleaned output folder, so inspect paths before running either script.
