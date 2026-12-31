import * as THREE from 'three';
import { DEBUG, assetCache, Node } from 'mini-game-engine';
import { AmbientLight3D, Camera3D, DirectionalLight3D, Group3D, ThreeSceneSystem } from 'mini-game-engine/3d';
import { inspectModels, shape, tag } from '../adshell/inspect.js';
import { KitGame } from './KitGame.js';
import { Moves, copyOf } from './characters.js';
import { files } from './pictures/index.js';
import { paintScene } from './scenes.js';
import { startGame } from './start.js';

/** @typedef {{ name: string, node: Node, model: THREE.Object3D, hit: Node }} Model3D
 * One model in the game: `model` is what is drawn (move, turn and scale it), `hit` an invisible 2D node at the same
 * place, for taps, the hand and edit mode. Move both with `moveModel()`. */

/**
 * Starts a 3D game: as `startGame()`, with the engine's 3D on. Every text in the settings that names one of the asset
 * engine's models ("mug", "apple-red-1", "prop-coin:gold") is made and loaded, as pictures are.
 * @param {Record<string, any>} settings The contents of `game.json`. @param {typeof Kit3DGame} Game
 * @param {Parameters<typeof startGame>[2]} [extra] As in `startGame()`.
 */
export function start3DGame(settings, Game, extra = {}) {
    return startGame(settings, Game, { ...extra, engine: { enable3D: true, sceneSystem3D: ThreeSceneSystem, ...extra.engine } });
}

/**
 * A game with 3D models in it. The counters, hand, end card and store button stay the kit's 2D shell, drawn on top; the
 * painted scene is the 3D background.
 *
 * The camera sees exactly the stage's units on the plane through the middle (z = 0): a model at (x, y, 0) is drawn where
 * a 2D node at stage (x, y) is. So positions work as in a 2D game, and z brings a model nearer (up to the camera's
 * distance, about 2000) or sends it away.
 */
export class Kit3DGame extends KitGame {
    /** How wide the camera sees, in degrees, from top to bottom. Smaller is flatter. */
    static fov = 32;

    /** @type {Camera3D | null} */
    camera = null;
    /** @type {DirectionalLight3D | null} */
    sun = null;
    /** @type {AmbientLight3D | null} */
    ambient = null;
    /** The characters' moves that play, updated every frame. @type {Set<Moves>} */
    movers = new Set();

    get scene3D() { return /** @type {THREE.Scene} */ (/** @type {any} */ (this).sceneSystem3D.scene); }

    onLoad() {
        const sys = /** @type {any} */ (this).sceneSystem3D;
        sys.onRendererReady = (/** @type {THREE.WebGLRenderer} */ renderer) => {
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.shadowMap.enabled = true; // drawn only for lights and models that ask for shadows
        };
        const camera = new Node();
        this.camera = camera.addComponent(Camera3D);
        this.camera.fov = /** @type {typeof Kit3DGame} */ (this.constructor).fov;
        this.addChild(camera);
        const sky = new Node();
        this.ambient = sky.addComponent(AmbientLight3D);
        this.ambient.intensity = 1.6;
        this.addChild(sky);
        const sun = new Node();
        this.sun = sun.addComponent(DirectionalLight3D);
        this.sun.intensity = 2.4;
        this.addChild(sun);
        this.sun.position?.set(-300, 600, 900); // from the upper left, in front
        this.sun.target?.position?.set(0, 0, 0);
        if (DEBUG) this.listModels();
        super.onLoad();
    }

    /** The assets panel of the preview: every model of the game, each with a small picture drawn by a second, tiny renderer. */
    listModels() {
        /** @param {unknown} v @returns {string[]} */
        const texts = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(texts) : []);
        const names = [...new Set(texts(this.settings))].filter((t) => assetCache?.getAsset(`model:${t}`));
        /** @type {{ renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera } | null} */
        let studio = null;
        /** @type {Map<string, HTMLCanvasElement>} */
        const drawn = new Map();
        inspectModels(names, (name) => {
            const done = drawn.get(name);
            if (done) return done;
            if (!studio) {
                const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
                renderer.setSize(128, 128, false);
                renderer.outputColorSpace = THREE.SRGBColorSpace;
                const scene = new THREE.Scene();
                scene.add(new THREE.AmbientLight(0xffffff, 1.6));
                const light = new THREE.DirectionalLight(0xffffff, 2.4);
                light.position.set(-1, 2, 3);
                scene.add(light);
                const camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);
                camera.position.set(0, 60, 220);
                camera.lookAt(0, 0, 0);
                studio = { renderer, scene, camera };
            }
            const model = this.model(name, 100);
            model.rotation.set(0.15, -0.5, 0);
            studio.scene.add(model);
            studio.renderer.render(studio.scene, studio.camera);
            studio.scene.remove(model);
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 128;
            canvas.getContext('2d')?.drawImage(studio.renderer.domElement, 0, 0);
            drawn.set(name, canvas);
            return canvas;
        });
    }

    /** @param {import('../adshell/index.js').Playable['view']} view @param {boolean} built */
    arrange(view, built) {
        this.aim(view);
        super.arrange(view, built);
    }

    /** Puts the camera where the middle plane shows exactly the screen. @param {{ width: number, height: number }} view */
    aim(view) {
        if (!this.camera) return;
        const distance = view.height / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
        this.camera.near = distance / 10;
        this.camera.far = distance * 3;
        this.camera.position?.set(0, 0, distance);
        this.camera.lookAt(0, 0, 0);
        const cam = /** @type {THREE.PerspectiveCamera | undefined} */ (/** @type {any} */ (this.camera).threeCamera);
        if (cam) {
            cam.aspect = view.width / view.height;
            cam.updateProjectionMatrix();
        }
    }

    /** The painted scene, as the 3D background: a 2D one would be drawn over the models. @param {number} width @param {number} height */
    paintBackdrop(width, height) {
        const texture = new THREE.CanvasTexture(paintScene(this.settings.scene, this.look, width, height, files));
        texture.colorSpace = THREE.SRGBColorSpace;
        /** @type {any} */ (this.scene3D.background)?.dispose?.();
        this.scene3D.background = texture;
        this.backdrop.width = width;
        this.backdrop.height = height;
    }

    /**
     * A copy of a model, middle on its origin and `size` across its longest side, not yet in the game.
     * @param {string} name A model name from the settings. @param {number} size
     */
    model(name, size) {
        const loaded = assetCache?.getAsset(`model:${name}`);
        if (!loaded) throw new Error(`[kit] The 3D model "${name}" is not loaded. Is it written in game.json, and is it one of the asset engine's models?`);
        const copy = copyOf(loaded);
        const box = new THREE.Box3().setFromObject(copy);
        const across = Math.max(...box.getSize(new THREE.Vector3()).toArray()) || 1;
        copy.position.sub(box.getCenter(new THREE.Vector3()));
        const holder = new THREE.Group();
        holder.name = name;
        holder.add(copy);
        holder.scale.setScalar(size / across);
        return holder;
    }

    /**
     * Puts a model in the game at stage (x, y), with its invisible 2D node there for taps and edit mode.
     * @param {string} name A model name from the settings. @param {{ size: number, x?: number, y?: number, z?: number }} where
     * @returns {Model3D}
     */
    addModel(name, { size, x = 0, y = 0, z = 0 }) {
        const node = new Node();
        const group = node.addComponent(Group3D);
        this.addChild(node);
        const model = this.model(name, size);
        /** @type {THREE.Group} */ (group.object3D).add(model);
        model.position.set(x, y, z);
        const hit = new Node(x, y);
        hit.width = hit.height = size;
        this.stage.addChild(hit);
        tag(hit, { kind: 'model', value: name, label: `3D model ${name}` });
        shape(hit, (hx, hy) => this.hits(model, hit.x + hx - hit.width / 2, hit.y + hy - hit.height / 2));
        return { name, node, model, hit };
    }

    /**
     * The moves of a character in the game, to play them: `this.moves(hero).play('run')`. Works on what `addModel()` or
     * `model()` gave, and on a copy a game made itself with `copyOf()` (then give the name too). Asking again for the
     * same character gives the same moves.
     * @param {Model3D | THREE.Object3D} target @param {string} [name] The model name in game.json, when the target has no name.
     * @returns {Moves}
     */
    moves(target, name) {
        const root = /** @type {THREE.Object3D} */ ('model' in target && 'hit' in target ? target.model : target);
        const known = /** @type {Moves | undefined} */ (root.userData.kitMoves);
        if (known) return known;
        const named = name ?? ('name' in target && typeof target.name === 'string' ? target.name : root.name);
        const loaded = /** @type {any} */ (assetCache?.getAsset(`model:${named}`));
        if (!loaded?.animations?.length) throw new Error(`[kit] "${named}" has no moves: only characters move (npm run models -- knight lists them).`);
        const moves = new Moves(root, loaded.animations, named);
        root.userData.kitMoves = moves;
        this.movers.add(moves);
        return moves;
    }

    /** Plays the characters' moves, also after the end, so the characters stay alive behind the end card. @param {number} dt */
    update(dt) {
        for (const m of this.movers) if (m.root.parent) m.update(dt); // a character not in the game stands still
        super.update(dt);
    }

    /** @param {Model3D} m @param {number} x @param {number} y @param {number} [z] */
    moveModel(m, x, y, z = m.model.position.z) {
        m.model.position.set(x, y, z);
        m.hit.setPosition({ x, y });
    }

    /** @param {Model3D} m */
    removeModel(m) {
        const moves = /** @type {Moves | undefined} */ (m.model.userData.kitMoves);
        if (moves) this.movers.delete(moves);
        m.model.removeFromParent(); // copies share their mesh with the loaded model, which stays for the next copy
        m.hit.removeFromParent(true);
        m.node.removeFromParent(true);
    }

    /** Whether the model is drawn at stage point (x, y): a ray from the camera. @param {THREE.Object3D} model @param {number} x @param {number} y */
    hits(model, x, y) {
        if (!this.camera) return true;
        const from = new THREE.Vector3(0, 0, this.camera.position?.z ?? 0);
        const ray = new THREE.Raycaster(from, new THREE.Vector3(x, y, 0).sub(from).normalize());
        model.updateWorldMatrix(true, true);
        return ray.intersectObject(model, true).length > 0;
    }
}
