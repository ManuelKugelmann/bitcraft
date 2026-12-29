import '@fontsource-variable/bodoni-moda/index.css';
import '@fontsource/ibm-plex-sans/latin-300.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './style.css';
import { stations } from '../content/cv.js';
import { VIEWS } from './scene/views.js';

const root = document.documentElement, base = import.meta.env.BASE_URL, query = new URLSearchParams(location.search);
const ink = document.createRange();
const $ = (s) => document.querySelector(s), clamp = (v) => Math.min(1, Math.max(0, v));

$('#build').textContent = `${base.endsWith('/dev/') ? 'Dev ' : ''}${__BUILD__}`;
$('#print').hidden = false;
$('#print').onclick = () => window.print();

function canFly() {
    if (typeof DecompressionStream === 'undefined') return false;
    return Boolean(document.createElement('canvas').getContext('webgl2'));
}
const able = canFly(), stored = localStorage.getItem('view');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// A device that proved too slow for the flight in this visit gets the flat page, unless the reader asked for 3D.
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
    const [{ Flight }] = await Promise.all([
        import('./scene/flight.js'),
        document.fonts.load('500 58px "Bodoni Moda Variable"'), document.fonts.load('400 30px "IBM Plex Mono"')
    ]);
    const opening = { id: 'bits', accent: '#ffb45a' };
    const stops = [opening, ...stations, { ...opening }].map((s) => ({ ...s, ...VIEWS[s.id] }));
    const flight = new Flight($('#scene'), stops, base, query.get('look') === 'solid' ? 'solid' : 'lines');
    if (!asked) flight.onSlow = () => { sessionStorage.setItem('slow', '1'); location.reload(); };
    const sections = [$('#top'), ...document.querySelectorAll('.station'), $('#cv')];
    const panels = [$('.intro'), ...document.querySelectorAll('.panel')], rail = [...document.querySelectorAll('.rail a')];
    let tops = [];
    const measure = () => {
        flight.resize(); tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
        // How much of the height each text leaves free above itself; on a tall screen the object lives there.
        flight.free = panels.map((el) => (el ? clamp((innerHeight - el.offsetHeight) / innerHeight, 0.2, 0.7) : 0.45));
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
        // The text on show, for the bubbles to keep clear of.
        const el = panels[Math.round(p)], near = el ? clamp(1 - Math.abs(p - Math.round(p)) / 0.42) : 0;
        flight.avoid = null;
        if (near > 0.15) {
            // Line by line, the ink and not the block: a short line leaves the rest of its width to the bubbles.
            const lines = [];
            for (const part of el.children) {
                if (getComputedStyle(part).opacity < 0.3) continue;
                ink.selectNodeContents(part);
                for (const q of part.matches('img, figure') ? [part.getBoundingClientRect()] : ink.getClientRects()) if (q.height && q.width) lines.push(q);
            }
            if (lines.length) flight.avoid = { lines, k: clamp((near - 0.15) / 0.3) };
        }
        const now = Math.round(p) - 1;
        if (now !== active) { active = now; rail.forEach((a, i) => a.classList.toggle('on', i === now)); root.classList.toggle('at-cv', now >= stations.length); }
    };

    const frame = (now) => {
        const dt = Math.min(0.3, (now - last) / 1000); last = now;
        const goal = where();
        p = Math.abs(goal - p) > 2.5 ? goal : p + (goal - p) * (1 - Math.exp(-dt * 7));
        if (Math.abs(goal - p) < 0.0004) p = goal;
        lay();
        // Behind the CV sheet the scene dims, and rests once it is covered.
        const over = clamp((scrollY - tops.at(-1) + innerHeight * 0.15) / (innerHeight * 0.6));
        if (over < 1 || !flight.rested) flight.render(p, now / 1000, dt, 1 - over * 0.85);
        flight.rested = over >= 1;
        requestAnimationFrame(frame);
    };

    await flight.prepare(Math.round(p));
    if (flight.renderer.compileAsync) await flight.renderer.compileAsync(flight.scene, flight.camera);
    root.classList.add('ready');
    requestAnimationFrame(frame);

    addEventListener('pointermove', (e) => {
        flight.pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
        const free = !e.target.closest('a, button, .live, .cv');
        flight.hover = free ? flight.pick(e.clientX, e.clientY) : -1;
        root.style.cursor = flight.hover >= 0 ? 'pointer' : '';
    });
    // Dragging sideways on free ground turns the object.
    let drag = null, dragged = 0;
    addEventListener('pointerdown', (e) => {
        if (e.button || e.target.closest('a, button, .live, .cv')) return;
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
    addEventListener('click', (e) => {
        if (dragged > 8 || e.target.closest('a, button, .live, .cv') || getSelection().toString()) return;
        const i = flight.pick(e.clientX, e.clientY);
        if (i > 0) sections[i].scrollIntoView({ behavior: 'smooth' });
    });
    addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
        if (!step || e.altKey || e.ctrlKey || e.metaKey || root.classList.contains('at-cv')) return;
        e.preventDefault();
        sections[Math.max(0, Math.min(sections.length - 1, Math.round(where()) + step))].scrollIntoView({ behavior: 'smooth' });
    });
    window.__flight = { flight, jump: (v) => { p = v; scrollTo({ top: tops[Math.floor(v)] + (v % 1) * ((tops[Math.floor(v) + 1] ?? tops.at(-1)) - tops[Math.floor(v)]), behavior: 'instant' }); } };
}
