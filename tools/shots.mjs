// Pictures of the page in the installed Chrome.
//   node tools/shots.mjs thumbs [id ...]     thumbnails of the figures -> public/thumbs
//   node tools/shots.mjs page 0 1 1.5 ...    the flight at these stops -> shots/ (--tall for a phone, --url=... for a deployed page)
//   node tools/shots.mjs plain --url=...     the page without scripts and the printed CV -> shots/plain.jpg, shots/cv.pdf
//   node tools/shots.mjs grab out.jpg --url=...   a picture of any page, for project pictures (--wait=ms before the shot)
//   node tools/shots.mjs fallback --soft     checks that a slow device is moved to the flat page
// Everywhere: --size=1200x630 for the window, --out=file for a single picture, --soft to render without a graphics card.
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
import { VIEWS } from '../src/scene/views.js';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [what, ...rest] = args.filter((a) => !a.startsWith('--'));
const flag = (name) => flags.find((f) => f.startsWith(`--${name}=`))?.slice(name.length + 3);
const tall = flags.includes('--tall'), soft = flags.includes('--soft'), remote = flag('url'), out = flag('out');
const size = flag('size')?.split('x').map(Number);
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const server = remote ? null : await createServer({ server: { port: 0 }, logLevel: 'error' });
await server?.listen();
const url = remote || server.resolvedUrls.local[0];
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: [`--use-angle=${soft ? 'swiftshader' : 'd3d11'}`, soft ? '--enable-unsafe-swiftshader' : '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
try {
    const page = await browser.newPage(), problems = [];
    page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) problems.push(m.text()); });
    page.on('pageerror', (e) => problems.push(String(e)));
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    await page.setViewport(size ? { width: size[0], height: size[1] } : what === 'thumbs' ? { width: 420, height: 420, deviceScaleFactor: 2 } : tall ? { width: 412, height: 860, deviceScaleFactor: 2 } : { width: 1600, height: 900 });
    if (what === 'grab') {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 40000 });
        await new Promise((ok) => setTimeout(ok, Number(flag('wait') ?? 2500)));
        await page.screenshot({ path: rest[0], type: rest[0].endsWith('.webp') ? 'webp' : 'jpeg', quality: 84 });
        console.log(`${rest[0]}: ${await page.title()}`);
    } else if (what === 'fallback') {
        // A device without a graphics card must end up on the flat page by itself, or keep the reel running: run with --soft.
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction('document.documentElement.classList.contains("ready")', { timeout: 60000 });
        const t0 = Date.now();
        const flat = await page.waitForFunction('!document.documentElement.classList.contains("fly") && document.readyState === "complete"', { timeout: 25000, polling: 500 }).then(() => true, () => false);
        if (flat) console.log(`flat page after ${((Date.now() - t0) / 1000).toFixed(1)} s, button says "${await page.$eval('#mode', (b) => b.textContent)}"`);
        else {
            // The reel of lines is light: it may keep up even without a graphics card. Then it must run at 18 frames a second or more.
            const fps = await page.evaluate(() => new Promise((ok) => { let n = 0; const t = performance.now(), f = () => { n++; if (performance.now() - t > 4000) ok(n / 4); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
            console.log(`the reel stays, at ${fps.toFixed(0)} frames a second and ${await page.evaluate(() => window.__flight.flight.ratio.toFixed(2))} of the resolution`);
            if (fps < 18) process.exitCode = 1;
        }
    } else if (what === 'plain') {
        // The page as a reader without scripts gets it, and the CV as it prints. Needs a built page: --url=...
        mkdirSync('shots', { recursive: true });
        await page.setJavaScriptEnabled(false);
        await page.setViewport({ width: 1280, height: 900 });
        await page.goto(url, { waitUntil: 'networkidle0' });
        await page.screenshot({ path: 'shots/plain.jpg', type: 'jpeg', quality: 80, fullPage: true });
        await page.pdf({ path: 'shots/cv.pdf', format: 'A4' });
        console.log('plain page and CV written');
    } else {
    const t0 = Date.now();
    // `still`: the reel does not play by itself. --photo shows the picture behind each figure (--wait=ms: how far it has come up).
    await page.goto(`${url}?fly&still`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('document.documentElement.classList.contains("ready") && window.__flight', { timeout: soft ? 110000 : 45000 });
    console.log(`ready after ${Date.now() - t0} ms on ${await page.evaluate(() => { const g = window.__flight.flight.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; })}`);
    if (what === 'thumbs') {
        mkdirSync('public/thumbs', { recursive: true });
        const ids = rest.length ? rest : Object.keys(VIEWS);
        await page.addStyleTag({ content: 'body > *:not(#scene) { visibility: hidden !important } .panel, .intro { display: none !important }' });
        for (const id of ids) {
            await page.evaluate(async (name) => {
                const { flight } = window.__flight, i = flight.stops.findIndex((x) => x.id === name);
                await flight.lines.load(name);
                window.__still = { flight, i };
                flight.fixed = true; flight.ratio = 2; flight.resize(); flight.bold = 1.6;
                if (!flight.live) { flight.live = flight.render; flight.render = () => {}; }
                flight.place = () => [0, 0, 1.6]; flight.shown = 1; flight.stop = i;
                flight.dust.visible = false; flight.back.visible = false; flight.renderer.setClearColor(0x0b0b0e, 1);
                flight.live(i, 0, 0.001);
                await new Promise((ok) => requestAnimationFrame(() => { flight.live(i, 0, 0.001); requestAnimationFrame(ok); }));
            }, id);
            await page.screenshot({ path: `public/thumbs/${id}.webp`, type: 'webp', quality: 82, clip: { x: 0, y: 0, width: 420, height: 420 } });
        }
        console.log(`${ids.length} thumbnails`);
    } else {
        mkdirSync('shots', { recursive: true });
        for (const at of rest.map(Number)) {
            await page.evaluate((v) => window.__flight.jump(v), at);
            await new Promise((ok) => setTimeout(ok, 1300));
            if (flags.includes('--photo')) { await page.evaluate(() => window.__flight.show(true)); await new Promise((ok) => setTimeout(ok, Number(flag('wait') ?? 1800))); }
            const fps = await page.evaluate(() => new Promise((ok) => { let n = 0; const t = performance.now(), f = () => (++n < 20 ? requestAnimationFrame(f) : ok(Math.round(20000 / (performance.now() - t)))); requestAnimationFrame(f); }));
            await page.screenshot({ path: out || `shots/${flag('pre') ?? ''}${tall ? 'tall-' : ''}${String(at).padStart(5, '0')}.jpg`, type: 'jpeg', quality: out ? 86 : 80 });
            console.log(`stop ${at}: ${fps} fps, ratio ${await page.evaluate(() => window.__flight.flight.ratio.toFixed(2))}, figure ${await page.evaluate(() => { const b = window.__flight.flight.box; return [b.x - b.w, b.y - b.h, b.x + b.w, b.y + b.h].map(Math.round).join(' '); })}`);
        }
    }
    }
    if (problems.length) { console.log([...new Set(problems)].slice(0, 12).join('\n')); if (what !== 'grab') process.exitCode = 1; }
} finally {
    await browser.close(); await server?.close();
}
