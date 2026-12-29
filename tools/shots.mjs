// Pictures of the page in the installed Chrome.
//   node tools/shots.mjs thumbs [id ...]     thumbnails of the sculptures -> public/thumbs
//   node tools/shots.mjs page 0 1 1.5 ...    the flight at these stops -> shots/ (--tall for a phone, --url=... for a deployed page)
//   node tools/shots.mjs plain --url=...     the page without scripts and the printed CV -> shots/plain.jpg, shots/cv.pdf
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
import { VIEWS } from '../src/scene/views.js';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [what, ...rest] = args.filter((a) => !a.startsWith('--'));
const tall = flags.includes('--tall'), remote = flags.find((f) => f.startsWith('--url='))?.slice(6);
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const server = remote ? null : await createServer({ server: { port: 0 }, logLevel: 'error' });
await server?.listen();
const url = remote || server.resolvedUrls.local[0];
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
try {
    const page = await browser.newPage(), problems = [];
    page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) problems.push(m.text()); });
    page.on('pageerror', (e) => problems.push(String(e)));
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    await page.setViewport(what === 'thumbs' ? { width: 1024, height: 1024 } : tall ? { width: 412, height: 860, deviceScaleFactor: 2 } : { width: 1600, height: 900 });
    if (what === 'plain') {
        // The page as a reader without scripts gets it, and the CV as it prints. Needs a built page: --url=...
        mkdirSync('shots', { recursive: true });
        await page.setJavaScriptEnabled(false);
        await page.setViewport({ width: 1280, height: 900 });
        await page.goto(url, { waitUntil: 'networkidle0' });
        await page.screenshot({ path: 'shots/plain.jpg', type: 'jpeg', quality: 80, fullPage: true });
        await page.pdf({ path: 'shots/cv.pdf', format: 'A4' });
        console.log('plain page and CV written');
        if (problems.length) console.log([...new Set(problems)].join('\n'));
        process.exit(0);
    }
    const t0 = Date.now();
    await page.goto(`${url}?fly`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('document.documentElement.classList.contains("ready") && window.__flight', { timeout: 45000 });
    console.log(`ready after ${Date.now() - t0} ms on ${await page.evaluate(() => { const g = window.__flight.flight.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; })}`);
    if (what === 'thumbs') {
        mkdirSync('public/thumbs', { recursive: true });
        const ids = rest.length ? rest : Object.keys(VIEWS);
        await page.addStyleTag({ content: 'body > *:not(#scene) { visibility: hidden !important } .panel, .intro { display: none !important }' });
        for (const id of ids) {
            await page.evaluate(async (name) => {
                const { flight } = window.__flight, s = flight.sculpture, i = flight.stops.findIndex((x) => x.id === name);
                await s.load(name);
                window.__still = { flight, i };
                flight.fixed = true; flight.ratio = 1; flight.resize();
                if (!flight.live) { flight.live = flight.render; flight.render = () => {}; }
                flight.place = () => [0, 0, 1.12]; flight.shown = 1; flight.stop = i;
                flight.bubbles = flight.bubbles.map((b) => { if (b) b.ball.visible = b.label.visible = false; return null; });
                flight.years = flight.years.map((m) => { if (m) m.visible = false; return null; });
                flight.dust.visible = false;
                flight.live(i, 0, 0.001);
                await new Promise((ok) => requestAnimationFrame(() => { flight.live(i, 0, 0.001); requestAnimationFrame(ok); }));
            }, id);
            await page.screenshot({ path: `public/thumbs/${id}.webp`, type: 'webp', quality: 82, clip: { x: 0, y: 0, width: 1024, height: 1024, scale: 0.5 } });
        }
        console.log(`${ids.length} thumbnails`);
    } else {
        mkdirSync('shots', { recursive: true });
        for (const at of rest.map(Number)) {
            await page.evaluate((v) => window.__flight.jump(v), at);
            await new Promise((ok) => setTimeout(ok, 1300));
            const fps = await page.evaluate(() => new Promise((ok) => { let n = 0; const t = performance.now(), f = () => (++n < 20 ? requestAnimationFrame(f) : ok(Math.round(20000 / (performance.now() - t)))); requestAnimationFrame(f); }));
            await page.screenshot({ path: `shots/${tall ? 'tall-' : ''}${String(at).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 80 });
            console.log(`stop ${at}: ${fps} fps, ratio ${await page.evaluate(() => window.__flight.flight.ratio.toFixed(2))}`);
        }
    }
    if (problems.length) { console.log([...new Set(problems)].slice(0, 12).join('\n')); process.exitCode = 1; }
} finally {
    await browser.close(); await server?.close();
}
