// Tests of the drawing helpers in web/views.js. They need no wasm and no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATE, createFx, decayGlow, drawBars, drawCircle, drawHeatmap, rampColor } from '../views.js';

const states = (...codes) => Uint8Array.from(codes);

test('an active slot glows at full strength in its state colour', () => {
    const { glow, hue } = createFx(3);
    decayGlow(glow, hue, states(STATE.idle, STATE.write, STATE.mark), 0.016);
    assert.deepEqual([...glow], [0, 1, 1]);
    assert.deepEqual([...hue], [0, STATE.write, STATE.mark]);
});

test('a trail halves after one half life and keeps its colour', () => {
    const { glow, hue } = createFx(2);
    decayGlow(glow, hue, states(STATE.compare, STATE.idle), 0.016);
    const fading = decayGlow(glow, hue, states(STATE.idle, STATE.idle), 0.1, 0.1);
    assert.equal(fading, true);
    assert.ok(Math.abs(glow[0] - 0.5) < 1e-6);
    assert.equal(hue[0], STATE.compare);
    assert.equal(glow[1], 0);
});

test('a trail ends, and then nothing is left to redraw', () => {
    const { glow, hue } = createFx(1);
    decayGlow(glow, hue, states(STATE.write), 0.016);
    let fading = true;
    for (let frames = 0; fading && frames < 100; ++frames)
        fading = decayGlow(glow, hue, states(STATE.idle), 0.016);
    assert.equal(fading, false);
    assert.equal(glow[0], 0);
});

test('an active slot alone is not a fading trail, so a paused run does not redraw', () => {
    const { glow, hue } = createFx(2);
    assert.equal(decayGlow(glow, hue, states(STATE.compare, STATE.idle), 0.016), false);
});

test('a half life of 0 removes trails at once (reduced motion)', () => {
    const { glow, hue } = createFx(1);
    decayGlow(glow, hue, states(STATE.mark), 0.016);
    assert.equal(decayGlow(glow, hue, states(STATE.idle), 0.016, 0), false);
    assert.equal(glow[0], 0);
});

test('rampColor goes from the first colour to the last', () => {
    const ramp = ['#000000', '#808080', '#ffffff'];
    assert.equal(rampColor(0, ramp), 'rgb(0 0 0)');
    assert.equal(rampColor(0.5, ramp), 'rgb(128 128 128)');
    assert.equal(rampColor(1, ramp), 'rgb(255 255 255)');
});

// A context that accepts any call and any property, so a view can run without a canvas.
function fakeContext() {
    const props = {};
    return new Proxy(props, {
        get: (target, key) => (key in target ? target[key] : () => ({ addColorStop() {} })),
        set: (target, key, value) => { target[key] = value; return true; },
    });
}

const colors = {
    idle: '#838589', settled: '#0c7a6c', compare: '#c93a3f', write: '#b55812', mark: '#6e4fd6',
    line: '#d9d7d0', card: '#f7f6f3', page: '#eeede9', ramp: ['#d5dce4', '#5d7389', '#1c2a38'],
};

for (const [name, draw] of [['bars', drawBars], ['heatmap', drawHeatmap], ['circle', drawCircle]]) {
    for (const n of [8, 96, 256]) {
        test(`${name} draws ${n} values, with and without an afterglow`, () => {
            const values = Int32Array.from({ length: n }, (_, i) => i + 1);
            const slots = new Uint8Array(n);
            slots[1] = STATE.compare;
            slots[2] = STATE.write;
            slots[3] = STATE.mark;
            slots[4] = STATE.settled;
            const fx = createFx(n);
            decayGlow(fx.glow, fx.hue, slots, 0.016);
            decayGlow(fx.glow, fx.hue, new Uint8Array(n), 0.016);
            draw(fakeContext(), 640, 320, values, slots, colors);
            draw(fakeContext(), 640, 320, values, slots, colors, fx);
            draw(fakeContext(), 120, 70, values, slots, colors, fx);
        });
    }
}
