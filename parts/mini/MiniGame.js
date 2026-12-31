import { DEBUG, GlobalEvents, Tween } from 'mini-game-engine';
import { Playable } from '../../adshell/Playable.js';
import { readConfig } from '../../adshell/config.js';
import { MiniOverlay } from './MiniOverlay.js';

/** @typedef {import('../../adshell/Playable.js').Details} Details */
/** @typedef {{ hook?: string, limits?: Record<string, number>, game?: Record<string, any> }} Level What a level changes in game.json. */
/** @typedef {{ stars: number[], best: number, sound: boolean }} Progress `stars`: 1 to 3 for each finished level. */
/** @typedef {{ result: 'win' | 'lose' | 'time', title: string, text: string, stars: number, score: number, newBest: boolean }} Ending */

/** `"mini"` in game.json. Having it at all makes the game a mini game: one people come back to, and not an ad. */
export const MINI = {
    /** Levels in order. Each one is what it changes in game.json: `{ "hook": "", "limits": { ... }, "game": { ... } }`.
     * A number for a setting that is a list takes that many from the start of the list. */
    levels: /** @type {Level[]} */ ([]),
    /** How many levels there are. 0 is as many as the list has. More than the list has: made from its last one with `grow`. */
    count: 0,
    /**
     * What each made level, and each round of endless play, multiplies, and where that stops:
     * `{ "speed": [1.05, 800], "limits.seconds": [0.97, 20] }`.
     */
    grow: /** @type {Record<string, number[]>} */ ({}),
    /** Endless play: round after round, each a little harder, until the player loses. Its best score is kept. "only": the game has
     * no levels at all, Play starts endless play, as in a runner. */
    endless: /** @type {boolean | 'only'} */ (false),
    /** Where the pause and sound buttons are: "right" or "left", for a game with something in the top right corner. */
    corner: 'right',
    /** Shows which level it is, under the pause button, while playing. Not in a game with one level. false = never. */
    showLevel: true,
    /** Every word the menus show, to change or translate. */
    words: {
        play: 'Play', next: 'Next level', levels: 'Levels', endless: 'Endless', resume: 'Go on', again: 'Play again', menu: 'Menu',
        paused: 'Paused', level: 'Level {n}', round: 'Round {n}', best: 'Best: {n}', newBest: 'New best!', score: 'Score: {n}', all: 'All levels done!',
    },
};

/** @param {unknown} v @returns {v is Record<string, any>} */
const isGroup = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
/** @param {Record<string, any>} base @param {Record<string, any>} changes @returns {Record<string, any>} */
export function over(base, changes) {
    const out = { ...base };
    for (const [key, value] of Object.entries(changes)) {
        const was = base[key];
        out[key] = isGroup(value) && isGroup(was) ? over(was, value) : Array.isArray(was) && typeof value === 'number' ? was.slice(0, value) : value;
    }
    return out;
}

/**
 * The shell of a mini game: a start menu, levels with stars or endless play, saved progress, pause, and a sound button. The
 * same games run in it as in the ad shell it is made from: they report `win()` and `lose()`, and never know the difference.
 */
export class MiniGame extends Playable {
    _Overlay = MiniOverlay;
    /** "menu" before a level is chosen, "play", or "pause". */
    mode = 'menu';
    /** The level being played, from 0; in endless play the round. */
    at = 0;
    endless = false;
    /** Points of the endless rounds before this one. */
    points = 0;
    /** @type {Progress} */
    progress = { stars: [], best: 0, sound: true };
    /** @type {Ending | null} */
    ending = null;

    /** @param {Record<string, any>} settings @param {import('../../adshell/Playable.js').StartOptions} options */
    constructor(settings, options) {
        const { mini, ...rest } = settings;
        super(rest, options);
        this._settings = rest;
        this.mini = { ...MINI, ...mini, words: { ...MINI.words, ...mini.words } };
        if (DEBUG) for (const key of Object.keys(mini)) if (!(key in MINI)) console.warn(`[kit] game.json: "mini.${key}" is not a setting. Settings: ${Object.keys(MINI).join(', ')}`);
        this.showsCta = this._preview = false;
        this.endless = this.onlyEndless;
        this._resetRun();
    }

    /** A game without levels. */
    get onlyEndless() { return this.mini.endless === 'only'; }
    /** How many levels there are. */
    get levels() { return Math.max(1, this.mini.count || this.mini.levels.length); }
    /** The first level that is not finished yet; the last one when all are. */
    get nextLevel() {
        const open = Array.from({ length: this.levels }).findIndex((_, i) => !this.progress.stars[i]);
        return open < 0 ? this.levels - 1 : open;
    }

    /** @param {number} i */
    isOpen(i) { return i <= this.nextLevel || Boolean(this.progress.stars[i]); }
    /** Whether a menu is over the game, so it must not take keys or touches. */
    get waits() { return this.mode !== 'play'; }

    // ---- What the menus do ----

    /** @param {number} level */
    playLevel(level) { this._play(level, false); }
    playEndless() {
        this.points = 0;
        this._carried = 0;
        this._play(0, true);
    }

    /** The same level or endless play from its start. */
    again() {
        if (this.endless) this.playEndless();
        else this._play(this.at, false);
    }

    /** @param {number} at @param {boolean} endless */
    _play(at, endless) {
        // The menu already shows the level it offers, ready to start.
        const ready = this.mode === 'menu' && this.at === at && this.endless === endless && !this.ended && this.playTime === 0;
        this.at = at;
        this.endless = endless;
        this.mode = 'play';
        if (ready) this._menus?.close();
        else this._again();
    }

    menu() {
        this.at = this.nextLevel;
        this.endless = this.onlyEndless;
        this.mode = 'menu';
        this._again();
    }

    pause() {
        if (this.mode !== 'play' || this.ended) return;
        this.mode = 'pause';
        Tween.pauseAll();
        this._menus?.showPause();
    }

    resume() {
        if (this.mode !== 'pause') return;
        this._menus?.close();
        this.mode = 'play';
        Tween.resumeAll();
    }

    toggleSound() {
        this.progress.sound = !this.progress.sound;
        this._save();
        this._sync();
        this._menus?.showSound();
    }

    // ---- Running ----

    get _menus() { return /** @type {MiniOverlay | null} */ (this._overlay); }

    _again() {
        Tween.resumeAll();
        this.retry();
    }

    async _prepare() {
        const saved = await this._platform.loadData();
        this._saved = isGroup(saved) ? saved : {};
        const mine = this._saved[this._settings.title];
        if (isGroup(mine)) {
            this.progress = {
                stars: Array.isArray(mine.stars) ? mine.stars.map((n) => Math.min(3, Math.max(0, Number(n) || 0))) : [],
                best: Number(mine.best) || 0,
                sound: mine.sound !== false,
            };
        }
        this.at = this.nextLevel;
        // Straight into a level while making the game: ?level=3
        const level = DEBUG ? Number(new URLSearchParams(location.search).get('level')) : 0;
        if (level) Object.assign(this, { at: Math.min(level, this.levels) - 1, mode: 'play' });
        window.addEventListener('keydown', (e) => this._key(e));
        // Coming back to a game that ran on without you is no fun: it waits in its pause menu.
        this._engine?.display.emitter.on(GlobalEvents.PAUSE, () => { if (this.playTime > 0) this.pause(); });
    }

    /** Games of one website share one place to save in, so each game keeps its own part. */
    _save() {
        this._saved = { ...this._saved, [this._settings.title]: this.progress };
        this._platform.saveData(this._saved).catch(() => {});
    }

    /** @param {KeyboardEvent} e */
    _key(e) {
        if (e.repeat) return;
        if (e.code === 'Escape' || e.code === 'KeyP') {
            if (this.mode === 'play') this.pause();
            else if (this.mode === 'pause') this.resume();
        } else if ((e.code === 'Enter' || e.code === 'Space') && this._menus?.main) {
            e.preventDefault();
            this.touched = true;
            this._sync();
            this._menus.main();
        }
    }

    _resetRun() {
        if (this.mini) this.config = readConfig(this._levelSettings(), DEBUG ? undefined : () => {});
        super._resetRun();
        if (this.endless && this._carried) this.triesLeft = this._carried;
        this.ending = null;
    }

    /** game.json with this level's changes. */
    _levelSettings() {
        const { levels, grow } = this.mini, { limits, hook, game } = levels[Math.min(this.at, levels.length - 1)] ?? {};
        const settings = over(this._settings, { ...(limits && { limits }), ...(game && { game }) });
        settings.hook = hook ?? (this.at === 0 && (!this.endless || this.onlyEndless) ? settings.hook : this.words(this.endless ? 'round' : 'level', this.at + 1));
        const times = this.at - Math.max(0, levels.length - 1);
        if (times > 0) for (const [path, [factor, end]] of Object.entries(grow)) {
            const [group, key] = path.startsWith('limits.') ? ['limits', path.slice(7)] : ['game', path];
            const was = settings[group]?.[key];
            if (typeof was !== 'number' || !was) continue;
            const grown = was * factor ** times, now = end === undefined ? grown : factor > 1 ? Math.max(was, Math.min(grown, end)) : Math.min(was, Math.max(grown, end));
            settings[group] = { ...settings[group], [key]: Number.isInteger(was) ? Math.round(now) : now };
        }
        return settings;
    }

    settingsFor(/** @type {Record<string, any>} */ game) { return over(game, this.config.game); }

    /** @param {keyof typeof MINI.words} name @param {string | number} [n] */
    words(name, n = '') { return this.mini.words[name].replaceAll('{n}', String(n)); }

    _run() {
        super._run();
        // A pause holds the game still; what the menus draw goes on.
        const scene = /** @type {any} */ (this._overlay?.node?.scene), update = scene.update;
        scene.update = (/** @type {number} */ dt) => { if (this.mode !== 'pause') update.call(scene, dt); };
    }

    _touch() {
        if (!this.waits && !this._menus?.busy) return super._touch();
        const first = !this.touched; // a menu's touch may start the music, and never the game
        this.touched = true;
        if (first) {
            this._sync();
            this._startMusic();
        }
    }

    _silent() { return !this.progress.sound; }
    /** The first level teaches with the hand. After that the player knows. */
    _showsHand() { return !this.waits && (this.onlyEndless ? !this.progress.best : !this.endless && this.at === 0 && !this.progress.stars[0]); }

    /** @param {number} dt */
    tick(dt) {
        if (this.waits && this._started && !this.ended) return;
        super.tick(dt);
    }

    /** @param {'win' | 'lose' | 'time'} result @param {Details} [details] */
    _end(result, details = {}) {
        if (this.ended) return;
        const { triesLeft } = this;
        super._end(result, details);
        const { progress } = this, score = this.points + (details.score ?? 0);
        let stars = 0, newBest = false;
        if (this.endless) {
            this._carried = Number.isFinite(triesLeft) ? triesLeft : 0;
            newBest = score > progress.best;
            if (result === 'win') this.points = score;
            if (newBest) {
                progress.best = score;
                this._platform.sendScore(score).catch(() => {});
            }
        } else if (result === 'win') {
            stars = Math.min(3, Math.max(1, Math.round(this.starsFor(details))));
            progress.stars[this.at] = Math.max(stars, progress.stars[this.at] ?? 0);
            for (let i = 0; i < this.at; i++) progress.stars[i] ??= 0;
        }
        this._save();
        this.ending = { result, ...this._words, stars, score, newBest };
    }

    /**
     * Stars for a level that was just won, 1 to 3. By default from the part that went well: the things found of `total`, else
     * the tries and time that are left. A game's own shell can count them another way (skills/custom-screens.md).
     * @param {Details} details What the game gave to `win()`. @returns {number}
     */
    starsFor(details) {
        const { triesLeft, secondsLeft, config: { limits } } = this, total = Number(details.total) || 0;
        const well = total ? (details.score ?? 0) / total : Math.min(limits.tries ? triesLeft / limits.tries : 1, limits.seconds ? secondsLeft / limits.seconds * 2.2 : 1);
        return well >= 0.9 ? 3 : well >= 0.6 ? 2 : 1;
    }

    /** The next round of endless play, after a win. */
    nextRound() {
        this.at++;
        this._again();
    }
}
