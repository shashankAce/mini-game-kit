import { DEBUG } from 'mini-game-engine';
import { ART_SCALE, art } from '../../adshell/ui.js';
import { Pen } from '../pen.js';

// The built-in pictures (library/pictures.png) come from the asset engine as files: startGame() gets the ones a game
// uses. Only a game's own drawings (src/pictures.js) are drawn here.

/** @typedef {import('../../adshell/ui.js').Art} Art */
/** @typedef {[string, (pen: Pen, color: string, mood: string) => void]} Picture */
/** @typedef {Record<string, Picture>} Pictures */

/** The game's own drawn pictures. @type {Pictures} */
const own = {};

/** Loaded picture files, by path ("res/logo.png") or by picture name for the ones the asset engine made. Filled by `startGame()`.
 * @type {Map<string, HTMLImageElement>} */
export const files = new Map();
/** @type {Map<string, Art>} */
const made = new Map();

/** Pictures that had no file, each reported once. @type {Set<string>} */
const reported = new Set();

/** Whether a picture name has a file or a drawing, so it shows more than a question mark. @param {string} name */
export const hasPicture = (name) => files.has(name) || Boolean(own[name.split(':')[0]]);

/** Adds a game's own drawn pictures, so `game.json` can name them. @param {Pictures} pictures */
export function addPictures(pictures) {
    Object.assign(own, pictures);
    made.clear();
}

/**
 * A picture by name.
 * @param {string} name `"apple"`, `"apple:#00ff00"` (own colour), `"cat:#888888:happy"` (and mood), `"cat::wow"` (mood only),
 *   or a file: `"res/logo.png"`.
 * @param {number} size Longest side.
 * @param {{ sticker?: boolean }} [options] `sticker` adds a white edge, so it stands out on any background.
 * @returns {Art}
 */
export function picture(name, size, { sticker = false } = {}) {
    const key = `${name}|${size}|${sticker}`;
    let result = made.get(key);
    if (!result) {
        const file = files.get(name);
        if (file) {
            if (DEBUG) sharpEnough(name, file, size);
            result = fromFile(file, size);
        }
        else if (own[name.split(':')[0]]) result = drawn(name, size);
        else result = missing(name, size);
        if (sticker) result = withEdge(result, Math.max(3, size * 0.035));
        made.set(key, result);
    }
    return result;
}

/** Pictures drawn larger than they came, to be asked for in one go. @type {Record<string, number>} */
let small = {};

/**
 * While developing: a picture from the asset server has a fixed size (a canvas; plain files are an <img>). When the game draws
 * it larger, the kit fetches a larger one for the next start (tools/pictures.mjs, `growPictures`).
 * @param {string} name @param {any} file @param {number} size
 */
function sharpEnough(name, file, size) {
    const need = Math.ceil(size * ART_SCALE);
    if (!(file instanceof HTMLCanvasElement) || need <= Math.max(file.width, file.height)) return;
    if (!Object.keys(small).length) {
        setTimeout(() => {
            const sizes = small;
            small = {};
            fetch('/__kit/picture-sizes', { method: 'POST', body: JSON.stringify({ page: location.pathname, sizes }) }).catch(() => {});
        }, 300);
    }
    small[name] = Math.max(small[name] ?? 0, need);
}

/** A game's own drawing. @param {string} name @param {number} size */
function drawn(name, size) {
    const [id, color, mood = 'calm'] = name.split(':');
    const [colour, draw] = own[id];
    // Room around the drawing, so outlines are never cut off.
    const pad = 3;
    const unit = size / (100 + pad * 2);
    return art(size, size, (c) => {
        c.scale(unit, unit);
        c.translate(pad, pad);
        draw(new Pen(c), color || colour, mood);
    });
}

/** A picture without a file: the question mark, and a warning while developing. @param {string} name @param {number} size */
function missing(name, size) {
    if (DEBUG && !reported.has(name)) {
        reported.add(name);
        console.warn(`[kit] There is no picture "${name}". Names are in library/pictures.png. A game type that draws a picture from code must list it in its static pictures().`);
    }
    const question = files.get('question');
    return question ? fromFile(question, size) : art(size, size, () => {});
}

/** @param {HTMLImageElement} file @param {number} size */
function fromFile(file, size) {
    const scale = size / Math.max(file.naturalWidth, file.naturalHeight);
    const w = file.naturalWidth * scale;
    const h = file.naturalHeight * scale;
    return art(w, h, (c) => {
        c.imageSmoothingQuality = 'high';
        c.drawImage(file, 0, 0, w, h);
    });
}

/** @param {Art} from @param {number} edge */
function withEdge({ canvas, width: w, height: h }, edge) {
    const inside = /** @type {const} */ ([edge, edge, w - edge * 2, h - edge * 2]);
    const white = art(w, h, (c) => {
        c.drawImage(canvas, ...inside);
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, w, h);
    }).canvas;
    return art(w, h, (c) => {
        for (let i = 0; i < 20; i++) {
            const a = i / 10 * Math.PI;
            c.drawImage(white, Math.cos(a) * edge, Math.sin(a) * edge, w, h);
        }
        c.drawImage(canvas, ...inside);
    });
}
