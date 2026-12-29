// Draws every sculpture as a figure of light lines: public/lines/<id>.lin
//   node tools/figures.mjs            all
//   node tools/figures.mjs parking    some
// The lines are the contours of the solid on stacked planes, so a figure reads like a scan of the object.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { sculptures } from './sculptures.mjs';
import { drawn } from './drawn.mjs';
import { COUNT, REACH, BYTES } from '../src/scene/lines-format.js';

const want = process.argv.slice(2), ids = Object.keys(sculptures).filter((id) => !want.length || want.includes(id));
mkdirSync('public/lines', { recursive: true });
const E = 1.14;

/** The solid as one distance function, and the material nearest to a point. */
function solid(parts) {
    const d = (x, y, z) => { let m = Infinity; for (const [f] of parts) { const v = f(x, y, z); if (v < m) m = v; } return m; };
    const mat = (x, y, z) => { let m = Infinity, k = 0; for (const [f, w] of parts) { const v = f(x, y, z); if (v < m) { m = v; k = w; } } return typeof k === 'function' ? k(x, y, z) : k; };
    return { d, mat };
}

/** Contours of `d` on `count` planes across `axis` (0 x, 1 y, 2 z), as segments [ax, ay, az, bx, by, bz]. */
function contours(d, axis, count, res) {
    const out = [], step = (2 * E) / res, val = new Float64Array((res + 1) * (res + 1));
    const point = (u, v, w) => (axis === 1 ? [u, w, v] : axis === 0 ? [w, u, v] : [u, v, w]);
    for (let s = 0; s < count; s++) {
        const w = -E + ((s + 0.5) / count) * 2 * E;
        for (let j = 0; j <= res; j++) for (let i = 0; i <= res; i++) val[j * (res + 1) + i] = d(...point(-E + i * step, -E + j * step, w));
        for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
            const a = val[j * (res + 1) + i], b = val[j * (res + 1) + i + 1], c = val[(j + 1) * (res + 1) + i + 1], e = val[(j + 1) * (res + 1) + i];
            const code = (a < 0) | ((b < 0) << 1) | ((c < 0) << 2) | ((e < 0) << 3);
            if (code === 0 || code === 15) continue;
            const u0 = -E + i * step, v0 = -E + j * step, t = (p, q) => p / (p - q);
            const edge = [[u0 + t(a, b) * step, v0], [u0 + step, v0 + t(b, c) * step], [u0 + t(e, c) * step, v0 + step], [u0, v0 + t(a, e) * step]];
            const pairs = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[0, 2]], 10: [[0, 1], [2, 3]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[3, 0]] }[code];
            for (const [p, q] of pairs) out.push([...point(...edge[p], w), ...point(...edge[q], w)]);
        }
    }
    return out;
}

/** Cuts the strokes of a drawn figure into COUNT pieces of about the same length. */
function pieces(strokes) {
    const edges = [];
    for (const { pts, w, n } of strokes) for (let i = 1; i < pts.length; i++) edges.push({ a: pts[i - 1], b: pts[i], w, n, len: Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]) });
    if (edges.length > COUNT) throw new Error(`${edges.length} edges are more than ${COUNT} lines`);
    const count = (l) => edges.reduce((s, e) => s + Math.max(1, Math.round(e.len / l)), 0);
    let lo = 1e-4, hi = 1;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (count(mid) > COUNT) lo = mid; else hi = mid; }
    const out = [];
    for (const e of edges) {
        const k = Math.max(1, Math.round(e.len / hi)), at = (t) => e.a.map((v, j) => v + (e.b[j] - v) * t);
        for (let i = 0; i < k; i++) {
            const s = [...at(i / k), ...at((i + 1) / k)], m = at((i + 0.5) / k), n = typeof e.n === 'function' ? e.n(m) : e.n || [0, 0, 0], l = Math.hypot(...n) || 1;
            out.push({ s, w: e.w, n: n.map((v) => v / l) });
        }
    }
    // The few that are missing repeat a line, unlit.
    for (let i = 0; out.length < COUNT; i += 7) out.push({ ...out[i % out.length], w: 0 });
    return out;
}

function write(id, segs) {
    const key = ({ s }) => Math.floor(((s[1] + s[4]) / 2 + E) / (2 * E) * 30) * 10 + Math.atan2(s[2] + s[5], s[0] + s[3]);
    segs.sort((p, q) => key(p) - key(q));
    const buf = Buffer.alloc(COUNT * BYTES);
    segs.forEach(({ s, w, n }, i) => {
        const o = i * BYTES;
        for (let k = 0; k < 6; k++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s[k] / REACH)) * 32767), o + k * 2);
        for (let k = 0; k < 3; k++) buf.writeInt8(Math.round(n[k] * 127), o + 12 + k);
        buf.writeUInt8(Math.round(255 * w), o + 15);
    });
    const zip = gzipSync(buf, { level: 9 });
    writeFileSync(`public/lines/${id}.lin`, zip);
    return zip.length;
}

function figure(id) {
    if (drawn[id]) return write(id, pieces(drawn[id]()));
    const { d, mat } = solid(sculptures[id]());
    let segs = [];
    // More planes until the figure has enough lines to choose from.
    for (let n = 34; ; n = Math.round(n * 1.35)) {
        segs = [...contours(d, 1, n, 150).map((s) => [s, 1]), ...contours(d, 0, Math.round(n * 0.36), 150).map((s) => [s, 0.55]), ...contours(d, 2, Math.round(n * 0.36), 150).map((s) => [s, 0.55])];
        if (segs.length >= COUNT * 1.1 || n > 150) break;
    }
    // An even choice, then an order that both ends of a morph share: by height, then around the upright axis.
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    while (segs.length > COUNT) segs.splice(Math.floor(rnd() * segs.length), 1);
    while (segs.length < COUNT) segs.push([segs[Math.floor(rnd() * segs.length)][0], 0]);
    const key = ([s]) => Math.floor(((s[1] + s[4]) / 2 + E) / (2 * E) * 30) * 10 + Math.atan2(s[2] + s[5], s[0] + s[3]);
    segs.sort((p, q) => key(p) - key(q));

    const buf = Buffer.alloc(COUNT * BYTES), h = 0.004;
    segs.forEach(([s, w], i) => {
        const o = i * BYTES, m = [(s[0] + s[3]) / 2, (s[1] + s[4]) / 2, (s[2] + s[5]) / 2];
        for (let k = 0; k < 6; k++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s[k] / REACH)) * 32767), o + k * 2);
        const g = [d(m[0] + h, m[1], m[2]) - d(m[0] - h, m[1], m[2]), d(m[0], m[1] + h, m[2]) - d(m[0], m[1] - h, m[2]), d(m[0], m[1], m[2] + h) - d(m[0], m[1], m[2] - h)];
        const l = Math.hypot(...g) || 1;
        for (let k = 0; k < 3; k++) buf.writeInt8(Math.round((g[k] / l) * 127), o + 12 + k);
        const k = mat(...m);
        buf.writeUInt8(Math.round(255 * w * (k > 0.75 ? 1 : k > 0.25 ? 0.85 : 0.6)), o + 15);
    });
    const zip = gzipSync(buf, { level: 9 });
    writeFileSync(`public/lines/${id}.lin`, zip);
    return zip.length;
}

const t0 = Date.now(); let sum = 0;
for (const id of ids) { const n = figure(id); sum += n; console.log(`${id.padEnd(10)} ${(n / 1024).toFixed(0).padStart(5)} kB`); }
console.log(`${ids.length} figures, ${(sum / 1024).toFixed(0)} kB, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
