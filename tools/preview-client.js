// The status line and the choice panel of the live preview (tools/preview.mjs). It runs before the game, in `npm run dev`
// only. The small games inside the choice panel (`?try=<option>`) show neither.
/// <reference types="vite/client" />
const inChoice = new URLSearchParams(location.search).has('try');
/** The game inside the device frame (`?device`): the page around it shows its news, and points into it. */
const inDevice = new URLSearchParams(location.search).has('device');
const bar = document.createElement('div');
bar.style.cssText = [
    'position:fixed', 'left:10px', 'right:10px', 'bottom:10px', 'margin:0 auto', 'width:fit-content', 'z-index:2147483647', 'max-width:560px',
    'padding:6px 12px', 'border-radius:14px', 'font:600 13px/1.35 system-ui,sans-serif', 'color:#fff',
    'background:rgba(20,22,32,.82)', 'box-shadow:0 2px 8px rgba(0,0,0,.3)', 'cursor:pointer', 'transition:opacity .4s',
    'opacity:0', 'pointer-events:none', 'white-space:pre-line',
].join(';');
bar.title = 'Live preview. Click to hide.';
const lines = /** @type {{ text: string, kind: string }[]} */ ([]);
let fade = 0;

const COLOURS = { info: '#fff', busy: '#9fd8ff', warn: '#ffd166', error: '#ff8a80' };

/** @param {string} text @param {'info' | 'busy' | 'warn' | 'error'} kind @param {boolean} [keep] keep the news already shown */
function show(text, kind, keep = false) {
    if (inDevice) return parent.postMessage({ kitShow: { text, kind, keep } }, '*');
    if (!keep && (kind === 'busy' || kind === 'info')) lines.splice(0, lines.length, ...lines.filter((l) => l.kind === 'warn' || l.kind === 'error'));
    if (!lines.some((l) => l.text === text)) lines.push({ text, kind });
    while (lines.length > 4) lines.shift();
    bar.replaceChildren(...lines.map((l) => {
        const row = document.createElement('div');
        row.textContent = l.text;
        row.style.color = COLOURS[/** @type {keyof typeof COLOURS} */ (l.kind)];
        return row;
    }));
    bar.style.opacity = '1';
    bar.style.pointerEvents = 'auto';
    clearTimeout(fade);
    // Problems stay until they are clicked away; news fades.
    if (!lines.some((l) => l.kind === 'warn' || l.kind === 'error')) fade = window.setTimeout(hide, kind === 'busy' ? 8000 : 4000);
}

function hide() {
    lines.length = 0;
    bar.style.opacity = '0';
    bar.style.pointerEvents = 'none';
}

bar.addEventListener('click', hide);
const attach = () => document.body.append(bar);
if (inChoice || inDevice) { /* a game inside the choice panel or the device frame */ } else if (document.body) attach(); else addEventListener('DOMContentLoaded', attach);

// What the kit warns about (a wrong name in game.json, a picture it could not make) is shown, not only logged.
const warn = console.warn.bind(console);
console.warn = (...args) => {
    warn(...args);
    if (typeof args[0] !== 'string' || !args[0].startsWith('[kit] ')) return;
    // Inside the choice panel the card shows it, under that option.
    if (inChoice) parent.postMessage({ kitWarning: args[0].slice(6), option: Number(new URLSearchParams(location.search).get('try')) }, '*');
    else show(args[0].slice(6), 'warn');
};
addEventListener('error', (e) => show(`The game stopped: ${e.message}`, 'error'));
addEventListener('unhandledrejection', (e) => show(`The game stopped: ${e.reason?.message ?? e.reason}`, 'error'));

if (!inChoice && !inDevice) import.meta.hot?.on('kit:status', (/** @type {{ text: string, kind: 'info' | 'busy' | 'warn' }} */ d) => show(d.text, d.kind));

/** @typedef {{ question: string, options: { label: string, patch: object }[] }} Choices */

/** The open choice (npm run choose): the game once per option, side by side, and a button under each. @param {Choices | null} choices */
function choose(choices) {
    document.getElementById('kit-choice')?.remove();
    if (!choices) return;
    const panel = document.createElement('div');
    panel.id = 'kit-choice';
    panel.style.cssText = 'position:fixed;inset:0;z-index:2147483646;overflow:auto;padding:18px 12px;box-sizing:border-box;'
        + 'background:rgba(14,16,24,.95);color:#fff;font:15px/1.4 system-ui,sans-serif;text-align:center';
    const n = choices.options.length;
    const gap = 14;
    const aspect = innerWidth / innerHeight;
    let w = Math.max(150, Math.min(320, (innerWidth - 24 - gap * (n - 1)) / n));
    if (w / aspect > innerHeight - 190) w = Math.max(120, (innerHeight - 190) * aspect);
    const title = document.createElement('div');
    title.style.cssText = 'font-weight:700;font-size:20px;margin-bottom:4px';
    title.textContent = choices.question;
    const hint = document.createElement('div');
    hint.style.cssText = 'opacity:.7;margin-bottom:14px';
    hint.textContent = 'Each one is your game with that change. Try them, then pick one.';
    const row = document.createElement('div');
    row.style.cssText = `display:flex;flex-wrap:wrap;justify-content:center;gap:${gap}px`;
    const pick = async (/** @type {number} */ picked) => {
        panel.style.pointerEvents = 'none';
        panel.style.opacity = '.5';
        await fetch('/__kit/choices', { method: 'POST', body: JSON.stringify({ picked }) });
    };
    choices.options.forEach((option, i) => {
        const card = document.createElement('div');
        card.style.cssText = `width:${w}px`;
        const frame = document.createElement('iframe');
        frame.src = `${location.pathname}?try=${i}`;
        frame.style.cssText = `width:${w}px;height:${Math.round(w / aspect)}px;border:0;border-radius:10px;background:#000`;
        const button = document.createElement('button');
        button.textContent = `${i + 1}. ${option.label}`;
        button.style.cssText = 'margin-top:8px;width:100%;padding:9px 10px;border:0;border-radius:10px;background:#3d7cff;color:#fff;'
            + 'font:600 14px system-ui,sans-serif;cursor:pointer';
        button.addEventListener('click', () => pick(i));
        const problem = document.createElement('div');
        problem.className = 'kit-problem';
        problem.style.cssText = 'color:#ffd166;font-size:12px;margin-top:6px;text-align:left';
        card.append(frame, button, problem);
        row.append(card);
    });
    const none = document.createElement('button');
    none.textContent = 'None of these';
    none.style.cssText = 'margin-top:16px;padding:8px 16px;border:1px solid #fff6;border-radius:10px;background:none;color:#fff;cursor:pointer';
    none.addEventListener('click', () => pick(-1));
    panel.append(title, hint, row, none);
    document.body.append(panel);
}

addEventListener('message', (e) => {
    if (typeof e.data?.kitWarning !== 'string') return;
    const box = document.querySelectorAll('#kit-choice .kit-problem')[e.data.option];
    if (box && !box.textContent?.includes(e.data.kitWarning)) box.textContent += `${box.textContent ? '\n' : ''}${e.data.kitWarning}`;
});

/** @typedef {{ left: number, top: number, width: number, height: number }} Box */

/**
 * The game the preview's tools point into: the one in the device frame when a device is picked, else this page's.
 * Points and boxes go in and come out in this page's CSS pixels.
 */
const game = (() => {
    const view = () => {
        const frame = /** @type {HTMLIFrameElement | null} */ (document.querySelector('#kit-device iframe'));
        const w = /** @type {any} */ (frame?.contentWindow);
        if (!frame || !w?.__kitInspect) return { w: /** @type {any} */ (globalThis), x: 0, y: 0, k: 1, rect: null };
        const rect = frame.getBoundingClientRect();
        return { w, x: rect.left, y: rect.top, k: rect.width / frame.offsetWidth, rect };
    };
    /** @typedef {ReturnType<typeof view>} View */
    const inBox = (/** @type {View} */ v, /** @type {Box} */ b) => ({ left: (b.left - v.x) / v.k, top: (b.top - v.y) / v.k, width: b.width / v.k, height: b.height / v.k });
    const outBox = (/** @type {View} */ v, /** @type {Box | null} */ b) => b && { left: v.x + b.left * v.k, top: v.y + b.top * v.k, width: b.width * v.k, height: b.height * v.k };
    const outHits = (/** @type {View} */ v, /** @type {any[]} */ hits) => hits.map((h) => ({ ...h, box: outBox(v, h.box) }));
    const inside = (/** @type {View} */ v, /** @type {number} */ x, /** @type {number} */ y) => !v.rect
        || (x >= v.rect.left && x <= v.rect.right && y >= v.rect.top && y <= v.rect.bottom);
    return {
        inspect(/** @type {number} */ x, /** @type {number} */ y) {
            const v = view();
            return inside(v, x, y) ? outHits(v, v.w.__kitInspect?.((x - v.x) / v.k, (y - v.y) / v.k) ?? []) : [];
        },
        inspectArea(/** @type {Box} */ b) { const v = view(); return outHits(v, v.w.__kitInspectArea?.(inBox(v, b)) ?? []); },
        place(/** @type {number} */ x, /** @type {number} */ y) { const v = view(); return v.w.__kitPlace?.((x - v.x) / v.k, (y - v.y) / v.k); },
        snap(/** @type {Box} */ b, /** @type {number} */ margin) { const v = view(); return /** @type {string} */ (v.w.__kitSnap?.(inBox(v, b), margin / v.k) ?? ''); },
        freeze(/** @type {boolean} */ still) { view().w.__kitFreeze?.(still); },
        find(/** @type {string} */ name) { const v = view(); return /** @type {Box[]} */ ((v.w.__kitFind?.(name) ?? []).map((/** @type {Box} */ b) => outBox(v, b))); },
        assets() { return view().w.__kitAssets?.() ?? []; },
    };
})();

/** Screen sizes in CSS pixels, upright, as browsers' device toolbars list them. ≈: the open fold has no fixed preset. */
/** Arrow of the device list, drawn so it keeps clear of the rounded edge. */
const ARROW = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="6"><path d="M1 1l4 4 4-4" fill="none" stroke="#fff" stroke-width="1.6"/></svg>')}")`;

/**
 * The device picker: shows the game at a phone's, foldable's or tablet's screen size, scaled to fit, like a browser's
 * device toolbar. The choice is kept across reloads.
 */
function devices() {
    const css = (/** @type {HTMLElement} */ el, /** @type {string} */ text) => { el.style.cssText = text; return el; };
    const bar = css(document.createElement('div'), 'position:fixed;top:10px;right:190px;z-index:2147483645;display:flex;gap:6px');
    const pick = /** @type {HTMLSelectElement} */ (css(document.createElement('select'), 'padding:6px 30px 6px 12px;border:0;border-radius:14px;'
        + `appearance:none;-webkit-appearance:none;background:rgba(20,22,32,.82) ${ARROW} no-repeat right 12px center;`
        + 'color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer;max-width:290px'));
    pick.title = 'See the game on a phone, foldable or tablet';
    pick.append(new Option('🖥 Full window', ''));
    /** @type {{ name: string, width: number, height: number }[]} */
    let list = [];
    // Custom size: two boxes for width and height, in CSS pixels as browsers count them.
    const number = (/** @type {string} */ hint) => {
        const input = /** @type {HTMLInputElement} */ (css(document.createElement('input'), 'width:58px;padding:6px 8px;border:0;border-radius:14px;'
            + 'background:rgba(20,22,32,.82);color:#fff;font:600 13px system-ui,sans-serif;text-align:center'));
        Object.assign(input, { type: 'number', min: '200', max: '3000', title: hint });
        input.addEventListener('change', () => {
            saved = { ...saved, w: clamp(Number(customW.value)), h: clamp(Number(customH.value)) };
            frame?.remove();
            frame = null;
            apply();
        });
        return input;
    };
    const clamp = (/** @type {number} */ v) => Math.round(Math.min(3000, Math.max(200, v || 400)));
    const customW = number('Width');
    const customH = number('Height');
    const times = css(document.createElement('span'), 'color:#fff;font:600 13px system-ui,sans-serif;align-self:center;display:none');
    times.textContent = '×';
    const turn = css(document.createElement('button'), 'padding:6px 11px;border:0;border-radius:14px;background:rgba(20,22,32,.82);color:#fff;'
        + 'font:600 13px system-ui,sans-serif;cursor:pointer;display:none');
    turn.textContent = '⟳ Turn';
    turn.title = 'Turn the device sideways';
    bar.append(pick, customW, times, customH, turn);
    const stage = css(document.createElement('div'), 'position:fixed;inset:0;z-index:2147483640;background:#2b2e3a;display:none');
    stage.id = 'kit-device';
    const body = css(document.createElement('div'), 'position:absolute;transform-origin:0 0;border-radius:28px;border:12px solid #0e0f14;'
        + 'box-shadow:0 10px 40px rgba(0,0,0,.5);overflow:hidden;background:#000');
    const caption = css(document.createElement('div'), 'position:absolute;color:#fff9;font:12px system-ui,sans-serif;white-space:nowrap');
    stage.append(body, caption);
    document.body.append(stage, bar);

    let saved = { name: '', turned: false, w: 400, h: 800 };
    try { saved = { ...saved, ...JSON.parse(localStorage.getItem('kit-device') ?? '{}') }; } catch { /* nothing kept */ }
    let left = 0;
    /** @type {HTMLIFrameElement | null} */
    let frame = null;
    const size = () => {
        const found = saved.name === 'custom' ? { width: saved.w, height: saved.h } : list.find((d) => d.name === saved.name);
        if (!found) return null;
        const { width: w, height: h } = found;
        return saved.turned ? { w: h, h: w } : { w, h };
    };
    function layout() {
        const s = size();
        if (!s) return;
        const room = { w: innerWidth - left - 60, h: innerHeight - 120 };
        const k = Math.min(1, room.w / (s.w + 24), room.h / (s.h + 24));
        const x = left + (innerWidth - left - (s.w + 24) * k) / 2;
        const y = 56 + (room.h - (s.h + 24) * k) / 2;
        Object.assign(body.style, { left: `${x}px`, top: `${y}px`, width: `${s.w}px`, height: `${s.h}px`, transform: `scale(${k})` });
        Object.assign(caption.style, { left: `${x}px`, top: `${y + (s.h + 24) * k + 8}px` });
        caption.textContent = `${saved.name === 'custom' ? 'Custom size' : saved.name} · ${s.w}×${s.h} · ${Math.round(k * 100)}%`;
    }
    function apply() {
        const s = size();
        pick.value = s ? saved.name : '';
        turn.style.display = s ? 'block' : 'none';
        const custom = saved.name === 'custom';
        for (const el of [customW, times, customH]) el.style.display = custom ? 'block' : 'none';
        if (custom) { customW.value = String(saved.w); customH.value = String(saved.h); }
        localStorage.setItem('kit-device', JSON.stringify(saved));
        const self = /** @type {any} */ (globalThis);
        if (!s) {
            stage.style.display = 'none';
            frame?.remove();
            frame = null;
            self.__kitFreeze?.(false);
            return;
        }
        self.__kitFreeze?.(true); // the game on this page waits behind the frame
        stage.style.display = 'block';
        if (!frame) {
            frame = /** @type {HTMLIFrameElement} */ (css(document.createElement('iframe'), 'border:0;width:100%;height:100%;display:block;background:#000'));
            frame.src = `${location.pathname}?device=1`;
            body.append(frame);
        }
        layout();
    }
    pick.addEventListener('change', () => { saved = { ...saved, name: pick.value, turned: false }; frame?.remove(); frame = null; apply(); });
    turn.addEventListener('click', () => { saved.turned = !saved.turned; frame?.remove(); frame = null; apply(); });
    addEventListener('resize', layout);
    addEventListener('message', (e) => {
        if (e.source === frame?.contentWindow && e.data?.kitShow) show(e.data.kitShow.text, e.data.kitShow.kind, e.data.kitShow.keep);
    });
    // The page's own game may still be starting: keep holding it for a while.
    let tries = 0;
    const hold = setInterval(() => {
        if (size()) /** @type {any} */ (globalThis).__kitFreeze?.(true);
        if (++tries > 20) clearInterval(hold);
    }, 500);
    // The list comes from the kit (tools/devices.json, Chrome's devices); until it is here only Full window shows.
    fetch('/__kit/devices').then((r) => r.json()).then((/** @type {{ groups: Record<string, typeof list> }} */ data) => {
        for (const [group, devices] of Object.entries(data.groups)) {
            const g = document.createElement('optgroup');
            g.label = group;
            for (const d of devices) g.append(new Option(`${d.name}  ${d.width}×${d.height}`, d.name));
            pick.append(g);
        }
        list = Object.values(data.groups).flat();
    }).catch(() => { /* only Full window and Custom size */ }).finally(() => {
        const g = document.createElement('optgroup');
        g.label = 'Your own';
        g.append(new Option('Custom size…', 'custom'));
        pick.append(g);
        apply();
    });
    return {
        /** Room the assets panel takes on the left. @param {number} px */
        room(px) { left = px; layout(); },
    };
}

/** @typedef {ReturnType<typeof devices>} Devices */
/** @typedef {{ kind: string, value: string, label: string, box: Box | null, settings: { path: string, value: unknown }[] }} Hit */

/**
 * Edit mode: click a spot or drag over an area of the game, see what is there and which setting made it, and tell the
 * AI what to change. The AI gets the spot or area, everything there, and a picture of it.
 */
function editMode() {
    const style = (/** @type {HTMLElement} */ el, /** @type {string} */ css) => { el.style.cssText = css; return el; };
    const div = (/** @type {string} */ css) => style(document.createElement('div'), css);
    const toggle = style(document.createElement('button'), 'position:fixed;top:10px;right:10px;z-index:2147483645;padding:7px 13px;'
        + 'border:0;border-radius:14px;background:rgba(20,22,32,.82);color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer');
    toggle.textContent = '✎ Edit';
    toggle.title = 'Click something in the game, or drag over an area, and say what to change';
    const layer = div('position:fixed;inset:0;z-index:2147483644;cursor:crosshair;display:none;touch-action:none');
    const outline = div('position:fixed;pointer-events:none;border:2px solid #3d7cff;border-radius:6px;display:none');
    const area = div('position:fixed;pointer-events:none;border:2px dashed #ff2d55;background:rgba(255,45,85,.12);display:none');
    const pin = div('position:fixed;z-index:2147483645;pointer-events:none;width:22px;height:22px;margin:-13px 0 0 -13px;border:3px solid #ff2d55;border-radius:50%;'
        + 'box-shadow:0 0 0 2px #fff;display:none');
    const tip = div('position:fixed;pointer-events:none;padding:3px 8px;border-radius:8px;background:#3d7cff;'
        + 'color:#fff;font:600 12px system-ui,sans-serif;display:none;white-space:nowrap');
    const card = div('position:fixed;z-index:2147483646;width:min(340px,90vw);padding:12px;border-radius:12px;'
        + 'background:rgba(20,22,32,.96);color:#fff;font:14px/1.35 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.4);display:none');
    layer.append(outline, area, tip);
    document.body.append(layer, pin, card, toggle);
    let on = false;
    /** @type {{ x: number, y: number } | null} */
    let down = null;

    const look = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Hit[]} */ (game.inspect(x, y));
    const box = (/** @type {HTMLElement} */ el, /** @type {Box} */ b, pad = 0) => Object.assign(el.style, {
        display: 'block', left: `${b.left - pad}px`, top: `${b.top - pad}px`, width: `${b.width + pad * 2}px`, height: `${b.height + pad * 2}px`,
    });
    const hideMarks = () => { outline.style.display = area.style.display = pin.style.display = tip.style.display = 'none'; };
    /** The outline around a thing; the background has none, the whole game is the background. */
    const mark = (/** @type {Hit} */ h) => { if (h.box) box(outline, h.box, 3); else outline.style.display = 'none'; };
    const set = (/** @type {boolean} */ v) => {
        on = v;
        layer.style.display = on ? 'block' : 'none';
        card.style.display = 'none';
        hideMarks();
        toggle.textContent = on ? '✕ Done' : '✎ Edit';
        game.freeze(on); // the game holds still while the user points
        if (on) show('Edit mode: the game is paused. Click something, or drag over an area, and say what to change', 'busy');
    };
    toggle.addEventListener('click', () => set(!on));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) set(false); });

    /** @param {number} x @param {number} y */
    const corner = (x, y) => ({ left: Math.min(x, /** @type {any} */ (down).x), top: Math.min(y, /** @type {any} */ (down).y),
        width: Math.abs(x - /** @type {any} */ (down).x), height: Math.abs(y - /** @type {any} */ (down).y) });
    const dragging = (/** @type {number} */ x, /** @type {number} */ y) => down && Math.hypot(x - down.x, y - down.y) > 10;
    layer.addEventListener('pointerdown', (e) => {
        if (card.style.display !== 'none') { card.style.display = 'none'; hideMarks(); return; }
        down = { x: e.clientX, y: e.clientY };
        layer.setPointerCapture(e.pointerId);
    });
    layer.addEventListener('pointermove', (e) => {
        if (card.style.display !== 'none') return;
        if (dragging(e.clientX, e.clientY)) {
            outline.style.display = tip.style.display = 'none';
            box(area, corner(e.clientX, e.clientY));
            return;
        }
        const [h] = look(e.clientX, e.clientY);
        if (!h) return;
        mark(h);
        Object.assign(tip.style, { display: 'block', left: `${Math.min(e.clientX + 14, innerWidth - 220)}px`, top: `${e.clientY + 14}px` });
        tip.textContent = h.label;
    });
    layer.addEventListener('pointerup', (e) => {
        if (!down) return;
        const dragged = dragging(e.clientX, e.clientY);
        const rect = corner(e.clientX, e.clientY);
        down = null;
        if (dragged) askArea(rect);
        else askSpot(e.clientX, e.clientY);
    });

    /**
     * The card: a title, what is there, a box for what to change. `send` gets the words and posts the request.
     * @param {number} x @param {number} y where to put the card @param {(HTMLElement | string)[]} top @param {(text: string) => object} request
     * @param {{ value?: string, onClose?: () => void, note?: string }} [more] words already in the box; what to do when the card goes
     */
    function cardAt(x, y, top, request, { value = '', onClose, note: noteText = 'The AI also gets a picture of the part marked in red.' } = {}) {
        tip.style.display = 'none';
        card.replaceChildren(...top);
        const input = /** @type {HTMLTextAreaElement} */ (style(document.createElement('textarea'), 'width:100%;box-sizing:border-box;height:58px;'
            + 'border-radius:8px;border:0;padding:7px;font:14px system-ui,sans-serif;resize:vertical'));
        input.placeholder = 'What should change? e.g. "make it gold", "bigger", "put a coin here"';
        input.value = value;
        const send = style(document.createElement('button'), 'margin-top:8px;padding:8px 14px;border:0;border-radius:9px;background:#3d7cff;color:#fff;'
            + 'font:600 14px system-ui,sans-serif;cursor:pointer');
        send.textContent = 'Send to the AI';
        const cancel = style(document.createElement('button'), 'margin:8px 0 0 8px;padding:8px 12px;border:1px solid #fff5;border-radius:9px;background:none;'
            + 'color:#fff;cursor:pointer');
        cancel.textContent = 'Cancel';
        const close = () => { card.style.display = 'none'; hideMarks(); onClose?.(); };
        cancel.addEventListener('click', close);
        const submit = async () => {
            const text = input.value.trim();
            if (!text) return input.focus();
            await fetch('/__kit/edits', { method: 'POST', body: JSON.stringify({ ...request(text), text }) });
            close();
        };
        send.addEventListener('click', submit);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } });
        const note = div('opacity:.6;font-size:11px;margin-top:8px');
        note.textContent = noteText;
        card.append(input, send, cancel, note);
        const left = Math.max(8, Math.min(x - 170, innerWidth - 348));
        const topY = y + 250 < innerHeight ? y + 16 : Math.max(8, y - 266);
        Object.assign(card.style, { display: 'block', left: `${left}px`, top: `${topY}px` });
        input.focus();
        input.select();
    }

    /** @param {string} text @param {string} [css] */
    const line = (text, css = '') => { const d = div(css); d.textContent = text; return d; };
    const where = (/** @type {Hit} */ h) => (h.settings.length ? `Set in game.json: ${h.settings.map((s) => s.path).join(', ')}` : 'Made by the game itself');
    /** @param {Hit} h */
    const brief = ({ box: _, ...h }) => h;

    /** A click: the spot, the thing picked from what is there, the others. @param {number} x @param {number} y @param {number} [i] */
    function askSpot(x, y, i = 0) {
        const hits = look(x, y);
        if (!hits.length) return;
        const h = hits[i];
        mark(h);
        Object.assign(pin.style, { display: 'block', left: `${x}px`, top: `${y}px` });
        const parts = [line(h.label, 'font-weight:700;margin-bottom:4px'), line(where(h), 'opacity:.75;font-size:12px;margin-bottom:8px')];
        if (hits.length > 1) {
            const also = div('font-size:12px;margin-bottom:8px');
            also.append('Also here: ');
            hits.forEach((o, j) => {
                if (j === i) return;
                const link = style(document.createElement('a'), 'color:#9fd8ff;cursor:pointer;margin-right:8px;text-decoration:underline');
                link.textContent = o.label;
                link.addEventListener('click', () => askSpot(x, y, j));
                also.append(link);
            });
            parts.push(also);
        }
        cardAt(x, y, parts, () => ({
            spot: game.place(x, y),
            target: brief(h),
            others: hits.filter((_, j) => j !== i).map(brief),
            picture: game.snap({ left: x, top: y, width: 0, height: 0 }, 130),
        }));
    }

    /** A drag: the area and everything in it. @param {Box} rect */
    function askArea(rect) {
        box(area, rect);
        outline.style.display = 'none';
        const hits = /** @type {Hit[]} */ (game.inspectArea(rect));
        const things = hits.filter((h) => h.kind !== 'background');
        const parts = [line(things.length ? `This area: ${things.length} thing${things.length > 1 ? 's' : ''} in it` : 'This area: only background', 'font-weight:700;margin-bottom:4px')];
        if (things.length) parts.push(line(things.slice(0, 6).map((h) => h.label).join(' · ') + (things.length > 6 ? ' …' : ''), 'opacity:.75;font-size:12px;margin-bottom:8px'));
        const centre = { x: rect.left + rect.width / 2, y: rect.top + rect.height };
        cardAt(centre.x, centre.y, parts, () => ({
            area: { from: game.place(rect.left, rect.top), to: game.place(rect.left + rect.width, rect.top + rect.height) },
            inside: hits.map(brief),
            picture: game.snap(rect, 60),
        }));
    }

    return {
        cardAt, line, where, brief,
        /** Whether edit mode is on, which holds the game still. */
        isOn: () => on,
        /** Marks a spot with the red pin. @param {number} x @param {number} y */
        pinAt: (x, y) => Object.assign(pin.style, { display: 'block', left: `${x}px`, top: `${y}px` }),
    };
}

/** @typedef {ReturnType<typeof editMode>} Edit */
/** @typedef {Hit & { thumb: string }} Asset */

/**
 * The assets panel: every picture the game can show, at the side of the preview. Click one to see where it is in the
 * game, ask the AI to change it, or drag it into the game to say where one should go.
 * @param {Edit} edit @param {Devices} device
 */
function assetsPanel(edit, device) {
    const div = (/** @type {string} */ css) => { const d = document.createElement('div'); d.style.cssText = css; return d; };
    const toggle = document.createElement('button');
    toggle.style.cssText = 'position:fixed;top:10px;right:92px;z-index:2147483645;padding:7px 13px;border:0;border-radius:14px;'
        + 'background:rgba(20,22,32,.82);color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer';
    toggle.textContent = '▦ Assets';
    toggle.title = 'Every picture in this game: click to find it, drag it into the game to place it';
    const panel = div('position:fixed;left:0;top:0;bottom:0;width:236px;z-index:2147483645;overflow-y:auto;padding:12px 10px 60px;'
        + 'box-sizing:border-box;background:rgba(20,22,32,.95);color:#fff;font:13px/1.3 system-ui,sans-serif;display:none');
    document.body.append(panel, toggle);
    /** @type {HTMLElement[]} */
    let flashes = [];

    const freeze = (/** @type {boolean} */ still) => { if (!edit.isOn()) game.freeze(still); };

    /** Outlines every place a picture is shown now, for a moment. @param {Asset} a */
    function flash(a) {
        flashes.forEach((f) => f.remove());
        const boxes = /** @type {{ left: number, top: number, width: number, height: number }[]} */ (game.find(a.value));
        if (!boxes.length) return show(`${a.value} is not on the screen right now`, 'info');
        flashes = boxes.map((b) => {
            const f = div(`position:fixed;pointer-events:none;z-index:2147483644;border:3px solid #ffd166;border-radius:8px;left:${b.left - 4}px;`
                + `top:${b.top - 4}px;width:${b.width + 2}px;height:${b.height + 2}px;box-shadow:0 0 12px #ffd166;transition:opacity .5s`);
            document.body.append(f);
            return f;
        });
        const these = flashes;
        setTimeout(() => these.forEach((f) => { f.style.opacity = '0'; }), 1300);
        setTimeout(() => these.forEach((f) => f.remove()), 1900);
    }

    /** Drags a picture out of the panel; dropped on the game, the card asks what to do there. @param {Asset} a @param {PointerEvent} start */
    function drag(a, start) {
        const ghost = /** @type {HTMLImageElement} */ (document.createElement('img'));
        ghost.src = a.thumb;
        ghost.style.cssText = 'position:fixed;width:72px;height:72px;object-fit:contain;margin:-36px 0 0 -36px;pointer-events:none;'
            + 'z-index:2147483647;opacity:.9;filter:drop-shadow(0 3px 6px rgba(0,0,0,.4));display:none';
        document.body.append(ghost);
        let moved = false;
        const move = (/** @type {PointerEvent} */ e) => {
            if (!moved && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 6) return;
            if (!moved) { moved = true; freeze(true); ghost.style.display = 'block'; }
            Object.assign(ghost.style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
        };
        const up = (/** @type {PointerEvent} */ e) => {
            removeEventListener('pointermove', move);
            removeEventListener('pointerup', up);
            ghost.remove();
            if (!moved) return flash(a);
            if (e.clientX < panel.getBoundingClientRect().right) return freeze(false); // dropped back on the panel
            drop(a, e.clientX, e.clientY);
        };
        addEventListener('pointermove', move);
        addEventListener('pointerup', up);
    }

    /** @param {Asset} a @param {number} x @param {number} y */
    function drop(a, x, y) {
        edit.pinAt(x, y);
        const here = /** @type {Hit[]} */ (game.inspect(x, y));
        const top = [edit.line(`Put ${a.value} here`, 'font-weight:700;margin-bottom:4px')];
        const thing = here.find((h) => h.kind !== 'background');
        if (thing) top.push(edit.line(`Here now: ${thing.label}`, 'opacity:.75;font-size:12px;margin-bottom:8px'));
        const { thumb, ...asset } = a;
        edit.cardAt(x, y, top, () => ({
            asset: edit.brief(asset),
            spot: game.place(x, y),
            others: here.map(edit.brief),
            picture: game.snap({ left: x, top: y, width: 0, height: 0 }, 130),
        }), { value: 'Put one here', onClose: () => freeze(false) });
    }

    /** @param {Asset} a @param {HTMLElement} row */
    function ask(a, row) {
        const r = row.getBoundingClientRect();
        const { thumb, ...asset } = a;
        edit.cardAt(r.right + 180, r.top - 10, [edit.line(a.label, 'font-weight:700;margin-bottom:4px'),
            edit.line(edit.where(a), 'opacity:.75;font-size:12px;margin-bottom:8px')], () => ({ asset: edit.brief(asset), picture: thumb }));
    }

    /** A picture as a PNG for the AI to look at. @param {HTMLImageElement} img @returns {string} */
    function png(img) {
        const c = document.createElement('canvas');
        c.width = c.height = 160;
        const k = Math.min(160 / (img.naturalWidth || 160), 160 / (img.naturalHeight || 160));
        const w = (img.naturalWidth || 160) * k;
        const h = (img.naturalHeight || 160) * k;
        c.getContext('2d')?.drawImage(img, (160 - w) / 2, (160 - h) / 2, w, h);
        return c.toDataURL('image/png');
    }

    /** Opens, under a row, other versions of its picture the asset engine makes: click one to ask for it.
     * @param {Asset} a @param {HTMLElement} r @param {HTMLButtonElement} button */
    async function variants(a, r, button) {
        const open = /** @type {HTMLElement | null} */ (r.nextElementSibling);
        if (open?.dataset.variants) { open.remove(); button.style.background = 'none'; return; }
        button.style.background = '#fff2';
        const box = div('margin:0 4px 8px 4px;padding:8px;border-radius:9px;background:rgba(255,255,255,.06)');
        box.dataset.variants = a.value;
        box.append(edit.line('Asking the asset engine…', 'opacity:.7;font-size:12px'));
        r.after(box);
        /** @type {{ groups: { title: string, kind: string, items: { name: string, file: string }[] }[], problems: string[] }} */
        let found;
        try {
            found = await (await fetch(`/__kit/variants?name=${encodeURIComponent(a.value)}`)).json();
        } catch { found = { groups: [], problems: ['The preview server did not answer.'] }; }
        if (!box.isConnected) return;
        box.replaceChildren();
        if (!found.groups.length) box.append(edit.line(found.problems[0] ?? 'The asset engine has no other versions of it.', 'opacity:.75;font-size:12px'));
        for (const g of found.groups) {
            box.append(edit.line(g.title, 'opacity:.75;font-size:11px;margin:4px 0 4px'));
            const grid = div('display:grid;grid-template-columns:repeat(4,1fr);gap:4px');
            for (const item of g.items) {
                const img = document.createElement('img');
                img.src = `/__kit/variant/${encodeURIComponent(item.file)}`;
                img.title = item.name;
                img.draggable = false;
                img.style.cssText = 'width:100%;aspect-ratio:1;object-fit:contain;padding:3px;box-sizing:border-box;border-radius:7px;'
                    + 'background:rgba(255,255,255,.07);cursor:pointer';
                img.addEventListener('pointerenter', () => { img.style.background = 'rgba(255,255,255,.2)'; });
                img.addEventListener('pointerleave', () => { img.style.background = 'rgba(255,255,255,.07)'; });
                img.addEventListener('click', () => pick(a, item.name, g.kind, img));
                grid.append(img);
            }
            box.append(grid);
        }
    }

    /** @param {Asset} a @param {string} name @param {string} kind @param {HTMLImageElement} img */
    function pick(a, name, kind, img) {
        const r = img.getBoundingClientRect();
        const both = div('display:flex;align-items:center;gap:8px;margin:2px 0 8px');
        const now = document.createElement('img');
        now.src = a.thumb;
        const next = document.createElement('img');
        next.src = img.src;
        for (const i of [now, next]) i.style.cssText = 'width:52px;height:52px;object-fit:contain;background:rgba(255,255,255,.08);border-radius:8px';
        both.append(now, edit.line('→', 'font-size:18px;opacity:.7'), next);
        const { thumb, ...asset } = a;
        edit.cardAt(r.right + 180, r.top - 10, [edit.line(`Use ${name} instead of ${a.value}`, 'font-weight:700;margin-bottom:4px'), both,
            edit.line(edit.where(a), 'opacity:.75;font-size:12px;margin-bottom:8px')],
        () => ({ asset: edit.brief(asset), swap: { name, kind }, picture: png(img) }), { value: 'Use this one instead', note: 'The AI also gets a picture of the one you picked.' });
    }

    /** @param {Asset} a */
    function row(a) {
        const r = div('display:flex;align-items:center;gap:8px;padding:5px;border-radius:9px;cursor:grab;user-select:none');
        r.addEventListener('pointerenter', () => { r.style.background = 'rgba(255,255,255,.08)'; });
        r.addEventListener('pointerleave', () => { r.style.background = 'none'; });
        const img = document.createElement('img');
        img.src = a.thumb;
        img.draggable = false;
        img.style.cssText = 'width:44px;height:44px;object-fit:contain;flex:none;background:rgba(255,255,255,.06);border-radius:8px';
        const words = div('flex:1;min-width:0;overflow:hidden');
        words.append(edit.line(a.value, 'font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'),
            edit.line(a.settings.map((s) => s.path).join(', ') || 'made by the game type', 'opacity:.6;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'));
        const askButton = document.createElement('button');
        askButton.textContent = 'Ask';
        askButton.title = 'Tell the AI what to change about it';
        askButton.style.cssText = 'flex:none;padding:4px 8px;border:1px solid #fff4;border-radius:8px;background:none;color:#9fd8ff;cursor:pointer;font-size:12px';
        askButton.addEventListener('pointerdown', (e) => e.stopPropagation());
        askButton.addEventListener('click', () => ask(a, r));
        const more = document.createElement('button');
        more.textContent = 'Variants';
        more.title = 'Other colours and similar pictures from the asset engine: pick one to use instead';
        more.style.cssText = askButton.style.cssText;
        more.addEventListener('pointerdown', (e) => e.stopPropagation());
        more.addEventListener('click', () => variants(a, r, more));
        const buttons = div('display:flex;flex-direction:column;gap:3px;flex:none');
        buttons.append(askButton, more);
        r.append(img, words, buttons);
        r.addEventListener('pointerdown', (e) => { e.preventDefault(); drag(a, e); });
        return r;
    }

    function fill() {
        const all = /** @type {Asset[]} */ (game.assets());
        const set = all.filter((a) => a.settings.length);
        const made = all.filter((a) => !a.settings.length);
        const title = edit.line('Assets in this game', 'font-weight:700;font-size:15px;margin:2px 4px 2px');
        const hint = edit.line('Click to find it in the game. Drag it into the game to say where one should go. Variants shows other versions to pick from.', 'opacity:.65;font-size:12px;margin:0 4px 10px');
        panel.replaceChildren(title, hint, ...set.map(row));
        if (made.length) {
            const more = document.createElement('details');
            const summary = document.createElement('summary');
            summary.textContent = `Made by the game type (${made.length})`;
            summary.style.cssText = 'cursor:pointer;opacity:.75;margin:10px 4px 6px';
            more.append(summary, ...made.map(row));
            panel.append(more);
        }
        if (!all.length) panel.append(edit.line('The game has not started yet.', 'opacity:.7;margin:4px'));
    }

    toggle.addEventListener('click', () => {
        const open = panel.style.display === 'none';
        panel.style.display = open ? 'block' : 'none';
        toggle.style.background = open ? '#3d7cff' : 'rgba(20,22,32,.82)';
        device.room(open ? 236 : 0);
        if (open) fill();
    });
}

if (!inChoice && !inDevice) {
    const start = () => assetsPanel(editMode(), devices());
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
    import.meta.hot?.on('kit:choices', (/** @type {Choices | null} */ d) => choose(d));
    try {
        const { status, changed } = await (await fetch('/__kit/preview')).json();
        if (status) show(status, 'busy', true);
        if (changed) show(`Updated: ${changed}`, 'info', true);
        const choices = await (await fetch('/__kit/choices')).json();
        if (choices) {
            if (document.readyState === 'loading') await new Promise((r) => addEventListener('DOMContentLoaded', r));
            choose(choices);
        }
    } catch { /* the server is restarting */ }
}
