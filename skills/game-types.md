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
| `runner` | slides a running crowd through gates that add or take away runners, then beats a giant | mobile games, sports, anything about "more is better" | `hero`, `start`, `speed`, `gates`, `boss`, `road`, `scenery`, `view` |
| `lane-runner` | runs on three railway tracks through a town, seen from behind: swipe to change track, jump and roll, run over train roofs, collect coins | mobile games, sports, shoes, delivery, anything fast | `hero`, `length`, `speed`, `course`, `obstacles`, `every`, `seed`, `trains`, `city`, `view` |
| `serve-3d` | taps a waiting customer in a 3D diner: the cook makes the dish, the waiter carries it to the table | restaurants, cafes, food delivery, tycoon and idle games | `menu`, `customers`, `looks`, `goal`, `patience`, `waiter`, `chef`, `stations`, `pass`, `things` |
| `side-scroller` | runs and jumps with a paper fox through a 3D forest of folded paper, seen from the side | mobile games, adventure, children, paper and craft products | `ground`, `hanging`, `thorns`, `beetles`, `springs`, `stars`, `loose`, `chase`, `plane`, `night`, `gates`, `goal`, `speed`, `buttons` |

Colours, background, sounds, music and font work the same in all of them: see `art.md`.

Every type is also a mini game with levels: `npm run new -- <name> <type> --mini` (`mini-games.md`). `lane-runner` has no
levels: as a mini game it is endless only.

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
- **Detail (required):** `"detail"` under `"game"` says how much of its mesh every 3D model keeps, and the asset
  engine makes no model without it: `"low"` half (far away, crowds; the smallest files, good for ads), `"mid"` the
  usual, `"high"` all of it, the whole source mesh (close up; real-size people get their whole body, 13,380 points
  instead of 6,000, and the biggest files). One model can choose its own by ending its name in `!low`, `!mid` or
  `!high`, before any `/` moves: `"woman!high/idle,walk"`, `"tree-oak!low"`. The user chooses; tell them that
  high makes bigger files and that an ad network may limit the size (`npm run check` says so).
- **Real sizes:** `"sizes": "real"` under `"game"` gives every model the size it has in life: a table 0.75 m high
  and 1 m across, a fridge 1.8 m, a burger 0.13 m, a car 4.6 m long. Without it each model pack has its own scale,
  and chunky packs make food and furniture two to five times too big. Use it in any game with real-size people, and
  in 2.5D games (their pictures are drawn from the same models). A thing's `size` makes it bigger still. Walls, roads,
  buildings, trees and boats keep their own size. Changing it changes the layout: tables get smaller, so chairs move.
- `avoidEvery: 4` makes one in four something to avoid; higher means fewer.
- `icon` (the counter) is still a picture name, as in the 2D types.
- The assets panel's Variants offers other colours, versions and similar models.

## Characters that move

People with real moves (run, walk, jump, hit, die…), for 3D games. There are two kinds; use one kind in a game:

- **Small and chunky:** `knight`, `barbarian`, `mage`, `ranger`, `rogue` and `rogue-hooded`.
- **Real size** (about 1.6–1.75 m, modern clothes): `woman`, `man`, `woman-sport`, `man-worker`, `woman-office`,
  `waitress` (short skirt), `woman-crop` (crop top with short sleeves and a mini skirt) and `man-older`. They have more moves: also talk, sit, sit-talk, crouch, crouch-walk, dance, push, pick-up, punch, roll,
  sword, shoot, spell, swim, drive and more.

`npm run models -- knight` (or `woman`) lists them and every move. They go in `game.json` like any model name:

- `"knight"` gets the moves idle, walk, run, jump, hit and die.
- `"knight/idle,run,die"` gets only these. Each move adds a few KB; ask for the ones the game plays.
- `"knight:blue/idle,run"` also gives it a blue cape (the hood or scarf on the others; the main clothes on the real-size
  people). Good for teams.
- A wrong move name shows in the preview's bottom line, with the moves there are.
- **Many different people from one file** (real size only): `restyle(copy, { skin: 'dark', hair: 'pink', outfit: 'yellow',
  outfit2: 'white' })` from `parts/characters.js` repaints one copy while the game plays. Skin: fair, light, tan, brown,
  dark; hair: black, brown, chestnut, ginger, blonde, grey, pink, blue, purple; outfit (main colour), outfit2 (its other
  colours, or woman-crop's skirt) and shoes: colour names. It adds nothing to the game's size, so a crowd of 3 bodies and 7 looks gives 21
  people (`serve-3d` does this with `looks` in game.json).
- **Many outfits in one file** (real size only): `woman-wardrobe` and `man-wardrobe` are one body with many pieces:
  tops, bottoms, suits (a whole outfit), shoes and hair styles. After `+` the name lists the pieces the file holds, and the first
  of each kind is worn at the start: `"woman-wardrobe+crop-top,shorts,jeans,sneakers,ponytail,bob/idle,walk"`. Each piece
  adds to the file, so list only the ones the game shows (`npm run models -- woman-wardrobe` lists them all).
  `dress(copy, { top: 'crop-top', bottom: 'jeans', hair: 'bob' })` from `parts/characters.js` changes what one copy wears
  (`suit` is a whole outfit, instead of a top and a bottom; also `shoes`), then `restyle()` colours it (outfit: the
  top or suit, outfit2: the bottom).

In the game's code, `this.moves(model).play('run')` plays a move on a model from `this.addModel()`. idle, walk, run and the
other moves that go on (talk, sit, crouch, dance, swim…) repeat; jump, hit and die play once and stay on their last frame. `play('die', { then: () => … })` does something when
it has ended, and `{ speed: 1.5 }` plays it faster. A game that makes its own copy of a model (as `world-3d` and
`forest-trail` do) uses `copyOf(loaded)` from `parts/characters.js`, then `this.moves(copy, name)`. In `forest-trail`,
a character as the `player` walks and stands by itself.

Moves stay in place: the game moves the character, and the move only moves its arms and legs. Characters face +z, so
in `world-3d` turn 0 faces the camera.

**People that look real** (learned on `serve-3d`; its `src/Serve3DGame.js` has all of these to copy):

- **Smooth walking:** find the way on a grid, then walk a smooth curve through it (not straight lines with sharp
  corners); speed up at the start, slow down before stopping, turn along the way, and play the walk faster or slower
  with the speed, so the feet do not slide.
- **Carrying:** the legs come from walk or idle and the arms are held still from a move that holds them out (`drive`).
  The thing carried follows the hand bones, so it never floats in front of the person.
- **Putting down and picking up:** play the hand move (`pick-up`, backwards for putting down) and let go at the moment
  the hands are lowest, where the hands are. Stand clear of the table's edge first, measured from how far the move
  leans the body forward, so nobody walks into the table and the dish stays where it was put.
- **Busy people:** the staff always do something (prepare at a worktable, walk back to their place); nobody stands
  still for long.

**Size:** each kind of character adds about 200–270 KB to the ad (a real-size person 300–410 KB). Copies of the same one cost nothing: a crowd of 30
knights costs as much as one knight. An ad for a network with a 2 MB limit (Meta) fits about 2 kinds, such as a hero and
a boss; `npm run check` says when it is over.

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

## The runner (`runner`)

A crowd of characters runs down a road by itself. The player slides a finger left and right; each pair of gates across
the road changes the count (`+5`, `-4`, `x2`, `/3`). At the end a giant waits with a strength number: the crowd runs into
it one by one, and wins if any are left when the giant reaches 0. Everything is in `game.json`:

- `hero`: the character the crowd is made of, a moving one with `idle` and `run` (`"knight:blue/idle,run"`), and its
  `height` in metres. `start`: how many at the start. `speed`: metres a second. `maxShown`: most drawn at once (more
  are counted, not drawn: each drawn runner costs speed on a phone).
- `gates`: `{ "at": 18, "left": "+5", "right": "x2" }`, `at` in metres down the road. `+` and `x` are blue, `-` and
  `/` red. The hand always shows the better side.
- `boss`: `model` (a character with `idle`, `hit`, `die`), `height`, `strength`, and `at` (metres; past the last gate).
- `road`: `width`, `color`, `lines`, `grass`. `scenery`: `models` beside the road, one every `every` metres, `seed` for
  another layout. `view`: `tilt` (how much the camera looks down; below 25 shows sky), `across` (metres across the
  screen), `low` (how low the crowd is on the screen). `colors`: `good` and `bad` gates.

How to make a level:

1. **Work out the best path** with the numbers: following the hand takes the better side of each gate. The best count
   at the end must beat `boss.strength`, and a wrong choice or two should not. Sample: 4, +5 = 9, x3 = 27, +10 = 37,
   x2 = 74 against a giant of 50.
2. **A gate every 20 to 25 metres** at `speed` 8 gives a choice every 3 seconds; the sample is won in about 17 s.
3. **Two character kinds at most** (the crowd and the giant): each is about 250 KB, and the ad is about 1.7 MB.

Other rules (things to dodge, coins, a finish line instead of a giant) are code in the project's `src/RunnerGame.js`:
`applyGate(op, n)` works out a gate, `this.stand(model, x, z, turn, size)` puts a model by the road, `this.travelled` is
how far the crowd is, `this.count` how many run.

## The lane runner (`lane-runner`)

An endless-runner kind of game: a person runs by itself down three railway tracks. Swipe left or right to change track, up to
jump, down to roll; on a computer the arrow keys (or W A S D and Space). A hit takes a heart (`limits.tries`), and the runner
goes on. An ad has a finish (`length`). The mini game has no levels: Play starts a run that goes on until the first hit, its
score is the metres, and the best one is kept. Everything is in `game.json`:

- `length`: metres to the finish. `speed`: metres a second at the start, `faster`: how much more after each 100 metres, `top`:
  the most. The mini game has its own in `"endless"`: it starts at 13.5 and never goes over 27.
- `obstacles`: what the way is made of: `train` (go round it), `moving` (a train that comes), `ramp` (up to the roofs, with
  coins), `low` (jump), `high` (roll), and what one picks up: one that pulls the coins to the
  runner (its name is with `obstacles` in `src/LaneRunnerGame.js`, its seconds are the setting of the same name), `board`
  (a surfboard for `board` seconds, which also takes one hit) and `fly` (a jet pack for `fly` metres). Leave one out and it
  never comes.
- `every`: seconds of free running before each obstacle: 1.9 is easy, 1.25 is hard. `seed`: another number, another way.
- `harder`: after how many metres the way is hardest: until then more and more trains and bars come in patterns, with less
  time between them, and there is always a way through. The mini game has 1000 (`"endless": { "harder": 1000 }`; a larger
  number is easier). 0, as in an ad, keeps it as it is. Most of the time
  the coins run right up to a train, so the player has to look.
- `steps`: how likely each part of a pattern is, 1 = as usual, 2 = twice as often, 0 = never: `side` (two tracks closed, the
  open one is the next), `across` (the open one is on the other side), `bar` (the next one, with a bar to jump or roll under),
  `ramp` (the same, then up a ramp, and behind its roof the track is closed: change in the air or swipe down), `bars` (bars in a
  row), `wave` (full tracks, one jumps from train to train).
- `course`: the first rows, written by hand, such as the first moves of an ad: `{ "at": 48, "lanes": ["", "train", "coins"],
  "long": 22 }`. `at` in metres, `lanes` from left to right, `long` in metres for trains, ramps and coins. After the last one
  the way goes on by itself.
- `places`: the places on the way, in turn, each with its metres: `town`, `cutting` (deep, between painted walls), `tunnel`,
  `yard` (containers) and `park`: `[["town", 260], ["tunnel", 90]]`. `city`: the models that stand in them. `hours`: the light,
  `night`, `day` and `sunset`; it changes in every tunnel, and with one of them it stays.
- `hero`: the runner. `"model": "street-girl"` is the file `res/street-girl.glb`. A real-size person of the kit works too, with
  the moves idle, run, jump, roll, die and dance (and surf, surf-low and fly for the board and the jet pack), and its colours in `look` (see "Characters that move"). `height`: metres.
- `trains`, `tints` (the houses) and `track`: colours. `spray`: `false` takes the spray paint away.
- `view`: the camera: `tilt`, how much it looks down, `across`, metres across the screen at the runner, `low`, how low the
  runner stands on it. `finish`: colour, contrast and glow of the whole picture; `false` for none, which is faster.
- `endless`: what is different in the mini game: any of the settings here. It goes inside `"game"`, not in `"mini"`:
  `"game": { "endless": { "speed": 11.5 } }`.

How to make the way of an ad:

1. **A made way can always be won**: one track is free, with time to get there. In a `course` that is up to you: never close all
   three tracks with trains, and leave at least `speed` x 2 metres between two rows. After a `moving` train leave more.
2. **One new thing at a time**: trains first, then bars to jump, then to roll, then ramps, then trains that come.
3. **An ad**: `length` 460 at `speed` 19 takes about 23 seconds.
4. **Meta takes 2 MB at most**, and this ad is about 1.7 MB. Only the models of the places the way comes to are packed: a park or
   a yard before the finish adds about 0.1 MB. Another runner can bring it over the limit: `npm run check` says so.

Other rules are code in the project's `src/LaneRunnerGame.js`: `course.item(kind, lane, at, long)` puts something on the way,
`this.at` is how far the runner is, `src/things.js` draws the signs, the hills and what one picks up, and the
trains, bars, masts and the jet pack are in `res/railway.glb`.

## The diner (`serve-3d`)

A 3D restaurant that fills the screen, with people that move. Customers walk in and sit; a bubble shows the dish they
want. The player taps the customer: the cook walks to the dish's station (the oven, the fridge, the stove), makes it,
puts it on the pass counter; the waiter picks it up, carries it in both hands and puts it on the table. Everything is
in `game.json`:

- `menu`: `{ "model": "burger", "icon": "burger", "from": "stove" }`: the 3D dish, the picture in the bubble, and the
  station it is made at. `stations`: a spot in front of each station and which way to face.
- `waiter` and `chef`: real-size people with `idle`, `walk`, `interact`, `drive` (the arms that hold) and `pick-up`
  (also played backwards to put down). `look` gives the waiter's colours. `pass`: the counter top and where each of them stands.
- `customers`: the bodies, in turn (with `sit-down`, `sit`, `sit-talk`, `stand-up`), and `looks`: their colours, in
  turn. 3 bodies and 7 looks give 21 different people from 3 files. The waiter may use the same body as a customer: one file.
- `things`: the room (walls, tables, chairs, kitchen). A model with `chair` in its name is a seat at the nearest table.
- `goal`, `patience`, `every`, `eat`, `view` (keep the floor reaching the screen edges).

Each person file is about 250 KB. The template's `game.json` has `"networks": {"meta": ...}` with one customer body, so
Meta gets a 1.9 MB file (limit 2 MB) and the others about 2.4 MB with all bodies (Google 0.9 MB). Keep that when you add
people.

A 3D game whose settings have text that is not a model (`"seat": "chair"`, a colour, an icon) lists its real models in
`static models(settings)` in its game class, as `Serve3DGame` does. Without it, every text that matches a model name is
packed into the file.

Other rules (tips, more cooks, a queue at the door) are code in the project's `src/Serve3DGame.js`: `reach()` makes a
person stand at a table top and play a hand move, `putDown()` leaves a dish there, `walk()` follows a smooth path round
the furniture.

## The side scroller (`side-scroller`)

An origami fox runs from left to right through a forest of folded paper, jumps over gaps and thorns, lands on beetles,
picks up stars and wins when it reaches its den. Everything is drawn by code: it needs no model files. A computer plays
with the arrow keys or A and D, and Space; a mouse click also jumps.

The level is lists of numbers in `game.json`. All of them are metres: the first number is always how far along the way,
0 is where the fox starts.

- `ground`: `[from, to, height]`. Where no ground is, there is a gap. `hanging`: the same for a platform on strings, then
  how far it moves sideways and up, and how fast. `loose`: sheets that fall half a second after the fox steps on them.
- `thorns`: `[x, height]`. `beetles`: `[x, height, how far they walk]`. `springs`: `[x, height]`, a big jump.
  `height` here is the height of the ground they stand on.
- `stars`: `[from, to, height, arc, how many]`: a row, or an arc over a jump.
- `chase`: `[start, end of the ground, height]`: a paper ball rolls after the fox. `plane`: `[from, height, to, height, how
  high it flies between]`: a ride over a wide gap. Leave a list empty (`[]`) for a level without it.
- `night`: `[from, to]`: between these two places the sunset turns into a snowy night. `gates`: arches by the path.
- `goal`: where the den is. It must stand on ground that goes on for about 25 metres behind it.
- `buttons`: on touch screens the game shows left, right and jump. `"never"`: the fox runs by itself and a tap
  jumps, which is simpler for an ad. `hookButtons` is the start text when there are buttons.

How to make a level:

1. **Seconds = `goal` / `speed`.** The sample is long, 50 seconds. For a short ad set `goal` to 134: 22 seconds, by day only.
2. **A jump** is about 4.5 metres long and 2.5 high at `speed` 6.2. Keep gaps under 3.5 metres and steps up under 1.6.
   Another `speed` makes jumps longer or shorter, so all gaps change with it.
3. **Leave 6 metres between two dangers**, or the jump over the first one lands in the second.
4. **One new thing at a time**, and a quiet stretch with stars after each hard part.
5. Run `npm run check`: it plays the level by tapping, and loses hearts where the level is unfair.

Another hero is code in the project's `src/fox.js`; `src/paper.js` folds the shapes (`Folds`).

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

