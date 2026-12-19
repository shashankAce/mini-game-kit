# Write a new game type

Only when no type in `game-types.md` can do it with settings. A small change to a type (another goal, one more rule) is made
in `projects/<name>/src/`, never in `templates/`.

Start from the simplest one: `npm run new -- <name> pop`, then replace what is inside the class. Do not start from an empty
file.

## What a game is

One class that extends `KitGame` and fills in up to five functions. Background, counters, hand, limits, end card, store
button, sound rules and screen fit are done for you.

```js
import { KitGame } from '../../../parts/index.js';

export class TapGame extends KitGame {
    static settings = {          // every setting with its default; game.json changes them under "game"
        item: 'star',
        goal: 10,
    };
    count = 0;

    build() {                    // once: make everything
        this.star = this.add(this.settings.item, 220);
        this.onTap(this.star, () => this.hit());
        this.hud.set('goal', this.settings.item, `0/${this.settings.goal}`);
    }

    place() {                    // after build(), and each time the screen changes: put things in place
        this.star.setPosition({ x: this.area.x, y: this.area.y });
    }

    tick(dt) {                   // every frame while playing; dt is in seconds
        this.star.rotation += dt;
    }

    nextMove() {                 // the best move now, or null: shown by the hand and played by the check
        return { at: this.star };
    }

    hit() {
        this.count++;
        this.sound('pop');
        this.bounce(this.star);
        this.burst(this.star.x, this.star.y);
        this.hud.set('goal', this.settings.item, `${this.count}/${this.settings.goal}`);
        if (this.count >= this.settings.goal) this.win({ score: this.count });
    }
}
```

## Places

- (0, 0) is the middle of the screen, x goes right, y goes **up**.
- Keep the game inside `this.area` (`x`, `y` is its middle, then `width` and `height`). Outside it are counters and buttons.
- For a board, build it at a fixed size in its own node and call `this.fit(board, width, height)` in `place()`.

## Parts you can use

| Call | What it does |
|---|---|
| `this.add(picture, size, x, y)` | a picture; returns its node |
| `this.change(node, picture, size)` | another picture on the same node |
| `this.write(words, size, x, y)` | text |
| `this.onTap(node, action)` | a touch on a node |
| `this.onDrag(node, { start, move, end })` | a finger that starts on a node; each gets `{ x, y }` |
| `this.onTouch({ start, move, end })` | a finger anywhere |
| `this.move(node, x, y, seconds, done)` | moves it smoothly |
| `this.after(seconds, action)` | later. Never use `setTimeout`: it goes on while the ad is hidden |
| `this.popIn`, `bounce`, `vanish`, `wobble` `(node)` | appear, react, disappear, "wrong" |
| `this.burst(x, y)`, `this.cheer('Great!', x, y)`, `this.shake()` | effects |
| `this.hud.set(id, picture, text)` | a counter at the top |
| `this.collect(picture, size, from, id)` | flies a picture to that counter |
| `this.sound(name)` | `tap pop good bad drop whoosh coin merge` |
| `this.win({ score })`, `this.lose({ score })`, `this.playable.useTry({ score })` | the result |

Anything else: look it up in `node_modules/mini-game-engine/AI_GUIDE.md`. Do not guess from Unity, Phaser or Cocos.

## Rules

1. **`nextMove()` must always lead to a win.** `npm run check` plays by it. For a move that is right but too early, return
   `{ at, ready: false }`. To drag, return `{ at, to }`.
2. Every touch gets an answer at once: a sound and a movement.
3. Nothing dangerous happens before the first touch: wait until `this.playable.playTime > 0`.
4. Keep all state in the class. "Try again" makes a new one.
5. While something moves that must not be touched, set a `busy` flag, and return null from `nextMove()`.
6. Check for holes: two quick taps, a drag that leaves the screen, a turn of the phone in the middle of a move.
7. **A picture name made in code goes in `static pictures(settings, look)`.** The asset engine makes every picture before
   the game starts: the names in `game.json`, plus this list. Add any name the code builds or writes itself (`'check'`,
   ``dot:${color}``, ``${who}::happy``), and start from `super.pictures(settings, look)`. A name that is missing shows a
   question mark, and `npm run check` reports it.

Then: `npm run check -- <name>`, and look at `check/all.png`.
