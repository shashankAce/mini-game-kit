# Isometric (2.5D) draw order

How to make every model in a `world-iso` game draw in the right order: nothing pops out, sinks in, or shows a gap.
Read it before you place models in a 2.5D place, and when one draws over another the wrong way.

## Why it goes wrong

Each model is a flat picture. The engine draws pictures with a higher `zIndex` later, so they cover the ones before.
`zIndex` only orders **siblings**: children of the same node.

A depth number from the real-world spot (`x + z`) works only for small things of the same size. It goes wrong when:

- a model is big (a 12 m building), because its middle is far behind its front corner;
- a model moves (a car, a plate), because it passes things that are bigger than it;
- small things sit on a bigger thing (plates on a belt), because the next piece of the belt is "in front" of them.

So do not rely on one depth number for everything. Use layers. The `world-iso` template already does: its
`LAYERS`, `layerOf()` and `FOOTPRINT` in `src/WorldIsoGame.js`, and the settings below in `game.json`. A game copies
them; its own code adds a thing to a layer with `this.put({ ..., layer: 'cars' })` or `image(this.layers.orders, ...)`.

## Rules

1. **Layers first.** Make one node per kind of thing, add them to the world in this order, and give each a `zIndex`
   of its place in the list. A whole layer always draws over the one before it. Sort by depth only **inside** a
   layer. A good order, from back to front:

   | z | Layer | What |
   |---|---|---|
   | 0 | ground | the floor slab, roads, concrete lots |
   | 1 | far | buildings, lamps, trees across the street (behind the cars) |
   | 2 | cars | everything that drives on the street |
   | 3 | near | buildings, lamps, benches on the place's side of the street (in front of the cars) |
   | 4 | place | walls, kitchen, furniture |
   | 5 | belt | conveyor pieces, counters things ride on |
   | 6 | items | what rides on the belt or lies on a counter |
   | 7 | seats | stools, chairs, customers |
   | 8 | orders | bubbles, icons, anything the player must read |
   | 9 | hits | the invisible tap areas, always on top |

2. **Pick the layer by what the thing is**, not where it stands. A model can say its own layer (`"layer": "near"` in
   `game.json`); otherwise its name decides (`lot*`, `road*` and anything with a negative `up` are ground). A model that matches nothing must not
   land on a layer above the cars by accident: check every model name you use.
3. **Near or far is the street.** Set `"street"` in `game.json` to the `z` of the lane nearest the place. City things
   (`building*`, `house*`, lamps, benches, trees) behind it are `far`, the rest `near`; cars go between them. With no
   street, everything that stands shares the `place` layer and sorts by depth.
4. **Big models sort by their front corner**, not their middle: add `(width + depth) / 2 × size` to their depth.
   Swap width and depth when the model is turned 90° or -90°. Add a big model to `FOOTPRINT`, or give the thing its own
   `"footprint": [width, depth]`.
5. **A thing on top of another goes in a higher layer.** Plates above the belt, food above the counter, the sushi in a
   bubble one above its bubble. Never let them share a layer and fight by depth.
6. **Moving things set their `zIndex` every frame**, inside their own layer only.
7. **No gaps in the ground.** In a city, make the place's slab flat with `"ground": { "thick": 0 }`: it is drawn over
   the lots, so lots can reach under it. Lots and roads must cover every spot the camera sees: list their positions as a grid and look for
   holes, mainly right next to the place and between the place and the road.
8. **Camera.** On a phone held upright the width is the limit: zoom in only until the leftmost and the rightmost thing
   the player taps are both fully on screen. Move the view with `"view": { "zoom": 1.7, "focus": [x, z] }` (the spot
   in the middle of the screen), not by moving models.

## How to check

A still picture hides most order bugs. Before you say it is fixed:

1. Take screenshots at a phone upright (430×800), sideways (932×430) and a tablet (1024×768).
2. Take 8 to 12 shots over one full trip of the cars and one full lap of the belt, about 1 second apart.
3. In each, look at: every car where it passes a building and the place's back wall, the items at the belt's corners,
   the ground beside the place and in front of it, the tap targets at the screen edges.
4. Then run `npm run check -- <game>`.

If the user says the order is still wrong, ask which thing must be on top of which, then move it to the right layer.
Do not add a bonus to one model's depth: that fixes one spot and breaks another.
