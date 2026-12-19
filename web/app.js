// Controls, player and animation loop. Every run is recorded and replayed by the Sortrace library in
// WebAssembly (web/src/bindings.cpp); this file only asks it to step and draws what it reports.
import createSortrace from './dist/sortrace.js';
import { drawBars, drawCircle, drawHeatmap, fitCanvas } from './views.js';

const $ = (id) => document.getElementById(id);
const number = (value) => value.toLocaleString('en-US');

const DRAW = { bars: drawBars, heatmap: drawHeatmap, circle: drawCircle };
const DEFAULT_ALGORITHM = 'Quick Sort';
const MAX_FRAME_SECONDS = 0.1; // A tab back from the background must not leap to the end.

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
    };
}

const sortrace = await createSortrace();
const algorithms = sortrace.algorithms();

const ui = {
    algorithm: $('algorithm'),
    view: $('view'),
    size: $('size'),
    sizeValue: $('size-value'),
    speed: $('speed'),
    speedValue: $('speed-value'),
    shuffle: $('shuffle'),
    play: $('play'),
    dockPlay: $('dock-play'),
    stage: $('stage'),
    start: $('start'),
    back: $('back'),
    forward: $('forward'),
    scrub: $('scrub'),
    position: $('position'),
    about: $('about'),
    counters: $('counters'),
    mode: $('mode'),
    singleSection: $('single'),
    raceSection: $('race'),
    grid: $('grid'),
};

const app = {
    view: 'bars',
    playing: false,
    pending: 0, // Fractional steps carried between frames.
    data: null,
    colors: readColors(),
    dirty: true,
    single: new sortrace.Run(),
    racing: false,
    racers: [], // { run, card, canvas, rank, stats, place } per algorithm, only while racing.
    finishedCount: 0,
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
        `${number(app.single.total())} operations recorded.`;
    ui.scrub.max = String(app.single.total());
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
        card.innerHTML = '<h2><span class="name"></span><span class="rank"></span></h2><canvas></canvas><p class="card-stats mono"></p>';
        card.querySelector('.name').textContent = info.name;
        card.querySelector('canvas').setAttribute('aria-label', `${info.name} sorting the values`);
        ui.grid.append(card);
        return {
            run: new sortrace.Run(),
            card,
            canvas: card.querySelector('canvas'),
            rank: card.querySelector('.rank'),
            stats: card.querySelector('.card-stats'),
            place: 0,
        };
    });
    loadRacers();
}

function loadRacers() {
    app.racers.forEach((racer, index) => racer.run.load(index, app.data));
    resetRanks();
}

function resetRanks() {
    app.finishedCount = 0;
    for (const racer of app.racers)
        racer.place = 0;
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
    ui.mode.textContent = racing ? 'Single' : 'Race';
    ui.mode.setAttribute('aria-pressed', String(racing));
    app.dirty = true;
}

function advanceRace(steps) {
    const finishedNow = [];
    for (const racer of app.racers) {
        if (racer.place > 0)
            continue;
        racer.run.forward(steps);
        if (racer.run.finished())
            finishedNow.push(racer);
    }
    finishedNow.sort((a, b) => a.run.total() - b.run.total()); // Same frame: fewer operations finished first.
    for (const racer of finishedNow)
        racer.place = ++app.finishedCount;
    if (app.finishedCount === app.racers.length)
        setPlaying(false);
}

// ---- Playback ----

function setPlaying(playing) {
    app.playing = playing;
    app.pending = 0;
    ui.play.textContent = playing ? 'Pause' : 'Play';
    ui.dockPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    document.body.classList.toggle('playing', playing);
    app.dirty = true;
}

function togglePlay() {
    if (!app.playing && app.racing && app.finishedCount === app.racers.length) {
        for (const racer of app.racers)
            racer.run.seek(0);
        resetRanks();
    } else if (!app.playing && !app.racing && app.single.finished()) {
        app.single.seek(0);
    }
    setPlaying(!app.playing);
}

function advance(steps) {
    if (app.racing) {
        advanceRace(steps);
        return;
    }
    app.single.forward(steps);
    if (app.single.finished())
        setPlaying(false);
}

/** Pauses, then runs @p action on the single run: the player buttons and the scrubber. */
function manual(action) {
    if (app.racing)
        return; // The race has no player.
    setPlaying(false);
    action(app.single);
    app.dirty = true;
}

// ---- Drawing ----

function renderRace() {
    for (const racer of app.racers) {
        const { run } = racer;
        const { ctx, width, height } = fitCanvas(racer.canvas);
        const states = run.states();
        DRAW[app.view](ctx, width, height, run.data(), states, app.colors);
        racer.rank.textContent = racer.place > 0 ? `#${racer.place}` : (run.position() > 0 ? 'Sorting...' : 'Ready');
        racer.card.classList.toggle('winner', racer.place === 1);
        racer.stats.textContent = `${number(run.comparisons())} comparisons   ${number(run.moves())} moves`;
    }
    ui.counters.textContent = `${app.finishedCount} of ${app.racers.length} finished`;
}

function render() {
    if (app.racing) {
        renderRace();
        return;
    }
    const run = app.single;
    const { ctx, width, height } = fitCanvas(ui.stage);
    const states = run.states(); // Fresh views every frame: wasm memory may have grown since the last one.
    DRAW[app.view](ctx, width, height, run.data(), states, app.colors);
    ui.scrub.value = String(run.position());
    ui.position.textContent = `${number(run.position())} / ${number(run.total())}`;
    ui.counters.textContent = `Comparisons ${number(run.comparisons())}   Swaps and writes ${number(run.moves())}`;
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
ui.mode.addEventListener('click', () => setRacing(!app.racing));
ui.play.addEventListener('click', togglePlay);
ui.dockPlay.addEventListener('click', togglePlay);
ui.start.addEventListener('click', () => manual((run) => run.seek(0)));
ui.back.addEventListener('click', () => manual((run) => run.backward(1)));
ui.forward.addEventListener('click', () => manual((run) => run.forward(1)));
ui.scrub.addEventListener('input', () => manual((run) => run.seek(Number(ui.scrub.value))));

ui.view.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-view]');
    if (!button || !DRAW[button.dataset.view])
        return;
    app.view = button.dataset.view;
    for (const b of ui.view.querySelectorAll('button'))
        b.setAttribute('aria-pressed', String(b === button));
    app.dirty = true;
});

document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey)
        return;
    const tag = event.target.tagName;
    const typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    if (event.key === ' ' && !typing && tag !== 'BUTTON') {
        event.preventDefault();
        togglePlay();
    } else if (!typing && event.key === 'ArrowLeft') {
        manual((run) => run.backward(1));
    } else if (!typing && event.key === 'ArrowRight') {
        manual((run) => run.forward(1));
    } else if (!typing && event.key === 'Home') {
        event.preventDefault();
        manual((run) => run.seek(0));
    }
});

const resize = new ResizeObserver(() => { app.dirty = true; });
resize.observe(ui.stage);
resize.observe(ui.grid);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    app.colors = readColors();
    app.dirty = true;
});

newData();
setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
requestAnimationFrame(frame);
