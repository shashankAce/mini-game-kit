// The pages `npm run art` takes pictures of: ?show=pictures, scenes, looks or own (with &game=projects/name).
import { AssetCache } from 'mini-game-engine';
import { LOOKS } from '../../parts/looks.js';
import { addPictures, files, picture } from '../../parts/pictures/index.js';
import { pictureFile } from '../../parts/pictures/names.js';
import { SCENES, paintScene } from '../../parts/scenes.js';

const params = new URLSearchParams(location.search);

const cache = new AssetCache();

/** Gets pictures from the asset engine, as a game does when it starts. They go to build-art/. @param {string[]} names */
async function fromEngine(names) {
    const answer = await (await fetch('/__kit/pictures', { method: 'POST', body: JSON.stringify({ page: '/build-art/sheet.html', names }) })).json();
    for (const problem of answer.problems) console.warn(`[kit] ${problem}`);
    await Promise.all(answer.made.map(async (/** @type {string} */ name) => {
        files.set(name, /** @type {HTMLImageElement} */ (await cache.loadImage(`/build-art/${pictureFile(name)}`))); // the engine opens locked ones too
    }));
}

/** @param {string} title @param {[string, HTMLCanvasElement][]} items @param {string} [kind] */
function group(title, items, kind = '') {
    const h2 = document.createElement('h2');
    h2.textContent = title;
    const grid = document.createElement('div');
    grid.className = `grid ${kind}`;
    for (const [name, canvas] of items) {
        const figure = document.createElement('figure');
        const caption = document.createElement('figcaption');
        caption.textContent = name;
        figure.append(canvas, caption);
        grid.append(figure);
    }
    document.body.append(h2, grid);
}

const show = params.get('show') ?? 'pictures';
if (show === 'pictures') {
    /** @type {Record<string, { group: string }>} */
    const catalogue = await (await fetch('/__kit/pictures')).json();
    /** @type {Record<string, string[]>} */
    const groups = {};
    for (const [name, { group: g }] of Object.entries(catalogue)) (groups[g] ??= []).push(name);
    const moods = ['calm', 'happy', 'sad', 'wow'].flatMap((m) => ['woman', 'bear', 'robot'].map((n) => `${n}::${m}`));
    const colours = ['apple:#43b94f', 'gem:#ff4fa0', 'sneaker:#222831'];
    await fromEngine([...Object.keys(catalogue), ...moods, ...colours]);
    for (const [name, pictures] of Object.entries(groups)) group(name, pictures.map((n) => [n, picture(n, 96).canvas]));
    group('moods', moods.map((n) => [n, picture(n, 96).canvas]));
    group('own colour, and the white edge', [...colours.map((n) => /** @type {[string, HTMLCanvasElement]} */ ([n, picture(n, 96).canvas])), ['sticker: true', picture('cat', 96, { sticker: true }).canvas]]);
} else if (show === 'scenes') {
    group('scenes, in the look "fresh"', Object.keys(SCENES).map((n) => [n, paintScene(n, LOOKS.fresh, 720, 1280, new Map())]), 'wide');
} else if (show === 'looks') {
    await fromEngine(Object.values(LOOKS).flatMap((look) => look.colors.map((c) => `star:${c}`)));
    group('looks', Object.entries(LOOKS).map(([n, look]) => {
        const canvas = paintScene('hills', look, 720, 720, new Map());
        const c = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
        look.colors.forEach((color, i) => c.drawImage(picture(`star:${color}`, 100).canvas, 30 + i * 112, 190, 100, 100));
        c.fillStyle = look.board;
        c.fillRect(60, 330, 600, 110);
        c.fillStyle = look.ink;
        c.font = '700 52px Arial';
        c.fillText('Text on a board', 120, 402);
        c.fillStyle = look.button;
        c.fillRect(190, 480, 340, 100);
        c.fillStyle = look.buttonText ?? '#ffffff';
        c.fillText('Play now', 250, 548);
        return [n, canvas];
    }), 'wide');
} else if (show === 'own') {
    const { default: pictures } = await import(/* @vite-ignore */ `/${params.get('game')}/src/pictures.js`);
    addPictures(pictures);
    for (const [size, title] of /** @type {[number, string][]} */ ([[96, 'own pictures'], [44, 'as small as they get on a phone']])) {
        group(title, Object.keys(pictures).map((n) => {
            const canvas = picture(n, size).canvas;
            canvas.style.width = `${size}px`;
            return [n, canvas];
        }));
    }
}
document.title = 'ready';
