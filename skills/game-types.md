# Game types

Each type is finished and runs on settings alone. All settings go under `"game"` in `game.json`. The full list for a type,
with explanations, is the `static settings` block at the top of the game's `src/*Game.js` (`npm run new` copies it into
`projects/<name>/`). The browser console and
`npm run check` report a name that is wrong.

| Type | The player... | Good for | Main settings |
|---|---|---|---|
| `pop` | taps things that float up | anything; the simplest | `targets`, `avoid`, `goal`, `atOnce`, `speed` |
| `match` | swaps two to line up three | many small products, mobile games | `items`, `collect`, `goal`, `columns`, `rows` |
| `merge` | drags two the same together | products that get better step by step | `chain`, `pieces` |
| `sort` | puts the same ones in one jar | tidy, calm brands, mobile games | `items`, `perJar`, `emptyJars` |
| `catch` | moves a basket under falling things | shops, food | `catcher`, `items`, `avoid`, `goal`, `every`, `speed` |
| `pairs` | finds two cards that match | product ranges, children | `items`, `back` |
| `wipe` | rubs a cover away | cleaning, beauty, showing an offer | `reveal`, `cover`, `tool`, `message`, `enough` |
| `quiz` | answers with pictures | explaining, finding the right product | `questions`, `results` |
| `find` | finds things in a crowd | travel, toys, shops | `target`, `count`, `others`, `total` |
| `stack` | drops layers on a tower | food, parcels, building | `bottom`, `layers`, `top`, `goal`, `speed` |
| `serve` | gives customers what they ask for | cafes, shops, pets | `customers`, `menu`, `goal`, `patience` |
| `pop-3d` | taps 3D models that float up, turning | a real 3D look; products that have a 3D model | `targets`, `avoid`, `avoidEvery`, `icon`, `goal`, `atOnce`, `speed`, `size` |
| `world-3d` | taps things in a 3D place to collect them (a sample: the place is the point) | a room, street, forest or town in 3D, to show or to build other rules in | `things`, `collect`, `ground`, `view`, `play`, `icon` |
| `world-iso` | the same in 2.5D (isometric) | the look of a 3D place in an ad about a quarter of the size; it does not turn | `things`, `collect`, `ground`, `view`, `play`, `icon` |
| `farm-3d` | walks a farm: picks carrots, makes juice, sells it and opens juice stands | farming, idle and tycoon games, food and drink | `stalls`, `prices`, `startCash`, `juicePrice`, `speed`, `models` |
| `forest-trail` | taps the ground to walk a fox through a 3D forest and pick up mushrooms | nature, outdoors, travel, adventure and exploring games | `terrain`, `hills`, `lakes`, `trails`, `scatter`, `things`, `player`, `collect`, `view` |

Colours, background, sounds, music and font work the same in all of them: see `art.md`.

## Difficulty

An ad should be over in 15 to 30 seconds and most people should win, so start easy.

| To make it... | Do this |
|---|---|
| Easier | lower `goal`, more `limits.seconds`, lower `speed`, fewer kinds in `items`, empty `avoid` |
| Harder | the opposite, one change at a time |
| Impossible to lose | `limits.seconds: 0` and `limits.tries: 0` |
| An ad that shows "so close!" | a goal just out of reach, such as `limits.seconds` a little shorter than the time `npm run check` reports |

## Good to know

- `merge`: the pieces at the start are always exactly enough to win. 4 or 5 pictures in `chain` is right.
- `match`: 4 kinds in `items` is easy, 6 is hard. `collect` has to be one of them.
- `stack`: use the flat pictures under "layers" in `library/pictures.png`.
- `find`: choose a `target` that looks different from `others`. Similar colours make it hard.
- `quiz`: for right and wrong answers, mark one answer of each question with `"right": true`. For "Which one are you?",
  give every answer a `"result"` and list a picture for each under `results`; `{result}` in the end card becomes the result.
  Set `limits.tries` to 0 for that kind.
- `wipe`: covers are `mud`, `dust`, `foam`, `ice`, `foil` and `gold`.

## 3D

`pop-3d` uses 3D models instead of pictures in `targets` and `avoid`. The kit has the asset engine make each one the
first time the game runs, as it does pictures.

- **Find a name:** `npm run models -- <words>`, such as `npm run models -- fruit`. It prints the names to write.
- **Simple game props:** `prop-coin`, `prop-gem`, `prop-bomb`, `prop-crate`… (the same command lists them all). For
  something to avoid, use `prop-bomb`: the model `bomb` looks like a pot.
- **Another colour:** `"mug:red"`, `"prop-gem:purple"`. Colours are names from the asset engine's palette (the command
  lists them), not `#hex`. For a brand colour, take the closest name (`red` for a brand red) and tell the user it is
  the closest; the exact colour can still go in `theme` (`art.md`).
- `avoidEvery: 4` makes one in four something to avoid; higher means fewer.
- `icon` (the counter) is still a picture name, as in the 2D types.
- The assets panel's Variants offers other colours, versions and similar models.

## 3D places (`world-3d`)

A place is a list of models on a piece of ground, all in `game.json`. Four come ready: `npm run new -- <name> restaurant-3d`,
`city-3d`, `forest-3d` or `medieval-3d`. For another place, start from the nearest one and change the lists.
Before placing models, read `external/level-design/SKILL.md` and `set-dressing.md`. This holds for `world-iso` too.

- `things` is what stands there, `collect` is what the sample game has the player tap. Each entry is
  `{ "model": "bench", "at": [2, -1], "turn": 90, "up": 0, "size": 1 }`: `at` is metres from the middle of the ground
  (right, then towards the player), `turn` is degrees, `up` is metres off the ground (0.7 is a table top), `size` is times
  its own size. Only `model` and `at` are needed.
- `ground` is `{ "size": [wide, deep], "color", "side" }` in metres. Tall things go at the back (negative `z`, negative `x`),
  or they hide the rest.
- `view` is `{ "turn", "tilt", "sway", "zoom" }`: which way it is seen, from how high, how far it sways, how close.
- Models come in their real size, and some small ones need `size` 2 or more to be seen. Look at the check's picture.
- Find models with `npm run models -- <words>`. Keep to about 15 different models: each one adds to the ad's size, and
  most networks stop at 2 MB. Using a model many times costs nothing.
- **Other rules** (serve the tables, drive the taxi) are code in the project's `src/World3DGame.js`: `this.put(thing)`
  adds a model and returns it, `this.world` holds the place in metres, and `play` in the settings is the part left free
  for the game.

## The farm (`farm-3d`)

A whole idle farm game that plays in about 35 seconds. The player taps where to walk (or drags, as with a joystick).

- **Longer or shorter:** `prices` is what each juice stand costs, `juicePrice` what a bottle earns, `stalls` how many stands
  win the game, `startCash` what the player begins with (the first price makes the first stand free to open).
- **Other looks:** `models` names the model for each part of the farm (`house1`, `tree1`, `cow`, `stall`, `juicer`,
  `carrot`…; the list is in `src/game/Models.ts`). Give only the ones that change: `"models": { "tree1": "pine-1" }`. Scenery
  is sized to fit; the machines, stalls and crates are placed by hand, so another model there needs a look in the preview.
- It is close to the 2 MB most networks allow. Replace models rather than adding more.
- The settings are in `src/game/FarmScene.ts` (`static settings`), and the game's other numbers in `src/game/Config.ts`.

## The forest (`forest-trail`)

A real 3D forest: one terrain (hills, a lake, dirt trails) with the asset engine's trees, rocks and bushes standing on
it. The player taps the ground and the fox walks there round everything in the way; it picks up what it reaches. The
camera follows it. Everything is in `game.json`:

- `terrain`: `size` in metres (30 × 30 is a good forest), colours of grass, dirt, sand and the sides.
- `hills`: `{ "at": [x, z], "radius": 6, "height": 2 }`; a negative height is a dip. `radius` can be `[across, deep]`.
- `lakes`: `{ "at", "radius", "depth" }`; the water fills them up to `water.level`. Sand comes by itself round them.
- `trails`: `{ "points": [[x, z], ...], "width": 1.4 }`: dirt paths. Lead them past the things to pick up.
- `scatter`: many models at once, at random spots in an area: `{ "models": [...], "count", "at", "area": [wide, deep],
  "size": [smallest, largest], "spacing", "seed" }`. They never land in water, on a trail, on what is to be picked up,
  or on the player. Change `seed` for another layout.
- `things`: single models, as in `world-3d`; they stand on the land by themselves, on a lake they float. `"block": false`
  lets the player walk through (flowers, lily pads); a number is how many metres round it are blocked.
- `player`: `model`, `at`, `size`, `speed`. `collect`: what to pick up. `view`: `turn`, `tilt`, `across` (metres across
  the screen), `follow`.

How to lay out a forest:

1. **Trees thick at the edges**, a ring all round (`scatter` along each side), so the land never ends in the picture.
2. **Nothing tall near the camera**: the side towards the player (positive `z`) gets bushes and small rocks only, or the
   trees hide the player.
3. **Open ground in the middle**, with trails that lead from the player's start to each thing to pick up.
4. **Rocks by the water**, a log or a camp as a landmark, a few trees in small groups inside.
5. **Sizes:** the asset engine's models come in different scales. A tree at `size` 1 is about 5 m; `bush-dome-1` needs
   about 3, `mushrooms` 2.6, `fox` 0.9. Look at the preview after adding a model.
6. **Everything to pick up must be reachable.** The game warns `[kit] The player cannot reach ...` when a tree, rock or
   water closes the way; the check shows it as a problem.
7. Keep to about 15 different models: the ad is about 1.4 MB, and most networks stop at 2 MB.

Other rules (chop trees, find animals, a race along the trail) are code in the project's `src/ForestGame.js`:
`this.put(thing)` stands a model on the land, `this.heightAt(x, z)` is the land's height, `this.walk([x, z])` sends the
player there round everything in the way, and `this.route(from, to)` gives the way without walking it.

## 2.5D places (`world-iso`)

The same places as a 2D game: the asset engine draws each model as an isometric picture, so the ad has no 3D in it and
packs to about 0.5 MB. Start with `restaurant-iso`, `city-iso`, `forest-iso` or `medieval-iso`.

`things`, `collect`, `ground` and `play` are written exactly as for `world-3d` above, so a place can move from one type to
the other. `view` has `zoom` and `focus`. `x` goes down and right on the screen, `z` down and left. What draws over
what is decided by layers, then by depth inside a layer: read `isometric.md` before placing models. A `turn` makes one more picture
of the model, so prefer the same few angles. Other rules are code in the project's `src/WorldIsoGame.js`.

## Hex tiles

The asset engine has a full set of hexagon tiles: `hex-grass`, `hex-water`, `hex-coast-1`…`5`, `hex-river-*`,
`hex-road-*`, `hex-grass-sloped-low/high`, and hills, mountains and forests made to sit on one tile (`hills-1-trees`,
`trees-1-large`). No game type uses them yet.

They are for games where the world is a board of cells and the player thinks in steps on it:

| Kind of game | Why hexes fit | Like |
|---|---|---|
| Turn-based strategy | each cell is one move; all 6 neighbours are the same distance away | Civilization, Battle for Wesnoth |
| Kingdom and city builders | one building, field or forest per tile; tiles fit like a puzzle | Dorfromantik, Bad North |
| Board-game and puzzle games | clear cells make the rules easy to see: place, match edges, take land | Catan, Hexcells |
| Tactics | units move some cells and attack the cells next to them | Heroes of Might and Magic |
| World maps in bigger games | regions to travel between | many RPG and strategy maps |

Do **not** build a forest, park or any place a character walks freely from hex tiles: it looks like a board game. Use a
smooth terrain with models on top (`forest-3d`).

A tile is 9 × 10.39 × 4.5 in its own units (flat sides along x, points along z): `"size": 0.2222` makes it 2 m across.
Water tiles are lower (3.6), so they sit below the grass. A hex game type is not built yet: if a user asks for one of
the kinds above, say so and build it in the project's own code from `world-3d`.

