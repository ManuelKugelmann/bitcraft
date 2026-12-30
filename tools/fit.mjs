// Checks the reel on many window sizes: at every stop the text must fit between the bar and the lower edge, and the
// figure must not lie on it. Also checks that pointing at a figure, or tapping it, shows its picture, and that the lines
// of every figure then lie on that picture.
//   node tools/fit.mjs [--url=...]
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { REACH, EYE } from '../src/scene/lines-format.js';
const remote = process.argv.find((a) => a.startsWith('--url='))?.slice(6);
const server = remote ? null : await createServer({ server: { port: 0 }, logLevel: 'error' });
await server?.listen();
const url = remote || server.resolvedUrls.local[0];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
let bad = 0;
try {
    const open = async (w, h, touch) => {
        const page = await browser.newPage(), problems = [];
        page.on('pageerror', (e) => problems.push(String(e)));
        page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
        page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
        await page.setViewport({ width: w, height: h, hasTouch: touch, isMobile: touch });
        await page.goto(`${url}?fly&still`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction('document.documentElement.classList.contains("ready")', { timeout: 30000 });
        return { page, problems };
    };
    for (const [w, h] of [[1600, 900], [1280, 600], [1366, 768], [1024, 768], [768, 1024], [412, 860], [375, 667], [360, 640], [844, 390], [667, 375]]) {
        const { page, problems } = await open(w, h, w < 900);
        const n = await page.evaluate(() => window.__flight.stops.length);
        const notes = []; let small = 99, least = 9999;
        for (let i = 0; i < n - 1; i++) {
            await page.evaluate((v) => window.__flight.jump(v), i);
            await wait(900);
            const m = await page.evaluate(() => {
                const live = document.querySelector('.panel.live, .intro.live'), bar = document.querySelector('.bar').getBoundingClientRect().bottom;
                if (!live) return null;
                let top = 1e9, bottom = -1e9, left = 1e9, right = -1e9, small = 99;
                for (const el of live.querySelectorAll('p, h1, h2, li, dt, dd, figcaption, a')) {
                    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
                    if (!r.width || !r.height || s.visibility === 'hidden') continue;
                    top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); left = Math.min(left, r.left); right = Math.max(right, r.right);
                    small = Math.min(small, parseFloat(s.fontSize));
                }
                const b = window.__flight.flight.box;
                const ox = Math.min(right, b.x + b.w) - Math.max(left, b.x - b.w), oy = Math.min(bottom, b.y + b.h) - Math.max(top, b.y - b.h);
                return { over: Math.round(bar - top), under: Math.round(bottom - innerHeight), lap: ox > 0 && oy > 0 ? Math.round(Math.min(ox, oy)) : 0, out: Math.round(Math.max(b.x + b.w - innerWidth, -(b.x - b.w), -(b.y - b.h) + bar, b.y + b.h - innerHeight)), small, id: 0, fig: Math.round(Math.max(b.w, b.h) * 2), wrap: document.querySelector('.bar').offsetHeight > 70 };
            });
            if (!m) { notes.push(`stop ${i}: no live panel`); continue; }
            small = Math.min(small, m.small); m.id = `stop ${i}`; least = Math.min(least, m.fig);
            const say = [m.over > 0 && `text ${m.over} px under the bar`, m.under > 0 && `text ${m.under} px below the edge`, m.lap > 4 && `figure ${m.lap} px on the text`, m.out > 4 && `figure ${m.out} px outside`, m.fig < 150 && `figure only ${m.fig} px`, m.wrap && 'the bar wraps'].filter(Boolean);
            if (say.length) notes.push(`${m.id}: ${say.join(', ')}`);
        }
        bad += notes.length + problems.length;
        console.log(`${w}x${h}: ${notes.length ? notes.join('; ') : 'fits'}, smallest type ${small.toFixed(1)} px, smallest figure ${least} px${problems.length ? `\n  ${[...new Set(problems)].slice(0, 5).join('\n  ')}` : ''}`);
        await page.close();
    }
    // Pointing at a figure shows its picture; so does a tap.
    for (const [w, h, touch] of [[1600, 900, false], [412, 860, true]]) {
        const { page } = await open(w, h, touch);
        await page.evaluate(() => window.__flight.jump(2));
        await wait(1200);
        const b = await page.evaluate(() => window.__flight.flight.box);
        if (touch) await page.touchscreen.tap(b.x, b.y); else await page.mouse.move(b.x, b.y, { steps: 4 });
        await wait(2000);
        const on = await page.evaluate(() => ({ shown: window.__flight.flight.revealed, cursor: document.documentElement.classList.contains('on-figure'), hint: getComputedStyle(document.querySelector('.panel.live .hint .tap')).display }));
        if (touch) await page.touchscreen.tap(8, h - 8); else await page.mouse.move(10, h - 10, { steps: 4 });
        await wait(1500);
        const off = await page.evaluate(() => window.__flight.flight.revealed);
        const ok = on.shown > 0.9 && off < 0.1 && (touch ? on.hint !== 'none' : on.cursor && on.hint === 'none');
        if (!ok) bad++;
        console.log(`${touch ? 'tap' : 'pointer'}: picture ${on.shown.toFixed(2)} shown, ${off.toFixed(2)} after leaving${touch ? `, hint says tap: ${on.hint !== 'none'}` : `, cursor changes: ${on.cursor}`}${ok ? '' : '  <- wrong'}`);
        await page.close();
    }
    // With its picture up, every point of a figure must lie on the pixel it was traced from.
    for (const [w, h] of [[1600, 900], [412, 860], [844, 390]]) {
        const { page } = await open(w, h, w < 900);
        const ids = await page.evaluate(() => window.__flight.stops.map((s) => (s.image ? s.id : null)));
        let worst = 0, at = '';
        for (const [i, id] of ids.entries()) {
            if (!id) continue;
            await page.evaluate((v) => window.__flight.jump(v), i);
            await wait(900);
            await page.evaluate(() => window.__flight.show(true));
            await page.waitForFunction('window.__flight.flight.revealed === 1', { timeout: 8000 }).catch(() => {});
            const off = await page.evaluate((name, REACH, EYE) => {
                const { flight } = window.__flight, { points } = flight.lines.figures.get(name), pic = flight.pictures.get(name), eye = flight.eye;
                if (flight.revealed !== 1) return 999;
                const px = (v) => { v.project(flight.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
                let far = 0;
                for (const end of points) for (let k = 0; k < end.count; k++) {
                    const p = flight.eye.clone().set(end.getX(k), end.getY(k), end.getZ(k)).multiplyScalar(REACH);
                    const x = p.x / (1 - p.z / EYE), y = p.y / (1 - p.z / EYE), f = 1 - p.z / eye.z;
                    const a = px(flight.lines.mesh.localToWorld(p.clone().set(eye.x + (x - eye.x) * f, eye.y + (y - eye.y) * f, p.z)));
                    const b = px(flight.photo.localToWorld(p.clone().set(x / pic.x, y / pic.y, 0)));
                    far = Math.max(far, Math.hypot(a[0] - b[0], a[1] - b[1]));
                }
                return far;
            }, id, REACH, EYE);
            if (off > worst) { worst = off; at = id; }
        }
        if (worst > 0.5) bad++;
        console.log(`${w}x${h}: lines lie on their pictures within ${worst.toFixed(2)} px${worst > 0.5 ? `  <- ${at}` : ''}`);
        await page.close();
    }
} finally { await browser.close(); await server?.close(); }
process.exit(bad ? 1 : 0);
