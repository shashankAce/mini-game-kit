# Source

- Repository: https://github.com/0xheycat/isometric-game-skills
- Commit: `6d2ddb08f2aac81005b62a3e5ebc9caeefc4dd8d`
- License: MIT (`LICENSE`)
- Downloaded: 2026-12-14
- Included: all 21 upstream skill folders and their references, examples, and bundled helper scripts

The art workflows target ComfyUI/SDXL, while the rendering skills target Canvas2D or Godot.
They are not Mini Game Engine API instructions. Follow the kit's engine guide and asset rules.
The upstream terrain examples mention named commercial games as style references; do not
imitate those styles.

The helper scripts were reviewed but not executed. `build_workflow.py` writes to a fixed
`/data/` path, and `build_assets.py` removes stale PNGs from its cleaned output directory;
inspect their paths before running them.
