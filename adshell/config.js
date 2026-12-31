/** Every setting a playable can change, with its default. `game.json` overrides any part of this. */
export const DEFAULTS = {
    title: 'My Game',
    /** Where the button leads. Google and Meta take it from the campaign instead and ignore these. */
    store: { ios: '', android: '' },
    /** Size of the area that is always fully on screen. The picture always fills the screen around it. */
    safeArea: { portrait: [720, 1280], landscape: [1280, 720] },
    /** Google Ads only: "portrait", "landscape" or "portrait,landscape". */
    orientation: 'portrait,landscape',
    background: '#1d2b53',
    /** On a wide screen, puts the hook to the left of the game and the button to its right, so a tall game gets the full height. */
    sideColumns: false,

    /** Shown at the top until the first touch. Empty for none. */
    hook: '',
    hand: {
        /** Seconds without a touch before the hand comes back. 0 = never. */
        idleSeconds: 3,
        size: 150,
    },
    limits: {
        /** Seconds of play, counted from the first touch. 0 = no limit. */
        seconds: 0,
        /** Tries before the game is lost. 0 = no limit. */
        tries: 0,
        /** Ends the game after this long without any touch, from the moment it is shown. 0 = never. */
        idleSeconds: 0,
        /** How many times the end card offers another go. Web builds always offer it. */
        retries: 0,
    },
    cta: {
        text: 'Play now',
        /** A small button while playing. It appears after the first touch. */
        duringPlay: true,
        /** "bottom", "bottom-left" or "bottom-right". Top corners belong to the ad network's close button. */
        position: 'bottom',
    },
    /** `{score}` in any text becomes the score passed to win() or lose(). Other names passed to them work the same way. */
    endCard: {
        /** Seconds between the result and the card, so the last move is seen. */
        delay: 0.7,
        retryText: 'Try again',
        win: { title: 'You win!', text: '' },
        lose: { title: 'So close!', text: '' },
        time: { title: "Time's up!", text: '' },
    },
    theme: {
        font: "'Trebuchet MS', 'Segoe UI', Arial, sans-serif",
        button: '#2fbf5b',
        buttonText: '#ffffff',
        panel: '#ffffff',
        panelTitle: '#1d2b53',
        panelText: '#4a5578',
        hookText: '#ffffff',
        hookOutline: '#1d2b53',
        /** Behind the end card and a mini game's menus, which are half see-through over the game. */
        shade: '#0a0d1a',
        /** A mini game's smaller buttons (Levels, Menu). Without `smallButtonText` their words have the colour of `panelText`. */
        smallButton: '#e4e8f2',
        smallButtonText: '',
        /** A mini game's levels that are not open yet, and the stars. */
        lockedButton: '#c3c9d8',
        lockedText: '#8b93a8',
        star: '#ffb92e',
    },
    /** The game's own settings. The shell does not read them. */
    game: {},
    /**
     * Settings for one ad network only, on top of the rest when its files are made: `{ "meta": { "game": { ... } } }`.
     * For a network with a smaller limit, such as Meta's 2 MB. Models it no longer uses are left out of that network's
     * files; it can use only models the game already uses (tools/build.mjs).
     */
    networks: {},
};

/** @typedef {typeof DEFAULTS} PlayableConfig */

/**
 * Defaults with the game's settings on top. Reports names the shell does not know, so a typo is not silently ignored.
 * @param {Record<string, any>} custom @param {(message: string) => void} [warn]
 * @returns {PlayableConfig}
 */
export function readConfig(custom, warn = (m) => console.warn(`[playable] ${m}`)) {
    return merge(DEFAULTS, custom, '', warn);
}

/** @param {any} base @param {any} over @param {string} path @param {(message: string) => void} warn @returns {any} */
function merge(base, over, path, warn) {
    const out = { ...base };
    for (const key of Object.keys(over)) {
        const name = path + key;
        const was = base[key];
        const now = over[key];
        if (name === 'game' || name === 'networks') { out[name] = now; continue; }
        if (!(key in base)) { warn(`game.json: "${name}" is not a setting.`); continue; }
        if (typeof was !== typeof now || Array.isArray(was) !== Array.isArray(now)) {
            warn(`game.json: "${name}" should be ${Array.isArray(was) ? 'a list' : `a ${typeof was}`}.`);
            continue;
        }
        out[key] = was && typeof was === 'object' && !Array.isArray(was) ? merge(was, now, `${name}.`, warn) : now;
    }
    return out;
}
