// Builds every figure of light lines: public/lines/<id>.lin
//   node tools/figures.mjs            all
//   node tools/figures.mjs parking    some
// A figure is rebuilt from a picture (traces/<id>.json, written by tools/trace.py) or drawn in code (tools/drawn.mjs).
// Either way it is a handful of strokes, cut here into short pieces that follow each other along the line, as a pen
// would draw them. All figures hold the same number of pieces, so one figure turns into the next by moving piece i to
// piece i, and the pieces of a line stay joined on the way.
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { drawn } from './drawn.mjs';
import { COUNT, REACH, BYTES } from '../src/scene/lines-format.js';

const traced = readdirSync('traces').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const want = process.argv.slice(2), ids = [...new Set([...traced, ...Object.keys(drawn)])].filter((id) => !want.length || want.includes(id));
mkdirSync('public/lines', { recursive: true });

/** Puts the strokes in the order a pen would draw them: start at the top, then always go on with the nearest end. */
function chain(paths) {
    const end = (p, last) => p.pts[last ? p.pts.length - 1 : 0], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const left = [...paths], out = [];
    let at = [0, 9, 0];
    while (left.length) {
        let best = 0, flip = false, d = Infinity;
        left.forEach((p, i) => { for (const last of [false, true]) { const x = far(at, end(p, last)); if (x < d) { d = x; best = i; flip = last; } } });
        const [p] = left.splice(best, 1);
        if (flip) { p.pts.reverse(); p.at = p.at.map((v) => p.len - v).reverse(); }
        out.push(p); at = end(p, true);
    }
    return out;
}

/** Cuts the strokes into COUNT pieces, one after the other along the line, each stroke getting its share by length. */
function pieces(strokes) {
    const paths = chain(strokes.map(({ pts, w }) => {
        const at = [0];
        for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
        return { pts: pts.map((p) => [...p]), w, at, len: at.at(-1) };
    }).filter((p) => p.len > 1e-4));
    const total = paths.reduce((s, p) => s + p.len, 0);
    if (paths.length > COUNT) throw new Error(`${paths.length} strokes are more than ${COUNT} pieces`);
    const share = paths.map((p) => Math.max(1, Math.round((p.len / total) * COUNT)));
    // Rounding leaves a few pieces over or missing: the longest strokes take them.
    const byLength = paths.map((p, i) => i).sort((a, b) => paths[b].len - paths[a].len);
    for (let n = share.reduce((s, k) => s + k, 0), i = 0; n !== COUNT; i++) { const j = byLength[i % byLength.length], d = n < COUNT ? 1 : share[j] > 1 ? -1 : 0; share[j] += d; n += d; }
    const out = [];
    paths.forEach(({ pts, w, at, len }, n) => {
        const k = share[n];
        let j = 1;
        const point = (d) => { while (j < at.length - 1 && at[j] < d) j++; const t = (d - at[j - 1]) / (at[j] - at[j - 1] || 1); return pts[j - 1].map((v, c) => v + (pts[j][c] - v) * t); };
        let a = point(0);
        for (let i = 1; i <= k; i++) { const b = point((len * i) / k); out.push({ s: [...a, ...b], w }); a = b; }
    });
    return { segs: out, lit: out.length, total };
}

function write(id, { segs }) {
    const buf = Buffer.alloc(COUNT * BYTES);
    segs.forEach(({ s, w }, i) => {
        const o = i * BYTES;
        for (let k = 0; k < 6; k++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s[k] / REACH)) * 32767), o + k * 2);
        buf.writeUInt8(Math.round(255 * Math.min(1, w)), o + 15);
    });
    const zip = gzipSync(buf, { level: 9 });
    writeFileSync(`public/lines/${id}.lin`, zip);
    return zip.length;
}

let sum = 0;
for (const id of ids) {
    const strokes = traced.includes(id) ? JSON.parse(readFileSync(`traces/${id}.json`, 'utf8')).strokes : drawn[id]();
    const cut = pieces(strokes), n = write(id, cut); sum += n;
    console.log(`${id.padEnd(9)} ${String(strokes.length).padStart(3)} strokes, ${cut.total.toFixed(1).padStart(5)} long, ${String(cut.lit).padStart(4)} pieces, ${(n / 1024).toFixed(0).padStart(3)} kB${traced.includes(id) ? '' : '  (drawn)'}`);
}
console.log(`${ids.length} figures, ${(sum / 1024).toFixed(0)} kB`);
