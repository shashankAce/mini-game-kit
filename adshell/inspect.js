import { DEBUG, Scene, display } from 'mini-game-engine';

/**
 * Edit mode of the live preview (tools/preview-client.js): what is at a spot or in an area of the game, which setting in
 * `game.json` made it, where that is in the game, and a picture of it. Things are tagged as they are made. Only while
 * developing: a packed game tags nothing.
 */

/**
 * @typedef {{ kind: 'picture' | 'model' | 'text' | 'counter' | 'hand' | 'button', value: string, label?: string, paths?: string[] }} Tag
 * `label` is what the user sees; `paths` names the settings that make it when its value is not written in game.json.
 */
/** @typedef {import('mini-game-engine').Node} Node */
/** @typedef {{ left: number, top: number, width: number, height: number }} Box On the page, in CSS pixels. */
/** @typedef {{ kind: string, value: string, label: string, box: Box | null, settings: { path: string, value: unknown }[] }} Hit */

/** @type {{ ref: WeakRef<Node>, tag: Tag }[]} */
const tagged = [];
/** @type {Record<string, any>} */
let settings = {};
/** @type {import('mini-game-engine').GameEngine | undefined} */
let engine;

/** The running engine, so edit mode can hold the game still while the user points. @param {import('mini-game-engine').GameEngine} e */
export function inspectEngine(e) {
    engine = e;
}

/** Remembers what a node shows. @param {Node} node @param {Tag} tag */
export function tag(node, tag) {
    if (!DEBUG) return;
    const old = tagged.find((t) => t.ref.deref() === node);
    if (old) old.tag = tag;
    else tagged.push({ ref: new WeakRef(node), tag });
}

/** @typedef {(x: number, y: number) => boolean} Test Whether a point of a node is drawn, in the node's own units. */
/** @type {WeakMap<Node, CanvasImageSource | Test>} */
const shapes = new WeakMap();
/** @type {WeakMap<CanvasImageSource, ImageData>} */
const pixels = new WeakMap();

/** Remembers the picture a node shows, so a click on its see-through part goes to what is behind. A 3D model gives a test
 * instead, which looks at the model itself. @param {Node} node @param {CanvasImageSource | Test} source */
export function shape(node, source) {
    if (DEBUG) shapes.set(node, source);
}

/**
 * Whether a point of a node is drawn: true for a node without a remembered picture (a text is its whole box).
 * @param {Node} node @param {number} x @param {number} y in the node's own units, 0 to width from the left, 0 to height from the bottom
 */
function solid(node, x, y) {
    const source = shapes.get(node);
    if (!source) return true;
    if (typeof source === 'function') return source(x, y);
    let data = pixels.get(source);
    if (!data) {
        const w = Number(/** @type {any} */ (source).width) || 1;
        const h = Number(/** @type {any} */ (source).height) || 1;
        const copy = document.createElement('canvas');
        copy.width = w;
        copy.height = h;
        const c = /** @type {CanvasRenderingContext2D} */ (copy.getContext('2d', { willReadFrequently: true }));
        c.drawImage(source, 0, 0);
        data = c.getImageData(0, 0, w, h);
        pixels.set(source, data);
    }
    // a few pixels of slack around the edge, so a thin part can still be hit
    const px = Math.floor((x / node.width) * data.width);
    const py = Math.floor((1 - y / node.height) * data.height);
    for (let dy = -3; dy <= 3; dy += 3) for (let dx = -3; dx <= 3; dx += 3) {
        const qx = px + dx;
        const qy = py + dy;
        if (qx >= 0 && qy >= 0 && qx < data.width && qy < data.height && data.data[(qy * data.width + qx) * 4 + 3] > 24) return true;
    }
    return false;
}

/** @type {string[]} */
let assetNames = [];
/** @type {(name: string) => CanvasImageSource} */
let thumbnail = () => document.createElement('canvas');

/** Every picture the game can show, and how to draw a small one, for the preview's assets panel.
 * @param {string[]} names @param {(name: string) => CanvasImageSource} draw */
export function inspectAssets(names, draw) {
    assetNames = names;
    thumbnail = draw;
}

/** @type {string[]} */
let modelNames = [];
/** @type {(name: string) => CanvasImageSource} */
let modelThumbnail = () => document.createElement('canvas');

/** Every 3D model of a 3D game, and how to draw a small picture of one, for the assets panel.
 * @param {string[]} names @param {(name: string) => CanvasImageSource} draw */
export function inspectModels(names, draw) {
    modelNames = names;
    modelThumbnail = draw;
}

/** The game's settings, the contents of game.json as the game sees them. @param {Record<string, any>} all */
export function inspectSettings(all) {
    settings = all;
}

/** Where in the settings a value is set: paths like `game.targets[1]`, with what is there now. @param {string} value @returns {{ path: string, value: unknown }[]} */
function pathsOf(value) {
    /** @type {{ path: string, value: unknown }[]} */
    const found = [];
    /** @param {unknown} here @param {string} path */
    const walk = (here, path) => {
        if (typeof here === 'string') {
            if (here === value || here.startsWith(`${value}:`) || value.startsWith(`${here}:`)) found.push({ path, value: here });
        } else if (Array.isArray(here)) here.forEach((v, i) => walk(v, `${path}[${i}]`));
        else if (here && typeof here === 'object') for (const [k, v] of Object.entries(here)) walk(v, path ? `${path}.${k}` : k);
    };
    walk(settings, '');
    return found;
}

/** @param {string} path like `limits.tries` @returns {unknown} */
const valueAt = (path) => path.split('.').reduce((/** @type {any} */ v, k) => v?.[k], settings);

/** @param {Node} node Whether it is drawn now: in the running scene, active and not see-through. */
function shown(node) {
    if (!node.activeInHierarchy) return false;
    let opacity = 1;
    /** @type {any} */
    let at = node;
    while (at) {
        opacity *= at.opacity ?? 1;
        if (!at.parent) return at instanceof Scene && opacity > 0.05;
        at = at.parent;
    }
    return false;
}

/** Page ↔ game. screenToGame is a scale and a shift, so two points give its inverse. */
function mapping() {
    const d = /** @type {NonNullable<typeof display>} */ (display);
    const o = d.screenToGame(0, 0);
    const u = d.screenToGame(100, 100);
    const sx = (u.x - o.x) / 100;
    const sy = (u.y - o.y) / 100;
    return {
        toGame: (/** @type {number} */ x, /** @type {number} */ y) => d.screenToGame(x, y),
        toPage: (/** @type {{ x: number, y: number }} */ g) => ({ x: (g.x - o.x) / sx, y: (g.y - o.y) / sy }),
    };
}

/** @param {Tag} t */
function labelOf(t) {
    if (t.label) return t.label;
    return t.kind === 'picture' ? `Picture: ${t.value}` : t.kind === 'text' ? `Text: "${t.value}"` : t.value;
}

/** Every tagged thing drawn now, with its box on the page. @returns {(Hit & { node: Node })[]} */
function drawn() {
    const { toPage } = mapping();
    const out = [];
    for (let i = tagged.length - 1; i >= 0; i--) {
        const node = tagged[i].ref.deref();
        if (!node) { tagged.splice(i, 1); continue; }
        if (!shown(node)) continue;
        const corners = [[0, 0], [node.width, 0], [0, node.height], [node.width, node.height]].map(([x, y]) => toPage(node.localToWorld(x, y)));
        const xs = corners.map((c) => c.x);
        const ys = corners.map((c) => c.y);
        const box = { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
        const t = tagged[i].tag;
        const found = t.paths ? t.paths.map((path) => ({ path, value: valueAt(path) })) : pathsOf(t.value);
        out.push({ node, kind: t.kind, value: t.value, label: labelOf(t), box, settings: found });
    }
    return out;
}

/** @returns {Hit} */
function background() {
    const game = settings.game ?? {};
    return {
        kind: 'background', value: game.scene ?? 'plain', box: null,
        label: `Background: ${game.scene ?? 'plain'}, ${game.look ?? 'fresh'} colours`,
        settings: [{ path: 'game.scene', value: game.scene ?? 'plain' }, { path: 'game.look', value: game.look ?? 'fresh' }],
    };
}

/** @param {Hit[]} hits smallest first, the background last */
const sorted = (hits) => [...hits.sort((p, q) => /** @type {Box} */ (p.box).width * /** @type {Box} */ (p.box).height
    - /** @type {Box} */ (q.box).width * /** @type {Box} */ (q.box).height), background()];

/** @param {Hit & { node?: Node }} h */
const plain = ({ node, ...h }) => h;

/**
 * Where a point of the page is in the game: as a share of the screen, and in the units the game's code uses, from the
 * middle of the screen with up positive.
 * @param {number} x @param {number} y CSS pixels
 */
function place(x, y) {
    const { toGame } = mapping();
    const at = toGame(x, y);
    const middle = toGame(innerWidth / 2, innerHeight / 2);
    return { across: Math.round((x / innerWidth) * 100), down: Math.round((y / innerHeight) * 100), x: Math.round(at.x - middle.x), y: Math.round(at.y - middle.y) };
}

/** Everything at a point of the page, smallest first, the background last. @param {number} x @param {number} y */
function inspect(x, y) {
    if (!display) return [];
    const at = mapping().toGame(x, y);
    const hits = drawn().filter(({ node }) => {
        const local = node.worldToLocal(at.x, at.y);
        return local.x >= 0 && local.y >= 0 && local.x <= node.width && local.y <= node.height && solid(node, local.x, local.y);
    });
    return sorted(hits.map(plain));
}

/** Everything that overlaps an area of the page. @param {Box} area */
function inspectArea(area) {
    if (!display) return [];
    const hits = drawn().filter(({ box: b }) => { const box = /** @type {Box} */ (b); return box.left < area.left + area.width && box.left + box.width > area.left
        && box.top < area.top + area.height && box.top + box.height > area.top; });
    return sorted(hits.map(plain));
}

/**
 * A picture of part of the page as the game shows it now, at most 480 pixels wide, with the spot or area marked in red.
 * The game is held still in edit mode, so one frame is drawn first: a paused game's canvas is empty when read.
 * @param {Box} area what to mark @param {number} margin how much around it to show, in CSS pixels
 * @returns {string} a PNG data URL, or '' if the game cannot be pictured
 */
function snap(area, margin) {
    const canvas = /** @type {HTMLCanvasElement | null} */ (document.querySelector('canvas'));
    if (!canvas || !engine) return '';
    const page = canvas.getBoundingClientRect();
    const k = canvas.width / page.width;
    const left = Math.max(page.left, area.left - margin);
    const top = Math.max(page.top, area.top - margin);
    const right = Math.min(page.right, area.left + area.width + margin);
    const bottom = Math.min(page.bottom, area.top + area.height + margin);
    if (right <= left || bottom <= top) return '';
    const scale = Math.min(1, 480 / (right - left));
    const out = document.createElement('canvas');
    out.width = Math.round((right - left) * scale);
    out.height = Math.round((bottom - top) * scale);
    const c = /** @type {CanvasRenderingContext2D} */ (out.getContext('2d'));
    if (engine.isPaused) engine.stepFrame(0);
    c.drawImage(canvas, (left - page.left) * k, (top - page.top) * k, (right - left) * k, (bottom - top) * k, 0, 0, out.width, out.height);
    const mx = (area.left - left) * scale;
    const my = (area.top - top) * scale;
    // Red on white, so it shows on any colour.
    for (const [colour, width] of [['#ffffff', 8], ['#ff2d55', 4]]) {
        c.strokeStyle = /** @type {string} */ (colour);
        c.lineWidth = /** @type {number} */ (width);
        if (area.width < 2 && area.height < 2) {
            c.beginPath();
            c.arc(mx, my, 24, 0, Math.PI * 2);
            c.moveTo(mx - 34, my); c.lineTo(mx - 14, my); c.moveTo(mx + 14, my); c.lineTo(mx + 34, my);
            c.moveTo(mx, my - 34); c.lineTo(mx, my - 14); c.moveTo(mx, my + 14); c.lineTo(mx, my + 34);
            c.stroke();
        } else {
            c.setLineDash([10, 6]);
            c.strokeRect(mx, my, area.width * scale, area.height * scale);
        }
    }
    return out.toDataURL('image/png');
}

/** @param {CanvasImageSource} source */
function dataUrl(source) {
    const w = Number(/** @type {any} */ (source).width) || 1;
    const h = Number(/** @type {any} */ (source).height) || 1;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    /** @type {CanvasRenderingContext2D} */ (out.getContext('2d')).drawImage(source, 0, 0);
    return out.toDataURL('image/png');
}

/** The assets panel's list: each 3D model and picture, where game.json sets it, and a small picture of it. */
function assets() {
    return [
        ...modelNames.map((name) => ({ kind: 'model', value: name, label: `3D model: ${name}`, settings: pathsOf(name), thumb: dataUrl(modelThumbnail(name)) })),
        ...assetNames.map((name) => ({ kind: 'picture', value: name, label: `Picture: ${name}`, settings: pathsOf(name), thumb: dataUrl(thumbnail(name)) })),
    ];
}

/** Where a picture or model is on the page now: one box for each time it is shown. @param {string} name */
function find(name) {
    return drawn().filter((h) => (h.kind === 'picture' || h.kind === 'model') && h.value === name).map((h) => h.box);
}

if (DEBUG) {
    Object.assign(/** @type {any} */ (globalThis), {
        __kitInspect: inspect,
        __kitInspectArea: inspectArea,
        __kitPlace: place,
        __kitSnap: snap,
        __kitAssets: assets,
        __kitFind: find,
        // Holds the game still (true) or lets it run again (false).
        __kitFreeze: (/** @type {boolean} */ still) => (still ? engine?.pause() : engine?.resume()),
    });
}
