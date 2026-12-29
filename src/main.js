import '@fontsource/ibm-plex-sans/latin-300.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './style.css';
import { stations } from '../content/cv.js';
import { VIEWS } from './scene/views.js';

const root = document.documentElement, base = import.meta.env.BASE_URL, query = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

$('#build').textContent = `${base.endsWith('/dev/') ? 'Dev ' : ''}${__BUILD__}`;
$('#print').hidden = false;
$('#print').onclick = () => window.print();

function canFly() {
    if (typeof DecompressionStream === 'undefined') return false;
    return Boolean(document.createElement('canvas').getContext('webgl2'));
}
const able = canFly(), stored = localStorage.getItem('view');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// A device that proved too slow for the reel in this visit gets the flat page, unless the reader asked for 3D.
const asked = query.has('fly') || stored === 'fly';
const fly = able && (asked || (!stored && !calm && !sessionStorage.getItem('slow')));

if (able) {
    const b = $('#mode');
    b.hidden = false; b.textContent = fly ? 'Flat view' : '3D view';
    b.onclick = () => { localStorage.setItem('view', fly ? 'flat' : 'fly'); sessionStorage.removeItem('slow'); location.reload(); };
}
if (fly) start().catch((e) => { console.error(e); root.classList.remove('fly'); });

async function start() {
    const target = location.hash;
    root.classList.add('fly');
    const [{ Flight }] = await Promise.all([import('./scene/flight.js'), document.fonts.load('300 58px "IBM Plex Sans"')]);
    const opening = { id: 'bits', accent: '#b9c6dc' };
    const stops = [opening, ...stations, { ...opening }].map((s) => ({ ...s, ...VIEWS[s.id] }));
    const flight = new Flight($('#scene'), stops, base);
    if (!asked) flight.onSlow = () => { sessionStorage.setItem('slow', '1'); location.reload(); };
    const sections = [$('#top'), ...document.querySelectorAll('.station'), $('#cv')];
    const panels = [$('.intro'), ...document.querySelectorAll('.panel')], rail = [...document.querySelectorAll('.rail .row')];
    let tops = [];
    const measure = () => {
        flight.resize(); tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
        // The part of the window each text leaves free for its figure: beside the text on a wide window, above it on
        // a tall one. In fractions of the window.
        const W = innerWidth, H = innerHeight, gap = Math.min(W, H) * 0.035, bar = $('.bar').offsetHeight;
        const railBox = $('.rail').getBoundingClientRect(), edge = railBox.width ? railBox.left : W;
        flight.room = panels.map((el) => {
            const l = el.offsetLeft, r = l + el.offsetWidth;
            const box = !flight.wide ? [gap, bar + gap * 0.4, W - gap, el.offsetTop - gap * 0.6]
                : l + r > W ? [gap, bar + gap, l - gap, H - gap] : [r + gap, bar + gap, edge - gap, H - gap];
            return { x0: box[0] / W, y0: box[1] / H, x1: box[2] / W, y1: box[3] / H };
        });
    };
    measure();
    addEventListener('resize', measure);
    if (target.length > 1) document.getElementById(target.slice(1))?.scrollIntoView({ behavior: 'instant' });

    // The page position in stops: 0 at the opening, 1 at the first station, ...
    const where = () => {
        const y = scrollY;
        let i = 0;
        while (i < tops.length - 2 && y >= tops[i + 1]) i++;
        return Math.min(tops.length - 1, i + clamp((y - tops[i]) / (tops[i + 1] - tops[i])));
    };

    let p = where(), last = performance.now(), active = -1;
    const lay = () => {
        panels.forEach((el, i) => {
            const d = p - i, near = clamp(1 - Math.abs(d) / 0.42);
            el.style.visibility = near > 0 ? 'visible' : 'hidden';
            if (near <= 0) return;
            el.style.setProperty('--near', near.toFixed(3));
            el.style.setProperty('--zoom', (d < 0 ? 1 + d * 0.5 : 1 + d * 1.1).toFixed(3));
            el.style.setProperty('--gone', d > 0 ? clamp((d - 0.1) / 0.24).toFixed(3) : '0');
            for (const part of el.querySelectorAll('.lod')) part.classList.toggle('in', d >= 0 || near > Number(part.style.getPropertyValue('--at')));
            el.classList.toggle('live', near > 0.55);
        });
        const now = Math.round(p) - 1;
        if (now !== active) { active = now; pinned = false; rail.forEach((a, i) => a.classList.toggle('on', i === now)); root.classList.toggle('at-cv', now >= stations.length); }
    };

    // The reel plays by itself: it rests on a stop, then glides to the next. Any input of the reader stops it.
    const REST = 7.5, GLIDE = 3.4, play = $('#play');
    let playing = !query.has('still') && target.length <= 1, rested = 0, glide = null, hovering = false, pinned = false;
    const setPlaying = (on) => {
        playing = on; glide = null; rested = 0;
        play.textContent = on ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', String(on));
        root.style.setProperty('--rest', '0');
    };
    play.hidden = false;
    play.onclick = () => {
        // From the end, the reel starts over.
        if (!playing && where() > stations.length + 0.5) scrollTo({ top: 0, behavior: 'instant' });
        setPlaying(!playing);
    };
    setPlaying(playing);
    const advance = (dt) => {
        if (glide) {
            glide.t = Math.min(1, glide.t + dt / GLIDE);
            const e = glide.t * glide.t * (3 - 2 * glide.t);
            scrollTo({ top: glide.from + (glide.to - glide.from) * e, behavior: 'instant' });
            if (glide.t >= 1) { glide = null; rested = 0; }
            return;
        }
        const at = Math.round(where());
        if (at > stations.length) return setPlaying(false);
        if (!hovering && !document.hidden) rested += dt;
        root.style.setProperty('--rest', clamp(rested / REST).toFixed(3));
        if (rested >= REST) { glide = { from: scrollY, to: tops[at + 1], t: 0 }; root.style.setProperty('--rest', '0'); }
    };
    const halt = (e) => { if (playing && !e.target?.closest?.('#play')) setPlaying(false); };
    for (const type of ['wheel', 'touchstart', 'pointerdown']) addEventListener(type, halt, { passive: true });
    addEventListener('keydown', (e) => { if (!['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key) && e.target !== play) halt(e); });

    const frame = (now) => {
        const dt = Math.min(0.3, (now - last) / 1000); last = now;
        if (playing) advance(dt);
        const goal = where();
        p = Math.abs(goal - p) > 2.5 ? goal : p + (goal - p) * (1 - Math.exp(-dt * 7));
        if (Math.abs(goal - p) < 0.0004) p = goal;
        lay();
        flight.reveal = hovering || pinned;
        // Behind the CV sheet the scene dims, and rests once it is covered.
        const over = clamp((scrollY - tops.at(-1) + innerHeight * 0.5) / (innerHeight * 0.55));
        if (over < 1 || !flight.rested) flight.render(p, now / 1000, dt, 1 - over * 0.85);
        flight.rested = over >= 1;
        requestAnimationFrame(frame);
    };

    await flight.prepare(Math.round(p));
    if (flight.renderer.compileAsync) await flight.renderer.compileAsync(flight.scene, flight.camera);
    root.classList.add('ready');
    requestAnimationFrame(frame);

    const free = (e) => !e.target.closest('a, button, .live .text, .cv, .rail');
    addEventListener('pointermove', (e) => {
        flight.pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
        // On a figure that is rebuilt from a picture, the pointer brings that picture up.
        hovering = e.pointerType !== 'touch' && free(e) && flight.over(e.clientX, e.clientY);
        root.classList.toggle('on-figure', hovering);
    });
    addEventListener('pointerleave', () => { hovering = false; });
    // Dragging sideways on free ground turns the figure.
    let drag = null, dragged = 0;
    addEventListener('pointerdown', (e) => {
        if (e.button || !free(e)) return;
        drag = { x: e.clientX, t: e.timeStamp }; dragged = 0; flight.dragging = true; flight.spinV = 0;
    });
    addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dx = (e.clientX - drag.x) * (7 / innerWidth), dt = Math.max(4, e.timeStamp - drag.t) / 1000;
        flight.spin += dx; flight.spinV = flight.spinV * 0.6 + (dx / dt) * 0.4; dragged += Math.abs(e.clientX - drag.x);
        if (dragged > 8) root.classList.add('turning');
        drag = { x: e.clientX, t: e.timeStamp };
    });
    const drop = () => { drag = null; flight.dragging = false; root.classList.remove('turning'); };
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
    // A tap or click on the figure keeps its picture up, or puts it away again.
    addEventListener('click', (e) => { if (dragged <= 8 && free(e) && flight.over(e.clientX, e.clientY)) pinned = !pinned; else if (free(e)) pinned = false; });
    addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
        if (!step || e.altKey || e.ctrlKey || e.metaKey || root.classList.contains('at-cv')) return;
        e.preventDefault();
        sections[Math.max(0, Math.min(sections.length - 1, Math.round(where()) + step))].scrollIntoView({ behavior: 'smooth' });
    });
    window.__flight = {
        flight, stops,
        jump: (v) => { setPlaying(false); p = v; scrollTo({ top: tops[Math.floor(v)] + (v % 1) * ((tops[Math.floor(v) + 1] ?? tops.at(-1)) - tops[Math.floor(v)]), behavior: 'instant' }); },
        show: (on) => { pinned = on; }
    };
}
