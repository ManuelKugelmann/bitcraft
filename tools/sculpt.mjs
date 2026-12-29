// Bakes the sculptures into public/vol/<id>.vol: gzip of two planes of N^3 bytes (distance, material), each stored as
// differences along x, and a coarse plane of HALO^3 bytes with the glow around lit parts. Distances are cut off at BAND and square-root coded, which keeps the precision at the surface.
// Usage: node tools/sculpt.mjs [id ...]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { cpus } from 'node:os';
import { sculptures } from './sculptures.mjs';
import { N, EXTENT, BAND, HALO, FALLOFF } from '../src/scene/volume-format.js';

const B = 8, SAFE = 0.2;

function nearest(parts, x, y, z) {
    let d = Infinity, w = 0;
    for (let p = 0; p < parts.length; p++) { const e = parts[p][0](x, y, z); if (e < d) { d = e; w = p; } }
    return [d, w];
}

function bake(id) {
    const model = sculptures[id](), lit = model.filter(([, m]) => m === 1);
    const parts = model.map(([f, m]) => [f, typeof m === 'function' ? m : () => m]);
    const out = new Uint8Array(N * N * N * 2), half = N * N * N;
    const raw = new Uint8Array(out.length), at = (h) => ((h + 0.5) / N * 2 - 1) * EXTENT;
    let inside = 0, edge = Infinity;
    // Blocks far from any surface are filled from one sample at their centre.
    for (let bk = 0; bk < N; bk += B) for (let bj = 0; bj < N; bj += B) for (let bh = 0; bh < N; bh += B) {
        const mid = B / 2 - 0.5;
        const [far] = nearest(parts, at(bh + mid), at(bj + mid), at(bk + mid));
        const skip = Math.abs(far) > BAND + SAFE;
        for (let k = bk; k < bk + B; k++) for (let j = bj; j < bj + B; j++) for (let h = bh; h < bh + B; h++) {
            const i = (k * N + j) * N + h;
            let d = far, w = -1, x, y, z;
            if (!skip) { x = at(h); y = at(j); z = at(k); [d, w] = nearest(parts, x, y, z); }
            if (d < 0) inside++;
            if (h === 0 || j === 0 || k === 0 || h === N - 1 || j === N - 1 || k === N - 1) edge = Math.min(edge, d);
            const c = Math.max(-1, Math.min(1, d / BAND));
            raw[i] = Math.round(127.5 + 127.5 * Math.sign(c) * Math.sqrt(Math.abs(c)));
            raw[half + i] = Math.abs(c) >= 1 ? 0 : Math.round(parts[w][1](x, y, z) * 255);
        }
    }
    for (let i = 0; i < out.length; i++) out[i] = i % N ? raw[i] - raw[i - 1] : raw[i];
    const halo = new Uint8Array(HALO ** 3), to = (h) => ((h + 0.5) / HALO * 2 - 1) * EXTENT;
    if (lit.length) for (let i = 0; i < halo.length; i++) {
        const [d] = nearest(lit, to(i % HALO), to(Math.floor(i / HALO) % HALO), to(Math.floor(i / HALO / HALO)));
        halo[i] = Math.round(255 * Math.exp(-Math.max(d, 0) * FALLOFF));
    }
    return { file: gzipSync(Buffer.concat([out, halo]), { level: 9 }), inside: inside / half, edge };
}

if (isMainThread) {
    const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(sculptures);
    mkdirSync('public/vol', { recursive: true });
    const queue = [...ids], t0 = Date.now();
    let bytes = 0;
    await Promise.all(Array.from({ length: Math.min(queue.length, Math.max(1, cpus().length - 2)) }, () => new Promise((done, fail) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: {} });
        const next = () => { const id = queue.shift(); if (id) worker.postMessage(id); else worker.terminate().then(done); };
        worker.on('error', fail);
        worker.on('message', ({ id, file, inside, edge }) => {
            writeFileSync(`public/vol/${id}.vol`, file); bytes += file.length;
            console.log(`${id.padEnd(9)} ${(file.length / 1024).toFixed(0).padStart(4)} kB  filled ${(inside * 100).toFixed(1)} %  margin ${edge.toFixed(3)}`);
            next();
        });
        next();
    })));
    console.log(`${ids.length} sculptures, ${(bytes / 1024).toFixed(0)} kB, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
} else if (workerData) {
    parentPort.on('message', (id) => parentPort.postMessage({ id, ...bake(id) }));
}
