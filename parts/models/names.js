/** How a 3D model name such as "mug", "mug:red" or "prop-bomb:black" maps to the asset engine: the request that makes it
 * and the file it is saved as. Used by the game and by the kit's tools, so it must not import the engine.
 *
 * A name is one of the engine's models, one of its characters (people that move: "knight"), or `prop-` and one of its
 * simple game props (coin, gem, bomb…). After a colon comes a colour from the engine's palette (red, blue, gold, black…):
 * models take a name, not a #hex colour. A character's name may end in "/" and the moves the game plays
 * ("knight:blue/idle,run,die"); without them it gets DEFAULT_MOVES. A wardrobe (woman-wardrobe, man-wardrobe: one body,
 * many pieces) may list after "+" the pieces its file holds ("woman-wardrobe+crop-top,shorts,bob/idle,walk"); without
 * them it holds all. In a 2.5D game a name may end in "@90": the model turned that many degrees before it is drawn.
 *
 * Every model is made at a level of detail (DETAILS): the game's `"detail"` in game.json, or "!low", "!mid" or "!high"
 * after the model's own name ("woman!high/idle,walk", "tree-autumn!low"), which wins. The asset engine makes no model
 * without one. */

/** Where a game keeps the models the asset engine made. */
export const MODELS = 'res/models';

/** Names that start with this are the engine's simple props, not its models. */
export const PROP = 'prop-';

/** The moves a character gets when its name lists none. Each move adds a few KB to the file. */
export const DEFAULT_MOVES = ['idle', 'walk', 'run', 'jump', 'hit', 'die'];

/** Moves that repeat by themselves. The others play once and stop on their last frame. */
export const LOOPING_MOVES = ['idle', 'idle-2', 'walk', 'walk-2', 'walk-3', 'run', 'run-2', 'jump-air', 'talk', 'torch', 'crouch', 'crouch-walk',
    'sit', 'sit-talk', 'dance', 'push', 'sword-idle', 'pistol-idle', 'spell-idle', 'swim', 'swim-idle', 'drive'];

/** How much of its mesh a model keeps: low = half (far away, crowds; a real-size person's body about 3,000 points),
 * mid = the usual (a person 6,000), high = all of it, the whole source mesh (a person 13,380: close up). */
export const DETAILS = ['low', 'mid', 'high'];

/** @param {string} name */
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9-]+/g, '_').replace(/_+$/, '');

/** @param {string | undefined} list "a,b" @returns {string[]} */
const listOf = (list) => (list === undefined ? [] : list.split(',').map((m) => m.trim()).filter(Boolean));

/** The parts of a model name. @param {string} name
 * @returns {{ base: string, color: string, moves: string[], pieces: string[], turn: string | undefined, detail: string }} */
export function nameParts(name) {
    const detail = name.match(/!([a-z]*)/)?.[1] ?? '';
    const [plain, turn] = name.replace(/![a-z]*/, '').split('@');
    const [named, moves] = plain.split('/');
    const [coloured, pieces] = named.split('+');
    const [base, color = ''] = coloured.split(':');
    return { base, color, moves: listOf(moves), pieces: listOf(pieces), turn, detail };
}

/** The id of a model in the game's `models.json`. The engine names the file after it. @param {string} name */
export const modelId = (name) => `model_${slug(name)}`;

/** The file of a model, inside the game's folder: one .glb with its textures inside. @param {string} name */
export const modelFile = (name) => `${MODELS}/${modelId(name)}_embedded.glb`;

/** Where a game keeps its sprites: models the asset engine drew for a 2.5D game. */
export const SPRITES = 'res/sprites';

/** The file of a sprite, inside the game's folder. @param {string} name */
export const spriteFile = (name) => `${SPRITES}/${modelId(name)}.png`;

/** The asset engine request for a model name.
 * @param {string} name @param {Set<string>} [characters] The engine's character names: they need another kind of request.
 * @param {boolean} [real] At the size it has in life (a model's `real`, from the game's `"sizes": "real"`).
 * @param {string} [detail] The game's level of detail (DETAILS); a "!high" in the name wins.
 * @returns {({ model: string } | { prop: string } | { character: string, moves: string[], pieces?: string[] }) & { color?: string, yaw_deg?: number, real?: boolean, detail?: string }} */
export function modelRequest(name, characters = new Set(), real = false, detail = '') {
    const { base, color, moves, pieces, turn, detail: own } = nameParts(name);
    const extra = { ...(color && { color }), ...(Number(turn) && { yaw_deg: Number(turn) }), ...((own || detail) && { detail: own || detail }) };
    if (characters.has(base)) return { character: base, moves: moves.length ? moves : DEFAULT_MOVES, ...(pieces.length && { pieces }), ...extra };
    return base.startsWith(PROP) ? { prop: base.slice(PROP.length), ...extra } : { model: base, ...extra, ...(real && { real: true }) };
}
