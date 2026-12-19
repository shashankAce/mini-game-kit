# Skills from elsewhere

This kit covers its own engine, games and ad rules. For the rest, good skills exist already. They are optional, are not part
of this kit, and need the user's yes before you install them.

| For | Skill | Licence | Needs |
|---|---|---|---|
| Three.js code: models, light, materials, speed | [three-best-practices](external/three-best-practices/) (upstream: [three-agent-skills](https://github.com/emalorenzo/three-agent-skills)) | MIT in skill metadata and upstream README | nothing |
| Making 3D models from words or a picture | [3d-model-generation](external/eachlabs-image-edit/) (upstream: [eachlabs/skills](https://github.com/eachlabs/skills)) | MIT stated in upstream README | an eachlabs key and paid credit |
| Making a game feel lively | [game-feel alternatives](external/game-feel/) (upstream: [claude-setup](https://github.com/yverse-studio/claude-setup)) | MIT | nothing |
| Isometric / 2.5D art and asset workflow | [isometric-game-skills](external/isometric-game-skills/skills/using-isometric-skills/SKILL.md) (upstream: [0xheycat/isometric-game-skills](https://github.com/0xheycat/isometric-game-skills)) | MIT | ComfyUI and an SDXL-capable GPU for local image generation; Pillow for bundled processing scripts |

More can be found at [skillsclaude.org](https://skillsclaude.org/),
[claudemarketplaces.com](https://claudemarketplaces.com/) and the
[claude-skill-registry](https://majiayu000.github.io/claude-skill-registry/skills/).

**Before installing any skill:** read its `SKILL.md` and every script that comes with it, and check its licence at the
original repo. [Snyk found](https://snyk.io/articles/top-claude-skills-3d-modeling-game-dev-shader-programming/) serious
security flaws in 13% of the skills it tested.

## Using the results here

- **The kit wins when they disagree.** Those skills do not know this engine or the ad network rules. Skip advice about React,
  Unity, or loading files from the internet.
- **Isometric game skills:** use the art direction, sprite, terrain, and asset-processing guidance, but their Canvas2D and
  Godot rendering steps are not Mini Game Engine instructions. Never imitate a named game's visual style.
- **Real 3D games:** Mini Game Engine supports Three.js through `mini-game-engine/3d`. The playable shell passes engine options
  from `startGame(..., { engine })`; use `node_modules/mini-game-engine/AI_GUIDE.md` and its `skills/3d/` guides for exact
  setup and APIs. Start from the kit's 3D game type `pop-3d` and its base, `parts/3d.js`, instead of a new setup.
  Keep the shell, and run the project's check rather than assuming a standalone engine example is a complete playable.
- **3D models:** take them from the asset engine by name (`npm run models -- <words>`, `game-types.md`). A model of the
  user's own: a self-contained `.glb` file, at most 1 MB, loaded as a `model` asset as the engine's
  `skills/3d/three-integration.md` describes; this keeps it inside the packed playable.
- **3D-like / 2.5D games:** use a built 2D game type with dimensional-looking art. For isometric art, follow the local
  isometric skill router; do not enable real 3D unless the user asks for it.
- **Generated pictures:** no skill or key is needed. Give the user a prompt for a free image generator: `art.md`,
  "A prompt for the user".
