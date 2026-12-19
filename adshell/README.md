# Ad shell

What every playable ad shares, so a game only has to be a game. The shell handles:

- the opening line and the hand that shows the first move
- filling any screen, in both orientations, and refitting when the phone turns
- time, tries and idle limits
- the win, lose and time-up card, the store button and "Try again"
- ad network rules: no sound before the first touch, nothing runs while the ad is hidden, the store opens only from a button

The games in `templates/` use it through `parts/`, which adds pictures, colours and effects: see `skills/code.md`. This page is
for a game that uses the shell directly.

## Use it

```js
import { startPlayable } from '../../../adshell/index.js';
import settings from '../game.json';
import { MyGame } from './MyGame.js';

await startPlayable(settings, {
    assets: [{ src: 'res/pop.wav', type: 'audioClip', alias: 'pop' }],
    createScene: (playable) => new MyGame(playable, settings.game),
});
```

`createScene` runs again for every retry, so keep all of the game's state in the scene. 3D and physics go in
`engine: { ... }`, next to `assets`.

Inside the scene:

| Call | What it does |
|---|---|
| `playable.win({ score })`, `playable.lose({ score })` | Ends the game and shows the card |
| `playable.useTry({ score })` | Call after a failed try. The last one loses the game |
| `playable.ended` | Check it before reacting to input |
| `playable.showHand(at)`, `showHand(from, to)` | Points at a tap or a swipe. Give it a node, a point or a function |
| `playable.guide(() => ({ at, to }))` | The same, asked again for every move. `npm run check` plays by it |
| `playable.hideHand()` | Stops the hand from coming back |
| `playable.onLayout((view) => ...)` | Place things here. Runs now and at every screen change |
| `playable.sound('pop')`, `playable.music('tune')` | Sound that follows the ad rules |
| `playable.secondsLeft`, `triesLeft`, `playTime` | For the game's own display |
| `playable.events.on('end', ...)` | Also `start`, `touch`, `cta`, `retry` |

`view` has `width`, `height`, `centre` and `portrait`. The safe area is always fully on screen around `centre`, so place
things relative to `centre` and use `width` and `height` only for things that touch the edges.

## Settings

`game.json` overrides any part of [config.js](config.js), which lists every setting. The game's own numbers go under
`"game"`. A name the shell does not know is reported in the browser console.

## Rules for a game

- Never open a link, and never play a sound except through `playable`. Ad networks reject both.
- Never draw a close button, and keep the top corners clear. The network puts its own there.
- `node.getWorldPosition()` is the node's lower-left corner. The middle is `node.localToWorld(width / 2, height / 2)`.

## Preview

`npm run dev -- <game>` behaves like an ad; the store button only says that the store would open. Add `?ad=0` to the
address for the web version, which has no store button and always offers another go.
