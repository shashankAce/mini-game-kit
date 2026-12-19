import { darker, lighter, mix } from './pen.js';

/** @typedef {import('./looks.js').Look} Look */
/** @typedef {CanvasRenderingContext2D} C */

/** Always the same numbers, so a background does not change when the screen turns. */
function dice(seed = 7) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
}

/** @param {C} c @param {number} w @param {number} h @param {string} top @param {string} bottom */
function sky(c, w, h, top, bottom) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
}

/** @param {C} c @param {number} w @param {number} h @param {number} y @param {number} height @param {number} waves @param {string} color */
function hills(c, w, h, y, height, waves, color) {
    const g = c.createLinearGradient(0, y - height, 0, h);
    g.addColorStop(0, lighter(color, 0.15));
    g.addColorStop(1, darker(color, 0.12));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, y - Math.sin(x / w * Math.PI * waves + waves) * height);
    c.lineTo(w, h);
    c.fill();
}

/** @param {C} c @param {number} x @param {number} y @param {number} s */
function cloud(c, x, y, s) {
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath();
    for (const [dx, dy, r] of [[-60, 8, 34], [-20, -12, 46], [30, -4, 40], [66, 12, 28]]) {
        c.moveTo(x + dx * s + r * s, y + dy * s);
        c.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    }
    c.rect(x - 62 * s, y + 8 * s, 130 * s, 33 * s);
    c.fill();
}

/** A soft bright spot behind the middle of the screen, where the game is. @param {C} c @param {number} w @param {number} h @param {number} [strength] */
function glow(c, w, h, strength = 0.4) {
    const g = c.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.6);
    g.addColorStop(0, `rgba(255,255,255,${strength})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
}

/** @param {C} c @param {number} w @param {number} h @param {Look} look @param {number} [at] Where the floor starts, 0 to 1 from the top. */
function floor(c, w, h, look, at = 0.76) {
    const y = h * at;
    sky(c, w, y, look.sky[0], look.sky[1]);
    const g = c.createLinearGradient(0, y, 0, h);
    g.addColorStop(0, look.ground[1]);
    g.addColorStop(1, look.ground[0]);
    c.fillStyle = g;
    c.fillRect(0, y, w, h - y);
    c.fillStyle = darker(look.ground[0], 0.25);
    c.fillRect(0, y, w, 7);
    return y;
}

/** Backgrounds, drawn in the look's colours. `x` goes right and `y` down, in scene units.
 * @type {Record<string, (c: C, w: number, h: number, look: Look) => void>} */
export const SCENES = {
    /** Soft circles. Fits anything. */
    plain(c, w, h, look) {
        sky(c, w, h, look.sky[0], look.sky[1]);
        const next = dice();
        for (let i = 0; i < 16; i++) {
            c.fillStyle = `rgba(255,255,255,${0.05 + next() * 0.08})`;
            c.beginPath();
            c.arc(next() * w, next() * h, 50 + next() * 130, 0, Math.PI * 2);
            c.fill();
        }
        glow(c, w, h, 0.25);
    },
    /** Sun rays from the middle. Strong, good for prizes. */
    rays(c, w, h, look) {
        sky(c, w, h, look.sky[0], look.sky[1]);
        const r = Math.hypot(w, h);
        c.fillStyle = 'rgba(255,255,255,0.16)';
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            c.beginPath();
            c.moveTo(w / 2, h * 0.45);
            c.lineTo(w / 2 + Math.cos(a) * r, h * 0.45 + Math.sin(a) * r);
            c.lineTo(w / 2 + Math.cos(a + 0.26) * r, h * 0.45 + Math.sin(a + 0.26) * r);
            c.fill();
        }
        glow(c, w, h, 0.5);
    },
    /** Sky with clouds and hills. */
    hills(c, w, h, look) {
        sky(c, w, h, look.sky[0], look.sky[1]);
        cloud(c, w * 0.2, h * 0.16, 1.1);
        cloud(c, w * 0.8, h * 0.26, 1.4);
        cloud(c, w * 0.42, h * 0.42, 0.8);
        hills(c, w, h, h * 0.78, h * 0.05, 3, look.ground[1]);
        hills(c, w, h, h * 0.86, h * 0.04, 2, mix(look.ground[0], look.ground[1], 0.4));
        hills(c, w, h, h * 0.94, h * 0.025, 4, look.ground[0]);
    },
    /** Sea, sand and sun. */
    beach(c, w, h, look) {
        sky(c, w, h * 0.62, look.sky[0], look.sky[1]);
        c.fillStyle = '#fff3b8';
        c.beginPath();
        c.arc(w * 0.78, h * 0.17, 62, 0, Math.PI * 2);
        c.fill();
        cloud(c, w * 0.26, h * 0.2, 1.2);
        band(c, w, h * 0.5, h * 0.3, '#2fa6dd', '#7fe0ea');
        c.strokeStyle = 'rgba(255,255,255,0.45)';
        c.lineWidth = 5;
        c.lineCap = 'round';
        const next = dice();
        for (let i = 0; i < 12; i++) {
            const x = next() * w;
            const y = h * (0.54 + next() * 0.18);
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x + 22, y - 9, x + 44, y);
            c.stroke();
        }
        hills(c, w, h, h * 0.78, h * 0.018, 3, '#ffffff');
        hills(c, w, h, h * 0.79, h * 0.018, 3, '#f6dca2');
    },
    /** Tall buildings. */
    city(c, w, h, look) {
        sky(c, w, h, look.sky[0], look.sky[1]);
        cloud(c, w * 0.74, h * 0.14, 1.1);
        const next = dice(11);
        for (const [shade, size] of [[0.35, 1.25], [0.6, 1]]) {
            const color = mix(look.sky[1], look.ink, shade * 0.45);
            for (let x = -20; x < w;) {
                const bw = 80 + next() * 70;
                const bh = h * (0.22 + next() * 0.22) * size;
                c.fillStyle = color;
                c.fillRect(x, h * 0.9 - bh, bw, bh);
                c.fillStyle = 'rgba(255,255,255,0.28)';
                for (let wy = h * 0.9 - bh + 22; wy < h * 0.88; wy += 40) for (let wx = x + 14; wx < x + bw - 22; wx += 32) c.fillRect(wx, wy, 15, 20);
                x += bw + 6;
            }
        }
        c.fillStyle = darker(look.ground[0], 0.1);
        c.fillRect(0, h * 0.9, w, h * 0.1);
        c.fillStyle = lighter(look.ground[1], 0.3);
        c.fillRect(0, h * 0.9, w, 10);
    },
    /** A forest edge. */
    forest(c, w, h, look) {
        sky(c, w, h, look.sky[0], look.sky[1]);
        const next = dice(5);
        for (const [shade, base, size] of [[0.35, 0.8, 1.25], [0.7, 0.88, 1]]) {
            c.fillStyle = mix(look.sky[1], look.ground[0], shade);
            for (let x = -30; x < w + 60; x += 62 * size) {
                const t = (200 + next() * 130) * size;
                const y = h * base + 30;
                for (const [up, half] of [[0, 1], [0.28, 0.82], [0.55, 0.6]]) {
                    c.beginPath();
                    c.moveTo(x, y - t);
                    c.lineTo(x + 62 * half * size, y - t * up * 0.9);
                    c.lineTo(x - 62 * half * size, y - t * up * 0.9);
                    c.fill();
                }
            }
        }
        hills(c, w, h, h * 0.88, h * 0.015, 3, look.ground[0]);
    },
    /** Stars and planets. Use a dark look. */
    space(c, w, h, look) {
        sky(c, w, h, look.sky[0], look.sky[1]);
        const next = dice();
        for (let i = 0; i < 130; i++) {
            c.fillStyle = `rgba(255,255,255,${0.25 + next() * 0.65})`;
            c.beginPath();
            c.arc(next() * w, next() * h, 0.8 + next() * 2.4, 0, Math.PI * 2);
            c.fill();
        }
        for (const [x, y, r, color] of /** @type {[number, number, number, string][]} */ ([[0.12, 0.2, 70, look.colors[0]], [0.9, 0.66, 110, look.colors[4]]])) {
            const g = c.createRadialGradient(w * x - r * 0.35, h * y - r * 0.35, r * 0.1, w * x, h * y, r);
            g.addColorStop(0, lighter(color, 0.25));
            g.addColorStop(1, darker(color, 0.55));
            c.fillStyle = g;
            c.beginPath();
            c.arc(w * x, h * y, r, 0, Math.PI * 2);
            c.fill();
        }
    },
    /** A wall with shelves and a counter. */
    shop(c, w, h, look) {
        const y = floor(c, w, h, look, 0.8);
        const next = dice(3);
        for (const at of [0.22, 0.42, 0.62]) {
            c.fillStyle = 'rgba(0,0,0,0.07)';
            c.fillRect(0, h * at + 14, w, 12);
            c.fillStyle = mix(look.sky[1], look.ground[0], 0.35);
            c.fillRect(0, h * at, w, 15);
            for (let x = 24; x < w - 30;) {
                const bw = 34 + next() * 34;
                const bh = 44 + next() * 46;
                c.fillStyle = mix(look.sky[0], look.colors[Math.floor(next() * 6)], 0.22);
                c.beginPath();
                c.moveTo(x, h * at);
                c.lineTo(x, h * at - bh + 8);
                c.arcTo(x, h * at - bh, x + 8, h * at - bh, 8);
                c.arcTo(x + bw, h * at - bh, x + bw, h * at - bh + 8, 8);
                c.lineTo(x + bw, h * at);
                c.fill();
                x += bw + 14 + next() * 34;
            }
        }
        glow(c, w, y, 0.35);
    },
    /** Tiles and a worktop. */
    kitchen(c, w, h, look) {
        const y = floor(c, w, h, look, 0.78);
        c.strokeStyle = 'rgba(255,255,255,0.4)';
        c.lineWidth = 4;
        c.beginPath();
        for (let ty = y % 84, row = 0; ty < y; ty += 84, row++) {
            c.moveTo(0, ty);
            c.lineTo(w, ty);
            for (let tx = row % 2 ? 0 : 66; tx < w; tx += 132) { c.moveTo(tx, ty); c.lineTo(tx, Math.min(y, ty + 84)); }
        }
        c.stroke();
        glow(c, w, y, 0.35);
    },
    /** A room with a window. */
    room(c, w, h, look) {
        const y = floor(c, w, h, look, 0.78);
        c.fillStyle = 'rgba(255,255,255,0.14)';
        for (let x = 0; x < w; x += 90) c.fillRect(x, 0, 45, y);
        c.fillStyle = '#ffffff';
        c.fillRect(w * 0.08, h * 0.16, 200, 230);
        band(c, 176, h * 0.16 + 12, 206, '#8fdcff', '#e2f7ff', w * 0.08 + 12);
        c.fillStyle = '#ffffff';
        c.fillRect(w * 0.08 + 95, h * 0.16, 10, 230);
        c.fillRect(w * 0.08, h * 0.16 + 110, 200, 10);
        c.fillStyle = 'rgba(255,255,255,0.55)';
        c.fillRect(0, y - 24, w, 24);
        glow(c, w, y, 0.3);
    },
    /** Bunting and dots. */
    party(c, w, h, look) {
        sky(c, w, h, look.sky[0], look.sky[1]);
        const next = dice(9);
        for (let i = 0; i < 46; i++) {
            c.globalAlpha = 0.45;
            c.fillStyle = look.colors[i % 6];
            c.save();
            c.translate(next() * w, next() * h);
            c.rotate(next() * 6);
            c.fillRect(-8, -4, 16, 8);
            c.restore();
        }
        c.globalAlpha = 1;
        glow(c, w, h, 0.45);
        c.strokeStyle = '#ffffff';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(0, 40);
        c.quadraticCurveTo(w / 2, 130, w, 40);
        c.stroke();
        const count = Math.round(w / 76);
        for (let i = 0; i < count; i++) {
            const t = (i + 0.5) / count;
            const x = t * w;
            const y = 40 + 180 * t * (1 - t);
            c.fillStyle = look.colors[i % 6];
            c.beginPath();
            c.moveTo(x - 25, y - 2);
            c.lineTo(x + 25, y - 2);
            c.lineTo(x, y + 52);
            c.fill();
        }
    },
};

/** @param {C} c @param {number} w @param {number} y @param {number} height @param {string} top @param {string} bottom @param {number} [x] */
function band(c, w, y, height, top, bottom, x = 0) {
    const g = c.createLinearGradient(0, y, 0, y + height);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(x, y, w, height);
}

/**
 * Paints a whole background. `name` can also be a picture file, which then fills the screen.
 * @param {string} name @param {Look} look @param {number} w @param {number} h @param {Map<string, HTMLImageElement>} files
 */
export function paintScene(name, look, w, h, files) {
    const canvas = document.createElement('canvas');
    const scale = 1.25; // it is soft, so it needs fewer pixels than the pieces
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    const c = /** @type {C} */ (canvas.getContext('2d'));
    c.scale(scale, scale);
    const file = files.get(name);
    if (file) {
        const s = Math.max(w / file.naturalWidth, h / file.naturalHeight);
        c.drawImage(file, (w - file.naturalWidth * s) / 2, (h - file.naturalHeight * s) / 2, file.naturalWidth * s, file.naturalHeight * s);
        return canvas;
    }
    if (!SCENES[name]) console.warn(`[kit] game.json: there is no scene called "${name}". Scenes: ${Object.keys(SCENES).join(', ')}`);
    (SCENES[name] ?? SCENES.plain)(c, w, h, look);
    return canvas;
}
