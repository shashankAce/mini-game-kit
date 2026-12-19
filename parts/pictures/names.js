/** How a picture name such as "apple", "balloon:#ff4757" or "cat::happy" maps to the asset engine: the request that makes
 * it and the file it is saved as. Used by the game and by the kit's tools, so it must not import the engine. */

/** Where a game keeps the pictures the asset engine made. */
export const PICTURES = 'res/pictures';

/** @param {string} name */
const slug = (name) => name.toLowerCase().replaceAll('#', '').replace(/[^a-z0-9-]+/g, '_').replace(/_+$/, '');

/** The id of a picture in the game's `assets.json`. The engine names the file after it. @param {string} name */
export const pictureId = (name) => `picture_${slug(name)}`;

/** The file of a picture, inside the game's folder. @param {string} name */
export const pictureFile = (name) => `${PICTURES}/${pictureId(name)}.svg`;

/** The asset engine request for a picture name: "name", "name:#colour", "name:#colour:mood" or "name::mood".
 * @param {string} name @returns {{ picture: string, color?: string, mood?: string }} */
export function pictureRequest(name) {
    const [picture, color, mood] = name.split(':');
    return { picture, ...(color && { color }), ...(mood && mood !== 'calm' && { mood }) };
}
