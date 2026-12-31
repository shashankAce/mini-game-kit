import { inspectEngine } from './inspect.js';
import { AudioEngine, AudioSource, DEBUG, EventDispatcher, GameEngine, GlobalEvents, Node, RendererType, ResolutionPolicy, Tween, assetCache, createPlatform } from 'mini-game-engine';
import { readConfig } from './config.js';
import { locate } from './hand.js';
import { Overlay } from './overlay.js';

/** @typedef {import('mini-game-engine').Scene} Scene */
/** @typedef {NonNullable<typeof assetCache>} AssetCache */
/** @typedef {'win' | 'lose' | 'time'} Result */
/** @typedef {{ score?: number, [name: string]: string | number | undefined }} Details Values for the end card's text. */

/** Above anything the game adds to its scene. */
const OVERLAY_Z = 1_000_000;

/** @param {string} alias */
const asset = (alias) => /** @type {AssetCache} */ (assetCache).getAsset(alias);

/**
 * What every playable shares: loading, screen fit, the first-move hand, limits, the end card, the button that opens the
 * store, sound rules and retries. A game reports what happened with `win()`, `lose()` or `useTry()`, and the rest is
 * handled here. Make one with `startPlayable()`.
 */
export class Playable {
    /** What draws over the game. A mini game has its own (parts/mini/). */
    _Overlay = Overlay;
    /** True once the result is decided. Games must ignore input from then on. */
    ended = false;
    /** Seconds of play, counted from this run's first touch. */
    playTime = 0;
    triesLeft = Infinity;

    _started = false;
    /** Whether this run has had its first touch. A retry waits for a new one. */
    _playing = false;
    /** Seconds since the last touch. */
    _idle = 0;
    /** Seconds until the end card, once the game has ended. */
    _cardIn = 0;
    _words = { title: '', text: '' };
    /** @type {import('./hand.js').Guide | null} */
    _guide = null;
    /** @type {((view: Playable['view']) => void)[]} */
    _layouts = [];
    /** @type {Overlay | null} */
    _overlay = null;

    /** @param {Record<string, any>} settings @param {StartOptions} options */
    constructor(settings, options) {
        this.config = readConfig(settings, DEBUG ? undefined : () => {});
        this._options = options;
        this._platform = createPlatform();
        /** Events: `start`, `touch` (first touch), `end` ({ result, score }), `cta`, `retry`. */
        this.events = new EventDispatcher();
        /** The screen in scene units: `width`, `height`, `centre`, and whether it is taller than wide. */
        this.view = { width: 0, height: 0, centre: { x: 0, y: 0 }, portrait: true };
        /** Whether the player has touched the screen at all. */
        this.touched = false;
        this._pageHidden = false;
        this._retries = 0;
        this._resetRun();

        // The dev server behaves like an ad, so the end card and button can be seen. Add ?ad=0 to see the web version.
        this._preview = DEBUG && !this._platform.isAdCreative && new URLSearchParams(location.search).get('ad') !== '0';
        /** Whether the store button is shown. A web or Instant Games build has no store to open, so it gets a replay button. */
        this.showsCta = this._platform.isAdCreative || this._preview;
    }

    _resetRun() {
        this.ended = false;
        this.playTime = 0;
        this.triesLeft = this.config.limits.tries || Infinity;
        this._started = false;
        this._playing = false;
        this._idle = 0;
        this._cardIn = 0;
        this._guide = null;
        this._layouts = [];
        this._overlay = null;
    }

    /** Seconds left, or Infinity without a time limit. */
    get secondsLeft() {
        const { seconds } = this.config.limits;
        return seconds ? Math.max(0, seconds - this.playTime) : Infinity;
    }

    // ---- For the game ----

    /** @param {Details} [details] */
    win(details) { this._end('win', details); }

    /** @param {Details} [details] */
    lose(details) { this._end('lose', details); }

    /** Call after a try has failed. The last one loses the game. @param {Details} [details] @returns {number} Tries left. */
    useTry(details) {
        if (this.ended) return this.triesLeft;
        this.triesLeft--;
        if (this.triesLeft <= 0) this.lose(details);
        return this.triesLeft;
    }

    /**
     * Points at the first move until the first touch, and again whenever the player stops for `hand.idleSeconds`.
     * @param {import('./hand.js').Target} at @param {import('./hand.js').Target} [to] Give this for a swipe.
     */
    showHand(at, to) { this.guide(() => ({ at, to })); }

    /**
     * The same for a whole game: gives the best move each time the hand needs one, or null while there is none.
     * `npm run check` plays the game by making these moves, so following them has to win.
     * @param {import('./hand.js').Guide} next
     */
    guide(next) { this._guide = next; }

    /** The best move in scene coordinates, for `npm run check`. */
    nextMove() {
        const move = this.ended ? null : this._guide?.();
        return move ? { from: locate(move.at), to: move.to ? locate(move.to) : null, ready: move.ready !== false } : null;
    }

    /** Stops the hand from coming back. */
    hideHand() {
        this._guide = null;
        this._overlay?.hand?.hide();
    }

    /**
     * Places things for the current screen: called now, and again whenever the screen changes size or turns.
     * @param {(view: Playable['view']) => void} place
     */
    onLayout(place) {
        this._layouts.push(place);
        place(this.view);
    }

    /** Plays a sound once. Silent before the first touch, as ad networks require. @param {string} alias @param {number} [volume] */
    sound(alias, volume = 1) {
        const clip = asset(alias);
        if (clip && this.touched) AudioEngine.playOneShot(clip, { volume });
    }

    /** Loops music from the first touch on. @param {string} alias @param {number} [volume] */
    music(alias, volume = 0.5) {
        this._music = { alias, volume };
        this._startMusic();
    }

    /** Opens the store. The shell's own buttons already do this. */
    cta() {
        const { ios, android } = this.config.store;
        this.events.dispatchEvent('cta');
        if (this._preview) {
            this._overlay?.note('The store opens here');
            return;
        }
        this._platform.triggerCTA((this._engine?.display.isIOS() ? ios || android : android || ios) || undefined);
    }

    /** Starts the game again from the beginning. */
    retry() {
        this._retries++;
        this.events.dispatchEvent('retry');
        this._tell('notifyRetry');
        this._run();
    }

    /** The game's own settings (`"game"` in game.json) for this run. A mini game's level changes some. @param {Record<string, any>} game */
    settingsFor(game) { return game; }

    // ---- Running ----

    /** Before anything loads: a mini game reads what it saved. */
    async _prepare() {}
    /** Whether the player turned the sound off. */
    _silent() { return false; }
    _showsHand() { return true; }

    async start() {
        const { _platform: platform, _options: options } = this;
        await platform.initialize();
        this._hostVisible = platform.isVisible();

        const engine = new GameEngine({
            renderType: RendererType.WEBGL,
            showStats: false,
            pixelRatio: 2,
            ...options.engine,
        });
        this._engine = engine;
        inspectEngine(engine);
        const { emitter } = engine.display;
        emitter.on(GlobalEvents.RESIZE, () => this._fit());
        emitter.on(GlobalEvents.PAUSE, () => { this._pageHidden = true; this._sync(); });
        emitter.on(GlobalEvents.RESUME, () => { this._pageHidden = false; this._sync(); });
        platform.onVisibleChange((visible) => { this._hostVisible = visible; this._sync(); });
        platform.onAudioEnabledChange(() => this._sync());
        // Capture on window: the shell must see every touch, also ones a game stops or never listens for.
        window.addEventListener('pointerdown', () => this._touch(), true);
        this._sync();
        this._fit();
        await this._prepare();

        const cache = /** @type {AssetCache} */ (assetCache);
        const all = options.assets ?? [];
        const sounds = all.filter((a) => a.type === 'audioClip');
        await Promise.all([
            cache.preloadAssets(all.filter((a) => a.type !== 'audioClip'), (p) => platform.reportProgress(p)),
            // Some web views have no sound at all. The game must still start.
            cache.preloadAssets(sounds).catch((e) => console.warn('[playable] Sounds did not load:', e)),
        ]);
        this._run();
        await engine.start();
        this._sync();
        await platform.notifyReady();
    }

    _run() {
        const engine = /** @type {GameEngine} */ (this._engine);
        this._resetRun();
        Tween.stopAll();
        const scene = this._options.createScene(this);
        if (scene.mainCamera) scene.mainCamera.backgroundColor = this.config.background;
        engine.runScene(scene);
        const node = new Node();
        scene.addChild(node, OVERLAY_Z);
        this._overlay = node.addComponent(this._options.Overlay ?? this._Overlay).setup(this);
        if (this._music) this._startMusic();
    }

    /** Fills the screen with no bars, while the safe area stays whole and centred. */
    _fit() {
        const engine = /** @type {GameEngine} */ (this._engine);
        const { width: w, height: h } = engine.display.getDisplaySize();
        if (!w || !h) return; // a preloaded ad can have no size yet; RESIZE follows
        const portrait = h >= w;
        const [safeW, safeH] = this.config.safeArea[portrait ? 'portrait' : 'landscape'];
        const scale = Math.min(w / safeW, h / safeH);
        const width = w / scale;
        const height = h / scale;
        engine.setDesignResolution(width, height, ResolutionPolicy.SHOW_ALL);
        Object.assign(this.view, { width, height, portrait, centre: { x: width / 2, y: height / 2 } });
        for (const place of this._layouts) place(this.view);
        this._overlay?.layout();
    }

    /** Runs the game only while it is on screen, with sound only when it is allowed. */
    _sync() {
        const engine = /** @type {GameEngine} */ (this._engine);
        const hidden = this._pageHidden || !this._hostVisible;
        AudioEngine.setMuted(hidden || !this.touched || this._silent() || !this._platform.isAudioEnabled());
        if (hidden) engine.pause();
        else engine.resume();
    }

    _touch() {
        if (!this._started) return;
        this._idle = 0;
        this._overlay?.hand?.hide();
        const first = !this.touched;
        this.touched = true;
        if (!this._playing && !this.ended) {
            this._playing = true;
            this._overlay?.firstTouch();
        }
        if (!first) return;
        this._sync();
        this._startMusic();
        this.events.dispatchEvent('touch');
    }

    _startMusic() {
        const node = this._overlay?.node;
        const clip = this._music && asset(this._music.alias);
        if (!this._music || !clip || !this.touched || !node || node.getComponent(AudioSource)) return;
        const source = node.addComponent(AudioSource);
        source.bus = 'music';
        source.loop = true;
        source.volume = this._music.volume;
        source.clip = clip;
        source.play();
    }

    /** Called by the overlay every frame. @param {number} dt */
    tick(dt) {
        if (!this._started) {
            this._started = true;
            document.getElementById('loading')?.remove();
            this.events.dispatchEvent('start');
        }
        if (this.ended) {
            if (this._cardIn > 0 && (this._cardIn -= dt) <= 0) this._overlay?.showCard(this._words, this._canRetry());
            return;
        }
        const { limits, hand } = this.config;
        this._idle += dt;
        if (this._playing) this.playTime += dt;
        if (this._guide && this._showsHand() && (!this._playing || (hand.idleSeconds && this._idle >= hand.idleSeconds))) {
            this._overlay?.hand?.show(this._guide, this.view.centre, dt);
        }
        if (limits.seconds && this.playTime >= limits.seconds) this._end('time');
        else if (limits.idleSeconds && this._idle >= limits.idleSeconds) this._end('time');
    }

    _canRetry() {
        return !this.showsCta || this._retries < this.config.limits.retries;
    }

    /** @param {Result} result @param {Details} [details] */
    _end(result, { score = 0, ...more } = {}) {
        if (this.ended) return;
        this.ended = true;
        this.hideHand();
        const { endCard } = this.config;
        const values = Object.entries({ score, ...more });
        const fill = (/** @type {string} */ s) => values.reduce((out, [name, value]) => out.replaceAll(`{${name}}`, String(value)), s);
        this._words = { title: fill(endCard[result].title), text: fill(endCard[result].text) };
        this._cardIn = Math.max(endCard.delay, 0.001);
        this.events.dispatchEvent('end', { result, score });
        this._tell('notifyEnd');
    }

    /** Tells the ad network; an engine from before these calls does not have them. @param {'notifyEnd' | 'notifyRetry'} what */
    _tell(what) { /** @type {any} */ (this._platform)[what]?.(); }
}

/**
 * @typedef {Object} StartOptions
 * @property {(playable: Playable) => Scene} createScene Makes the game. Called again for every retry, so keep all state in the scene.
 * @property {any[]} [assets] List for `assetCache.preloadAssets()`.
 * @property {typeof Playable} [Shell] What runs the game, when not the ad shell.
 * @property {typeof Overlay} [Overlay] The game's own class for what is drawn over it: skills/custom-screens.md.
 * @property {Record<string, any>} [engine] Extra `GameEngine` settings, such as 3D and physics.
 */

/** @param {Record<string, any>} settings The contents of `game.json`. @param {StartOptions} options */
export async function startPlayable(settings, options) {
    const playable = new (options.Shell ?? Playable)(settings, options);
    if (DEBUG) /** @type {any} */ (window).playable = playable;
    await playable.start();
    return playable;
}
