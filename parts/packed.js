import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assetCache } from 'mini-game-engine';

/** Bytes of one number, and numbers of one thing, in a GLB file. */
const SIZE = /** @type {Record<number, number>} */ ({ 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 });
const MANY = /** @type {Record<string, number>} */ ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 });

/**
 * A small GLB file as it was before it was made small, bit for bit. In a small one the numbers of each list are written
 * as steps from the one before, sorted by byte, and the whole is zipped: about a third of the size. Another file comes
 * back as it is.
 * @param {ArrayBuffer} file @returns {ArrayBuffer}
 */
export function unpack(file) {
    const packed = new Uint8Array(file);
    if (packed[0] !== 0x1f || packed[1] !== 0x8b) return file;
    const out = gunzipSync(packed), view = new DataView(out.buffer, out.byteOffset, out.byteLength);
    const json = view.getUint32(12, true), start = 28 + json;
    const { accessors, bufferViews } = JSON.parse(new TextDecoder().decode(out.subarray(20, 20 + json)));
    const done = new Set();
    for (const { bufferView: n, componentType, type } of accessors) {
        if (n === undefined || done.has(n)) continue;
        done.add(n);
        const { byteOffset = 0, byteLength, byteStride, target } = bufferViews[n];
        const wide = byteStride || SIZE[componentType] * MANY[type], count = Math.floor(byteLength / wide), at = start + byteOffset;
        const from = out.slice(at, at + count * wide);
        if (target === 34963) { // the corners of the triangles: each a step forward or back
            for (let i = 0, last = 0; i < count; i++) {
                let step = 0;
                for (let b = wide - 1; b >= 0; b--) step = step * 256 + from[b * count + i];
                last += step % 2 ? -(step + 1) / 2 : step / 2;
                const full = 256 ** wide;
                last = ((last % full) + full) % full;
                for (let b = 0, rest = last; b < wide; b++, rest = Math.floor(rest / 256)) out[at + i * wide + b] = rest % 256;
            }
        } else for (let b = 0; b < wide; b++) for (let i = 0, last = 0; i < count; i++) out[at + i * wide + b] = last = (last + from[b * count + i]) & 255;
    }
    return /** @type {ArrayBuffer} */ (out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength));
}

/**
 * Loads the game's own model files that may be small ones, so that the engine finds them ready: await it before
 * `start3DGame()`, and give the same files there under `assets`.
 * @param {string[]} files Such as "res/hero.glb".
 */
export async function openModels(files) {
    const cache = /** @type {any} */ (assetCache);
    await Promise.all(files.map(async (src) => {
        const answer = await fetch(cache._resolveSrc(src)); // a packed game has the file in its page
        if (!answer.ok) throw new Error(`[kit] The model "${src}" could not be loaded: ${answer.status}`);
        cache.assets.set(src, await new GLTFLoader().parseAsync(unpack(await answer.arrayBuffer()), ''));
    }));
}
