import { Node } from 'mini-game-engine';
import { tag } from './inspect.js';
import { HAND_TIP, art, handArt, image } from './ui.js';

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {Node | Point | (() => Point)} Target A node (its middle), a fixed point, or a function. Use a node or function for anything that moves. */
/** @typedef {{ at: Target, to?: Target, ready?: boolean }} Gesture Tap at `at`, or swipe from `at` to `to`. `ready: false` means
 * this is the right move but not yet the right moment: `npm run check` waits, the hand does not. */
/** @typedef {() => Gesture | null} Guide The best move right now, or null while there is none. */

const TAP_SECONDS = 1.1;
const SWIPE_SECONDS = 1.6;

/** @param {Target} target @returns {Point} In scene coordinates. */
export function locate(target) {
    if (target instanceof Node) return target.localToWorld(target.width / 2, target.height / 2);
    return typeof target === 'function' ? target() : target;
}

/** @param {number} t */
const smooth = (t) => t * t * (3 - 2 * t);
/** @param {number} t */
const clamp01 = (t) => Math.max(0, Math.min(1, t));

/** The hand that shows the first move. */
export class TutorialHand {
    /** @param {Node} parent @param {number} size @param {import('./ui.js').Art} [picture] Its fingertip at `HAND_TIP`. */
    constructor(parent, size, picture = handArt()) {
        this._ring = image(parent, art(120, 120, (c) => {
            c.lineWidth = 8;
            c.strokeStyle = '#ffffff';
            c.beginPath();
            c.arc(60, 60, 52, 0, Math.PI * 2);
            c.stroke();
        }));
        this._hand = image(parent, picture);
        tag(this._hand, { kind: 'hand', value: 'tutorial hand', label: 'Tutorial hand', paths: ['hand'] });
        // Turn and shrink around the fingertip, which is the point the hand is about.
        this._hand.anchorX = HAND_TIP.x;
        this._hand.anchorY = 1 - HAND_TIP.y;
        this._scale = size / this._hand.height;
        this._time = 0;
        /** @type {Gesture | null} */
        this._gesture = null;
        this.hide();
    }

    hide() {
        this._hand.active = this._ring.active = false;
        this._time = 0;
        this._gesture = null;
    }

    /** @param {Guide} guide @param {Point} centre The overlay's own position. @param {number} dt */
    show(guide, centre, dt) {
        const before = this._time;
        this._time += dt;
        // Ask again only between two gestures, so the hand never jumps in the middle of one.
        const length = this._gesture?.to ? SWIPE_SECONDS : TAP_SECONDS;
        if (!this._gesture || Math.floor(before / length) !== Math.floor(this._time / length)) {
            const next = guide();
            if (!next) {
                this.hide();
                return;
            }
            if (!this._gesture?.to !== !next.to) this._time = 0;
            this._gesture = next;
        }
        const gesture = this._gesture;
        const { _hand: hand, _ring: ring } = this;
        hand.active = true;
        const from = locate(gesture.at);
        let x = from.x;
        let y = from.y;
        let press;
        if (gesture.to) {
            const t = (this._time % SWIPE_SECONDS) / SWIPE_SECONDS;
            const move = smooth(clamp01((t - 0.15) / 0.55));
            const to = locate(gesture.to);
            x += (to.x - x) * move;
            y += (to.y - y) * move;
            press = clamp01(t / 0.12);
            hand.opacity = Math.min(clamp01(t / 0.1), clamp01((0.95 - t) / 0.15));
            ring.active = false;
        } else {
            const t = (this._time % TAP_SECONDS) / TAP_SECONDS;
            press = t < 0.35 ? smooth(t / 0.35) : 1 - smooth(clamp01((t - 0.45) / 0.35));
            hand.opacity = clamp01(this._time / 0.2);
            const wave = clamp01((t - 0.35) / 0.5);
            ring.active = wave > 0 && wave < 1;
            ring.scaleX = ring.scaleY = 0.3 + wave * 0.8;
            ring.opacity = (1 - wave) * 0.9;
            ring.setPosition({ x: x - centre.x, y: y - centre.y });
        }
        hand.setPosition({ x: x - centre.x, y: y - centre.y });
        hand.scaleX = hand.scaleY = this._scale * (1.15 - 0.15 * press);
    }
}
