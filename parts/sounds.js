/**
 * Sounds made from a few numbers when the game loads, so they add nothing to the file size and need no licence.
 * Each note: wave, start pitch, end pitch, when it starts, how long it lasts, how loud. Pitches are in Hz, times in seconds.
 * @typedef {['sine' | 'square' | 'triangle' | 'noise', number, number, number, number, number]} Note
 */

/** @type {Record<string, Note[]>} */
export const SOUNDS = {
    /** A light touch: choosing or picking up. */
    tap: [['triangle', 520, 640, 0, 0.07, 0.5]],
    /** A bubble: clearing or catching. */
    pop: [['sine', 320, 980, 0, 0.1, 0.8]],
    /** A right move. */
    good: [['triangle', 660, 660, 0, 0.1, 0.5], ['triangle', 990, 990, 0.08, 0.18, 0.5]],
    /** A wrong move. Soft, so it never feels like a punishment. */
    bad: [['triangle', 240, 150, 0, 0.22, 0.6]],
    /** Landing or placing. */
    drop: [['sine', 210, 70, 0, 0.14, 0.9], ['noise', 0, 0, 0, 0.03, 0.25]],
    /** Moving or swapping. */
    whoosh: [['noise', 0, 0, 0, 0.16, 0.22]],
    /** A coin or a point. */
    coin: [['square', 988, 988, 0, 0.06, 0.16], ['square', 1319, 1319, 0.06, 0.22, 0.16]],
    /** Two things becoming a better one. */
    merge: [['sine', 440, 880, 0, 0.14, 0.6], ['triangle', 880, 1320, 0.1, 0.18, 0.4]],
    win: [['triangle', 523, 523, 0, 0.16, 0.5], ['triangle', 659, 659, 0.12, 0.16, 0.5], ['triangle', 784, 784, 0.24, 0.16, 0.5], ['triangle', 1047, 1047, 0.36, 0.5, 0.6], ['sine', 1319, 1319, 0.36, 0.5, 0.3]],
    lose: [['triangle', 440, 415, 0, 0.2, 0.5], ['triangle', 349, 330, 0.2, 0.2, 0.5], ['triangle', 262, 247, 0.4, 0.45, 0.5]],
};

const RATE = 22050;

/** @param {Note[]} notes @returns {string} The sound as a `data:` address of a WAV file. */
export function soundFile(notes) {
    const length = Math.ceil(RATE * Math.max(...notes.map((n) => n[3] + n[4])));
    const mix = new Float32Array(length);
    for (const [wave, from, to, start, seconds, volume] of notes) {
        const count = Math.floor(seconds * RATE);
        const first = Math.floor(start * RATE);
        let phase = 0;
        let hiss = 0;
        for (let i = 0; i < count && first + i < length; i++) {
            const t = i / count;
            phase += (from + (to - from) * t) / RATE;
            const p = phase % 1;
            let v;
            if (wave === 'sine') v = Math.sin(p * Math.PI * 2);
            else if (wave === 'square') v = p < 0.5 ? 1 : -1;
            else if (wave === 'triangle') v = 1 - 4 * Math.abs(p - 0.5);
            else v = hiss += ((Math.random() * 2 - 1) - hiss) * 0.35;
            const attack = Math.min(1, i / (RATE * 0.004)); // without it every sound starts with a click
            mix[first + i] += v * volume * attack * (1 - t) ** 2;
        }
    }
    const bytes = new Uint8Array(44 + length * 2);
    const view = new DataView(bytes.buffer);
    const word = (/** @type {number} */ at, /** @type {string} */ s) => [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
    word(0, 'RIFF');
    view.setUint32(4, 36 + length * 2, true);
    word(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, RATE, true);
    view.setUint32(28, RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    word(36, 'data');
    view.setUint32(40, length * 2, true);
    mix.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32000, true));
    let text = '';
    for (const b of bytes) text += String.fromCharCode(b);
    return `data:audio/wav;base64,${btoa(text)}`;
}
