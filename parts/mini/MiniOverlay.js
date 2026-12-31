import { Easing, Input, Label, Node, Tween } from 'mini-game-engine';
import { tag } from '../../adshell/inspect.js';
import { Overlay } from '../../adshell/overlay.js';
import { art, image, tap, text } from '../../adshell/ui.js';

/** @typedef {import('./MiniGame.js').MiniGame} MiniGame */
/** @typedef {{ height: number, make: (parent: Node) => Node }} Row */

const WIDTH = 560;
const ICON = 84;
const PER_PAGE = 12;

/** @param {CanvasRenderingContext2D} c @param {number} x @param {number} y @param {number} r */
function starPath(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = i / 5 * Math.PI, l = i % 2 ? r * 0.5 : r;
        c.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l);
    }
    c.closePath();
}

/** Stars in a row, the first `lit` of them in `color`. @param {number} size @param {number} lit @param {string} color */
const starsArt = (size, lit, color) => art(size * 3.3, size * 1.1, (c) => {
    c.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
        starPath(c, size * (0.55 + i * 1.1), size * 0.58, size * 0.46);
        c.fillStyle = c.strokeStyle = i < lit ? color : 'rgba(90,100,130,0.28)';
        c.lineWidth = size * 0.1;
        c.stroke();
        c.fill();
    }
});

/** The round buttons in the corner. @param {'pause' | 'sound' | 'mute' | 'left' | 'right'} name @param {string} ink */
const iconArt = (name, ink) => art(ICON, ICON, (c) => {
    c.beginPath();
    c.arc(42, 42, 39, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,0.94)';
    c.fill();
    c.fillStyle = c.strokeStyle = ink;
    c.lineWidth = 6;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    if (name === 'pause') {
        c.rect(28, 25, 10, 34);
        c.rect(46, 25, 10, 34);
        c.fill();
    } else if (name === 'left' || name === 'right') {
        const s = name === 'left' ? -1 : 1;
        c.moveTo(42 - s * 7, 25);
        c.lineTo(42 + s * 10, 42);
        c.lineTo(42 - s * 7, 59);
        c.stroke();
    } else {
        c.moveTo(18, 34);
        c.lineTo(28, 34);
        c.lineTo(41, 23);
        c.lineTo(41, 61);
        c.lineTo(28, 50);
        c.lineTo(18, 50);
        c.closePath();
        c.fill();
        c.beginPath();
        if (name === 'mute') {
            c.moveTo(51, 34);
            c.lineTo(66, 50);
            c.moveTo(66, 34);
            c.lineTo(51, 50);
        } else {
            c.arc(43, 42, 11, -0.8, 0.8);
            c.moveTo(43 + 22 * Math.cos(0.8), 42 - 22 * Math.sin(0.8));
            c.arc(43, 42, 22, -0.8, 0.8);
        }
        c.stroke();
    }
});

/**
 * What a mini game draws over the game: the hook and the hand of the ad shell, and its own menus in place of the store button.
 * A game changes a menu by extending this class in its own folder: skills/custom-screens.md.
 */
export class MiniOverlay extends Overlay {
    static type = 'MiniOverlay';

    /** What Enter and Space do: the main button of the menu that is open. @type {(() => void) | null} */
    main = null;
    /** The open menu, made again when the screen turns. @type {(() => void) | null} */
    open = null;
    page = 0;

    get mini() { return /** @type {MiniGame} */ (/** @type {unknown} */ (this.playable)); }
    /** Whether a touch is for a menu, and so not the first touch of the game. */
    get busy() { return Boolean(this.open); }
    /** While a menu is only made again for a turned screen. */
    turned = false;

    /** The round buttons in the corner and beside the levels. @param {'pause' | 'sound' | 'mute' | 'left' | 'right'} name */
    drawIcon(name) { return iconArt(name, this.playable.config.theme.panelText); }
    /** Three stars in a row, the first `lit` of them won. @param {number} size @param {number} lit */
    drawStars(size, lit) { return starsArt(size, lit, this.playable.config.theme.star); }

    /** @param {import('../../adshell/Playable.js').Playable} playable */
    setup(playable) {
        super.setup(playable);
        const { theme } = playable.config, { mini } = this;
        if (this.hookLabel) this.hookLabel.dynamic = true;
        this.pauseButton = this.icon('pause', () => this.mini.pause());
        tag(this.pauseButton, { kind: 'button', value: 'pause button', label: 'Pause button', paths: ['mini'] });
        if (mini.mini.showLevel && !mini.onlyEndless && (mini.levels > 1 || mini.endless)) {
            this.level = this.own(text(/** @type {Node} */ (this.node), mini.words(mini.endless ? 'round' : 'level', mini.at + 1), {
                size: 30, color: theme.hookText, outline: theme.hookOutline, font: theme.font, width: 116, height: 40, weight: 800,
            }));
            this.level.active = false; // the hook is there until the first touch
            tag(this.level, { kind: 'text', value: 'level number', label: 'Level number', paths: ['mini.showLevel', 'mini.words.level'] });
        }
        this.layout();
        if (this.mini.mode === 'menu') this.showMenu();
        return this;
    }

    get corner() {
        const { width, height, portrait } = this.playable.view;
        return { x: (width / 2 - 62) * (this.mini.mini.corner === 'left' ? -1 : 1), y: height / 2 - (portrait ? 50 : 62) };
    }

    firstTouch() {
        super.firstTouch();
        if (this.level) this.level.active = true;
    }

    layout() {
        super.layout();
        this.pauseButton?.setPosition(this.corner);
        this.level?.setPosition({ x: this.corner.x, y: this.corner.y - (this.playable.view.portrait ? 124 : 64) });
        const { open } = this;
        if (!open) return;
        this.turned = true;
        open();
        this.turned = false;
    }

    /** @param {'pause' | 'sound' | 'mute' | 'left' | 'right'} name @param {() => void} action @param {Node} [parent] */
    icon(name, action, parent = /** @type {Node} */ (this.node)) {
        const node = image(parent, this.drawIcon(name));
        const { press, click } = tap(action);
        node.on(Input.POINTER_DOWN, press, node);
        node.on(Input.CLICK, click, node);
        return node;
    }

    // ---- Menus ----

    showMenu() { this.panel(() => this.showMenu(), this.menuRows()); }

    /** The start menu, top to bottom. @returns {Row[]} */
    menuRows() {
        const { mini } = this, { theme, title } = mini.config, { stars } = mini.progress;
        const only = mini.onlyEndless, many = !only && mini.levels > 1, played = stars.some(Boolean);
        /** @type {Row[]} */
        const rows = [this.words(title, 64, 130, theme.panelTitle)];
        if (mini.progress.best) rows.push(this.words(mini.words('best', mini.progress.best), 32, 50));
        return [
            ...rows,
            this.button(many && played ? mini.words('level', mini.nextLevel + 1) : mini.words('play'), () => (only ? mini.playEndless() : mini.playLevel(mini.nextLevel)), true),
            ...(many ? [this.button(mini.words('levels'), () => { this.page = Math.floor(mini.nextLevel / PER_PAGE); this.showLevels(); })] : []),
            ...(mini.mini.endless && !only ? [this.button(mini.words('endless'), () => mini.playEndless())] : []),
        ];
    }

    showLevels() {
        const { mini } = this, { theme } = mini.config;
        const pages = Math.ceil(mini.levels / PER_PAGE), columns = mini.view.portrait ? 3 : 6;
        const first = this.page * PER_PAGE, shown = Math.min(PER_PAGE, mini.levels - first), size = 128, gap = 20;
        const lines = Math.ceil(shown / columns), wide = Math.max(WIDTH, columns * (size + gap) + 60);
        const grid = { height: lines * (size + gap) + 10, make: (/** @type {Node} */ parent) => {
            const node = new Node();
            parent.addChild(node);
            for (let i = 0; i < shown; i++) {
                const level = first + i, open = mini.isOpen(level);
                const inLine = Math.min(columns, shown);
                const x = (i % columns - (inLine - 1) / 2) * (size + gap), y = ((lines - 1) / 2 - Math.floor(i / columns)) * (size + gap);
                const colors = open ? theme : { ...theme, button: theme.lockedButton, buttonText: theme.lockedText };
                const cell = this.makeButton(node, '', size, size, colors, () => { if (open) mini.playLevel(level); });
                cell.setPosition({ x, y });
                this.own(text(cell, String(level + 1), { size: 50, color: colors.buttonText, font: theme.font, width: size, height: 60, y: open ? 18 : 4, weight: 800 }));
                if (open) image(cell, this.drawStars(30, mini.progress.stars[level] ?? 0), 0, -34);
            }
            return node;
        } };
        this.panel(() => this.showLevels(), [
            this.words(mini.words('levels'), 52, 90, theme.panelTitle), grid,
            this.button(mini.words('menu'), () => this.showMenu(), false, pages < 2 ? [] : [
                { icon: 'left', x: -230, on: this.page > 0, action: () => { this.page--; this.showLevels(); } },
                { icon: 'right', x: 230, on: this.page < pages - 1, action: () => { this.page++; this.showLevels(); } },
            ]),
        ], wide);
        this.main = null;
    }

    showPause() { this.panel(() => this.showPause(), this.pauseRows()); }

    /** The pause menu, top to bottom. @returns {Row[]} */
    pauseRows() {
        const { mini } = this;
        return [
            this.words(mini.words('paused'), 60, 110, mini.config.theme.panelTitle),
            this.button(mini.words('resume'), () => mini.resume(), true),
            this.button(mini.words('again'), () => mini.again()),
            this.button(mini.words('menu'), () => mini.menu()),
        ];
    }

    /** The end of a level, in place of the ad's end card. */
    showCard() {
        const { mini } = this, { ending } = mini;
        if (!ending) return;
        if (mini.endless && ending.result === 'win') return mini.nextRound();
        this.panel(() => this.showCard(), this.cardRows(ending));
    }

    /** The card at the end of a level, top to bottom. @param {import('./MiniGame.js').Ending} ending @returns {Row[]} */
    cardRows(ending) {
        const { mini } = this, { theme } = mini.config, won = ending.result === 'win';
        const last = mini.at >= mini.levels - 1;
        /** @type {Row[]} */
        const rows = [this.words(won && last && mini.levels > 1 ? mini.words('all') : ending.title, 60, 100, theme.panelTitle)];
        if (won && !mini.endless) rows.push({ height: 120, make: (p) => this.starRow(p, ending.stars) });
        if (mini.endless) {
            rows.push(this.words(mini.words('score', ending.score), 46, 70, theme.panelTitle));
            rows.push(this.words(ending.newBest ? mini.words('newBest') : mini.words('best', mini.progress.best), 34, 50));
        } else if (ending.text) rows.push(this.words(ending.text, 32, 88));
        if (won && !last) rows.push(this.button(mini.words('next'), () => mini.playLevel(mini.at + 1), true), this.button(mini.words('again'), () => mini.again()));
        else rows.push(this.button(mini.words('again'), () => mini.again(), true));
        rows.push(this.button(mini.words('menu'), () => mini.menu()));
        return rows;
    }

    /** @param {Node} parent @param {number} lit */
    starRow(parent, lit) {
        const node = image(parent, this.drawStars(96, lit));
        if (!this.turned) {
            node.scaleX = node.scaleY = 0;
            Tween.create(node).delay(0.25).to(0.4, { scaleX: 1, scaleY: 1 }, Easing.backOut).start();
        }
        return node;
    }

    // ---- Parts of a menu ----

    /** A label with a picture of its own: the engine shares one between labels with the same words in other sizes. @param {Node} node */
    own(node) {
        /** @type {Label} */ (node.getComponent(Label)).dynamic = true;
        return node;
    }

    /** @param {string} value @param {number} size @param {number} height @param {string} [color] @returns {Row} */
    words(value, size, height, color = this.playable.config.theme.panelText) {
        const { font } = this.playable.config.theme;
        return { height, make: (p) => this.own(text(p, value, { size, color, font, width: WIDTH - 70, height: height - 6, weight: size > 40 ? 800 : 600 })) };
    }

    /**
     * @param {string} label @param {() => void} action @param {boolean} [main] The big one, which pulses and which Enter presses.
     * @param {{ icon: 'left' | 'right', x: number, on: boolean, action: () => void }[]} [beside] @returns {Row}
     */
    button(label, action, main = false, beside = []) {
        const { theme } = this.playable.config;
        return { height: main ? 146 : 104, make: (p) => {
            const row = new Node();
            p.addChild(row);
            const colors = main ? theme : { ...theme, button: theme.smallButton, buttonText: theme.smallButtonText || theme.panelText };
            const node = this.makeButton(row, '', main ? 420 : 340, main ? 120 : 84, colors, action);
            this.own(text(node, label, { size: main ? 50 : 36, color: colors.buttonText, font: theme.font, width: main ? 360 : 300, height: main ? 84 : 58, y: main ? 5 : 3 }));
            if (main) {
                this.cardButton = node;
                this.main = action;
            }
            for (const { icon, x, on, action: go } of beside) {
                const arrow = this.icon(icon, () => { if (on) go(); }, row);
                arrow.x = x;
                arrow.opacity = on ? 1 : 0.3;
            }
            return row;
        } };
    }

    /** Opens a menu in place of the one before. @param {() => void} open Makes it again. @param {Row[]} rows Top to bottom. @param {number} [width] */
    panel(open, rows, width = WIDTH) {
        const { view, config: { theme } } = this.playable, node = /** @type {Node} */ (this.node);
        const before = Boolean(this.open);
        this.shut();
        this.open = open;
        this.hand?.hide();
        if (this.hook) this.hook.active = false;
        if (this.pauseButton) this.pauseButton.active = false;
        if (this.level) this.level.active = false;

        this.shade = image(node, art(4, 4, (c) => { c.fillStyle = theme.shade; c.fillRect(0, 0, 4, 4); }));
        this.shade.opacity = 0.5;
        this.shade.width = view.width;
        this.shade.height = view.height;
        // Listening is what makes it catch touches, so none reach the game under the menu.
        for (const type of [Input.CLICK, Input.POINTER_DOWN, Input.DRAG_START]) this.shade.on(type, () => {}, this);

        const height = rows.reduce((n, r) => n + r.height, 0) + 64;
        const card = image(node, this.drawPanel(width, height));
        this.card = card;
        let y = height / 2 - 32;
        for (const row of rows) {
            row.make(card).y = y - row.height / 2;
            y -= row.height;
        }
        const fits = Math.min(1, (view.height - 40) / height, (view.width - 40) / width);
        card.scaleX = card.scaleY = before ? fits : fits * 0.8;
        if (!before) Tween.create(card).to(0.3, { scaleX: fits, scaleY: fits }, Easing.backOut).start();
        this.showSound();
    }

    /** The sound button: only while a menu is open, so nothing covers the game. */
    showSound() {
        this.soundButton?.removeFromParent(true);
        this.soundButton = undefined;
        if (!this.open) return;
        this.soundButton = this.icon(this.mini.progress.sound ? 'sound' : 'mute', () => this.mini.toggleSound());
        this.soundButton.setPosition(this.corner);
        tag(this.soundButton, { kind: 'button', value: 'sound button', label: 'Sound button', paths: ['mini'] });
    }

    shut() {
        this.shade?.removeFromParent(true);
        this.card?.removeFromParent(true);
        this.card = null;
        this.shade = this.cardButton = undefined;
        this.main = this.open = null;
        this.showSound();
    }

    /** Back to the game. */
    close() {
        this.shut();
        if (this.pauseButton) this.pauseButton.active = true;
        if (this.level) this.level.active = this.playable.playTime > 0;
        if (this.hook && this.playable.playTime === 0) this.hook.active = true;
    }
}
