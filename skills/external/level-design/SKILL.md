---
name: level-design
description: "Plan the layout of a game's place or level: areas, how the player moves through it, what they see first. Use before placing models for a restaurant, shop, town, farm or any new place, 3D or 2.5D."
---

# Level design

Decide where the areas go **before** placing any model. These games are small: one screen, often 20 to 40 seconds,
played by someone who has never seen it. Do these six steps in a few lines, then build.

1. **What does the player do here?** One sentence: "carries sushi from the counter to three tables". Every area must
   help with that or go.
2. **Name 3 to 5 areas**, each with a job. A sushi bar: entrance, seating, counter, kitchen.
3. **Order them by the player's route**, and draw it: `entrance -> seating -> counter -> kitchen`. Areas the player uses
   one after the other are next to each other. A loop is better than a dead end.
4. **Place them for the camera.** Tall areas (kitchen, shelves, walls) at the back. What the player touches in the middle
   or front. Nothing they need is hidden behind something else.
5. **Choose what they see first**: one landmark, bigger or brighter than the rest, and the first thing to do close to
   where they start. They should know what to do in 3 seconds without reading.
6. **Leave the route empty.** A path at least 1 metre wide between areas. Then fill each area: `../../set-dressing.md`.

Check it in the preview or the check's picture: can you name each area by looking, and point at what to do first? If
not, move areas before adding more models.

## More, when a place is bigger or does not work

- [references/layout-and-flow.md](references/layout-and-flow.md): layout patterns, paths, dead ends, finding your way.
- [references/principles.md](references/principles.md): guiding the eye, teaching the player, pacing.

Both are from a skill for larger games and mention files that are not here, jumps and enemies. Take what fits.
