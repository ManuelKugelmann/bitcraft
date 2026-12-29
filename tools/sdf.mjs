// Signed distance building blocks. Every shape is a function (x, y, z) -> distance; y is up, +z faces the viewer.
const { abs, max, min, hypot, cos, sin, PI, sqrt } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const sphere = (r) => (x, y, z) => hypot(x, y, z) - r;
export const ellipsoid = (a, b, c) => (x, y, z) => {
    const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c));
    return k1 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
export const box = (a, b, c, r = 0) => (x, y, z) => {
    const qx = abs(x) - a + r, qy = abs(y) - b + r, qz = abs(z) - c + r;
    return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};
const disc = (rad, ax, r, h, e) => {
    const dx = rad - r + e, dy = abs(ax) - h + e;
    return hypot(max(dx, 0), max(dy, 0)) + min(max(dx, dy), 0) - e;
};
export const cylX = (r, h, e = 0) => (x, y, z) => disc(hypot(y, z), x, r, h, e);
export const cylY = (r, h, e = 0) => (x, y, z) => disc(hypot(x, z), y, r, h, e);
export const cylZ = (r, h, e = 0) => (x, y, z) => disc(hypot(x, y), z, r, h, e);
export const torusZ = (R, r) => (x, y, z) => hypot(hypot(x, y) - R, z) - r;
export const torusY = (R, r) => (x, y, z) => hypot(hypot(x, z) - R, y) - r;
/** Capsule from a to b, its radius running from r1 to r2. */
export const limb = (a, b, r1, r2 = r1) => {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz;
    return (x, y, z) => {
        const px = x - a[0], py = y - a[1], pz = z - a[2];
        const h = clamp((px * bx + py * by + pz * bz) / bb, 0, 1);
        return hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h);
    };
};
/** Polygon in the plane of two axes, pulled out along the third. `plane` is 'xy', 'xz' or 'zy'. */
export const prism = (pts, h, plane = 'xy', e = 0) => {
    const d2 = (px, py) => {
        let d = Infinity, s = 1;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const [ix, iy] = pts[i], [jx, jy] = pts[j];
            const ex = jx - ix, ey = jy - iy, wx = px - ix, wy = py - iy;
            const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
            const bx = wx - ex * t, by = wy - ey * t;
            d = min(d, bx * bx + by * by);
            const c1 = py >= iy, c2 = py < jy, c3 = ex * wy > ey * wx;
            if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
        }
        return s * sqrt(d);
    };
    return (x, y, z) => {
        const [u, v, w] = plane === 'xy' ? [x, y, z] : plane === 'xz' ? [x, z, y] : [z, y, x];
        const a = d2(u, v) + e, b = abs(w) - h + e;
        return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - e;
    };
};

export const at = (f, a, b, c) => (x, y, z) => f(x - a, y - b, z - c);
export const rotX = (f, d) => { const c = cos((d * PI) / 180), s = sin((d * PI) / 180); return (x, y, z) => f(x, c * y + s * z, c * z - s * y); };
export const rotY = (f, d) => { const c = cos((d * PI) / 180), s = sin((d * PI) / 180); return (x, y, z) => f(c * x - s * z, y, s * x + c * z); };
export const rotZ = (f, d) => { const c = cos((d * PI) / 180), s = sin((d * PI) / 180); return (x, y, z) => f(c * x + s * y, c * y - s * x, z); };
export const scale = (f, k) => (x, y, z) => f(x / k, y / k, z / k) * k;
export const mirX = (f) => (x, y, z) => f(abs(x), y, z);
export const mirZ = (f) => (x, y, z) => f(x, y, abs(z));
export const any = (...fs) => (x, y, z) => { let d = Infinity; for (const f of fs) d = min(d, f(x, y, z)); return d; };
export const cut = (f, ...gs) => (x, y, z) => { let d = f(x, y, z); for (const g of gs) d = max(d, -g(x, y, z)); return d; };
export const both = (f, g) => (x, y, z) => max(f(x, y, z), g(x, y, z));
export const melt = (k, ...fs) => (x, y, z) => {
    let d = fs[0](x, y, z);
    for (let i = 1; i < fs.length; i++) { const e = fs[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; }
    return d;
};
export const shell = (f, t) => (x, y, z) => abs(f(x, y, z)) - t;
