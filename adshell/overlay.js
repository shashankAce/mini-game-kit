import { Component, Easing, Input, Label, Node, Tween } from 'mini-game-engine';
import { TutorialHand } from './hand.js';
import { tag } from './inspect.js';
import { art, button, buttonArt, handArt, image, panelArt, tap, text } from './ui.js';

/** @typedef {import('./Playable.js').Playable} Playable */

/** Keeps the hook clear of the network's close button and a phone's notch. */
const TOP_MARGIN = { portrait: 130, landscape: 90 };
const BOTTOM_MARGIN = 84;

/**
 * Everything the shell draws over the game. One per run; a retry makes a new one. A game changes it by extending it in its
 * own folder and giving that class to `startGame()`: skills/custom-screens.md. Its methods without `_` stay as they are.
 */
export class Overlay extends Component {
    static type = 'PlayableOverlay';

    /** @type {Playable} Set by `setup()`, before the first frame. */
    playable = /** @type {any} */ (null);
    time = 0;
    /** The store button is shown in the next update. */
    ctaDue = false;
    /** @type {Node | null} */
    card = null;

    // ---- How things look: a game's own overlay replaces these ----

    /** The picture of a button, without its words. @param {number} width @param {number} height @param {string} color @returns {import('./ui.js').Art} */
    drawButton(width, height, color) { return buttonArt(width, height, color); }
    /** The picture behind the end card and the menus. @param {number} width @param {number} height @returns {import('./ui.js').Art} */
    drawPanel(width, height) { return panelArt(width, height, this.playable.config.theme.panel); }
    /** The hand that shows the first move, pointing up. Its fingertip is at 37% from the left and 7% from the top. @returns {import('./ui.js').Art} */
    drawHand() { return handArt(); }

    /**
     * A button that looks like the others. @param {Node} parent @param {string} label @param {number} width @param {number} height
     * @param {{ button: string, buttonText: string, font: string }} colors @param {() => void} action
     */
    makeButton(parent, label, width, height, colors, action) {
        return button(parent, label, width, height, colors, action, this.drawButton(width, height, colors.button));
    }

    // ---- What is on the screen ----

    /** @param {Playable} playable */
    setup(playable) {
        const node = /** @type {Node} */ (this.node);
        const { hook, theme, cta, hand } = playable.config;
        this.playable = playable;

        if (hook) {
            this.hook = text(node, hook, {
                size: 72, color: theme.hookText, outline: theme.hookOutline, font: theme.font, width: 640, height: 190, weight: 800,
            });
            // Its size depends on the screen. The engine shares one picture between labels with the same words, also when their
            // sizes differ, which stretched this text after a retry. A dynamic label has a picture of its own.
            this.hookLabel = /** @type {Label} */ (this.hook.getComponent(Label));
            this.hookLabel.dynamic = true;
        }
        if (playable.showsCta && cta.duringPlay) {
            this.cta = this.makeButton(node, cta.text, 280, 92, theme, () => playable.cta());
            this.cta.active = playable.touched;
            tag(this.cta, { kind: 'button', value: 'store button', label: 'Store button', paths: ['cta.text', 'cta.position', 'store'] });
        }
        this.hand = new TutorialHand(node, hand.size, this.drawHand());
        this.layout();
        return this;
    }

    layout() {
        const { view, config } = this.playable;
        const node = /** @type {Node} */ (this.node);
        node.setPosition(view.centre);
        const columns = config.sideColumns && !view.portrait;
        if (this.hook) {
            this.hook.width = columns ? Math.min(400, (view.width - 660) / 2 - 24) : view.portrait ? 640 : 900;
            this.hook.height = columns ? 420 : view.portrait ? 190 : 110;
            this.hook.setPosition(columns
                ? { x: this.hook.width / 2 + 16 - view.width / 2, y: 40 }
                : { x: 0, y: view.height / 2 - TOP_MARGIN[view.portrait ? 'portrait' : 'landscape'] });
            this.hookLabel?.markDirty(); // a label does not notice a new size by itself
        }
        if (this.cta) {
            const side = columns ? 1 : config.cta.position === 'bottom-left' ? -1 : config.cta.position === 'bottom-right' ? 1 : 0;
            this.cta.setPosition({ x: side * (view.width / 2 - 160), y: BOTTOM_MARGIN - view.height / 2 });
        }
        if (this.shade) {
            this.shade.width = view.width;
            this.shade.height = view.height;
        }
    }

    /** @param {number} dt */
    update(dt) {
        this.time += dt;
        this.playable.tick(dt);
        if (this.ctaDue && this.cta && !this.card) this.cta.active = true;
        this.ctaDue = false;
        const pulse = 1 + 0.035 * Math.sin(this.time * 5);
        const main = this.cardButton ?? this.cta;
        if (main) main.scaleX = main.scaleY = pulse;
    }

    firstTouch() {
        const hook = this.hook;
        if (hook) Tween.create(hook).to(0.3, { opacity: 0 }).call(() => { hook.active = false; }).start();
        // Shown one frame later: shown now, this same touch would press it, and the first tap must never open the store.
        this.ctaDue = true;
    }

    /** @param {{ title: string, text: string }} words @param {boolean} canRetry */
    showCard(words, canRetry) {
        const { playable } = this;
        const { view, config: { theme, cta, endCard } } = playable;
        const node = /** @type {Node} */ (this.node);
        this.hand?.hide();
        if (this.cta) this.cta.active = false;
        if (this.hook) this.hook.active = false;

        this.shade = image(node, art(4, 4, (c) => { c.fillStyle = theme.shade; c.fillRect(0, 0, 4, 4); }));
        this.shade.opacity = 0;
        // Listening is what makes it catch touches, so none reach the game under the card.
        for (const type of [Input.CLICK, Input.POINTER_DOWN, Input.DRAG_START]) this.shade.on(type, () => {}, this);

        const width = 560;
        /** @type {{ height: number, make: (card: Node) => Node }[]} Top to bottom. */
        const rows = [{
            height: 110,
            make: (p) => text(p, words.title, { size: 68, color: theme.panelTitle, font: theme.font, width: width - 60, height: 110, weight: 800 }),
        }];
        if (words.text) rows.push({
            height: 96,
            make: (p) => text(p, words.text, { size: 34, color: theme.panelText, font: theme.font, width: width - 90, height: 92, weight: 600 }),
        });
        const main = playable.showsCta
            ? { label: cta.text, action: () => playable.cta() }
            : { label: endCard.retryText, action: () => playable.retry() };
        rows.push({ height: 150, make: (p) => (this.cardButton = this.makeButton(p, main.label, 400, 124, theme, main.action)) });
        if (canRetry && playable.showsCta) rows.push({ height: 76, make: (p) => linkButton(p, endCard.retryText, theme, () => playable.retry()) });

        const height = rows.reduce((n, r) => n + r.height, 0) + 70;
        const card = image(node, this.drawPanel(width, height));
        this.card = card;
        let y = height / 2 - 35;
        for (const row of rows) {
            row.make(card).y = y - row.height / 2;
            y -= row.height;
        }
        card.opacity = 0;
        card.scaleX = card.scaleY = 0.7;
        this.shade.width = view.width;
        this.shade.height = view.height;
        Tween.create(this.shade).to(0.25, { opacity: 0.6 }).start();
        Tween.create(card).to(0.45, { scaleX: 1, scaleY: 1, opacity: 1 }, Easing.backOut).start();
    }

    /** Shown only while previewing, where there is no store to open. @param {string} message */
    note(message) {
        const note = text(/** @type {Node} */ (this.node), message, {
            size: 30, color: '#ffffff', outline: '#000000', font: this.playable.config.theme.font, width: 640, height: 60, y: -this.playable.view.height / 2 + 170,
        });
        Tween.create(note).delay(1.2).to(0.4, { opacity: 0 }).call(() => note.removeFromParent(true)).start();
    }
}

/** @param {Node} parent @param {string} value @param {{ panelText: string, font: string }} theme @param {() => void} action */
function linkButton(parent, value, theme, action) {
    const node = text(parent, value, { size: 34, color: theme.panelText, font: theme.font, width: 360, height: 70 });
    const { press, click } = tap(action);
    node.on(Input.POINTER_DOWN, press, node);
    node.on(Input.CLICK, click, node);
    return node;
}
