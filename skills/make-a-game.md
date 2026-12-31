# Make a game

Follow these steps in order. Most games need no code: only `game.json` changes.

## 1. Find out what to make

**An ad, or a game people come back to?** If it is not clear, ask that first. A game with a menu, levels and saving is a
mini game: read [mini-games.md](mini-games.md) as well, and add `--mini` in step 2.

First, distinguish what the user means by "3D":

- **A 3D game/playable:** real 3D models and a 3D camera. The game type `pop-3d` is one, ready to play on settings
  alone; its models come from the asset engine by name (`game-types.md`, "3D"). For any other 3D game, start from
  `pop-3d` and change its rules in the project's code: it builds on `parts/3d.js`, which already sets up the camera,
  light, background, models and taps. Read that one file of the kit: its methods are the ones to use. Before writing other 3D code, read `node_modules/mini-game-engine/AI_GUIDE.md`, then its
  `skills/3d/` guides. Keep the playable shell.
- **A 3D-like or 2.5D look:** 2D gameplay presented with dimensional-looking art, layering or an isometric view. For an isometric place (a town, a street, a room), the game type is `world-iso` (`game-types.md`, "2.5D places"). Otherwise start with an existing game type and read `art.md`; for isometric art, also follow the local `external/isometric-game-skills/skills/using-isometric-skills/SKILL.md`. Do not turn it into a real 3D scene unless the user asks.
- If the wording does not make the distinction clear, ask: "Do you mean a real 3D scene, or 2D gameplay with a 3D-like look?"

You need two things: **what the brand or game is about**, and **which idea to use**.

- The user knows what they want: take the closest idea from `library/ideas.md`, or the closest type from `game-types.md`.
- The user does not know: ask what their brand sells, then offer **three** ideas from `library/ideas.md` that fit, one line
  each, and say which one you would choose. Show them that file, it has pictures. Do not list all of them.
- The user says "you choose": take the first fitting idea and go on.

If they have a logo, product photo, brand colours or store addresses, ask for them once, before the first version. Go on
without them if not. Later requests do not wait for files: see "Be quick with small changes".

## 2. Make it

```
npm run new -- <name> <idea or game type>          # a playable ad
npm run new -- <name> <idea or game type> --mini   # a mini game: menu, levels, saving, pause
```

For a real 3D game, the type is `pop-3d`, `world-3d` when it happens in a place (a restaurant, a street, a forest, a town), `serve-3d` for a restaurant with a cook and a waiter that move, `farm-3d` for a farm, idle or tycoon game, `side-scroller` for a run-and-jump game seen from the side, or `lane-runner` for an endless runner on three lanes seen from behind. Other 3D rules need code in the project; `game.json` alone cannot turn a 2D
type into a 3D game.

**Then start the live preview yourself, right away, and leave it running**, in the background if your tool can, so the
user watches the game change from the first step. Do not ask them to start it:

```
npm run dev -- <name>
```

It opens the game in the user's browser and reloads it after every saved change. Start it once; if it is already
running, do not start another. Tell the user the address it prints.

Before each change, say in the preview what you are doing, in words the user understands:

```
npm run say -- <name> Making the coins gold
```

A line at the bottom of the game shows it, with what just reloaded and every problem the kit found (a wrong name in
`game.json`, a picture it could not make, the game stopping). If the user says something looks wrong there, read
that line first.

## 2b. Agree on the look first (games with a place)

For a game in a place (a 3D or 2.5D restaurant, shop, street, farm, a tycoon game) or with people that move, agree on
how it looks **before** working on the rules. The user sees an unfinished game and says what to change; that is much
cheaper than changing a finished one. Ask one question at a time, with `npm run choose` where it can show the options.

1. **The world.** Open top or closed room (`set-dressing.md`), and where it is: a city street, a beach, a park, a mall.
   Build the place in `game.json` (`things`), following `set-dressing.md`. Fill the screen: the floor reaches its
   edges, empty corners get props.
2. **Sizes are real.** Put `"sizes": "real"` under `"game"` in `game.json`: every model then has the size it has in
   life, next to people that are real size (`game-types.md`, "3D"). Make something bigger with its `size` only when
   the user asks for it. **Detail:** `"detail"` under `"game"` is required for 3D models (`game-types.md`, "3D"). Ask
   the user: low (smallest files, for ads), mid (the usual) or high (the whole mesh, close up, biggest files).
3. **Show the layout** in the preview and ask: "Does the place look good? What would you change?" Change it and ask
   again until the user says it looks good. A game type built in code shows its place and people before its rules
   are written.
4. **The camera.** Offer two or three views: `npm run choose -- <name> "Which view?" 'Near::{"game":{"view":{...}}}' ...`
   (near and low, further and higher, another side). Keep the floor reaching the screen edges in each.
5. **People and outfits.** Offer looks for the staff and the customers (`game-types.md`, "Characters that move":
   skin, hair, outfit colours). Short sleeves first; long sleeves only when asked.
6. **Props.** Offer two or three sets for the same spots (plants and benches, or shelves and crates).
7. **Then the rules, in small steps.** Add a few things (the customers' wishes, the score, the end), then ask "Does the
   game look good so far?" and go on. Every pick is written in `game.json`, so nothing is chosen twice.

Light cannot be chosen yet: every 3D game has the same light. Say so if asked.

## 3. Make it theirs

Change only `projects/<name>/game.json`:

| What | Where |
|---|---|
| Words at the start | `hook`: at most 5 words, says what to do |
| Words at the end | `endCard.win`, `lose`, `time`: each a `title` and a `text` |
| Store addresses | `store.ios`, `store.android` |
| Words on the button | add `"cta": { "text": "Order now" }`; at most 3 words |
| Colours and background | `game.look`, `game.scene`: names in `library/looks.png` and `library/scenes.png` |
| Pictures | the picture names under `game`: all of them are in `library/pictures.png`. The asset engine makes them the first time the game starts, which takes a few seconds |
| Own logo or product photo | put the file in `projects/<name>/res/` and use `"res/file.png"` as a picture name |
| Difficulty | `limits` and the numbers under `game`: see `game-types.md` |

Never make up an offer, price, prize or health claim. Use what the user gave you, or words that promise nothing.

**Let the user choose what they would see.** When the user has not said which look, scene, pictures or words they
want, do not guess: show them two to four options in the preview and let them click one.

```
npm run choose -- <name> "Which colours?" game.look=candy game.look=night game.look=fresh
npm run choose -- <name> "Which balloons?" 'Fruit::{"game":{"targets":["apple","banana"]}}' 'Gems::{"game":{"targets":["gem"]}}'
```

The preview shows the game once per option, side by side. The command waits for the click, writes the picked option
into `game.json` and prints it. If it prints "None of these", ask what they want or offer others. Pick the options
from the names in `library/looks.png`, `library/scenes.png` and `library/pictures.png`; a problem with an option
shows under it in the preview. Ask one question at a time, only about things the user will see. The question itself
is shown in the preview, so `npm run say` is not needed before it.

**Let the user point at what to change.** The preview has an **Edit** button: the game holds still, the user clicks a
spot in it (a picture, a text, a counter, the background) or drags over an area, and types what to change. Tell them so
once the first version runs, then collect what they asked:

```
npm run requests -- <name> --wait
```

Each request says where the spot or area is (as a share of the screen and in the game's units), what is there with the
`game.json` setting that made it and its value now, the user's words, and a picture of it with the spot or area marked
in red. **Look at the picture first**: when several things overlap, or the words name something that has no setting of
its own (a cloud painted into the background, the hands of the clock), it shows what the user meant. For "put something
here", use the area's position. "Made by the game type" means no setting holds it: look in `skills/game-types.md` for
one that changes it before touching code; the game's own code is in `projects/<name>/src/`. The **Assets** button
lists every picture of the game: the user can ask about one, drag it onto the game to say where one should go, or
open its **Variants** (other colours, faces and similar pictures from the asset engine) and pick one to use instead;
those come through the same command. A picked variant names the exact picture to put in game.json. The **device** list shows the game on a phone, foldable or tablet screen, or at a custom size. The command waits, so run
it in the background if your tool can and read what it prints when it ends. Run it again for the next requests.

**Be quick with small changes.** Most requests are small: other words, a colour, another picture, something bigger or
moved, a text or picture added. A change is small when it takes a setting or a few lines of code and does not change how
the game is played. For those:

1. Make the change straight away. Read only what you need: `game.json` when a setting holds it, otherwise a few lines in
   `projects/<name>/src/`. Use the kit's helpers for pictures and text (`this.add`, `this.write`: they use the game's
   look), `place(view)` to keep it in place on every screen, and the engine's features for the rest (look one up in its
   `AI_GUIDE.md` when you need it). Do not study the kit's own code (`adshell/`, `parts/`) to match it exactly. In a 3D
   game, `this.addModel()`, `this.moveModel()` and `this.removeModel()` put models in and move them, and
   `this.moves(model).play('run')` makes a character move (`game-types.md`, "Characters that move").
2. Do what was asked with what you have. Words without a file ("add our logo, XYZ GAMES") become text in the game's
   style; then offer to use their logo file instead. When the spot holds something already, keep it and put the new
   thing just beside it, unless they said to replace it.
3. Do not run `npm run check` for it. The preview reloads within a second and shows any problem in its bottom line.
   Tell the user what changed and to look at the preview, then wait for the next request.
4. If they say it looks wrong, fix that. The **device** list lets them see it on other screens.

Run the full check (step 4) once: when the user says the game is done, before you hand it over, or after a big change
such as another game type or new rules of play.

## 4. Check it

Do this before you hand the game over, not after every small change (see "Be quick with small changes" above).

```
npm run check -- <name>
```

It plays the game in a real browser on an upright phone, a sideways phone and a tablet, then makes the files for every
network. Those files are made on the build server, with the key in the kit's `.env`, so it needs the internet.

**With a free key** the check does not make the files, because a free key builds only a few different games; it says how many
are left. When the user is happy with the game, tell them how many are left and ask before you run
`npm run build -- <name>`. It uses one the first time; building the same game again is free, so fix and build it as needed
(keep its folder name: a new name is a new game). After it, pass on the message the build prints: how many are left, and how
to get full access. When none are left, making and previewing games still works: tell the user how to ask for full access, as
the message says.

1. Fix every problem it lists and run it again. Change `game.json` first; change code only if the message names a code file.
2. **Open `projects/<name>/check/all.png` and look at it.** Is any text cut off or too small? Do the pieces stand out from
   the background? Does it look like the brand? Fix what is wrong and check again.
3. **A file is too big for one network** (Meta allows 2 MB): give that network its own settings in `game.json`, at the
   top level, such as `"networks": {"meta": {"game": {"customers": ["woman-crop"]}}}`. They are put on top of the
   settings for that network only; `"networks": {"meta": {"game": {"detail": "low"}}}` makes every model lighter there (except one whose name has its own "!").
   A model that only the other settings name is left out of its file, but one still named anywhere in the network's
   settings stays, so do not keep a second list of models in the main settings. The other networks keep everything. Each network with its own settings is a separate build.

## 5. Hand it over

Tell the user in plain words:

- how to play it later: `npm run dev -- <name>` (the preview you left running already shows it)
- which files to upload: `projects/<name>/build*`, and that `npm run build -- <name>` makes them again after a change
  (add `google`, `meta`, `applovin`, `unity`, `chartboost`, `inmobi`, `moloco`, `liftoff`, `mintegral`, `tiktok`
  (for Pangle too), `vungle` or `web` for only one; do not rename Mintegral's `build_mintegral.zip`)
- what you checked, and that real networks and phones are not checked yet
- what is still missing, such as store addresses

Then offer one or two changes worth trying, such as another hook or look.
