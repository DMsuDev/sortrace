// Controls, player and animation loop. Every run is recorded and replayed by the Sortrace library in
// WebAssembly (web/src/bindings.cpp); this file only asks it to step and draws what it reports.
import { STATE, drawBars, drawCircle, drawHeatmap, fitCanvas } from './views.js';

const $ = (id) => document.getElementById(id);
const number = (value) => value.toLocaleString('en-US');

const DRAW = { bars: drawBars, heatmap: drawHeatmap, circle: drawCircle };
const DEFAULT_ALGORITHM = 'Quick Sort';
const MAX_FRAME_SECONDS = 0.1; // A tab back from the background must not leap to the end.
const START_HINT = 'Recorded once. Play it forwards or backwards.';
const REWIND_HINT = 'Recorded once. Play it backwards, or drag the bar back.';
const BACK_HINT = 'Back to the recorded input. The algorithm did not run again.';
const RACE_PENDING = 'The run with the fewest steps finishes first. A step is one comparison, write or mark.';

/** Steps per second for the 1..100 speed slider: about 8 at 1, about 10,000 at 100. */
export function stepsPerSecond(speed) {
    return 8 * 1.075 ** (speed - 1);
}

/** 1..n in random order (Fisher-Yates). */
export function shuffle(n) {
    const values = Int32Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; --i) {
        const j = Math.floor(Math.random() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
}

/** The state colours, from the CSS custom properties, so the canvas follows the light and dark themes. */
export function readColors() {
    const style = getComputedStyle(document.documentElement);
    const get = (name) => style.getPropertyValue(name).trim();
    return {
        idle: get('--idle'),
        settled: get('--settled'),
        compare: get('--compare'),
        write: get('--write'),
        mark: get('--mark'),
        line: get('--line'),
        card: get('--card'),
        ramp: [get('--ramp-low'), get('--ramp-mid'), get('--ramp-high')],
    };
}

// Idle bars while the engine loads. They are the values the first run will sort.
const initialData = shuffle(Number($('size').value));
const skeleton = fitCanvas($('stage'));
drawBars(skeleton.ctx, skeleton.width, skeleton.height, initialData, new Uint8Array(initialData.length), readColors());

let sortrace;
let algorithms;
try {
    // Imported here so that a missing script is caught like a missing .wasm.
    const { default: createSortrace } = await import('./dist/sortrace.js');
    sortrace = await createSortrace();
    algorithms = sortrace.algorithms();
} catch (error) {
    $('stage').hidden = true;
    $('load-error').hidden = false;
    document.body.classList.add('failed'); // Hides every control that would need the engine.
    $('reload').addEventListener('click', () => location.reload());
    throw error; // Nothing below can work without the engine.
}

const ui = {
    algorithm: $('algorithm'),
    view: $('view'),
    size: $('size'),
    sizeValue: $('size-value'),
    speed: $('speed'),
    speedValue: $('speed-value'),
    shuffle: $('shuffle'),
    tune: $('tune'),
    dockPlay: $('dock-play'),
    reverse: $('reverse'),
    stage: $('stage'),
    start: $('start'),
    back: $('back'),
    forward: $('forward'),
    scrub: $('scrub'),
    position: $('position'),
    about: $('about'),
    counters: $('counters'),
    mode: $('mode'),
    rewind: $('rewind'),
    next: $('next'),
    summary: $('summary'),
    announce: $('announce'),
    singleSection: $('single'),
    raceSection: $('race'),
    grid: $('grid'),
};

const app = {
    view: 'bars',
    playing: false,
    direction: 1, // 1 plays forwards, -1 backwards.
    played: false, // Until the first play, the hint says the run goes both ways.
    rewound: false, // Stopped at 0 by playing backwards.
    pending: 0, // Fractional steps carried between frames.
    data: null,
    colors: readColors(),
    dirty: true,
    single: new sortrace.Run(),
    racing: false,
    racers: [], // { run, card, canvas, rank, stats, place } per algorithm, only while racing.
    raceStep: 0, // One position for every racer; each stops at its own total.
    raceTotal: 0,
    raceResult: '', // Known as soon as the race is recorded; shown when everyone has finished.
    shownSummary: '',
};

// ---- Loading runs ----

function loadSingle() {
    const index = Number(ui.algorithm.value);
    if (!app.single.load(index, app.data)) {
        ui.about.textContent = 'This run could not be recorded.';
        return;
    }
    const info = algorithms[index];
    const complexity = info.complexity.replace('\u00b2', '<sup>2</sup>'); // Registry text, not user input.
    ui.about.innerHTML = `<strong>${info.name}</strong>, average ${complexity}. ${info.description} ` +
        `${number(app.single.total())} steps recorded, each a comparison, a swap or write, or a mark.`;
}

function newData() {
    app.data = shuffle(Number(ui.size.value));
    loadSingle();
    if (app.racing)
        loadRacers();
}

// ---- Race: every algorithm on the same data, the same number of steps per frame ----

function buildRacers() {
    ui.grid.replaceChildren();
    app.racers = algorithms.map((info) => {
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = '<h2><span class="name"></span><span class="rank"></span></h2><canvas></canvas><p class="card-stats mono"><span class="steps"></span><span></span><span></span><span></span></p>';
        card.querySelector('.name').textContent = info.name;
        card.querySelector('canvas').setAttribute('aria-label', `${info.name} sorting the values`);
        ui.grid.append(card);
        return {
            run: new sortrace.Run(),
            card,
            canvas: card.querySelector('canvas'),
            rank: card.querySelector('.rank'),
            stats: [...card.querySelectorAll('.card-stats span')],
            place: 0,
        };
    });
    loadRacers();
}

function loadRacers() {
    app.racers.forEach((racer, index) => racer.run.load(index, app.data));
    const totals = app.racers.map((racer) => racer.run.total());
    app.raceTotal = Math.max(...totals);
    // Everyone takes the same steps, so fewer steps means an earlier finish. Ties share a place.
    for (const racer of app.racers)
        racer.place = 1 + totals.filter((other) => other < racer.run.total()).length;
    app.raceResult = raceResult(totals);
    seekRace(0);
}

/** One line comparing the two ends of the race. Names come from the registry, not from the user. */
function raceResult(totals) {
    const fewest = Math.min(...totals);
    const names = (total) => algorithms.filter((_, i) => totals[i] === total).map((info) => info.name).join(' and ');
    const line = (label, total) => `${label}: <strong>${names(total)}</strong>, <span class="mono">${number(total)}</span>`;
    return `<span>${line('Fewest steps', fewest)}</span> ` +
        `<span>${line('Most', app.raceTotal)} (${(app.raceTotal / fewest).toFixed(1)}× as many)</span>`;
}

function dropRacers() {
    for (const racer of app.racers)
        racer.run.delete(); // Embind objects are not garbage collected.
    app.racers = [];
    ui.grid.replaceChildren();
}

function setRacing(racing) {
    setPlaying(false);
    app.racing = racing;
    if (racing)
        buildRacers();
    else
        dropRacers();
    ui.singleSection.hidden = racing;
    ui.raceSection.hidden = !racing;
    ui.algorithm.disabled = racing;
    ui.algorithm.closest('.field').hidden = racing; // Every algorithm races, so there is nothing to pick.
    ui.about.hidden = racing;
    document.body.classList.toggle('racing', racing);
    app.dirty = true;
}

// ---- Playback: the one player drives the single run or the whole race ----

const position = () => (app.racing ? app.raceStep : app.single.position());
const total = () => (app.racing ? app.raceTotal : app.single.total());

function seekRace(step) {
    app.raceStep = Math.max(0, Math.min(step, app.raceTotal));
    for (const racer of app.racers)
        racer.run.seek(app.raceStep); // Run.seek clamps to that run's own total.
}

function seek(step) {
    if (app.racing)
        seekRace(step);
    else
        app.single.seek(step);
}

function setPlaying(playing, direction = 1) {
    app.playing = playing;
    app.direction = direction;
    app.played ||= playing;
    app.rewound = false;
    app.pending = 0;
    const forwards = playing && direction > 0;
    const backwards = playing && direction < 0;
    ui.dockPlay.setAttribute('aria-label', forwards ? 'Pause' : 'Play');
    ui.reverse.setAttribute('aria-label', backwards ? 'Pause' : 'Play backwards');
    document.body.classList.toggle('playing-forward', forwards);
    document.body.classList.toggle('playing-backward', backwards);
    app.dirty = true;
}

/** Play or pause in @p direction. From the far end it starts over: from 0 forwards, from the end backwards. */
function togglePlay(direction) {
    if (app.playing && app.direction === direction) {
        setPlaying(false);
        announce();
        return;
    }
    const end = direction > 0 ? total() : 0;
    if (position() === end)
        seek(total() - end);
    setPlaying(true, direction);
}

const atEnd = () => (app.direction > 0 ? position() >= total() : position() <= 0);

function advance(steps) {
    seek(position() + steps * app.direction);
    if (atEnd()) {
        const backwards = app.direction < 0;
        setPlaying(false);
        app.rewound = backwards;
        announce();
    }
}

/** Pauses, then moves to @p step: the player buttons, the scrubber and the arrow keys. */
function manual(step) {
    setPlaying(false);
    seek(step);
    announce();
}

// ---- Screen readers: say where the run is once it stops moving, never while it plays ----

let announceTimer = 0;
function announce() {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
        if (app.playing)
            return;
        const result = app.racing && app.shownSummary !== RACE_PENDING ? `. ${ui.summary.textContent}` : '';
        ui.announce.textContent = `Step ${number(position())} of ${number(total())}. ${ui.counters.textContent}${result}`;
    }, 500); // After dragging the scrubber settles, not on every position it passes.
}

// ---- Drawing ----

/** The two statistics, worded the same in both modes. */
const counts = (run, separator) =>
    `Comparisons ${number(run.comparisons())}${separator}Swaps and writes ${number(run.moves())}`;

// The highlighted slots belong to the operation that runs next; the counters cover the ones already done.
// A marked slot shows its mark instead, so some steps have no label.
function nextLabel(states) {
    if (states.includes(STATE.compare))
        return 'next: compare';
    return states.includes(STATE.write) ? 'next: write' : '';
}

function renderRace() {
    let finished = 0;
    for (const racer of app.racers) {
        const { run } = racer;
        const { ctx, width, height } = fitCanvas(racer.canvas);
        const states = run.states();
        DRAW[app.view](ctx, width, height, run.data(), states, app.colors);
        const done = run.finished();
        finished += done ? 1 : 0;
        racer.rank.textContent = done ? `#${racer.place}` : (app.raceStep > 0 ? 'Sorting...' : 'Ready');
        racer.card.classList.toggle('winner', done && racer.place === 1);
        // Steps decide the place. Marks are the rest of them, the final "sorted" step included, so the
        // three counts add up to the steps.
        const marks = run.position() - run.comparisons() - run.moves();
        const lines = [`Steps ${number(run.position())}`, ...counts(run, '\n').split('\n'), `Marks ${number(marks)}`];
        racer.stats.forEach((span, i) => { span.textContent = lines[i]; });
    }
    const all = finished === app.racers.length;
    for (const racer of app.racers)
        racer.card.style.order = all ? String(racer.place) : ''; // At the finish the grid reads in finishing order.
    ui.counters.textContent = `${finished} of ${app.racers.length} finished`;
    const summary = all ? app.raceResult : RACE_PENDING;
    if (summary !== app.shownSummary) {
        ui.summary.innerHTML = app.shownSummary = summary;
        ui.summary.classList.toggle('done', all);
    }
}

function renderSingle() {
    const run = app.single;
    const { ctx, width, height } = fitCanvas(ui.stage);
    const states = run.states(); // Fresh views every frame: wasm memory may have grown since the last one.
    DRAW[app.view](ctx, width, height, run.data(), states, app.colors);
    ui.counters.textContent = counts(run, '   ');
    ui.next.textContent = nextLabel(states);
}

function render() {
    if (app.racing) {
        ui.next.textContent = ''; // Eight runs, eight different next operations.
        renderRace();
    } else {
        renderSingle();
    }
    ui.scrub.max = String(total());
    ui.scrub.value = String(position());
    ui.position.textContent = `${number(position())} / ${number(total())}`;
    const ended = !app.playing && total() > 0 && position() >= total();
    let hint = '';
    if (ended)
        hint = REWIND_HINT;
    else if (!app.playing && position() === 0)
        hint = app.rewound ? BACK_HINT : (app.played ? '' : START_HINT);
    if (ui.rewind.textContent !== hint) // A live region: only real changes should be announced.
        ui.rewind.textContent = hint;
    document.body.classList.toggle('ended', ended); // Points at the backwards button.
}

let last = performance.now();
function frame(now) {
    const seconds = Math.min((now - last) / 1000, MAX_FRAME_SECONDS);
    last = now;
    if (app.playing) {
        app.pending += stepsPerSecond(Number(ui.speed.value)) * seconds;
        const steps = Math.floor(app.pending);
        app.pending -= steps;
        if (steps > 0) {
            advance(steps);
            app.dirty = true;
        }
    }
    if (app.dirty) {
        app.dirty = false;
        render();
    }
    requestAnimationFrame(frame);
}

// ---- Wiring ----

function restart(newValues) {
    setPlaying(false);
    if (newValues)
        newData();
    else
        loadSingle();
    app.dirty = true;
}

algorithms.forEach((info, index) => ui.algorithm.add(new Option(info.name, String(index))));
ui.algorithm.value = String(Math.max(0, algorithms.findIndex((info) => info.name === DEFAULT_ALGORITHM)));
ui.algorithm.disabled = false;

ui.algorithm.addEventListener('change', () => restart(false));
ui.size.addEventListener('input', () => {
    ui.sizeValue.textContent = ui.size.value;
    restart(true);
});
ui.speed.addEventListener('input', () => { ui.speedValue.textContent = ui.speed.value; });
ui.shuffle.addEventListener('click', () => restart(true));
ui.mode.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-mode]');
    const racing = button?.dataset.mode === 'race';
    if (!button || racing === app.racing)
        return;
    setRacing(racing);
    for (const b of ui.mode.querySelectorAll('button'))
        b.setAttribute('aria-pressed', String(b === button));
});
ui.tune.addEventListener('click', () => {
    ui.tune.setAttribute('aria-expanded', String(ui.tune.getAttribute('aria-expanded') !== 'true'));
});
ui.dockPlay.addEventListener('click', () => togglePlay(1));
ui.reverse.addEventListener('click', () => togglePlay(-1));
ui.start.addEventListener('click', () => manual(0));
ui.back.addEventListener('click', () => manual(position() - 1));
ui.forward.addEventListener('click', () => manual(position() + 1));
ui.scrub.addEventListener('input', () => manual(Number(ui.scrub.value)));

ui.view.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-view]');
    if (!button || !DRAW[button.dataset.view])
        return;
    app.view = button.dataset.view;
    document.body.classList.toggle('by-value', app.view !== 'bars');
    for (const b of ui.view.querySelectorAll('button'))
        b.setAttribute('aria-pressed', String(b === button));
    app.dirty = true;
});

document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey)
        return;
    const tag = event.target.tagName;
    const typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    // Space is play or pause everywhere, the dock included, and Shift+Space plays backwards. The settings keep it for their own
    // buttons and select, as any form control does.
    if (event.key === ' ' && !event.target.closest('.settings button, .settings select')) {
        event.preventDefault();
        if (!event.repeat)
            togglePlay(event.shiftKey ? -1 : 1);
    } else if (event.target.closest('pre')) {
        return; // Arrows and Home scroll the code sample.
    } else if (!typing && event.key === 'ArrowLeft') {
        manual(position() - 1);
    } else if (!typing && event.key === 'ArrowRight') {
        manual(position() + 1);
    } else if (!typing && event.key === 'Home') {
        event.preventDefault();
        manual(0);
    }
});

// Firefox presses a focused button when Space is released.
document.addEventListener('keyup', (event) => {
    if (event.key === ' ' && event.target.tagName === 'BUTTON' && !event.target.closest('.settings'))
        event.preventDefault();
});

const resize = new ResizeObserver(() => { app.dirty = true; });
resize.observe(ui.stage);
resize.observe(ui.grid);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    app.colors = readColors();
    app.dirty = true;
});

for (const control of document.querySelectorAll('.settings :disabled, .dock :disabled'))
    control.disabled = false;
ui.stage.parentElement.classList.remove('loading');

app.data = initialData;
loadSingle();
setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
requestAnimationFrame(frame);
