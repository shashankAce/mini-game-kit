/** Draws in one house style: every shape gets an outline, a soft gradient, a lit edge and a shaded edge by itself, so a
 * picture only has to say which shapes and which colours. Coordinates are 0 to 100, y goes down, as in an SVG file. */

/** @typedef {{ x: number, y: number, w: number, h: number }} Box */
/** @typedef {{ outline?: boolean, flat?: boolean, turn?: number }} ShapeOptions `flat` leaves out shading; `turn` is in degrees, around the shape's middle. */

/** @param {string} color "#rgb" or "#rrggbb" @returns {[number, number, number]} */
function channels(color) {
    let hex = color.slice(1);
    if (hex.length === 3) hex = [...hex].map((c) => c + c).join('');
    const n = parseInt(hex, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
}

/** Blends two colours. @param {string} from @param {string} to @param {number} amount 0 to 1 */
export function mix(from, to, amount) {
    const a = channels(from);
    const b = channels(to);
    return `#${a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, '0')).join('')}`;
}
/** @param {string} color @param {number} [amount] */
export const lighter = (color, amount = 0.25) => mix(color, '#ffffff', amount);
/** Darker and slightly blue, which looks cleaner than mixing in black. @param {string} color @param {number} [amount] */
export const darker = (color, amount = 0.25) => mix(color, '#1a1030', amount);

/** The area a path covers, close enough for a gradient. Reads capital-letter (absolute) commands only. @param {string} d @returns {Box} */
function bounds(d) {
    /** @type {number[]} */
    const xs = [];
    /** @type {number[]} */
    const ys = [];
    for (const [, command, rest] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
        const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
        if (command === 'H') xs.push(...n);
        else if (command === 'V') ys.push(...n);
        else if (command === 'A') for (let i = 5; i < n.length; i += 7) { xs.push(n[i]); ys.push(n[i + 1]); }
        else n.forEach((v, i) => (i % 2 ? ys : xs).push(v));
    }
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export class Pen {
    /** @param {CanvasRenderingContext2D} c */
    constructor(c) {
        this.c = c;
        c.lineJoin = c.lineCap = 'round';
    }

    /** Any shape, written as an SVG path with capital letters: `p.path('M 10 90 L 50 10 L 90 90 Z', '#ff0000')`.
     * @param {string} d @param {string} color @param {ShapeOptions} [options] */
    path(d, color, options) {
        this._shape(new Path2D(d), bounds(d), color, options);
    }

    /** @param {number} x @param {number} y Middle. @param {number} r @param {string} color @param {ShapeOptions} [options] */
    circle(x, y, r, color, options) {
        this.oval(x, y, r, r, color, options);
    }

    /** @param {number} x @param {number} y Middle. @param {number} rx @param {number} ry @param {string} color @param {ShapeOptions} [options] */
    oval(x, y, rx, ry, color, options) {
        const path = new Path2D();
        path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        this._shape(path, { x: x - rx, y: y - ry, w: rx * 2, h: ry * 2 }, color, options);
    }

    /** @param {number} x @param {number} y Top-left corner. @param {number} w @param {number} h @param {number} round Corner size.
     * @param {string} color @param {ShapeOptions} [options] */
    box(x, y, w, h, round, color, options) {
        const r = Math.min(round, w / 2, h / 2);
        const path = new Path2D();
        path.moveTo(x + r, y);
        path.arcTo(x + w, y, x + w, y + h, r);
        path.arcTo(x + w, y + h, x, y + h, r);
        path.arcTo(x, y + h, x, y, r);
        path.arcTo(x, y, x + w, y, r);
        path.closePath();
        this._shape(path, { x, y, w, h }, color, options);
    }

    /** @param {string} d SVG path. @param {string} color @param {number} [width] */
    line(d, color, width = 4) {
        this.c.strokeStyle = color;
        this.c.lineWidth = width;
        this.c.stroke(new Path2D(d));
    }

    /** A white glint. @param {number} x @param {number} y @param {number} rx @param {number} ry @param {number} [turn] Degrees. @param {number} [strength] */
    shine(x, y, rx, ry, turn = 0, strength = 0.65) {
        const { c } = this;
        c.fillStyle = `rgba(255,255,255,${strength})`;
        c.beginPath();
        c.ellipse(x, y, rx, ry, turn * Math.PI / 180, 0, Math.PI * 2);
        c.fill();
    }

    /** Draws only inside a path. @param {string} d @param {() => void} draw */
    inside(d, draw) {
        this.c.save();
        this.c.clip(new Path2D(d));
        draw();
        this.c.restore();
    }

    /** A simple face. @param {number} x @param {number} y Middle of the eyes. @param {number} size Distance between the eyes.
     * @param {string} [mood] "happy", "sad", "wow" or "calm" */
    face(x, y, size, mood = 'calm') {
        const { c } = this;
        const ink = '#2a1f3d';
        const e = size * 0.16;
        for (const side of [-0.5, 0.5]) {
            const ex = x + side * size;
            if (mood === 'happy') {
                this.line(`M ${ex - e} ${y + e * 0.4} Q ${ex} ${y - e * 1.4} ${ex + e} ${y + e * 0.4}`, ink, e * 0.9);
            } else {
                c.fillStyle = ink;
                c.beginPath();
                c.ellipse(ex, y, e, e * 1.25, 0, 0, Math.PI * 2);
                c.fill();
                this.shine(ex + e * 0.3, y - e * 0.45, e * 0.38, e * 0.42, 0, 0.95);
            }
        }
        const my = y + size * 0.42;
        const w = size * 0.26;
        if (mood === 'happy') {
            c.fillStyle = ink;
            c.beginPath();
            c.moveTo(x - w, my - w * 0.3);
            c.quadraticCurveTo(x, my - w * 0.1, x + w, my - w * 0.3);
            c.quadraticCurveTo(x + w * 0.8, my + w * 1.1, x, my + w * 1.1);
            c.quadraticCurveTo(x - w * 0.8, my + w * 1.1, x - w, my - w * 0.3);
            c.fill();
            c.fillStyle = '#ff6f7d';
            c.beginPath();
            c.ellipse(x, my + w * 0.75, w * 0.5, w * 0.28, 0, 0, Math.PI * 2);
            c.fill();
        } else if (mood === 'wow') {
            c.fillStyle = ink;
            c.beginPath();
            c.ellipse(x, my + w * 0.2, w * 0.42, w * 0.58, 0, 0, Math.PI * 2);
            c.fill();
        } else {
            const bend = mood === 'sad' ? -w * 0.8 : w * 0.7;
            this.line(`M ${x - w * 0.8} ${my - bend * 0.3} Q ${x} ${my + bend} ${x + w * 0.8} ${my - bend * 0.3}`, ink, e * 0.8);
        }
    }

    /** @param {Path2D} path @param {Box} box @param {string} color @param {ShapeOptions} [options] */
    _shape(path, { x, y, w, h }, color, { outline = true, flat = false, turn = 0 } = {}) {
        const { c } = this;
        c.save();
        if (turn) {
            c.translate(x + w / 2, y + h / 2);
            c.rotate(turn * Math.PI / 180);
            c.translate(-x - w / 2, -y - h / 2);
        }
        if (outline) {
            c.strokeStyle = darker(color, 0.5);
            c.lineWidth = 4.5;
            c.stroke(path);
        }
        if (flat) {
            c.fillStyle = color;
            c.fill(path);
            c.restore();
            return;
        }
        const fill = c.createLinearGradient(0, y, 0, y + h);
        fill.addColorStop(0, lighter(color, 0.2));
        fill.addColorStop(0.5, color);
        fill.addColorStop(1, darker(color, 0.12));
        c.fillStyle = fill;
        c.fill(path);
        // Lit and shaded edges: everything inside the shape but outside a copy of it that is moved a little.
        c.clip(path);
        const step = Math.min(5, Math.max(1.2, Math.min(w, h) * 0.07));
        for (const [move, tint] of /** @type {[number, string][]} */ ([[-step, darker(color, 0.45)], [step, '#ffffff']])) {
            const rest = new Path2D();
            rest.rect(-100, -100, 300, 300);
            rest.addPath(path, new DOMMatrix([1, 0, 0, 1, move * 0.7, move]));
            c.globalAlpha = move < 0 ? 0.28 : 0.38;
            c.fillStyle = tint;
            c.fill(rest, 'evenodd');
        }
        c.restore();
    }
}
