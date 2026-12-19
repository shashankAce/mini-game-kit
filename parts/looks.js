/**
 * Colour sets that work together, so choosing one name gives a whole game matching colours. A game's `game.json` picks one
 * with `"look"`, and anything in its `"theme"` still wins.
 *
 * @typedef {Object} Look
 * @property {[string, string]} sky Background, top and bottom.
 * @property {[string, string]} ground Hills, floor or table, near and far.
 * @property {string} ink Dark colour for text and outlines.
 * @property {string} button The store button: the strongest colour, used for nothing else.
 * @property {string} [buttonText]
 * @property {string} board Behind the pieces of a board game.
 * @property {string[]} colors For pieces, confetti and anything that needs several colours.
 */

/** @type {Record<string, Look>} */
export const LOOKS = {
    candy: { sky: ['#ff9fd0', '#ffd9c2'], ground: ['#ff7fb5', '#ffa6cc'], ink: '#6a1b57', button: '#7a3ff2', board: '#fff0f7', colors: ['#ff4f8b', '#ffc22e', '#3ccf91', '#4fa8ff', '#a45cf0', '#ff8a3d'] },
    fresh: { sky: ['#7fdcff', '#d9f7e8'], ground: ['#62c65a', '#94dc7c'], ink: '#14506b', button: '#ff7a1a', board: '#f2fff4', colors: ['#ff5a5f', '#ffc22e', '#3cbf6a', '#2f9df4', '#9b6bf2', '#ff8f3d'] },
    sunset: { sky: ['#ff7e5f', '#ffd08a'], ground: ['#a8456b', '#d4697a'], ink: '#5a1f4a', button: '#6a3df0', board: '#fff3e4', colors: ['#ff4f5f', '#ffb52e', '#2fb8a5', '#4d8bf5', '#b05cf0', '#ff8a5c'] },
    ocean: { sky: ['#2aa9f0', '#a8ecff'], ground: ['#f3d493', '#ffe8b8'], ink: '#0b3f70', button: '#ff5f4f', board: '#eefbff', colors: ['#ff6b5f', '#ffd03a', '#2fc9a0', '#2f86f0', '#8f6bf5', '#ff9f43'] },
    night: { sky: ['#1b1f4b', '#5a3f9e'], ground: ['#2a2a66', '#3f3a85'], ink: '#14163a', button: '#ffb020', buttonText: '#3a2200', board: '#eceaff', colors: ['#ff5f8a', '#ffd23f', '#3ee0a8', '#4fb4ff', '#b97aff', '#ff9a4f'] },
    cafe: { sky: ['#f3d9b5', '#fbeeda'], ground: ['#8a5a3a', '#b5794f'], ink: '#4a2a18', button: '#2f8f5b', board: '#fffaf2', colors: ['#c8553d', '#f2b134', '#5b9e5f', '#4f8fb8', '#8d5aa8', '#e8894a'] },
    luxury: { sky: ['#1c1a24', '#47405a'], ground: ['#2b2735', '#3a3447'], ink: '#15131c', button: '#e0b04c', buttonText: '#2a1f08', board: '#f7f1e6', colors: ['#e0b04c', '#c94f6d', '#5f8fb5', '#6aa889', '#9a7bc4', '#d98a5f'] },
    sport: { sky: ['#1f6bf0', '#6fc1ff'], ground: ['#2fa84f', '#55c86a'], ink: '#0c2a66', button: '#ff4a2f', board: '#f0f6ff', colors: ['#ff4a3d', '#ffc61f', '#22b865', '#2b7df5', '#7a5cf0', '#ff8a1f'] },
    nature: { sky: ['#bfe8c9', '#f5fbe1'], ground: ['#4f9a56', '#82bf6c'], ink: '#23472c', button: '#e8752a', board: '#fbfff2', colors: ['#e05a47', '#eebf3a', '#4fa35a', '#4a98c9', '#8b6fc0', '#e08a45'] },
    kids: { sky: ['#57c8ff', '#c9f1ff'], ground: ['#6fd35f', '#a5e887'], ink: '#213a8a', button: '#ff4f7a', board: '#ffffff', colors: ['#ff4757', '#ffd12e', '#2ed573', '#1e90ff', '#a55eea', '#ff8f3a'] },
    tech: { sky: ['#e6ecff', '#f9fbff'], ground: ['#b9c6f2', '#d5def9'], ink: '#1d2a5a', button: '#3355ff', board: '#ffffff', colors: ['#ff5470', '#ffb938', '#1fc7a0', '#3f7bff', '#8f5bff', '#ff8248'] },
    beauty: { sky: ['#fbd3dc', '#fff3ee'], ground: ['#e7a1b3', '#f3c3cd'], ink: '#6d2b45', button: '#d8386f', board: '#fffafa', colors: ['#e84a78', '#f0b45a', '#6cbfa5', '#6fa4d8', '#b07fd0', '#f08a7a'] },
};

/** @param {string} name @returns {Look} */
export function findLook(name) {
    if (!LOOKS[name]) console.warn(`[kit] game.json: there is no look called "${name}". Looks: ${Object.keys(LOOKS).join(', ')}`);
    return LOOKS[name] ?? LOOKS.fresh;
}

/** Shell settings that follow from a look. @param {Look} look @param {string} font */
export const shellSettings = (look, font) => ({
    background: look.sky[0],
    theme: {
        font,
        button: look.button,
        buttonText: look.buttonText ?? '#ffffff',
        panel: '#ffffff',
        panelTitle: look.ink,
        panelText: look.ink,
        hookText: '#ffffff',
        hookOutline: look.ink,
    },
});
