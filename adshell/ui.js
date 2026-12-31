import { shape, tag } from './inspect.js';
import { Button, Label, Node, Sprite } from 'mini-game-engine';

/** Drawn at 2x so edges stay sharp on phone screens. */
export const ART_SCALE = 2;

/** @typedef {{ canvas: HTMLCanvasElement, width: number, height: number }} Art */

/** Paints an image once, so a playable ships no picture files for its buttons and panels.
 * @param {number} width @param {number} height @param {(c: CanvasRenderingContext2D) => void} draw @returns {Art} */
export function art(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * ART_SCALE);
    canvas.height = Math.ceil(height * ART_SCALE);
    const c = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    c.scale(ART_SCALE, ART_SCALE);
    draw(c);
    return { canvas, width, height };
}

/** arcTo instead of roundRect: older ad web views do not have roundRect.
 * @param {CanvasRenderingContext2D} c @param {number} x @param {number} y @param {number} w @param {number} h @param {number} radius */
export function roundedPath(c, x, y, w, h, radius) {
    const r = Math.min(radius, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
}

/** @param {number} w @param {number} h @param {string} color @returns {Art} */
export function buttonArt(w, h, color) {
    const lip = h * 0.09;
    return art(w, h, (c) => {
        roundedPath(c, 0, lip, w, h - lip, h * 0.3);
        c.fillStyle = color;
        c.fill();
        c.fillStyle = 'rgba(0,0,0,0.28)';
        c.fill();
        roundedPath(c, 0, 0, w, h - lip, h * 0.3);
        c.fillStyle = color;
        c.fill();
        const shine = c.createLinearGradient(0, 0, 0, h);
        shine.addColorStop(0, 'rgba(255,255,255,0.3)');
        shine.addColorStop(0.55, 'rgba(255,255,255,0)');
        c.fillStyle = shine;
        c.fill();
    });
}

/** @param {number} w @param {number} h @param {string} color @returns {Art} */
export function panelArt(w, h, color) {
    const margin = 24;
    return art(w + margin * 2, h + margin * 2, (c) => {
        c.shadowColor = 'rgba(0,0,0,0.35)';
        c.shadowBlur = margin * ART_SCALE * 0.8;
        c.shadowOffsetY = 8 * ART_SCALE;
        roundedPath(c, margin, margin, w, h, 36);
        c.fillStyle = color;
        c.fill();
    });
}

/** A pointing hand. Its fingertip is at `HAND_TIP` of the image. @returns {Art} */
export function handArt() {
    return art(100, 120, (c) => {
        c.lineJoin = 'round';
        const shape = () => {
            c.beginPath();
            c.moveTo(27, 18);
            c.arc(37, 18, 10, Math.PI, 0);                  // index fingertip
            c.lineTo(47, 48);
            c.arc(55, 50, 8.5, Math.PI * 1.1, 0);           // curled fingers
            c.arc(71, 54, 8, Math.PI * 1.1, 0);
            c.arc(85, 60, 7, Math.PI * 1.1, 0);
            c.lineTo(92, 82);
            c.quadraticCurveTo(91, 110, 66, 112);           // wrist
            c.lineTo(50, 112);
            c.quadraticCurveTo(38, 110, 29, 94);
            c.lineTo(11, 70);                               // thumb
            c.quadraticCurveTo(7, 58, 18, 58);
            c.lineTo(27, 66);
            c.closePath();
        };
        c.shadowColor = 'rgba(0,0,0,0.35)';
        c.shadowBlur = 8;
        c.shadowOffsetY = 6;
        shape();
        c.fillStyle = '#ffffff';
        c.fill();
        c.shadowColor = 'transparent';
        c.lineWidth = 4;
        c.strokeStyle = '#2b2f45';
        c.stroke();
        c.lineWidth = 3;
        c.lineCap = 'round';
        for (const [x, y] of [[47, 50], [63, 54], [78, 60]]) {
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x, y + 16);
            c.stroke();
        }
    });
}

export const HAND_TIP = { x: 0.37, y: 0.07 };

/** @param {Node} parent @param {Art} picture @param {number} [x] @param {number} [y] */
export function image(parent, picture, x = 0, y = 0) {
    const node = new Node(x, y);
    node.width = picture.width;
    node.height = picture.height;
    const sprite = node.addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.texture = picture.canvas;
    shape(node, picture.canvas);
    parent.addChild(node);
    return node;
}

/**
 * @param {Node} parent @param {string} value
 * @param {{ size: number, color: string, font: string, width: number, height: number, x?: number, y?: number, weight?: number, outline?: string }} style
 *   Text wider than `width` gets smaller, so a longer translation still fits.
 */
export function text(parent, value, style) {
    const node = new Node(style.x ?? 0, style.y ?? 0);
    node.width = style.width;
    // room for at least one line with its outline: a shorter box makes the label shrink the text to nothing
    const outline = style.outline ? style.size * 0.16 : 0;
    node.height = Math.max(style.height, style.size * 1.2 + outline + 6);
    const label = node.addComponent(Label);
    label.fontFamily = style.font;
    label.fontSize = style.size;
    label.lineHeight = style.size * 1.2;
    label.fontWeight = style.weight ?? 700;
    label.color = style.color;
    label.textAlign = Label.TextAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    if (style.outline) label.setOutline(style.size * 0.16, style.outline);
    label.text = value;
    parent.addChild(node);
    tag(node, { kind: 'text', value });
    return node;
}

/**
 * The action, only for a tap that also began on the node. The engine calls a click where the finger lifts, so without this
 * a finger already down when a button appears would press it, and open the store by accident.
 * @param {() => void} action @returns {{ press: () => void, click: () => void }}
 */
export function tap(action) {
    let down = false;
    return {
        press: () => { down = true; },
        click: () => {
            if (down) action();
            down = false;
        },
    };
}

/**
 * @param {Node} parent @param {string} value @param {number} w @param {number} h
 * @param {{ button: string, buttonText: string, font: string }} theme @param {() => void} action @param {Art} [picture]
 */
export function button(parent, value, w, h, theme, action, picture = buttonArt(w, h, theme.button)) {
    const node = image(parent, picture);
    const b = node.addComponent(Button);
    b.transition = Button.Transition.NONE; // the shell animates scale itself
    const { press, click } = tap(action);
    b.onPress(press, node).onClick(click, node);
    text(node, value, { size: h * 0.42, color: theme.buttonText, font: theme.font, width: w * 0.86, height: h * 0.7, y: h * 0.04 });
    return node;
}
