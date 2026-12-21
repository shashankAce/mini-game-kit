import * as THREE from 'three';
import { clone as cloneRigged } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { LOOPING_MOVES, nameParts } from './models/names.js';

/**
 * A copy of a loaded model to put in the game. A character (a model with a skeleton) needs its bones copied with it:
 * a plain `clone()` would leave every copy moving with the first one. A wardrobe's copy wears the first piece of each
 * kind that its name lists (`dress()` changes them).
 * @param {any} loaded What the asset cache holds for the model. @returns {THREE.Object3D}
 */
export function copyOf(loaded) {
    const scene = /** @type {THREE.Object3D} */ (loaded.scene ?? loaded);
    let rigged = false;
    scene.traverse((o) => { rigged ||= /** @type {any} */ (o).isSkinnedMesh; });
    const copy = rigged ? cloneRigged(scene) : scene.clone(true);
    const wardrobe = wardrobeOf(copy);
    if (wardrobe) dress(copy, Object.fromEntries(wardrobe.info.wear.map((/** @type {string} */ n) => [wardrobe.info.slots[n], n])));
    return copy;
}

/** What one piece takes off when it is put on: a suit is a whole outfit, a top and a bottom. */
const TAKES_OFF = /** @type {Record<string, string[]>} */ ({ suit: ['top', 'bottom'], top: ['suit'], bottom: ['suit'] });
const SLOTS = ['top', 'bottom', 'suit', 'shoes', 'hair'];

/** The body of a wardrobe's copy, its pieces by name and what the file says of them, or null. @param {THREE.Object3D} copy */
function wardrobeOf(copy) {
    /** @type {THREE.Mesh[]} */
    const bodies = [];
    /** @type {Map<string, THREE.Object3D>} */
    const pieces = new Map();
    copy.traverse((o) => {
        if (o.userData?.wardrobe) bodies.push(/** @type {THREE.Mesh} */ (o));
        if (o.userData?.piece) pieces.set(o.userData.piece, o);
    });
    const body = bodies[0];
    return body ? { body, pieces, info: body.userData.wardrobe } : null;
}

/**
 * Dresses a person from a wardrobe (woman-wardrobe, man-wardrobe): one file with many pieces, so one model gives
 * many different people. `wear` names a piece for each kind of piece to change:
 * - `top` and `bottom`, or `suit` (a whole outfit: it takes off the top and the bottom, and they take it off)
 * - `shoes` and `hair`: their pieces (`restyle()` gives their colours)
 * Kinds not named stay as they are; `hair: ''` takes the hair off. Only the pieces the model's name lists are in the
 * file ("woman-wardrobe+crop-top,shorts,jeans,bob"). Colours: `restyle()` after it (its outfit colours the top or
 * the suit, outfit2 the bottom).
 * @param {THREE.Object3D} copy A copy of the character (from `copyOf()` or `addModel()`).
 * @param {{ top?: string, bottom?: string, suit?: string, shoes?: string, hair?: string }} wear
 * @returns {THREE.Object3D} the copy
 */
export function dress(copy, wear) {
    const found = wardrobeOf(copy);
    if (!found) {
        console.warn('[kit] dress: this character has no pieces to put on (only woman-wardrobe and man-wardrobe do).');
        return copy;
    }
    const { body, pieces, info } = found;
    /** @type {Map<string, string>} kind → the piece worn */
    const on = new Map();
    for (const [name, mesh] of pieces) if (mesh.visible) on.set(info.slots[name], name);
    for (const [slot, name] of Object.entries(wear)) {
        if (!SLOTS.includes(slot)) {
            console.warn(`[kit] dress: no kind of piece "${slot}". There are: ${SLOTS.join(', ')}.`);
            continue;
        }
        if (!name) {
            on.delete(slot);
            continue;
        }
        if (info.slots[name] !== slot) {
            const have = [...pieces.keys()].filter((n) => info.slots[n] === slot);
            const why = info.slots[name] ? `"${name}" is a ${info.slots[name]}` : `add "${name}" to its name in game.json, after "+"`;
            console.warn(`[kit] dress: no ${slot} "${name}" in this file (${why}). Its ${slot} pieces: ${have.join(', ') || 'none'}.`);
            continue;
        }
        on.set(slot, name);
        for (const off of TAKES_OFF[slot] ?? []) on.delete(off);
    }
    const worn = new Set(on.values());
    for (const [name, mesh] of pieces) mesh.visible = worn.has(name);
    // the skin under each worn piece is pulled in a little, so it does not come through the cloth when the person moves
    const influences = body.morphTargetInfluences;
    for (const [target, index] of Object.entries(body.morphTargetDictionary ?? {})) {
        if (target.startsWith('tuck_') && influences) influences[index] = worn.has(target.slice(5)) ? 1 : 0;
    }
    return copy;
}

/**
 * Repaints a real-size person (woman, man, woman-office, a wardrobe...) in the game, so one model file gives many different people.
 * `look` gives a colour for each part, by name:
 * - `skin`: fair, light, tan, brown or dark
 * - `hair`: black, brown, chestnut, ginger, blonde, grey, pink, blue or purple (or a colour name)
 * - `outfit`: the outfit's main colour; `outfit2`: its other colours, or the skirt of a crop top (woman-crop), or a wardrobe's
 *   bottom (shorts, jeans, skirt); `shoes`. A colour name: red,
 *   blue, yellow, white, black... (the same names as "woman:red" in game.json)
 * Parts not named keep their colours. The shape and moves stay shared with the other copies; only the colours are the
 * copy's own. The small (chibi) people have no parts to repaint and stay as they are.
 * @param {THREE.Object3D} copy A copy of the character (from `copyOf()` or `addModel()`).
 * @param {{ skin?: string, hair?: string, outfit?: string, outfit2?: string, shoes?: string }} look
 * @returns {THREE.Object3D} the copy
 */
export function restyle(copy, look) {
    let found = false;
    // a wardrobe's pieces keep only their own parts and colours: the colour names and the rest are on its body
    let shared = {};
    copy.traverse((o) => { if (o.userData?.looks?.colours) shared = o.userData.looks; });
    copy.traverse((o) => {
        const mesh = /** @type {THREE.Mesh} */ (o);
        const looks = mesh.userData?.looks && { ...shared, ...mesh.userData.looks };
        const part = mesh.geometry?.getAttribute('_part');
        const uv = mesh.geometry?.getAttribute('uv');
        if (!mesh.isMesh || !looks || !part || !uv) return;
        found = true;
        const [cols, rows] = looks.grid;
        /** @type {Map<number, Map<string, number[]>>} part index → (cell "c,r" → new cell) */
        const moves = new Map();
        const cellOf = (/** @type {string} */ key, /** @type {string} */ value) => {
            const named = key === 'skin' ? looks.skin : key === 'hair' ? { ...looks.colours, ...looks.hair } : looks.colours;
            if (named[value]) return named[value];
            console.warn(`[kit] restyle: no ${key} "${value}". There are: ${Object.keys(named).join(', ')}.`);
            return null;
        };
        /** @type {Record<string, number[] | null>} */
        const to = {};
        for (const [key, value] of Object.entries(look)) if (value) to[key] = cellOf(key, value);
        looks.parts.forEach((/** @type {string} */ n, /** @type {number} */ index) => {
            const key = looks.keys[n]; // skin, hair, shoes; outfit (its main colour; the others are outfit2); outfit2 (a skirt of its own)
            if (!key) return;
            const map = new Map();
            const cells = looks.cells[n];
            const main = cells.find((/** @type {number[]} */ c) => c[0] === looks.paint[0] && c[1] === looks.paint[1]) ?? cells[0];
            for (const cell of cells) {
                const pick = key === 'outfit' ? (cell === main ? to.outfit : to.outfit2) : to[key];
                if (pick) map.set(`${cell[0]},${cell[1]}`, pick);
            }
            if (map.size) moves.set(index, map);
        });
        if (!moves.size) return;
        // the copy's own colours: a new UV list; everything else stays shared
        const geometry = new THREE.BufferGeometry();
        for (const [name, attribute] of Object.entries(mesh.geometry.attributes)) geometry.setAttribute(name, attribute);
        geometry.setIndex(mesh.geometry.index);
        geometry.morphAttributes = mesh.geometry.morphAttributes;
        geometry.morphTargetsRelative = mesh.geometry.morphTargetsRelative;
        geometry.boundingBox = mesh.geometry.boundingBox;
        geometry.boundingSphere = mesh.geometry.boundingSphere;
        const own = uv.clone();
        for (let i = 0; i < own.count; i++) {
            const map = moves.get(part.getX(i));
            if (!map) continue;
            const u = own.getX(i), v = own.getY(i);
            const c = Math.min(cols - 1, Math.floor(u * cols)), r = Math.min(rows - 1, Math.floor(v * rows));
            const to = map.get(`${c},${r}`);
            if (to) own.setXY(i, u + (to[0] - c) / cols, v + (to[1] - r) / rows);
        }
        geometry.setAttribute('uv', own);
        mesh.geometry = geometry;
    });
    if (!found) console.warn('[kit] restyle: this character has no parts to repaint (only the real-size people do).');
    return copy;
}

/**
 * The moves of one character in the game: `play('run')`. Moves that repeat (idle, walk, run) loop; the others (jump, hit,
 * die) play once and stay on their last frame, then `then` is called. A new move blends in over `fade` seconds.
 * `Kit3DGame.moves()` makes one and keeps it playing; a game never calls `update()` itself.
 */
export class Moves {
    /** @param {THREE.Object3D} root The character's copy. @param {THREE.AnimationClip[]} clips Its moves. @param {string} name For messages. */
    constructor(root, clips, name) {
        this.root = root;
        this.name = name;
        this.mixer = new THREE.AnimationMixer(root);
        /** @type {Map<string, THREE.AnimationClip>} */
        this.clips = new Map(clips.map((c) => [c.name, c]));
        /** The move playing now, or '' */
        this.current = '';
        /** @type {THREE.AnimationAction | null} */
        this.action = null;
        /** @type {(() => void) | null} */
        this.after = null;
        this.mixer.addEventListener('finished', (e) => {
            if (e.action !== this.action || !this.after) return;
            const after = this.after;
            this.after = null;
            after();
        });
    }

    /** The moves this character has. */
    get names() { return [...this.clips.keys()]; }

    /** @param {string} move */
    has(move) { return this.clips.has(move); }

    /** How long a move lasts, in seconds (0 when it has no such move). @param {string} move */
    duration(move) { return this.clips.get(move)?.duration ?? 0; }

    /**
     * Plays a move. Playing the move that already plays does nothing, so it is safe to call every frame.
     * @param {string} move A move the character has, such as 'run'.
     * @param {{ fade?: number, speed?: number, loop?: boolean, then?: () => void }} [options] `fade`: seconds to blend from
     *   the last move. `speed`: 2 plays it twice as fast. `loop`: repeat it (default: only idle, walk, run and jump-air
     *   repeat). `then`: called when a move that does not repeat has ended.
     * @returns {number} How long one play of the move takes, in seconds at this speed.
     */
    play(move, { fade = 0.2, speed = 1, loop = LOOPING_MOVES.includes(move), then } = {}) {
        const clip = this.clips.get(move);
        if (!clip) {
            const { base, color } = nameParts(this.name);
            console.warn(`[kit] The character "${this.name}" has no move "${move}". It has: ${this.names.join(', ')}. Add the move to its name in game.json: "${base}${color ? `:${color}` : ''}/${[...this.names, move].join(',')}".`);
            return 0;
        }
        this.after = then ?? null;
        if (move === this.current && this.action?.isRunning() && loop) {
            this.action.timeScale = speed;
            return clip.duration / speed;
        }
        const next = this.mixer.clipAction(clip);
        next.reset();
        next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
        next.clampWhenFinished = !loop;
        next.timeScale = speed;
        next.play();
        if (this.action && this.action !== next && fade > 0) this.action.crossFadeTo(next, fade, false);
        else if (this.action && this.action !== next) this.action.stop();
        this.action = next;
        this.current = move;
        return clip.duration / speed;
    }

    /** Stops moving: the character stands in its first pose. */
    stop() {
        this.mixer.stopAllAction();
        this.action = null;
        this.current = '';
        this.after = null;
    }

    /** @param {number} dt Seconds since the last frame. */
    update(dt) { this.mixer.update(dt); }
}
