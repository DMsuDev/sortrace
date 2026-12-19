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

/** One rounded bar per value, height proportional to the value. Values are a permutation of 1..n. */
export function drawBars(ctx, width, height, values, states, colors) {
    const n = values.length;
    const slot = width / n;
    const gap = n <= 128 ? Math.max(1, slot * 0.18) : 0;
    const radius = Math.min(3, slot / 3);
    for (let i = 0; i < n; ++i) {
        const h = (values[i] / n) * (height - 2);
        ctx.fillStyle = stateColor(states[i], colors);
        ctx.beginPath();
        ctx.roundRect(i * slot + gap / 2, height - h, Math.max(0.5, slot - gap), h, [radius, radius, 0, 0]);
        ctx.fill();
    }
}

/** Cold to hot for t in [0, 1]: blue for small values, through green, to orange for large ones. */
export function heat(t) {
    return `hsl(${Math.round(255 - t * 225)} 72% ${Math.round(52 + t * 6)}%)`;
}

const isActive = (state) => state === STATE.compare || state === STATE.write || state === STATE.mark;

/** A grid of cells coloured by value, tight together. Active cells get an outline in their state colour. */
export function drawHeatmap(ctx, width, height, values, states, colors) {
    const n = values.length;
    const cols = Math.ceil(Math.sqrt((n * width) / height));
    const rows = Math.ceil(n / cols);
    const cw = width / cols;
    const ch = height / rows;
    const gap = 1;
    const outline = 2.5;
    for (let i = 0; i < n; ++i) {
        const x = (i % cols) * cw;
        const y = Math.floor(i / cols) * ch;
        ctx.fillStyle = heat(values[i] / n);
        ctx.beginPath();
        ctx.roundRect(x + gap / 2, y + gap / 2, cw - gap, ch - gap, 2);
        ctx.fill();
        if (isActive(states[i])) {
            const inset = gap / 2 + outline / 2;
            ctx.strokeStyle = stateColor(states[i], colors);
            ctx.lineWidth = outline;
            ctx.beginPath();
            ctx.roundRect(x + inset, y + inset, cw - 2 * inset, ch - 2 * inset, 2);
            ctx.stroke();
        }
    }
}

/** A ring of wedges coloured by value: a sorted run is a smooth colour wheel. Active wedges stick out. */
export function drawCircle(ctx, width, height, values, states, colors) {
    const n = values.length;
    const cx = width / 2;
    const cy = height / 2;
    const outer = Math.min(width, height) / 2 - 8;
    const inner = outer * 0.32;
    const step = (Math.PI * 2) / n;
    const overlap = 0.004; // Hides hairline seams between neighbouring wedges.
    for (let i = 0; i < n; ++i) {
        const a0 = i * step - Math.PI / 2;
        const a1 = a0 + step + overlap;
        const active = isActive(states[i]);
        ctx.fillStyle = active ? stateColor(states[i], colors) : heat(values[i] / n);
        ctx.beginPath();
        ctx.arc(cx, cy, active ? outer + 6 : outer, a0, a1);
        ctx.arc(cx, cy, inner, a1, a0, true);
        ctx.closePath();
        ctx.fill();
    }
}
