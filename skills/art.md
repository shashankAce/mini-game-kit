# Art and sound

Use these in order. Stop at the first one that works.

1. **A picture that exists.** Open `library/pictures.png`: almost 150 of them, drawn in one style.
2. **The same picture in another colour or mood:** `"shirt:#222222"`, `"cat::happy"`, `"bear:#888888:sad"`.
   Moods are `calm`, `happy`, `sad` and `wow`, for characters only.
3. **The user's own file:** put it in the game's `res/` folder and write `"res/product.png"`. PNG, WebP or SVG with a
   see-through background, at most 512 pixels and 100 KB. A photo with a white box around it looks broken.
4. **Draw a new one:** below.
5. **Give the user a prompt**, so they can make it for free: below. A 3D game's models come from the asset engine by
   name instead: `game-types.md`, "3D".

## A prompt for the user

For a 2D picture that does not exist and is too detailed to draw with the pen (a dragon, their mascot, a slot machine),
or when the user wants richer art than the pen makes. Do not wait for it: put the closest picture in the game, then give
the user a message like this, with the prompt filled in and ready to copy:

> I don't have a dragon picture, so I used a lizard for now. You can make the dragon for free: open
> [gemini.google.com](https://gemini.google.com), choose image creation (Nano Banana) and paste this:
>
> ```
> A single cute green baby dragon with small orange wings, sitting, seen from the front. 2D mobile game art,
> thick dark outline, bright colours, soft shading, simple shapes that read well at small size. The whole dragon
> is visible and centred, filling most of a square image. Plain solid white background. No shadow, no ground,
> no scenery, no text, no border.
> ```
>
> Then send me the image, and I'll cut out the background and put it in the game.

How to fill it in:

- **First sentence:** `A single`, then the thing with its colours, its pose or state, and where it is seen from (front,
  side, above). Take these from the user's game: a runner needs its hero from the side.
- **Second sentence:** the style. Use the same words for every picture of one game, or they will not look like one game.
- **The rest stays as it is.** Image generators draw a fake checkerboard when asked for a see-through background, so ask
  for a solid one and remove it yourself. For a white thing (a ghost, milk), ask for solid bright magenta instead.
- **One picture per prompt**, never a sheet: on a sheet each one comes out too small. Several missing pictures get one
  prompt each, in one message.
- **A full-screen background** is the exception: ask for the place, `tall 9:16 image, no characters, no text`, and drop
  the lines about one thing and a solid background.
- Never name another game, a brand, an artist or a known character in it.

When a picture comes back: remove the background, trim it, scale it to at most 512 pixels and 100 KB, save it in the
game's `res/`, look at it, and write "made by the user with Gemini" in `CREDITS.md`. A full-screen background is not cut out or made that small:
save it as a JPG about 1280 pixels tall and set `"scene": "res/background.jpg"` under `game`.

## Colours and background

`game.look` sets every colour at once (`library/looks.png`); `game.scene` sets the background (`library/scenes.png`).
For exact brand colours, keep the look that is closest and change only these in `game.json`:

```json
"theme": { "button": "#e4002b", "buttonText": "#ffffff", "panelTitle": "#1a1a1a" }
```

- The button is the strongest colour on the screen. Nothing else has that colour.
- Pieces must stand out from the background. On a busy scene use fewer, bigger pieces.

## Draw a new picture

Make `src/pictures.js` in the game and give it to `startGame`. The pen adds outline, shading and shine by itself, so only
say the shapes and colours. The picture is 100 by 100; x goes right and y goes **down**.

```js
import { darker, lighter } from '../../../parts/index.js';

/** @type {import('../../../parts/pictures/index.js').Pictures} */
export default {
    // name: [its normal colour, how to draw it]
    teapot: ['#4f8cf5', (p, c) => {
        p.line('M 74 48 Q 98 44 92 64 Q 86 76 70 72', darker(c, 0.5), 12); // handle: dark first...
        p.line('M 74 48 Q 98 44 92 64 Q 86 76 70 72', c, 6);               // ...then the colour on top
        p.path('M 26 62 L 4 40 L 14 36 L 32 50 Z', c);                      // spout
        p.oval(50, 62, 30, 26, c);                                          // body
        p.box(34, 32, 32, 9, 4, lighter(c, 0.2));                           // lid
        p.circle(50, 26, 6, '#ffc22e');                                     // knob
        p.shine(38, 52, 5, 9, 30);                                          // a white glint
    }],
};
```

```js
// src/index.js
import pictures from './pictures.js';
await startGame(settings, PopGame, { pictures });
```

Then use `"teapot"` in `game.json`, and look at it with `npm run art -- <game>`, which writes `check/pictures.png`.

| Pen | Draws |
|---|---|
| `p.path(d, color)` | any shape, as an SVG path with **capital letters only** (`M L Q C A Z`) |
| `p.box(x, y, width, height, corner, color)` | from its top-left corner |
| `p.circle(x, y, r, color)`, `p.oval(x, y, rx, ry, color)` | from its middle |
| `p.line(d, color, width)` | a line without outline |
| `p.shine(x, y, rx, ry, turn)` | a white glint: one, at the top left |
| `p.face(x, y, size, mood)` | eyes and mouth |

Add `{ outline: false }` as the last value for details inside a shape, and `{ flat: true }` for no shading.

What makes a picture look right:

- 3 to 7 big shapes. Details smaller than 5 disappear on a phone.
- Back to front: what is drawn later covers what came before.
- Fill the square: the picture reaches from about 5 to 95 at least one way.
- Recognisable as a plain black shape. If not, change the outline, not the details.
- Look at a similar picture in `library/pictures.png` and copy its shapes and proportions.

## Sound

Every game type already has sounds. To use your own: `"sounds": { "win": "res/win.mp3" }`; the names are in
`parts/sounds.js`. For music: `"music": "res/music.mp3"`, at most 300 KB. Nothing plays before the first touch; that is an
ad network rule.

## Where art comes from

Only use what the user owns, made, or may use under a licence. Write the source of every file you add in `CREDITS.md` in the
game's folder. Never copy another game's characters, logos or levels, also not "in the style of" a named game.
