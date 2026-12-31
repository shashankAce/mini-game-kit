import { Label, Node } from 'mini-game-engine';
import { tag } from '../adshell/inspect.js';
import { art, image, roundedPath, text } from '../adshell/ui.js';
import { picture } from './pictures/index.js';

/** @typedef {import('./KitGame.js').KitGame} KitGame */

const WIDTH = 190;
const HEIGHT = 74;
const ICON_X = 38 - WIDTH / 2;
/** What edit mode calls each counter, and the settings behind it. */
const COUNTERS = /** @type {Record<string, { label: string, paths: string[] }>} */ ({
    time: { label: 'Counter: time left', paths: ['limits.seconds'] },
    tries: { label: 'Counter: tries left (hearts)', paths: ['limits.tries'] },
    goal: { label: 'Counter: how many so far', paths: ['game.goal'] },
});

/** The small counters while playing. Time and hearts appear by themselves when `game.json` sets those limits. */
export class Hud {
    /** @param {KitGame} game */
    constructor(game) {
        this.game = game;
        this.node = new Node();
        this.node.active = false;
        /** @type {Map<string, { node: Node, label: Label, icon: Node | null, picture: string }>} */
        this.pills = new Map();
        this.back = this.drawBack(WIDTH, HEIGHT);
    }

    /** The picture behind a counter. @param {number} width @param {number} height @returns {import('../adshell/ui.js').Art} */
    drawBack(width, height) {
        return art(width, height, (c) => {
            roundedPath(c, 1, 1, width - 2, height - 2, height / 2);
            c.fillStyle = 'rgba(255,255,255,0.94)';
            c.fill();
        });
    }

    /** Shows or updates a counter: `hud.set('goal', 'apple', '3/10')`. @param {string} id @param {string} icon Picture name. @param {string} value */
    set(id, icon, value) {
        let pill = this.pills.get(id);
        if (!pill) {
            const node = image(this.node, this.back);
            const words = text(node, value, { size: 38, color: this.game.look.ink, font: this.game.font, width: WIDTH - 88, height: HEIGHT, x: 30, y: -1 });
            const label = /** @type {Label} */ (words.getComponent(Label));
            label.dynamic = true;
            const known = COUNTERS[id] ?? { label: `Counter: ${id}`, paths: [] };
            tag(node, { kind: 'counter', value: id, ...known });
            pill = { node, label, icon: null, picture: '' };
            this.pills.set(id, pill);
            this.place(this.game.playable.view);
        }
        if (pill.label.text !== value) pill.label.text = value;
        if (pill.picture !== icon) {
            pill.icon?.removeFromParent(true);
            pill.picture = icon;
            pill.icon = image(pill.node, picture(icon, 58), ICON_X, 0);
            tag(pill.icon, { kind: 'picture', value: icon });
        }
    }

    /** Where something that has been collected should fly to, in stage coordinates. @param {string} id */
    target(id) {
        const pill = this.pills.get(id);
        const { centre } = this.game.playable.view;
        return pill ? { x: this.node.x + pill.node.x + ICON_X - centre.x, y: this.node.y + pill.node.y - centre.y } : { x: 0, y: 0 };
    }

    /** A row at the top, or a column on the left when the game stands in the middle of a wide screen.
     * @param {KitGame['playable']['view']} view */
    place({ width, height, centre, portrait }) {
        const column = !portrait && !this.game.wide;
        const pills = [...this.pills.values()];
        pills.forEach(({ node }, i) => node.setPosition(column
            ? { x: 0, y: -i * (HEIGHT + 16) }
            : { x: (i - (pills.length - 1) / 2) * (WIDTH + 16), y: 0 }));
        this.node.setPosition(column
            ? { x: centre.x - width / 2 + Math.min(220, (width - 660) / 4), y: centre.y + 190 }
            : { x: centre.x, y: centre.y + height / 2 - (portrait ? 112 : 62) });
    }

    update() {
        const { playable } = this.game;
        this.node.active = playable.playTime > 0; // the hook has this place until the first touch
        if (playable.secondsLeft !== Infinity) this.set('time', 'clock', String(Math.ceil(playable.secondsLeft)));
        if (playable.triesLeft !== Infinity) this.set('tries', 'heart', String(Math.max(0, playable.triesLeft)));
    }
}
