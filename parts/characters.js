import * as THREE from 'three';
import { clone as cloneRigged } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { LOOPING_MOVES, nameParts } from './models/names.js';

/**
 * A copy of a loaded model to put in the game. A character (a model with a skeleton) needs its bones copied with it:
 * a plain `clone()` would leave every copy moving with the first one.
 * @param {any} loaded What the asset cache holds for the model. @returns {THREE.Object3D}
 */
export function copyOf(loaded) {
    const scene = /** @type {THREE.Object3D} */ (loaded.scene ?? loaded);
    let rigged = false;
    scene.traverse((o) => { rigged ||= /** @type {any} */ (o).isSkinnedMesh; });
    return rigged ? cloneRigged(scene) : scene.clone(true);
}

/**
 * Repaints a real-size person (woman, man, woman-office...) in the game, so one model file gives many different people.
 * `look` gives a colour for each part, by name:
 * - `skin`: fair, light, tan, brown or dark
 * - `hair`: black, brown, chestnut, ginger, blonde, grey, pink, blue or purple (or a colour name)
 * - `outfit`: the outfit's main colour; `outfit2`: its other colours, or the skirt of a crop top (woman-crop); `shoes`. A colour name: red,
 *   blue, yellow, white, black... (the same names as "woman:red" in game.json)
 * Parts not named keep their colours. The shape and moves stay shared with the other copies; only the colours are the
 * copy's own. The small (chibi) people have no parts to repaint and stay as they are.
 * @param {THREE.Object3D} copy A copy of the character (from `copyOf()` or `addModel()`).
 * @param {{ skin?: string, hair?: string, outfit?: string, outfit2?: string, shoes?: string }} look
 * @returns {THREE.Object3D} the copy
 */
export function restyle(copy, look) {
    let found = false;
    copy.traverse((o) => {
        const mesh = /** @type {THREE.Mesh} */ (o);
        const looks = mesh.userData?.looks;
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
