import { N, BAND } from './volume-format.js';

// Unpacks a sculpture and smooths its distances once, so that normals stay free of the 8-bit steps.
const half = new Float32Array(1), bits = new Uint32Array(half.buffer);
function toHalf(v) {
    half[0] = v;
    const f = bits[0], s = (f >>> 16) & 0x8000, e = ((f >>> 23) & 255) - 112;
    if (e <= 0) return s;
    return s | (e << 10) | ((f >>> 13) & 1023);
}

function blur(src, step) {
    const out = new Float32Array(src.length);
    for (let i = 0; i < src.length; i++) {
        const c = Math.floor(i / step) % N;
        out[i] = src[i] * 0.5 + (src[c ? i - step : i] + src[c < N - 1 ? i + step : i]) * 0.25;
    }
    return out;
}

self.onmessage = async ({ data: { id, url } }) => {
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${url}: ${res.status}`);
        const raw = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
        const n = N * N * N;
        for (let i = 1; i < n * 2; i++) if (i % N) raw[i] += raw[i - 1];
        let d = new Float32Array(n);
        for (let i = 0; i < n; i++) { const c = (raw[i] - 127.5) / 127.5; d[i] = c * Math.abs(c) * BAND; }
        for (const step of [1, N, N * N]) d = blur(d, step);
        const out = new Uint16Array(n * 2);
        for (let i = 0; i < n; i++) { out[i * 2] = toHalf(d[i]); out[i * 2 + 1] = toHalf(raw[n + i] / 255); }
        const halo = raw.slice(n * 2);
        self.postMessage({ id, data: out, halo }, [out.buffer, halo.buffer]);
    } catch (e) {
        self.postMessage({ id, error: String(e) });
    }
};
