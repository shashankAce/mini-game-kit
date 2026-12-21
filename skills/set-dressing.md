# Set dressing

How the models sit inside each area of a place. Decide the areas first: `external/level-design/SKILL.md`.
The numbers are for `world-3d` and `world-iso`, which share one format. A finished example of all of it: the
`game.json` of a game made with `npm run new -- <name> world-3d`.

## Rules

1. **Place groups, not single models.** A table comes with its chairs, an oven with its counter, a bench with its tree.
   Finish one group, then copy it to the next spot by adding the same amount to every `at`.
2. **Chairs face their table**, seats face what people look at, a counter's front faces the customers.
3. **Big furniture stands against a wall**, side by side in one line: fridge, oven, cabinets. Never alone in the middle.
4. **Walls only at the back** (negative `z`) **and the left** (negative `x`). The front and right stay open for the camera.
5. **Tall at the back, low at the front.**
6. **Small things go on top of something**, with `up`: food on a table is `"up": 0.7`. Nothing small lies on the floor.
7. **Leave about 1 metre to walk** between groups. Models must not go into each other.
8. **Repeat the furniture, vary the details.** One kind of chair and one kind of table per room; different food, plants
   and decorations on them.
9. **One style.** Take models that look alike; `npm run models -- <words>` finds them. A medieval barrel in a modern cafe
   looks like a mistake.
10. **Break the grid a little.** Two tables need not line up. Furniture stays at 0, 90, 180 or -90; only loose things
    (a crate, a plant, a rock) get other angles.
11. **Fill corners, not the middle.** A plant, shelf or crate in an empty corner; open floor where the player acts.
12. **What the player taps stands out**: space around it, on top of furniture or in the open, never half hidden.

## Open top or closed room

Both are used by real games, and which one a game gets is the user's choice, not ours. Cooking and restaurant tycoon games
often show a room with the roof off and the walls cut away; others put the camera inside a closed room. If the user has
not said, ask once, or offer both. Keep in mind what each one needs:

| The view | Needs |
|---|---|
| Open top (cutaway room) | the room is the whole picture; what surrounds it is decoration, so keep that simple |
| Camera inside a closed room | walls, roof, door; only the played part is seen, and the rest of the screen is the room's own props |

## A building in a street

When the place is a building (a bar, a shop) and the picture also shows the street, the building must read as a building.
These were all mistakes in a first sushi bar:

13. **The building has a footprint.** A strip of pavement (sidewalk, yard) between its walls and the road. Walls never
    stand on the asphalt.
14. **It has an entrance and a name.** A doorway in a wall that faces the street, and a sign or awning on that side.
    Without a door nobody can come in.
15. **Roads are whole.** A street runs past the building and out of the picture at both ends. It never runs into the
    building, and it never circles it: a closed loop round the place makes the cars look as if they orbit it. Use a corner
    piece only where two streets meet.
16. **Keep a free gap in front of walls and windows.** A lamp, car or hydrant stands on the pavement at least 1 m from a
    wall and never in front of a window. A car stands on the road, not half behind a wall.
17. **Neighbours face the street** and are not bigger than the place the player acts in. Leave them behind the road, as
    a backdrop, and let them end in the picture rather than be cut by its edge.
18. **Check the scale.** Models are in metres: a wall is 2.8 m wide and high, a road tile 5 m, a shop 8 m. If a neighbour
    is as large as the whole room, shrink it with `size` or move it further away.
19. **Do not make a corridor.** Keep the floor about as deep as it is wide. A long empty floor in front of the action
    makes the action small.
20. **Centre the group the player acts on** (belt, stools, orders) in the room and keep it away from the open edge.
21. **Show where things come from.** If food appears, it comes out of the kitchen window or a door; put the source next
    to where the items start, and the customers where they end.
22. **Tap targets are about 54 px.** One metre is only 26 to 40 px on a phone, so tappable things that move need about
    1.7 m between them, and labels go on free floor, not over other things.

### A city around a place

Learned on the sushi bar, where the first three tries all had mistakes:

23. **Look at it from straight above** before saying it is done (`"view": { "tilt": 88, "turn": 0, "show": 30 }`, then
    put the real view back). Roads, corners and rows that look right at the game angle are often wrong from above.
24. **Road pieces turn by trial.** A straight road piece runs along `z` at `turn` 0, so a road along `x` needs 90. A corner
    piece joins east and south at 0; for the other corners use -90 (north-east), 180 (south-east) and 90 (south-west).
    Check every corner from above.
25. **A city has no bare ground.** Put a concrete lot under every building, the lots touch the road, and the buildings
    stand back to back in rows with the road in front. Roads are the only empty space.
26. **Match the setting.** A city has no trees on concrete, no huts, no farm or medieval models. Trees only in a park.
27. **Vary the models and their details.** Some city models carry a detail (a hydrant, a bin) that repeats with every
    copy. Use those few times, and mix in a second kind of building; leave the rest as low shops.
28. **Cars: several kinds, in their lanes, and a few moving.** A few cars driving along the street, in both directions,
    from one edge of the picture to the other (a `Tween` along the road), make it alive. Do not use one car model in one colour.
29. **Do not move a decorated model off its neighbours.** Models are centred on their middle, so a wall with a window or
    a counter on it goes at the same `at` as the plain walls beside it.
30. **Delete what no screen sees.** For each phone and tablet size, upright and sideways, check which models appear, and
    remove the ones that never do. It makes the game lighter to draw, though the pack size depends on how many *different*
    models there are, not how many copies. Stay under 2 MB: every new vehicle or building model is about 90 KB.

### A tycoon place with rooms

How tycoon games lay out a restaurant, hotel or shop seen from above (use the ideas, never copy a game's look):

31. **The building stands on its own block**: a lawn or yard round it with hedges and a few trees, and the street along
    two sides meeting at a crossing (not round all four sides: rule 15). Parking spots, lamps, benches and bins on the
    pavement; neighbour buildings across the street fill the screen edges.
32. **Each room has its own job, floor colour and door**: the entrance with a front desk where customers wait in a
    line, the dining room, the kitchen, a staff room or office, storage. Rooms touch each other and share walls.
33. **People enter through the entrance**, walk through the rooms in the order of the work, and staff stay in their rooms.
34. **Rooms not yet bought** are shown closed (a roof on them, or greyed) so the player sees what is next.
35. **Work in progress is a ring** over the room or the person doing it.

### A place where people work

Learned on the diner (`serve-3d`):

36. **The camera is near and the floor fills the screen.** No floating slab of world with empty sky round it: the floor
    and the ground outside reach every edge of the screen. The view stays still; it never turns by itself.
37. **Keep the space by the kitchen for the staff.** The customers' tables go on the far side of the room; nothing of
    theirs within about 1.5 m of the kitchen counters, so the cook and the waiter have room to walk and turn.
38. **Every thing made has a source.** Cold things come from the fridge, hot ones from the oven or stove; the cook makes
    them there and puts them on a pass counter between kitchen and dining room, and the waiter takes them from it.
39. **The setting decides the props.** A restaurant in a city has pavement, lamps and other buildings round it, never
    trees, bushes and rocks as if it stood in a forest.
40. **Bubbles and icons are sized in metres**, next to the people, so they keep their size on a full screen; an order
    icon is about as wide as a person's shoulders, not bigger.

## Which way is `turn`

For a chair: `0` faces the front (`+z`), `90` faces right (`+x`), `180` faces the back (`-z`), `-90` faces left (`-x`).
So around a table at `[x, z]`:

```json
{ "model": "table-round-1", "at": [0, 0] },
{ "model": "chair-cafe-1", "at": [0, -1.35] },
{ "model": "chair-cafe-1", "at": [-1.35, 0], "turn": 90 },
{ "model": "chair-cafe-1", "at": [0, 1.35], "turn": 180 },
{ "model": "chair-cafe-1", "at": [1.35, 0], "turn": -90 }
```

1.35 m suits this table and chair; a bigger table needs more. Another model may have its front on another side, so look
at the first one in the preview before copying it.

## Before you say it is done

Look at the picture of the place and ask: does anything float, overlap, face the wall, or stand alone for no reason?
