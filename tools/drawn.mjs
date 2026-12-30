// Figures that are drawn in code, for stations without a picture to rebuild them from.
// A stroke is { pts, w }: a line through space and its strength. Few strokes, and curved ones.
const { cos, sin, PI, hypot, acos } = Math, TAU = 2 * PI;

const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add3(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A smooth line through the points (Catmull-Rom). */
export function spline(pts, closed = false, steps = 12) {
    const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]), out = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
        const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        for (let s = 0; s < steps; s++) {
            const t = s / steps, t2 = t * t, t3 = t2 * t;
            out.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
        }
    }
    out.push(closed ? out[0] : pts[n - 1]);
    return out;
}

function pen() {
    const list = [];
    const add = (pts, w = 1) => { list.push({ pts, w }); };
    const curve = (pts, w, closed = false) => add(spline(pts, closed), w);
    /** A circle or an arc around `c` in the plane of the unit vectors u and v. */
    const ring = (c, r, u, v, w, from = 0, to = TAU, steps = 48) => add(Array.from({ length: steps + 1 }, (_, i) => {
        const a = from + ((to - from) * i) / steps;
        return add3(add3(c, u, cos(a) * r), v, sin(a) * r);
    }), w);
    /** A tube along a path as a few lines along it and a few rings around it. `rad` is a number or a function of 0..1. */
    const tube = (path, rad, w, { sides = 4, rings = 2, phase = 0 } = {}) => {
        const P = spline(path, false, 10), n = P.length, R = (t) => (typeof rad === 'function' ? rad(t) : rad);
        let N = null;
        const frames = P.map((p, i) => {
            const T = unit(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]));
            N = N ? unit(add3(N, T, -dot(N, T))) : unit(cross(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
            return { p, N, B: cross(T, N) };
        });
        for (let s = 0; s < sides; s++) {
            const a = phase + (s / sides) * TAU;
            add(frames.map((f, i) => add3(add3(f.p, f.N, cos(a) * R(i / (n - 1))), f.B, sin(a) * R(i / (n - 1)))), w);
        }
        for (let k = 0; k < rings; k++) {
            const i = Math.round(((k + 1) / (rings + 1)) * (n - 1)), f = frames[i];
            ring(f.p, R(i / (n - 1)), f.N, f.B, w * 0.8, 0, TAU, 24);
        }
    };
    return { list, add, curve, ring, tube };
}

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

// The opening: a network. Points on a sphere, joined by arcs that bow outwards.
function network() {
    const p = pen(), n = 16, R = 0.86, nodes = [];
    for (let i = 0; i < n; i++) {
        const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996;
        nodes.push([cos(a) * r, y, sin(a) * r]);
    }
    const arc = (a, b, w) => {
        const om = acos(Math.max(-1, Math.min(1, dot(a, b))));
        p.add(Array.from({ length: 25 }, (_, i) => {
            const t = i / 24, s = [0, 1, 2].map((k) => (sin((1 - t) * om) * a[k] + sin(t * om) * b[k]) / sin(om));
            return s.map((v) => v * R * (1 + 0.07 * sin(PI * t) * om));
        }), w);
    };
    const done = new Set();
    nodes.forEach((a, i) => {
        const near = nodes.map((b, j) => [dot(a, b), j]).filter(([, j]) => j !== i).sort((x, y) => y[0] - x[0]);
        // Two neighbours, and one far link for some: short hops and long ones, as in any network.
        for (const [, j] of [...near.slice(0, 2), ...(i % 4 === 0 ? [near[9]] : [])]) {
            const key = i < j ? `${i}-${j}` : `${j}-${i}`;
            if (done.has(key)) continue;
            done.add(key); arc(a, nodes[j], near.indexOf(near.find(([, k]) => k === j)) < 2 ? 0.9 : 0.5);
        }
        const u = unit(cross(a, Math.abs(a[1]) < 0.9 ? Y : X)), v = cross(a, u);
        p.ring(a.map((q) => q * R), 0.035, u, v, 1, 0, TAU, 16);
    });
    return p.list;
}

// An unmanned aircraft above terrain: the ground as lines of a height field, the path it flies, what its sensor sees.
function uav() {
    const p = pen();
    const ground = (x, z) => -0.66 + 0.13 * sin(1.9 * x + 1.3 * z) + 0.09 * cos(2.7 * z - 1.1 * x);
    for (let i = 0; i < 6; i++) { const z = -0.75 + i * 0.3; p.curve(Array.from({ length: 9 }, (_, k) => { const x = -0.95 + k * 0.2375; return [x, ground(x, z), z]; }), 0.42); }
    for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38; p.curve(Array.from({ length: 7 }, (_, k) => { const z = -0.75 + k * 0.25; return [x, ground(x, z), z]; }), 0.3); }
    // The aircraft: a slender body, long straight wings, a V tail and a pusher propeller.
    const h = 0.36;
    p.tube([[-0.4, h, 0], [-0.1, h + 0.01, 0], [0.2, h + 0.01, 0], [0.44, h - 0.02, 0]], (t) => 0.012 + 0.05 * sin(PI * Math.min(1, t * 1.15)) ** 0.7, 1, { sides: 4, rings: 1, phase: PI / 4 });
    const wing = (s) => [[0.12, h + 0.03, 0], [0.07, h + 0.07, s * 0.8], [0.0, h + 0.07, s * 0.8], [-0.04, h + 0.03, 0]];
    for (const s of [-1, 1]) { p.add(wing(s), 1); p.add([[-0.36, h, 0], [-0.47, h + 0.17, s * 0.17], [-0.41, h + 0.17, s * 0.17], [-0.3, h, 0]], 0.9); }
    p.ring([-0.43, h, 0], 0.085, Y, Z, 0.8, 0, TAU, 24);
    p.ring([0.3, h - 0.05, 0], 0.028, X, Z, 0.9, 0, TAU, 16);
    // What the sensor sees, and the way flown.
    const spot = [0.42, 0, 0.12], r = 0.2;
    p.add(Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * TAU, x = spot[0] + cos(a) * r, z = spot[2] + sin(a) * r * 0.8; return [x, ground(x, z) + 0.012, z]; }), 0.85);
    for (const a of [0.6, 3.6]) { const x = spot[0] + cos(a) * r, z = spot[2] + sin(a) * r * 0.8; p.add([[0.3, h - 0.08, 0], [x, ground(x, z) + 0.012, z]], 0.4); }
    p.curve([[-1.0, 0.12, -0.62], [-0.82, 0.24, -0.4], [-0.62, 0.32, -0.16], [-0.46, h, 0]], 0.38);
    return p.list;
}

// A tablet with a learning game for children: cards on the screen, two of them turned up and lifted, a matching pair.
function tablet() {
    const p = pen();
    /** A rectangle with round corners around (cx, cy) in the plane z. */
    const plate = (cx, cy, w, h, r, z, weight) => {
        const pts = [];
        for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, 1.5 * PI]])
            for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * (PI / 2); pts.push([cx + sx * (w / 2 - r) + cos(a) * r, cy + sy * (h / 2 - r) + sin(a) * r, z]); }
        pts.push(pts[0]); p.add(pts, weight);
    };
    const star = (cx, cy, r, z, weight) => p.add(Array.from({ length: 11 }, (_, i) => { const a = PI / 2 + (i / 10) * TAU, q = i % 2 ? r * 0.42 : r; return [cx + cos(a) * q, cy + sin(a) * q, z]; }), weight);
    plate(0, 0, 1.9, 1.34, 0.1, -0.12, 1);
    plate(-0.04, 0, 1.62, 1.14, 0.03, -0.1, 0.7);
    p.ring([0.87, 0, -0.1], 0.035, X, Y, 0.7, 0, TAU, 16);
    const cw = 0.4, ch = 0.44;
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
        const x = -0.04 + (col - 1) * 0.5, y = (0.5 - row) * 0.54, up = (row === 0 && col === 0) || (row === 1 && col === 2);
        const z = up ? 0.2 : -0.08;
        plate(x, y, cw, ch, 0.05, z, up ? 1 : 0.55);
        if (up) {
            star(x, y, 0.13, z + 0.02, 0.95);
            // What holds a lifted card: a short line from each upper corner back to the screen.
            for (const sx of [-1, 1]) p.add([[x + sx * (cw / 2 - 0.05), y + ch / 2, z], [x + sx * (cw / 2 - 0.05), y + ch / 2, -0.08]], 0.3);
        } else if ((row + col) % 2) p.ring([x, y, z], 0.1, X, Y, 0.45, 0, TAU, 24);
        else p.add([[x - 0.1, y - 0.08, z], [x + 0.1, y - 0.08, z], [x, y + 0.1, z], [x - 0.1, y - 0.08, z]], 0.45);
    }
    return p.list;
}

// A house that runs on its own power: panels on the roof, a battery on the wall, a heat pump beside it, the lines
// between them, and what it reports going out from the ridge.
function house() {
    const p = pen();
    const g = -0.68, e = 0, top = 0.4, x0 = -0.85, x1 = 0.15, d = 0.36, wall = d + 0.012;
    // Only the sides that are seen: the front wall, the roof above it and the gable on the right.
    p.add([[x0, g, d], [x0, e, d], [x0, top, 0]], 0.9);
    p.add([[x1, g, d], [x1, e, d], [x1, top, 0], [x1, e, -d], [x1, g, -d], [x1, g, d]], 0.9);
    for (const [y, z] of [[g, d], [e, d], [top, 0]]) p.add([[x0, y, z], [x1, y, z]], 0.9);
    // The panels lie on the roof that faces the viewer, a little above it.
    const lift = unit([0, d, top - e]), roof = (x, s) => add3([x, e + s * (top - e), d * (1 - s)], lift, 0.03);
    const a = -0.75, b = 0.05, s0 = 0.14, s1 = 0.86;
    p.add([roof(a, s0), roof(b, s0), roof(b, s1), roof(a, s1), roof(a, s0)], 1);
    for (let i = 1; i < 4; i++) { const x = a + ((b - a) * i) / 4; p.add([roof(x, s0), roof(x, s1)], 0.6); }
    p.add([roof(a, 0.5), roof(b, 0.5)], 0.6);
    // The battery on the wall, three bars for its charge.
    const box = (x, y, w, h, z, weight) => p.add([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], [x - w / 2, y - h / 2, z]], weight);
    box(-0.55, -0.36, 0.2, 0.38, wall, 0.9);
    for (let i = 0; i < 3; i++) p.add([[-0.61, -0.49 + i * 0.1, wall], [-0.49, -0.49 + i * 0.1, wall]], 0.6);
    // The heat pump: a box with its fan.
    const h0 = 0.45, h1 = 0.85, ht = g + 0.42, zf = 0.3, zb = 0.02;
    box((h0 + h1) / 2, (g + ht) / 2, h1 - h0, ht - g, zf, 0.9);
    p.add([[h0, ht, zf], [h0, ht, zb], [h1, ht, zb], [h1, ht, zf]], 0.7);
    p.add([[h1, g, zf], [h1, g, zb], [h1, ht, zb]], 0.5);
    const hub = [(h0 + h1) / 2, (g + ht) / 2, zf + 0.005];
    p.ring(hub, 0.15, X, Y, 0.9, 0, TAU, 32);
    for (let i = 0; i < 3; i++) { const t = (i / 3) * TAU; p.curve([hub, add3(hub, [cos(t + 0.5), sin(t + 0.5), 0], 0.07), add3(hub, [cos(t), sin(t), 0], 0.14)], 0.5); }
    // Power: from the panels down to the battery, and on to the heat pump.
    p.add([roof(-0.55, s0), [-0.55, e, wall], [-0.55, -0.17, wall]], 0.75);
    p.ring([-0.55, -0.17, wall], 0.028, X, Y, 0.9, 0, TAU, 16);
    p.curve([[-0.45, -0.42, wall], [-0.15, -0.5, wall], [0.15, -0.5, wall], [0.3, -0.47, 0.33], [h0, -0.42, zf]], 0.75);
    p.ring([h0, -0.42, zf], 0.028, X, Y, 0.9, 0, TAU, 16);
    // The sun, and the telemetry.
    const sun = [0.6, 0.72, -0.3];
    p.ring(sun, 0.12, X, Y, 0.9, 0, TAU, 32);
    for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU, dir = [cos(t), sin(t), 0]; p.add([add3(sun, dir, 0.17), add3(sun, dir, 0.25)], 0.6); }
    for (const r of [0.09, 0.16, 0.23]) p.ring([x0, top, 0], r, X, Y, 0.55, 0.3 * PI, 0.75 * PI, 16);
    return p.list;
}

export const drawn = { bits: network, uav, tablet, house };
