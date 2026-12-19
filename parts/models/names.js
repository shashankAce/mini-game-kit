/** How a 3D model name such as "mug", "mug:red" or "prop-bomb:black" maps to the asset engine: the request that makes it
 * and the file it is saved as. Used by the game and by the kit's tools, so it must not import the engine.
 *
 * A name is one of the engine's models, or `prop-` and one of its simple game props (coin, gem, bomb…). After a colon
 * comes a colour from the engine's palette (red, blue, gold, black…): models take a name, not a #hex colour. In a 2.5D game
 * a name may end in "@90": the model turned that many degrees before it is drawn. */

/** Where a game keeps the models the asset engine made. */
export const MODELS = 'res/models';

/** Names that start with this are the engine's simple props, not its models. */
export const PROP = 'prop-';

/** @param {string} name */
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9-]+/g, '_').replace(/_+$/, '');

/** The id of a model in the game's `models.json`. The engine names the file after it. @param {string} name */
export const modelId = (name) => `model_${slug(name)}`;

/** The file of a model, inside the game's folder: one .glb with its textures inside. @param {string} name */
export const modelFile = (name) => `${MODELS}/${modelId(name)}_embedded.glb`;

/** Where a game keeps its sprites: models the asset engine drew for a 2.5D game. */
export const SPRITES = 'res/sprites';

/** The file of a sprite, inside the game's folder. @param {string} name */
export const spriteFile = (name) => `${SPRITES}/${modelId(name)}.png`;

/** The asset engine request for a model name. @param {string} name
 * @returns {({ model: string } | { prop: string }) & { color?: string, yaw_deg?: number }} */
export function modelRequest(name) {
    const [plain, turn] = name.split('@');
    const [base, color] = plain.split(':');
    const extra = { ...(color && { color }), ...(Number(turn) && { yaw_deg: Number(turn) }) };
    return base.startsWith(PROP) ? { prop: base.slice(PROP.length), ...extra } : { model: base, ...extra };
}
