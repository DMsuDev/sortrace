// Pure drawing functions: each one paints a run's values and slot states on a 2D canvas.
// They read what the wasm Run exposes and never change it.

// Slot states written by Run::states() in web/src/bindings.cpp. Keep the two in sync.
export const STATE = { idle: 0, settled: 1, compare: 2, write: 3, mark: 4 };

/** Matches the canvas backing store to its CSS size and pixel ratio, clears it, returns the context and CSS size. */
export function fitCanvas(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height };
}

function stateColor(state, colors) {
    switch (state) {
        case STATE.settled: return colors.settled;
        case STATE.compare: return colors.compare;
        case STATE.write: return colors.write;
        case STATE.mark: return colors.mark;
        default: return colors.idle;
    }
}

const isActive = (state) => state === STATE.compare || state === STATE.write || state === STATE.mark;

// ---- Afterglow: where the algorithm just was ----
// Presentation only. It looks at the states the run reports and never feeds anything back into it.

/** Seconds for a trail to fade to half. About 350 ms until it is gone. */
export const GLOW_HALF_LIFE = 0.1;

/** Per-slot trail memory for one canvas: how bright each slot still glows, and in which state colour. */
export function createFx(n) {
    return { glow: new Float32Array(n), hue: new Uint8Array(n) };
}

/**
 * Advances the trail by @p dt seconds. A slot that is active now glows at full strength in its state colour;
 * every other slot fades. Returns true while some trail is still fading, so the caller knows to draw again.
 * A half life of 0 removes trails at once (reduced motion).
 */
export function decayGlow(glow, hue, states, dt, halfLife = GLOW_HALF_LIFE) {
    const keep = halfLife > 0 ? 2 ** (-dt / halfLife) : 0;
    let fading = false;
    for (let i = 0; i < glow.length; ++i) {
        if (isActive(states[i])) {
            glow[i] = 1;
            hue[i] = states[i];
            continue;
        }
        if (glow[i] === 0)
            continue;
        glow[i] *= keep;
        if (glow[i] < 0.03)
            glow[i] = 0;
        else
            fading = true;
    }
    return fading;
}

/** A #rrggbb colour with an opacity, as a canvas colour. */
function alpha(hex, a) {
    const c = parseInt(hex.slice(1, 7), 16);
    return `rgb(${(c >> 16) & 255} ${(c >> 8) & 255} ${c & 255} / ${a})`;
}

/** One soft vertical gradient per state colour: full strength at the top, a little quieter at the base. */
function stateFills(ctx, height, colors) {
    return [colors.idle, colors.settled, colors.compare, colors.write, colors.mark].map((hex) => {
        const g = ctx.createLinearGradient(0, 0, 0, height);
        g.addColorStop(0, alpha(hex, 1));
        g.addColorStop(1, alpha(hex, 0.78));
        return g;
    });
}

const GLOW_BLUR = 12;

/** The hairline the bars stand on, with a scale of ticks under it when there is room for them. */
function drawBaseline(ctx, width, base, n, slot, colors, ticks) {
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, base + 0.5);
    ctx.lineTo(width, base + 0.5);
    if (ticks) {
        let step = 1;
        while (slot * step < 28)
            step *= 2;
        for (let i = 0, k = 0; i < n; i += step, ++k) {
            const x = Math.round(i * slot + slot / 2) + 0.5;
            ctx.moveTo(x, base + 1);
            ctx.lineTo(x, base + (k % 4 === 0 ? 8 : 5));
        }
    }
    ctx.stroke();
}

/** One rounded bar per value, height proportional to the value. Values are a permutation of 1..n. */
export function drawBars(ctx, width, height, values, states, colors, fx) {
    const n = values.length;
    const pad = height >= 200 ? 16 : 0; // Room for the scale under the baseline, on the big stage only.
    const base = height - pad - 1;
    const slot = width / n;
    const gap = n <= 128 ? Math.max(1, slot * 0.18) : 0;
    const barWidth = Math.max(0.5, slot - gap);
    const radius = Math.min(4, barWidth / 2);
    // The small race charts are too short to show a gradient, and plain colours are much cheaper to fill.
    const fills = pad > 0 ? stateFills(ctx, height, colors) : [colors.idle, colors.settled, colors.compare, colors.write, colors.mark];
    drawBaseline(ctx, width, base, n, slot, colors, pad > 0);
    // One fill per bar on purpose: a single path of hundreds of rounded corners is several times slower to
    // rasterize than the same bars filled one by one.
    const bar = (i) => {
        const h = (values[i] / n) * (base - 2);
        ctx.beginPath();
        ctx.roundRect(i * slot + gap / 2, base - h, barWidth, h, [radius, radius, 0, 0]);
    };
    for (let i = 0; i < n; ++i) {
        if (isActive(states[i]))
            continue;
        ctx.fillStyle = fills[states[i]];
        bar(i);
        ctx.fill();
        if (fx && fx.glow[i] > 0) {
            ctx.fillStyle = alpha(stateColor(fx.hue[i], colors), fx.glow[i] * 0.55);
            ctx.fill();
        }
    }
    // The active bars come last, with their glow, so it spills over their neighbours.
    for (let i = 0; i < n; ++i) {
        if (!isActive(states[i]))
            continue;
        ctx.shadowColor = stateColor(states[i], colors);
        ctx.shadowBlur = GLOW_BLUR;
        ctx.fillStyle = fills[states[i]];
        bar(i);
        ctx.fill();
    }
    ctx.shadowBlur = 0;
}

/** The colour of a value, t in [0, 1], along the --ramp-low, --ramp-mid and --ramp-high hex colours. */
export function rampColor(t, ramp) {
    const half = t < 0.5 ? 0 : 1;
    const f = t * 2 - half;
    const channel = (hex, i) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
    const mix = (i) => Math.round(channel(ramp[half], i) * (1 - f) + channel(ramp[half + 1], i) * f);
    return `rgb(${mix(0)} ${mix(1)} ${mix(2)})`;
}

/** A grid of cells coloured by value, tight together. Active cells get an outline in their state colour. */
export function drawHeatmap(ctx, width, height, values, states, colors, fx) {
    const n = values.length;
    const cols = Math.ceil(Math.sqrt((n * width) / height));
    const rows = Math.ceil(n / cols);
    const cw = width / cols;
    const ch = height / rows;
    const gap = 1;
    const outline = 2.5;
    const radius = Math.min(3, cw / 3, ch / 3);
    const inset = gap / 2 + outline / 2;
    const cell = (i) => [(i % cols) * cw, Math.floor(i / cols) * ch];
    const ring = (x, y) => {
        ctx.beginPath();
        ctx.roundRect(x + inset, y + inset, cw - 2 * inset, ch - 2 * inset, 2);
    };
    for (let i = 0; i < n; ++i) {
        const [x, y] = cell(i);
        ctx.fillStyle = rampColor(values[i] / n, colors.ramp);
        ctx.beginPath();
        ctx.roundRect(x + gap / 2, y + gap / 2, cw - gap, ch - gap, radius);
        ctx.fill();
        if (fx && fx.glow[i] > 0 && !isActive(states[i])) {
            // The outline an active cell had a moment ago, fading out.
            ctx.strokeStyle = alpha(stateColor(fx.hue[i], colors), fx.glow[i] * 0.9);
            ctx.lineWidth = outline;
            ring(x, y);
            ctx.stroke();
        }
    }
    for (let i = 0; i < n; ++i) {
        if (!isActive(states[i]))
            continue;
        const [x, y] = cell(i);
        // A paper-coloured halo inside the outline keeps it apart from any value of the ramp.
        ctx.strokeStyle = colors.page;
        ctx.lineWidth = outline;
        if (cw > 5 * outline && ch > 5 * outline) {
            ctx.beginPath();
            ctx.roundRect(x + inset + outline, y + inset + outline, cw - 2 * (inset + outline), ch - 2 * (inset + outline), 1);
            ctx.stroke();
        }
        ctx.shadowColor = stateColor(states[i], colors);
        ctx.shadowBlur = GLOW_BLUR * 0.7;
        ctx.strokeStyle = stateColor(states[i], colors);
        ring(x, y);
        ctx.stroke();
    }
    ctx.shadowBlur = 0;
}

/** A ring of wedges coloured by value: a sorted run is a smooth colour wheel. Active wedges stick out. */
export function drawCircle(ctx, width, height, values, states, colors, fx) {
    const n = values.length;
    const cx = width / 2;
    const cy = height / 2;
    const outer = Math.min(width, height) / 2 - 10;
    const inner = outer * 0.32;
    const step = (Math.PI * 2) / n;
    const seams = n <= 64; // Few wedges get a paper-coloured seam; many are kept tight and overlap a hair.
    const overlap = seams ? 0 : 0.004;
    const wedge = (i, radius) => {
        const a0 = i * step - Math.PI / 2;
        const a1 = a0 + step + overlap;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, a0, a1);
        ctx.arc(cx, cy, inner, a1, a0, true);
        ctx.closePath();
    };
    for (let i = 0; i < n; ++i) {
        if (isActive(states[i]))
            continue;
        ctx.fillStyle = rampColor(values[i] / n, colors.ramp);
        wedge(i, outer);
        ctx.fill();
        if (seams) {
            ctx.strokeStyle = colors.page;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        if (fx && fx.glow[i] > 0) {
            ctx.fillStyle = alpha(stateColor(fx.hue[i], colors), fx.glow[i] * 0.7);
            wedge(i, outer + 6 * fx.glow[i]);
            ctx.fill();
        }
    }
    // A little shade towards the hub gives the ring some volume.
    const shade = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
    shade.addColorStop(0, 'rgb(0 0 0 / 0.2)');
    shade.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, outer, 0, Math.PI * 2);
    ctx.arc(cx, cy, inner, 0, Math.PI * 2, true);
    ctx.fill();
    for (let i = 0; i < n; ++i) {
        if (!isActive(states[i]))
            continue;
        ctx.shadowColor = stateColor(states[i], colors);
        ctx.shadowBlur = GLOW_BLUR;
        ctx.fillStyle = stateColor(states[i], colors);
        wedge(i, outer + 6);
        ctx.fill();
    }
    ctx.shadowBlur = 0;
}
