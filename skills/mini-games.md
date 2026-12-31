# Mini games

A mini game is one people come back to: a start menu, levels with stars or endless play, saved progress, a pause and a sound
button. It is for a website, an app or a game page. A **playable ad** is one short round with a store button, for an ad
network. The kit makes both from the same game types.

## Which one does the user want?

| They say... | Make |
|---|---|
| ad, playable, campaign, ad network, store button | An ad (`make-a-game.md` as it is) |
| game for my website, levels, high score, players come back, "a simple game", "a game like..." | A mini game |
| Not clear | Ask once: "Is this an ad, or a game people come back to?" |

## Make one

```
npm run new -- <name> <idea or game type> --mini
```

Everything else goes as in `make-a-game.md`: open the preview, agree on the look, change `game.json`, check, hand over.
The menus are the kit's own: never build a menu, a pause, a level list or saving from nothing. When the user wants them to
look different, or an extra button or screen, change the kit's from the game's own folder: [custom-screens.md](custom-screens.md).

An ad that should become a mini game: add `"mini"` to its `game.json`. It works for every game type, and for a game with its
own code as long as it starts with `startGame()` or `start3DGame()` and reports `win()` and `lose()`.

## Settings

`"mini"` stands at the top level of `game.json`, next to `"game"`:

```json
"mini": {
  "levels": [
    { "game": { "goal": 8, "speed": 150 } },
    { "hook": "Watch out for bombs!", "limits": { "seconds": 30 }, "game": { "goal": 12, "scene": "city" } }
  ],
  "count": 20,
  "grow": { "goal": [1.05, 26], "speed": [1.03, 330], "limits.seconds": [0.97, 25] },
  "endless": true
}
```

| Setting | What it does |
|---|---|
| `levels` | The levels in order. Each is only what it changes in `game.json`: `hook`, `limits` and anything under `game` |
| `count` | How many levels there are. More than the list has: the rest are made from the last one with `grow`. 0 = only the list |
| `grow` | What each made level multiplies, and where that stops: `[1.05, 26]` is 5% more each level, and never more than 26 |
| `endless` | Adds endless play to the menu: round after round, each harder by `grow`, until the player loses. The best score is kept. `"only"`: no levels at all, Play starts endless play at once (`lane-runner`) |
| `corner` | `"left"` puts the pause and sound buttons in the top left corner, for a game with something of its own on the right |
| `showLevel` | The level number under the pause button while playing. It is on; `false` takes it away |
| `words` | Every word in the menus, to change or translate, such as `{ "play": "Jouer", "level": "Niveau {n}" }`. All names: `MINI` in `parts/mini/MiniGame.js` |

- **A number for a list** takes that many from its start: with six `items`, a level with `"items": 3` uses the first three.
- **`limits`** work in each level. `"tries"` and `"seconds"` also decide the stars; a level without them gives three. In a
  game that counts things to find (`side-scroller`), the part that was found decides.
- **Store settings** are not used: a mini game has no store button. `title` is the name in the menu, and what the
  progress is saved under: a new title starts from level 1.

## Good levels

- **Start very easy.** Level 1 teaches with the hand and takes 10 to 20 seconds. Nobody should lose it.
- **One new thing at a time**: something to avoid, another picture, a new part of the way. Then two of them together.
- **Easier after a hard one.** Not every level has to be harder than the one before.
- **Make them look different**: another `scene`, `look` or set of pictures every few levels costs one line.
- For most types 3 to 6 levels in the list and `grow` for the rest are enough. `quiz`, `runner` and `side-scroller` have
  nothing to grow: write each of their levels (questions, `gates`, the way through the forest).

## Look at one level

Open the preview's address with `?level=3` behind it to start in level 3. In the game, Escape or P pauses, and Enter
presses the big button.

## Check and hand over

`npm run check -- <name>` plays every level in the list and the last made one, the hardest, on a phone. It says how long each
took and how many stars it gave. **Look at `check/levels.png` too.** A level the check cannot win may be impossible: make it
easier. A game with only endless play has nothing to win: the check follows the hand for 40 seconds, then stops playing, and
the game must end by itself.

`npm run build -- <name>` makes one file for a website, `build-standalone.html`. The user puts it on their site, or on a game
page such as itch.io. Progress is saved in the player's browser, so it stays on that phone or computer.

Not built yet: buying things, online high scores, and the special rules of YouTube, Facebook or TikTok mini games. Say so if
the user asks.
