// Tests of the Embind bindings in web/src/bindings.cpp. Run with `node --test web/test/` after `bash web/build.sh`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import createSortrace from '../dist/sortrace.js';

const m = await createSortrace();
const ALGORITHMS = m.algorithms().length; // Whatever the registry holds: new algorithms are tested too.

// Fixed permutation of 1..n (test data only; the page shuffles with Math.random).
function shuffled(n, seed = 7) {
    const values = Int32Array.from({ length: n }, (_, i) => i + 1);
    let s = seed >>> 0;
    const next = () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = n - 1; i > 0; --i) {
        const j = Math.floor(next() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
}

function withRun(fn) {
    const run = new m.Run();
    try {
        fn(run);
    } finally {
        run.delete();
    }
}

const BUBBLE = 0, SELECTION = 2, QUICK = 4;

test('every algorithm sorts and steps back to the input', () => {
    const input = shuffled(96);
    const sorted = Array.from({ length: 96 }, (_, i) => i + 1);
    for (let a = 0; a < ALGORITHMS; ++a) {
        withRun((run) => {
            assert.equal(run.load(a, input), true, `algorithm ${a}`);
            assert.equal(run.finished(), false);
            assert.equal(run.seek(run.total()), run.total());
            assert.deepEqual(Array.from(run.data()), sorted, `algorithm ${a} sorted`);
            assert.equal(run.finished(), true);
            assert.equal(run.seek(0), 0);
            assert.deepEqual(Array.from(run.data()), Array.from(input), `algorithm ${a} restored`);
            assert.equal(run.finished(), false);
        });
    }
});

test('counters follow the position', () => {
    withRun((run) => {
        assert.equal(run.load(BUBBLE, Int32Array.from([2, 1])), true);
        run.seek(run.total());
        assert.equal(run.comparisons(), 1);
        assert.equal(run.moves(), 1);
    });
    withRun((run) => {
        assert.equal(run.load(SELECTION, Int32Array.from([3, 1, 2])), true);
        run.seek(run.total());
        assert.equal(run.comparisons(), 3);
        assert.equal(run.moves(), 2);
        run.seek(0);
        assert.equal(run.comparisons(), 0);
        assert.equal(run.moves(), 0);
    });
});

test('states are valid codes and settle at the end', () => {
    for (let a = 0; a < ALGORITHMS; ++a) {
        withRun((run) => {
            run.load(a, shuffled(40));
            for (let p = 0; p < run.total(); p += 50) {
                run.seek(p);
                for (const s of run.states()) assert.ok(s >= 0 && s <= 4, `algorithm ${a} position ${p} state ${s}`);
            }
            run.seek(run.total());
            assert.deepEqual(Array.from(run.states()), new Array(40).fill(1), `algorithm ${a} settled`);
        });
    }
});

test('the next compare is highlighted', () => {
    withRun((run) => {
        run.load(BUBBLE, Int32Array.from([2, 1]));
        assert.deepEqual(Array.from(run.states()), [2, 2]);
    });
});

test('a mark is reported', () => {
    withRun((run) => {
        run.load(SELECTION, Int32Array.from([3, 1, 2]));
        run.forward(1);
        assert.equal(run.states()[0], 4);
    });
});

test('position clamps at both ends', () => {
    withRun((run) => {
        run.load(QUICK, shuffled(16));
        assert.equal(run.backward(5), 0);
        assert.equal(run.seek(-3), 0);
        assert.equal(run.seek(run.total() + 10), run.total());
        assert.equal(run.forward(1), run.total());
        assert.equal(run.position(), run.total());
    });
});

test('seek to a position that is not a number goes to the start', () => {
    withRun((run) => {
        run.load(QUICK, shuffled(16));
        run.seek(run.total());
        assert.equal(run.seek(NaN), 0);
        assert.deepEqual(Array.from(run.data()), Array.from(shuffled(16)));
    });
});

test('bad input is refused and the old run survives', () => {
    withRun((run) => {
        assert.equal(run.load(QUICK, shuffled(16)), true);
        const total = run.total();
        assert.equal(run.load(ALGORITHMS, shuffled(16)), false);
        assert.equal(run.load(-1, shuffled(16)), false);
        assert.equal(run.load(QUICK, new Int32Array()), false);
        assert.equal(run.total(), total);
        assert.equal(run.size(), 16);
    });
});

test('views survive memory growth', () => {
    const a = new m.Run();
    const b = new m.Run();
    try {
        const inputA = shuffled(8, 1);
        a.load(QUICK, inputA);
        b.load(BUBBLE, shuffled(256, 2));
        b.seek(b.total());
        assert.deepEqual(Array.from(a.data()), Array.from(inputA));
    } finally {
        a.delete();
        b.delete();
    }
});

test('algorithms() lists the registry', () => {
    const list = m.algorithms();
    assert.ok(list.length > 0);
    assert.equal(new Set(list.map((info) => info.name)).size, list.length, 'names are unique');
    assert.equal(list[0].name, 'Bubble Sort');
    for (const info of list) {
        assert.ok(info.complexity.startsWith('O('), info.complexity);
        assert.ok(info.description.length > 0);
    }
});
