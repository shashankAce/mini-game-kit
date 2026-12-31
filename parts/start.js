import { DEBUG, assetCache } from 'mini-game-engine';
import fredoka from '@fontsource/fredoka/files/fredoka-latin-700-normal.woff2?inline';
import { startPlayable } from '../adshell/index.js';
import { inspectAssets, inspectSettings } from '../adshell/inspect.js';
import { KitGame } from './KitGame.js';
import { findLook, shellSettings } from './looks.js';
import { addPictures, files, hasPicture, picture } from './pictures/index.js';
import { PICTURES, pictureFile } from './pictures/names.js';
import { MODELS, SPRITES, modelFile, spriteFile } from './models/names.js';
import { MiniGame, over } from './mini/MiniGame.js';
import { SOUNDS, soundFile } from './sounds.js';

/** @typedef {Record<string, any>} Settings */

/** Settings every game has, next to its own. All of them go under `"game"` in `game.json`. */
const COMMON = {
    /**
     * How big the 3D models (and a 2.5D game's pictures of them) are: "real" gives each thing the size it has in life
     * (a table 0.75 m high, a burger 0.13 m, a car 4.6 m long), next to people that are real size; "own" keeps each
     * model pack's size, where chunky packs make food and furniture much bigger. A thing's `size` makes it bigger still.
     */
    sizes: 'own',
    /**
     * How much of its mesh each 3D model keeps: "low" half (far away, crowds; smaller files), "mid" the usual, "high" all
     * of it (close up; real-size people get their whole body, about 2 times the file). A model's name can choose its own
     * ("woman!high"). A game with 3D models must choose: the asset engine makes none without it.
     */
    detail: '',
    /** Colours: a name from `library/looks.png`. */
    look: 'fresh',
    /** Background: a name from `library/scenes.png`, or a picture file such as "res/background.jpg". */
    scene: 'plain',
    /** Own sound files instead of the built-in ones: { "win": "res/win.mp3" }. Names are in `parts/sounds.js`. */
    sounds: {},
    /** A music file, such as "res/music.mp3". It loops, and starts at the first touch. */
    music: '',
    /** A font file, such as "res/brand.woff2". */
    font: '',
};

/** @param {unknown} v @returns {v is Settings} */
const isGroup = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/** `over` on top of `base`. Lists are replaced as a whole. @param {Settings} base @param {Settings} over @returns {Settings} */
export function merged(base, over) {
    const out = { ...base };
    for (const [key, value] of Object.entries(over)) out[key] = isGroup(value) && isGroup(base[key]) ? merged(base[key], value) : value;
    return out;
}

/** Every text in the settings. @param {unknown} value @returns {string[]} */
function texts(value) {
    if (typeof value === 'string') return [value];
    return value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];
}

/**
 * The game's pictures from the asset engine. While developing and checking, the kit's server makes the missing ones;
 * a packed game reads the list the server left in res/pictures/index.json.
 * @param {string[]} names Every text that might be a picture name.
 * @returns {Promise<string[]>} The names that have a file.
 */
async function gamePictures(names) {
    if (!DEBUG) return /** @type {Promise<string[]>} */ (assetCache?.loadJson(`${PICTURES}/index.json`).catch(() => []) ?? Promise.resolve([]));
    const query = new URLSearchParams(location.search);
    const idea = query.get('idea') ?? query.get('try'); // pictures of an idea or a choice leave the game's own alone
    try {
        const answer = await (await fetch('/__kit/pictures', { method: 'POST', body: JSON.stringify({ page: location.pathname, names, idea }) })).json();
        for (const problem of answer.problems) console.warn(`[kit] ${problem}`);
        return answer.made;
    } catch {
        console.warn('[kit] The pictures could not be made: start the game with npm run dev or npm run check.');
        return [];
    }
}

/**
 * A 3D game's models from the asset engine, made and listed as the pictures are (tools/models.mjs).
 * @param {string[]} names Every text that might be a model name.
 * @returns {Promise<string[]>} The names that have a file.
 */
async function gameModels(names) {
    if (!DEBUG) return /** @type {Promise<string[]>} */ (assetCache?.loadJson(`${MODELS}/index.json`).catch(() => []) ?? Promise.resolve([]));
    const query = new URLSearchParams(location.search);
    const idea = query.get('idea') ?? query.get('try');
    try {
        const answer = await (await fetch('/__kit/models', { method: 'POST', body: JSON.stringify({ page: location.pathname, names, idea }) })).json();
        for (const problem of answer.problems) console.warn(`[kit] ${problem}`);
        return answer.made;
    } catch {
        console.warn('[kit] The 3D models could not be made: start the game with npm run dev or npm run check.');
        return [];
    }
}

/** How to place each sprite of a 2.5D game: pixels per metre, and the pixel where the model's foot is.
 * @type {Map<string, { ppm: number, anchor: number[] }>} */
export const placings = new Map();

/**
 * A 2.5D game's sprites from the asset engine, made and listed as the models are.
 * @param {string[]} names
 * @returns {Promise<string[]>} The names that have a file.
 */
async function gameSprites(names) {
    if (!names.length) return [];
    /** @type {Record<string, { ppm: number, anchor: number[] }>} */
    let found = {};
    if (!DEBUG) found = (await assetCache?.loadJson(`${SPRITES}/index.json`).catch(() => ({}))) ?? {};
    else {
        const query = new URLSearchParams(location.search);
        const idea = query.get('idea') ?? query.get('try');
        try {
            const answer = await (await fetch('/__kit/models', { method: 'POST', body: JSON.stringify({ page: location.pathname, names, idea, kind: 'sprites' }) })).json();
            for (const problem of answer.problems) console.warn(`[kit] ${problem}`);
            found = answer.placing ?? {};
        } catch {
            console.warn('[kit] The sprites could not be made: start the game with npm run dev or npm run check.');
        }
    }
    for (const [name, placing] of Object.entries(found)) placings.set(name, placing);
    return Object.keys(found);
}

/** In a packed game, models that use the same texture have it once (tools/shared-textures.mjs). @param {string[]} names */
function shareTextures(names) {
    const scenes = names.map((name) => /** @type {any} */ (assetCache?.getAsset(`model:${name}`))?.scene).filter((s) => s?.userData.kitTexture);
    /** @param {any} scene @param {(map: any) => void} then */
    const maps = (scene, then) => scene.traverse((/** @type {any} */ o) => {
        for (const material of [o.material ?? []].flat()) if (material.map) then(material.map);
    });
    const sources = new Map();
    for (const s of scenes) if (s.userData.kitTextureHere) maps(s, (map) => sources.set(s.userData.kitTexture, map.source));
    for (const s of scenes) if (!s.userData.kitTextureHere) maps(s, (map) => { map.source = sources.get(s.userData.kitTexture); map.needsUpdate = true; });
}

/** @param {Settings} known @param {Settings} given */
function reportMistakes(known, given) {
    for (const [key, value] of Object.entries(given)) {
        if (!(key in known)) console.warn(`[kit] game.json: "game.${key}" is not a setting of this game. Settings: ${Object.keys(known).join(', ')}`);
        else if (typeof value !== typeof known[key] || Array.isArray(value) !== Array.isArray(known[key])) {
            console.warn(`[kit] game.json: "game.${key}" should be ${Array.isArray(known[key]) ? 'a list' : `a ${typeof known[key]}`}.`);
        }
    }
}

/** On the ideas page, one game is shown with the settings of many ideas. @param {Settings} settings */
async function withIdea(settings) {
    const id = new URLSearchParams(location.search).get('idea');
    if (!id) return settings;
    const { ideas } = await (await fetch('/library/ideas.json')).json();
    const idea = ideas.find((/** @type {{ id: string }} */ i) => i.id === id);
    return idea ? merged(settings, idea.settings) : settings;
}

/** While the user chooses (npm run choose), the preview shows the game once per option: `?try=2` adds option 2. @param {Settings} settings */
async function withChoice(settings) {
    const n = new URLSearchParams(location.search).get('try');
    if (n === null) return settings;
    const choices = await (await fetch('/__kit/choices')).json();
    const option = choices?.options?.[Number(n)];
    return option ? merged(settings, option.patch) : settings;
}

/**
 * Starts a game made from the kit's parts.
 * @param {Settings} settings The contents of `game.json`.
 * @param {typeof KitGame} Game
 * @param {{ pictures?: import('./pictures/index.js').Pictures, assets?: any[], engine?: Settings,
 *   Overlay?: typeof import('../adshell/overlay.js').Overlay, Shell?: typeof import('../adshell/Playable.js').Playable }} [extra]
 *   `pictures`: the game's own drawings. `assets` and `engine`: as in `startPlayable()`.
 *   `Overlay`: the game's own menus, end card, buttons and hand; `Shell`: its own rules for them (skills/custom-screens.md).
 */
export async function startGame(settings, Game, { pictures, assets = [], engine, Overlay, Shell = settings.mini ? MiniGame : undefined } = {}) {
    const known = { ...COMMON, ...Game.settings };
    if (DEBUG) {
        settings = await withChoice(await withIdea(settings));
        reportMistakes(known, settings.game ?? {});
        for (const { game: change = {} } of settings.mini?.levels ?? []) reportMistakes(known, over({ ...known, ...settings.game }, change));
    }
    const game = { ...known, ...settings.game };
    if (DEBUG) inspectSettings(settings); // edit mode of the preview: which setting made what is clicked
    if (pictures) addPictures(pictures);

    // A mini game's levels can bring pictures and models of their own.
    const games = [game, ...(settings.mini?.levels ?? []).map((/** @type {Settings} */ l) => over(game, l.game ?? {}))];
    const every = (/** @type {(g: Settings) => string[]} */ list) => [...new Set(games.flatMap(list))];
    const ownPictures = every(texts).filter((t) => /^res\/.+\.(png|jpe?g|webp|svg|gif)$/i.test(t));
    // A game that is not a KitGame (farm-3d is the engine's own Scene) may lack any of these three.
    const [named, models, sprites] = await Promise.all([
        gamePictures([...new Set([...every((g) => [...texts(g), ...(Game.pictures?.(g, findLook(g.look)) ?? [])]), 'question'])]),
        engine?.enable3D ? gameModels(every((g) => Game.models?.(g) ?? texts(g))) : [],
        gameSprites(every((g) => Game.sprites?.(g) ?? [])),
    ]);
    const list = [
        { src: game.font || fredoka, type: 'font', fontName: 'GameFont', alias: 'game-font' },
        ...ownPictures.map((src) => ({ src, type: 'image', alias: src })),
        ...named.map((name) => ({ src: pictureFile(name), type: 'image', alias: `picture:${name}` })),
        ...sprites.map((name) => ({ src: spriteFile(name), type: 'image', alias: `sprite:${name}` })),
        ...models.map((name) => ({ src: modelFile(name), type: 'model', alias: `model:${name}` })),
        ...Object.entries(SOUNDS).map(([alias, notes]) => ({ src: game.sounds[alias] || soundFile(notes), type: 'audioClip', alias })),
        ...(game.music ? [{ src: game.music, type: 'audioClip', alias: 'music' }] : []),
        ...assets,
    ];
    const shell = { sideColumns: !Game.wide, ...shellSettings(findLook(game.look), "GameFont, 'Trebuchet MS', 'Segoe UI', Arial, sans-serif") };
    return startPlayable(merged(shell, { ...settings, game }), {
        assets: list,
        Shell,
        Overlay,
        engine,
        createScene: (playable) => {
            shareTextures(models);
            for (const src of ownPictures) {
                const image = assetCache?.getAsset(src);
                if (image) files.set(src, image);
            }
            for (const name of named) {
                const image = assetCache?.getAsset(`picture:${name}`);
                if (image) files.set(name, image);
            }
            // the assets panel of the preview: every picture the game can show
            if (DEBUG) {
                const { look, scene, font, music, sounds, ...rest } = game; // names of other things, not pictures
                inspectAssets([...new Set([...texts(rest), ...(Game.pictures?.(game, findLook(game.look)) ?? [])])].filter(hasPicture), (name) => picture(name, 96).canvas);
            }
            if (game.music) playable.music('music');
            return new Game(playable, playable.settingsFor(game));
        },
    });
}
