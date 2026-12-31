# Change the menus, buttons, end card, hand or counters

The kit draws these for every game. A game can change any of them **from its own folder**. Never edit `parts/` or `adshell/`
for it: the build server builds with its own copy of those, so the change would be in the preview and missing in the
finished game, and an update would overwrite it.

Try the settings first. Write code only for what they cannot do.

## 1. With settings, in `game.json`

| Change | Setting |
|---|---|
| Colours of buttons, cards, words, stars, locked levels, the shade behind a menu | `theme`: `button`, `buttonText`, `smallButton`, `smallButtonText`, `panel`, `panelTitle`, `panelText`, `hookText`, `hookOutline`, `star`, `lockedButton`, `lockedText`, `shade` |
| Words of the end card and the store button | `endCard`, `cta.text` |
| Words of a mini game's menus | `mini.words` |
| No level number on the screen while playing | `mini.showLevel: false` |
| Pause button on the left | `mini.corner: "left"` |
| Size of the hand, and when it comes back | `hand.size`, `hand.idleSeconds` |

All of them, with their defaults: `adshell/config.js`, and `MINI` in `parts/mini/MiniGame.js`.

## 2. With code: the game's own screens

Make a class in `projects/<name>/src/` that extends the kit's, replace only what should differ, and give it to the game's
start in `src/index.js`. Everything else stays the kit's. This one is for a mini game:

```js
// src/MyScreens.js
import { MiniOverlay, art, image, roundedPath } from '../../../parts/index.js';

export class MyScreens extends MiniOverlay {
    drawButton(width, height, color) {              // every button: square, with a dark edge
        return art(width, height, (c) => {
            roundedPath(c, 3, 3, width - 6, height - 6, 10);
            c.fillStyle = color;
            c.fill();
            c.lineWidth = 6;
            c.strokeStyle = '#2b2f45';
            c.stroke();
        });
    }

    menuRows() {                                    // the start menu, with one more line and one more button
        return [
            ...super.menuRows(),
            this.words('Made by Fox Studio', 26, 44),
            this.button('How to play', () => this.showHelp()),
        ];
    }

    showHelp() {                                    // a new screen
        this.panel(() => this.showHelp(), [
            this.words('How to play', 52, 90),
            this.words('Tap to jump. Collect the stars!', 32, 90),
            this.button('Back', () => this.showMenu(), true),
        ]);
    }
}
```

```js
// src/index.js: the line that is there, with { Overlay } added
await startGame(settings, MyGame, { Overlay: MyScreens });      // start3DGame() takes it in the same place
```

**An ad** works the same way, but extends `Overlay` in place of `MiniOverlay`.

### What can be replaced

| Method | What it makes | In |
|---|---|---|
| `drawButton(width, height, color)` | The picture of every button | both |
| `drawPanel(width, height)` | The picture behind the card and the menus. The kit's is 48 bigger each way, for its shadow | both |
| `drawHand()` | The hand, pointing up, fingertip 37% from the left and 7% from the top | both |
| `setup(playable)`, `layout()` | Everything that is there while playing, and its place on each screen. Call `super` first | both |
| `showCard(words, canRetry)` | The whole end card of an ad | ad |
| `drawIcon(name)` | The round buttons: `pause`, `sound`, `mute`, `left`, `right` (84 x 84) | mini |
| `drawStars(size, lit)` | Three stars, `lit` of them won | mini |
| `menuRows()`, `pauseRows()`, `cardRows(ending)` | What a menu holds, top to bottom | mini |
| `showLevels()` | The whole list of levels | mini |

- **A row** of a mini game's menu is `this.words(text, size, height, color)`, `this.button(label, action, main)`, or your own:
  `{ height: 200, make: (parent) => image(parent, art(...)) }`, which returns its node.
- **Exactly one button is the main one** (`true`): it pulses, and Enter presses it. A menu that is too tall gets smaller by itself.
- **What the buttons do** is in `this.mini`: `playLevel(n)` (from 0), `playEndless()`, `again()`, `menu()`, `pause()`,
  `resume()`, `toggleSound()`. In an ad: `this.playable.cta()` and `this.playable.retry()`.
- **Their own picture** on a button or panel: put the file in `res/`, name it in a setting of the game so that it is loaded, and
  draw it inside `art()` with `c.drawImage(picture('res/button.png', 200).canvas, 0, 0, width, height)`. `picture` comes from
  `parts/index.js` too.

### Counters at the top

`static Hud = MyCounters;` in the game's class, where `MyCounters` extends `Hud`: `drawBack(width, height)` is the picture behind
each counter, and `place(view)` says where they are. For a game that extends `KitGame` or `Kit3DGame`.

### Loading screen

`#loading` in the game's own `index.html`: its style and what is in it. Keep the element and its `id`: the kit takes it away when
the game starts. Use no file from the internet in it.

### Rules: how stars are counted

A class that extends `MiniGame`, given as `{ Shell: MyRules }` in the same place as `Overlay`. `starsFor(details)` returns 1 to 3
stars for a won level; `details` is what the game gave to `win()`.

```js
export class MyRules extends MiniGame {
    starsFor({ score = 0 }) { return score >= 20 ? 3 : score >= 10 ? 2 : 1; }
}
```

## Leave these alone

- **In an ad**: the store button opens the store only when it is pressed (`this.playable.cta()`), there is no sound before the
  first touch, and nothing is drawn in the top corners. Ad networks refuse an ad that breaks one of these. Keep a store button on
  the end card, and put its node in `this.cardButton`, or the check cannot find it.
- Names that start with `_` can change in an update. The names on this page will not.

Then run `npm run check -- <name>`, and look at the pictures it makes.
