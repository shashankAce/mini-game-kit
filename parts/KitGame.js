import { Easing, Input, Node, Scene, Sprite, Tween } from 'mini-game-engine';
import { shape, tag } from '../adshell/inspect.js';
import { image, text } from '../adshell/ui.js';
import { Hud } from './Hud.js';
import { findLook } from './looks.js';
import { files, picture } from './pictures/index.js';
import { paintScene } from './scenes.js';

/** @typedef {import('../adshell/index.js').Playable} Playable */
/** @typedef {import('../adshell/Playable.js').Details} Details */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {{ at: Node | Point, to?: Node | Point, ready?: boolean }} Move Tap at `at`, or drag from `at` to `to`. Set `ready: false` while it is the right move but too early. */
/** @typedef {{ start?: (p: Point) => void, move?: (p: Point) => void, end?: (p: Point) => void }} Touch */

/**
 * What every game type shares: background, a stage around the middle of the screen, counters, touch, movement and effects.
 * A game extends this and fills in `build()`, `place()`, `nextMove()` and, when something moves by itself, `tick()`.
 *
 * All positions are stage coordinates: (0, 0) is the middle of the screen, x goes right, y goes up.
 */
export class KitGame extends Scene {
    /** The counters at the top. A game's own: `static Hud = MyCounters` (skills/custom-screens.md). */
    static Hud = Hud;
    /** Every setting of the game with its default. `"game"` in `game.json` overrides them. @type {Record<string, any>} */
    static settings = {};
    /** Set to true in a game that uses the whole width of a wide screen. */
    static wide = false;

    /**
     * Pictures the game's code draws that are not named in `game.json`: the asset engine makes them before the game starts.
     * A game that builds a picture name in code ("star", `dot:${color}`, "cat::happy") adds it here.
     * @param {Record<string, any>} settings @param {import('./looks.js').Look} look @returns {string[]}
     */
    static pictures(settings, look) {
        // the time and tries counters (Hud), then burst() and confetti()
        return ['clock', 'heart', ...look.colors.flatMap((c) => [`dot:${c}`, `star:${c}`, `paper:${c}`])];
    }

    /**
     * The asset engine's models the game draws as isometric sprites (2.5D), such as "house-1" or "bench@90". They are made
     * before the game starts; `placings` in parts/start.js says how to place each one.
     * @param {Record<string, any>} settings @returns {string[]}
     */
    static sprites(settings) {
        return [];
    }

    /**
     * The settings that are 3D models, for a 3D game: only these are made and packed. Without it every text in the settings
     * that is also a model's name is taken (so "seat": "chair" or a shirt colour "orange" would pack a chair and an
     * orange). A game type that knows its models lists them here.
     * @param {Record<string, any>} settings @returns {string[] | null}
     */
    static models(settings) {
        return null;
    }

    /** @type {{ node: Node, vx: number, vy: number, spin: number, age: number, life: number, gravity: number }[]} */
    sparks = [];
    shakeTime = 0;

    /** @param {Playable} playable @param {Record<string, any>} settings */
    constructor(playable, settings) {
        super();
        this.playable = playable;
        this.settings = settings;
        this.wide = /** @type {typeof KitGame} */ (this.constructor).wide;
        this.look = findLook(settings.look);
        this.font = playable.config.theme.font;
        this.backdrop = new Node();
        /** Holds the game. */
        this.stage = new Node();
        /** Holds effects, in front of the game. */
        this.front = new Node();
        this.hud = new (/** @type {typeof KitGame} */ (this.constructor).Hud)(this);
        /** The part of the stage that is free on every screen: keep the game inside it. `x` and `y` are its middle. */
        this.area = { x: 0, y: 0, width: 0, height: 0 };
    }

    // ---- For the game to fill in ----

    /** Makes everything. Called once, when the game starts. */
    build() {}
    /** Puts everything in its place. Called after `build()` and whenever the screen changes. Use `this.area`. @param {Playable['view']} view */
    place(view) {}
    /** Called every frame while playing. @param {number} dt Seconds since the last frame. */
    tick(dt) {}
    /** The best move now, or null while there is none. The hand shows it, and `npm run check` plays by it. @returns {Move | null} */
    nextMove() { return null; }

    // ---- Things to show ----

    /** Adds a picture. @param {string} name See `library/pictures.png`. @param {number} size @param {number} [x] @param {number} [y] @param {Node} [parent] @param {{ sticker?: boolean }} [options] */
    add(name, size, x = 0, y = 0, parent = this.stage, options) {
        const node = image(parent, picture(name, size, options), x, y);
        tag(node, { kind: 'picture', value: name });
        return node;
    }

    /** Shows another picture on the same node. @param {Node} node @param {string} name @param {number} size @param {{ sticker?: boolean }} [options] */
    change(node, name, size, options) {
        const art = picture(name, size, options);
        tag(node, { kind: 'picture', value: name });
        node.width = art.width;
        node.height = art.height;
        /** @type {Sprite} */ (node.getComponent(Sprite)).texture = art.canvas;
        shape(node, art.canvas);
    }

    /** Adds text. Text that is too long gets smaller until it fits. @param {string} value @param {number} size @param {number} [x] @param {number} [y] @param {Node} [parent]
     * @param {{ color?: string, outline?: string, width?: number, height?: number }} [options] */
    write(value, size, x = 0, y = 0, parent = this.stage, { color = this.look.ink, outline, width = 640, height = size * 1.4 } = {}) {
        return text(parent, value, { size, color, outline, font: this.font, width, height, x, y });
    }

    /** Scales and centres a node that was built `width` by `height` big, so it fills `this.area`. @param {Node} node @param {number} width @param {number} height */
    fit(node, width, height) {
        const { area } = this;
        node.scaleX = node.scaleY = Math.min(area.width / width, area.height / height);
        node.setPosition(area);
    }

    /** A point of the stage, seen from inside a node that `fit()` placed. @param {Node} node @param {Point} p @returns {Point} */
    inside(node, p) {
        return { x: (p.x - node.x) / node.scaleX, y: (p.y - node.y) / node.scaleY };
    }

    // ---- Touch ----

    /** Calls `action` when a node is touched. Nothing happens once the game has ended. @param {Node} node @param {() => void} action */
    onTap(node, action) {
        node.on(Input.POINTER_DOWN, () => { if (!this.playable.ended) action(); }, this);
    }

    /** Follows a finger that starts on a node, wherever it goes. @param {Node} node @param {Touch} touch */
    onDrag(node, { start, move, end }) {
        let held = false;
        const at = (/** @type {Point} */ e) => ({ x: e.x - this.stage.x, y: e.y - this.stage.y });
        const stop = (/** @type {any} */ e) => {
            if (!held) return;
            held = false;
            end?.(at(e));
        };
        node.on(Input.POINTER_DOWN, (e) => {
            if (this.playable.ended) return;
            held = true;
            start?.(at(e));
        }, this);
        node.on(Input.DRAG, (e) => { if (held && !this.playable.ended) move?.(at(e)); }, this);
        for (const type of [Input.DRAG_END, Input.POINTER_UP, Input.POINTER_CANCEL]) node.on(type, stop, this);
    }

    /** Follows a finger that starts anywhere the game has nothing else to touch. @param {Touch} touch */
    onTouch(touch) { this.onDrag(this.backdrop, touch); }

    // ---- Movement and effects ----

    /** Moves a node. @param {Node} node @param {number} x @param {number} y @param {number} [seconds] @param {() => void} [done] */
    move(node, x, y, seconds = 0.2, done) {
        const tween = Tween.create(node).to(seconds, { x, y }, Easing.quadOut);
        if (done) tween.call(done);
        tween.start();
    }

    /** Runs `action` later. @param {number} seconds @param {() => void} action */
    after(seconds, action) {
        Tween.create({}).delay(seconds).call(action).start();
    }

    /** Grows a node in from nothing. @param {Node} node @param {number} [delay] */
    popIn(node, delay = 0) {
        node.scaleX = node.scaleY = 0;
        Tween.create(node).delay(delay).to(0.3, { scaleX: 1, scaleY: 1 }, Easing.backOut).start();
    }

    /** A quick bounce, to show that a node was touched. @param {Node} node @param {number} [size] */
    bounce(node, size = 1.18) {
        Tween.create(node).to(0.08, { scaleX: size, scaleY: size }, Easing.quadOut).to(0.16, { scaleX: 1, scaleY: 1 }, Easing.backOut).start();
    }

    /** Shrinks a node away and removes it. @param {Node} node @param {number} [seconds] */
    vanish(node, seconds = 0.18) {
        Tween.create(node).to(seconds * 0.4, { scaleX: 1.2, scaleY: 1.2 }).to(seconds * 0.6, { scaleX: 0, scaleY: 0 }, Easing.quadIn)
            .call(() => node.removeFromParent(true)).start();
    }

    /** Shakes a node sideways: a wrong move. @param {Node} node @param {number} [x] Where it belongs, when it may already be moving. */
    wobble(node, x = node.x) {
        Tween.create(node).to(0.05, { x: x - 12 }).to(0.08, { x: x + 12 }).to(0.07, { x: x - 7 }).to(0.05, { x }).start();
    }

    /** Sends a copy of a picture to a counter, which then bounces. @param {string} name @param {number} size @param {Point} from @param {string} counter */
    collect(name, size, from, counter) {
        const node = this.add(name, size, from.x, from.y, this.front);
        const to = this.hud.target(counter);
        const scale = 58 / size;
        Tween.create(node).to(0.45, { x: to.x, y: to.y, scaleX: scale, scaleY: scale }, Easing.quadInOut).call(() => {
            node.removeFromParent(true);
            const pill = this.hud.pills.get(counter);
            if (pill) this.bounce(pill.node, 1.12);
        }).start();
    }

    /** A spray of small pieces. @param {number} x @param {number} y @param {string} [color] @param {number} [count] */
    burst(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            const a = (i + Math.random()) / count * Math.PI * 2;
            const speed = 180 + Math.random() * 260;
            const name = `${i % 3 ? 'dot' : 'star'}:${color ?? this.look.colors[i % 6]}`;
            this.spark(name, 16 + Math.random() * 16, x, y, Math.cos(a) * speed, Math.sin(a) * speed, 0.45 + Math.random() * 0.25, 700);
        }
    }

    /** Paper raining over the whole screen. Every win gets it. */
    confetti() {
        const { width, height } = this.playable.view;
        for (let i = 0; i < 70; i++) {
            const x = (Math.random() - 0.5) * width;
            const y = height / 2 + 30 + Math.random() * height * 0.5;
            this.spark(`paper:${this.look.colors[i % 6]}`, 22 + Math.random() * 12, x, y, (Math.random() - 0.5) * 160, -260 - Math.random() * 260, 3.4, 90);
        }
    }

    /** One flying piece. @param {string} name @param {number} size @param {number} x @param {number} y @param {number} vx @param {number} vy @param {number} life Seconds. @param {number} gravity */
    spark(name, size, x, y, vx, vy, life, gravity) {
        const node = this.add(name, 32, x, y, this.front);
        node.scaleX = node.scaleY = size / 32;
        this.sparks.push({ node, vx, vy, spin: (Math.random() - 0.5) * 12, age: 0, life, gravity });
    }

    /** Words that rise and fade: "+10", "Perfect!". @param {string} words @param {number} x @param {number} y @param {string} [color] */
    cheer(words, x, y, color = '#ffffff') {
        const node = this.write(words, 54, x, y, this.front, { color, outline: this.look.ink });
        node.scaleX = node.scaleY = 0.4;
        Tween.create(node).to(0.18, { scaleX: 1, scaleY: 1 }, Easing.backOut).delay(0.25).to(0.35, { y: y + 70, opacity: 0 }).call(() => node.removeFromParent(true)).start();
    }

    /** Shakes the whole game: something heavy or wrong. @param {number} [seconds] */
    shake(seconds = 0.25) { this.shakeTime = seconds; }

    // ---- Sound and result ----

    /** @param {string} name One of `parts/sounds.js`. @param {number} [volume] */
    sound(name, volume) { this.playable.sound(name, volume); }

    /** @param {Details} [details] Values for the end card, such as `{ score: 12 }`. */
    win(details) { this.playable.win(details); }
    /** @param {Details} [details] */
    lose(details) { this.playable.lose(details); }

    // ---- Running. A game does not need to touch these ----

    onLoad() {
        const { playable, backdrop, stage, front, hud } = this;
        this.addChild(backdrop);
        this.addChild(stage);
        this.addChild(front);
        this.addChild(hud.node);
        this.arrange(playable.view, false);
        this.build();
        playable.onLayout((view) => this.arrange(view, true));
        playable.guide(() => {
            const move = this.nextMove();
            if (!move) return null;
            const inScene = (/** @type {Node | Point} */ p) => (p instanceof Node ? p : { x: p.x + stage.x, y: p.y + stage.y });
            return { ready: move.ready, at: inScene(move.at), to: move.to && inScene(move.to) };
        });
        playable.events.on('end', this.onEnd, this);
    }

    onExit() {
        this.playable.events.off('end', this.onEnd, this);
    }

    /** @param {{ result: string }} details */
    onEnd({ result }) {
        this.sound(result === 'win' ? 'win' : 'lose');
        if (result === 'win') this.confetti();
    }

    /** @param {Playable['view']} view @param {boolean} built */
    arrange(view, built) {
        const { centre, width, height, portrait } = view;
        if (portrait) this.area = { x: 0, y: -40, width: 680, height: 920 };
        else if (this.wide) this.area = { x: 0, y: -20, width: Math.min(width - 60, 1500), height: 440 };
        else this.area = { x: 0, y: 0, width: 640, height: 670 };
        this.paintBackdrop(width, height);
        this.backdrop.setPosition(centre);
        this.stage.setPosition(centre);
        this.front.setPosition(centre);
        this.hud.place(view);
        if (built) this.place(view);
    }

    /** @param {number} width @param {number} height */
    paintBackdrop(width, height) {
        const sprite = this.backdrop.getComponent(Sprite) ?? this.backdrop.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.texture = paintScene(this.settings.scene, this.look, width, height, files);
        this.backdrop.width = width;
        this.backdrop.height = height;
    }

    /** @param {number} dt */
    update(dt) {
        this.hud.update();
        if (!this.playable.ended) this.tick(dt);
        this.sparks = this.sparks.filter((s) => {
            s.age += dt;
            if (s.age >= s.life) {
                s.node.removeFromParent(true);
                return false;
            }
            s.vy -= s.gravity * dt;
            s.node.x += s.vx * dt;
            s.node.y += s.vy * dt;
            s.node.rotation += s.spin * dt;
            s.node.opacity = Math.min(1, (s.life - s.age) * 4);
            return true;
        });
        if (this.shakeTime > 0) {
            this.shakeTime -= dt;
            const { x, y } = this.playable.view.centre;
            const far = this.shakeTime > 0 ? 16 * Math.min(1, this.shakeTime * 5) : 0;
            this.stage.setPosition({ x: x + (Math.random() - 0.5) * far, y: y + (Math.random() - 0.5) * far });
        }
    }
}
