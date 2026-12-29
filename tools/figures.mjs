// Builds every figure of light lines: public/lines/<id>.lin
//   node tools/figures.mjs            all
//   node tools/figures.mjs parking    some
// A figure is rebuilt from a picture (traces/<id>.json, written by tools/trace.py) or drawn in code (tools/drawn.mjs).
// Either way it is a handful of strokes, cut here into short pieces of one length. All figures hold the same number of
// pieces in a shared order, so one figure turns into the next by moving piece i to piece i.
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { drawn } from './drawn.mjs';
import { COUNT, REACH, BYTES, STEP } from '../src/scene/lines-format.js';

const traced = readdirSync('traces').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const want = process.argv.slice(2), ids = [...new Set([...traced, ...Object.keys(drawn)])].filter((id) => !want.length || want.includes(id));
mkdirSync('public/lines', { recursive: true });

/** Cuts strokes into pieces of about STEP; a figure with more line than COUNT pieces of that length gets longer pieces. */
function pieces(strokes) {
    const paths = strokes.map(({ pts, w }) => {
        const at = [0];
        for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
        return { pts, w, at, len: at.at(-1) };
    }).filter((p) => p.len > 1e-4);
    const total = paths.reduce((s, p) => s + p.len, 0), step = Math.max(STEP, total / (COUNT - paths.length));
    const out = [];
    for (const { pts, w, at, len } of paths) {
        const k = Math.max(1, Math.round(len / step));
        let j = 1;
        const point = (d) => { while (j < at.length - 1 && at[j] < d) j++; const t = (d - at[j - 1]) / (at[j] - at[j - 1] || 1); return pts[j - 1].map((v, c) => v + (pts[j][c] - v) * t); };
        let a = point(0);
        for (let i = 1; i <= k; i++) { const b = point((len * i) / k); out.push({ s: [...a, ...b], w }); a = b; }
    }
    if (out.length > COUNT) throw new Error(`${out.length} pieces are more than ${COUNT}`);
    // Spare pieces lie unlit on lit ones, spread evenly, and light up when the next figure needs them.
    const lit = out.length;
    for (let i = 0; out.length < COUNT; i++) out.push({ ...out[Math.floor(((i * 0.6180339887) % 1) * lit)], w: 0 });
    return { segs: out, lit, total };
}

function write(id, { segs }) {
    const E = REACH, key = ({ s }) => Math.floor((((s[1] + s[4]) / 2 + E) / (2 * E)) * 30) * 10 + Math.atan2(s[2] + s[5], s[0] + s[3]);
    segs.sort((p, q) => key(p) - key(q));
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
