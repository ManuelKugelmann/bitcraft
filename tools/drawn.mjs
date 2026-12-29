// Figures that are drawn stroke by stroke instead of being traced from a solid: the subjects of client work.
// A stroke is { pts, w, n }: a polyline, its strength, and the outward direction of the surface it lies on
// (a vector, a function of a point, or nothing for lines that show from all sides).
const { cos, sin, PI, hypot } = Math, TAU = 2 * PI;

function pen() {
    const list = [];
    const add = (pts, w = 1, n = null) => { list.push({ pts, w, n }); };
    const line = (a, b, w, n) => add([a, b], w, n);
    /** A circle around `c` in the plane spanned by the unit vectors u and v. */
    const ring = (c, r, u, v, w, n, steps = 48, from = 0, to = TAU) => add(Array.from({ length: steps + 1 }, (_, i) => {
        const a = from + ((to - from) * i) / steps;
        return [c[0] + r * (cos(a) * u[0] + sin(a) * v[0]), c[1] + r * (cos(a) * u[1] + sin(a) * v[1]), c[2] + r * (cos(a) * u[2] + sin(a) * v[2])];
    }), w, n);
    /** The twelve edges of a box; each edge shows from the two sides it borders. */
    const box = (c, h, w, edges = true) => {
        const out = (p) => { const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]].map((v, i) => v / h[i]); const m = Math.max(...d.map(Math.abs)); return d.map((v) => (Math.abs(v) > m - 0.01 ? v : 0)); };
        for (const a of [0, 1, 2]) for (const s of [-1, 1]) for (const t of [-1, 1]) {
            const p = [0, 0, 0], q = [0, 0, 0], b = (a + 1) % 3, d = (a + 2) % 3;
            p[a] = c[a] - h[a]; q[a] = c[a] + h[a]; p[b] = q[b] = c[b] + s * h[b]; p[d] = q[d] = c[d] + t * h[d];
            add([p, q], w, edges ? out : null);
        }
    };
    /** A rectangle in a plane: corner `o`, edge vectors a and b. */
    const quad = (o, a, b, w, n) => add([o, [o[0] + a[0], o[1] + a[1], o[2] + a[2]], [o[0] + a[0] + b[0], o[1] + a[1] + b[1], o[2] + a[2] + b[2]], [o[0] + b[0], o[1] + b[1], o[2] + b[2]], o], w, n);
    return { list, add, line, ring, box, quad };
}

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const radial = (p) => [p[0], 0, p[2]];

/** A car as side outlines and a few cross lines; `place` maps (along, up, across) to space. `light` draws it with fewer lines. */
function car(p, place, w, n, light = false, len = 0.28, high = 0.075, wide = 0.1) {
    const side = [[0, 0.16], [0, 0.42], [0.1, 0.56], [0.27, 0.96], [0.62, 0.96], [0.78, 0.6], [0.97, 0.5], [1, 0.16], [0.86, 0.16], [0.8, 0.02], [0.72, 0.16], [0.3, 0.16], [0.24, 0.02], [0.16, 0.16], [0, 0.16]];
    if (light) {
        // From outside the tower a car shows its tail: body, cabin and lamps; from the side its outline.
        const h = wide / 2, end = (pts, k) => p.add(pts.map(([t, u]) => place(len, u * high, t * h)), w * k, n);
        end([[-1, 0.16], [-1, 0.56], [1, 0.56], [1, 0.16], [-1, 0.16]], 1);
        end([[-0.92, 0.56], [-0.7, 0.96], [0.7, 0.96], [0.92, 0.56]], 1);
        end([[-0.85, 0.42], [-0.5, 0.42]], 1); end([[0.5, 0.42], [0.85, 0.42]], 1);
        for (const t of [-1, 1]) p.add(side.slice(0, 8).map(([a, u]) => place(a * len, u * high, t * h)), w * 0.28, (q) => [-q[2] * t * 0 + n[0] * 0.5 - n[2] * t, 0, n[2] * 0.5 + n[0] * t]);
        return;
    }
    for (const t of [-1, 1]) p.add(side.map(([a, u]) => place(a * len, u * high, (t * wide) / 2)), w, n);
    for (const k of [1, 3, 4, 6, 7]) p.add([place(side[k][0] * len, side[k][1] * high, -wide / 2), place(side[k][0] * len, side[k][1] * high, wide / 2)], w * 0.8, n);
}

// The car towers of the Autostadt in Wolfsburg: twenty levels of cars around a lift.
function tower() {
    const p = pen(), R = 0.5, shaft = 0.16, low = -0.98, levels = 20, step = 1.9 / levels, per = 16;
    for (let l = 0; l <= levels; l++) {
        const y = low + l * step, edge = l === 0 || l === levels;
        p.ring([0, y, 0], R, X, Z, edge ? 0.9 : 0.22, radial, 72);
        if (l < levels) p.ring([0, y, 0], shaft, X, Z, 0.22, null, 40);
    }
    for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; p.line([cos(a) * R, low, sin(a) * R], [cos(a) * R, low + 1.9, sin(a) * R], 0.16, radial); }
    for (const r of [0.34, 0.18]) p.ring([0, low + 1.9, 0], r, X, Z, 0.3, Y, 48);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.line([cos(a) * 0.18, low + 1.9, sin(a) * 0.18], [cos(a) * R, low + 1.9, sin(a) * R], 0.3, Y); }
    const gone = [11, 2];                                           // the slot whose car is on the lift
    for (let l = 0; l < levels; l++) for (let i = 0; i < per; i++) {
        if (l === gone[0] && i === gone[1]) continue;
        const a = (i / per) * TAU, y = low + l * step + 0.008;
        car(p, (s, u, t) => [cos(a) * (shaft + 0.03 + s) - sin(a) * t, y + u, sin(a) * (shaft + 0.03 + s) + cos(a) * t], 0.55, [cos(a), 0, sin(a)], true);
    }
    // The lift: a mast with a carriage that holds one car.
    for (const [x, z] of [[-0.03, -0.03], [0.03, -0.03], [0.03, 0.03], [-0.03, 0.03]]) p.line([x, low, z], [x, low + 1.9, z], 0.75, null);
    for (let y = low; y < low + 1.9; y += 0.095) p.quad([-0.03, y, -0.03], [0.06, 0, 0], [0, 0, 0.06], 0.4, null);
    const a = (gone[1] / per) * TAU, y = low + gone[0] * step + 0.008, at = (s, u, t) => [cos(a) * (s - 0.1) - sin(a) * t, y + u, sin(a) * (s - 0.1) + cos(a) * t];
    car(p, at, 1, null);
    p.add([at(-0.02, -0.006, -0.06), at(0.3, -0.006, -0.06), at(0.3, -0.006, 0.06), at(-0.02, -0.006, 0.06), at(-0.02, -0.006, -0.06)], 1, null);
    return p.list;
}

// A self-service coffee station as iovent builds them: cabinet, screen, outlet, payment, and its line to the cloud.
function coffee() {
    const p = pen(), f = 0.3, front = Z;
    p.box([0, -0.55, 0], [0.42, 0.42, f], 0.7);
    p.box([0, 0.4, 0], [0.42, 0.53, f], 0.7);
    p.line([0, -0.95, f], [0, -0.14, f], 0.4, front);
    p.quad([-0.4, -0.97, f], [0.8, 0, 0], [0, 0.05, 0], 0.3, front);
    p.quad([-0.36, -0.1, f], [0.72, 0, 0], [0, 0.96, 0], 0.35, front);                     // the dark front panel
    p.quad([-0.2, 0.3, f], [0.5, 0, 0], [0, 0.32, 0], 1, front);                           // screen
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
        const x = -0.15 + c * 0.1, y = 0.52 - r * 0.14;
        p.add([[x - 0.022, y + 0.03, f], [x - 0.016, y - 0.03, f], [x + 0.016, y - 0.03, f], [x + 0.022, y + 0.03, f], [x - 0.022, y + 0.03, f]], 0.75, front);
    }
    for (const y of [0.2, 0.09, -0.02]) { p.ring([-0.29, y, f], 0.032, X, Y, 0.8, front, 20); p.ring([-0.29, y, f], 0.014, X, Y, 0.5, front, 12); }
    p.quad([-0.1, -0.08, f], [0.24, 0, 0], [0, 0.3, 0], 0.8, front);                       // outlet niche
    p.quad([-0.1, -0.08, f - 0.14], [0.24, 0, 0], [0, 0.3, 0], 0.3, front);
    for (const [x, y] of [[-0.1, -0.08], [0.14, -0.08], [-0.1, 0.22], [0.14, 0.22]]) p.line([x, y, f], [x, y, f - 0.14], 0.3, front);
    p.add([[0.02, 0.22, f - 0.07], [0.02, 0.13, f - 0.07]], 0.9, front);
    for (const y of [-0.07, 0.03]) p.ring([0.02, y, f - 0.07], y < 0 ? 0.032 : 0.042, X, Z, 0.9, null, 20);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.line([0.02 + cos(a) * 0.032, -0.07, f - 0.07 + sin(a) * 0.032], [0.02 + cos(a) * 0.042, 0.03, f - 0.07 + sin(a) * 0.042], 0.6, null); }
    p.quad([0.2, -0.04, f], [0.13, 0, 0], [0, 0.2, 0], 0.9, front);                        // payment
    p.quad([0.215, 0.08, f], [0.1, 0, 0], [0, 0.06, 0], 0.6, front);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) p.quad([0.222 + c * 0.031, -0.025 + r * 0.03, f], [0.02, 0, 0], [0, 0.018, 0], 0.5, front);
    p.line([0.2, 0.2, f], [0.33, 0.2, f], 0.7, front);
    // Every machine reports to the fleet: arcs of a signal above it.
    for (const r of [0.1, 0.19, 0.28]) p.ring([0, 0.95, 0], r, X, Y, 0.75, null, 24, PI * 0.2, PI * 0.8);
    p.ring([0, 0.95, 0], 0.015, X, Y, 1, null, 10);
    return p.list;
}

// A driving simulator: seat box, wheel and pedals in front of three screens that show the road.
function simulator() {
    const p = pen(), rot = (a, [x, y, z], o) => [o[0] + cos(a) * x + sin(a) * z, o[1] + y, o[2] - sin(a) * x + cos(a) * z];
    p.quad([-0.34, -0.82, -0.75], [0.68, 0, 0], [0, 0, 1.2], 0.55, null);
    for (const x of [-0.34, 0.34]) p.line([x, -0.82, 0.45], [x * 0.5, -0.82, 0.8], 0.4, null);
    const seat = [[-0.5, 0.42], [-0.56, 0.38], [-0.47, -0.2], [-0.42, -0.5], [0.02, -0.52], [0.07, -0.56], [0.07, -0.62], [-0.48, -0.62], [-0.56, -0.5], [-0.63, 0.34], [-0.56, 0.38]];
    for (const x of [-0.2, 0.2]) p.add(seat.map(([z, y]) => [x, y, z]), 0.9, null);
    for (const k of [0, 2, 3, 4, 6, 7, 9]) p.line([-0.2, seat[k][1], seat[k][0]], [0.2, seat[k][1], seat[k][0]], 0.6, null);
    for (const x of [-0.26, 0.26]) p.add([[x, -0.62, -0.5], [x, -0.82, -0.56], [x, -0.82, 0.1], [x, -0.62, 0.04]], 0.5, null);
    // Wheel, tilted towards the driver, on its column.
    const c = [0, -0.08, 0.3], u = X, v = [0, cos(0.4), sin(0.4)];
    p.ring(c, 0.19, u, v, 1, null, 40); p.ring(c, 0.165, u, v, 0.6, null, 36); p.ring(c, 0.05, u, v, 0.8, null, 16);
    for (const a of [0, PI, PI * 1.5]) p.line([c[0] + cos(a) * 0.05 * u[0] + sin(a) * 0.05 * v[0], c[1] + sin(a) * 0.05 * v[1], c[2] + sin(a) * 0.05 * v[2]], [c[0] + cos(a) * 0.165, c[1] + sin(a) * 0.165 * v[1], c[2] + sin(a) * 0.165 * v[2]], 0.8, null);
    p.line(c, [0, -0.2, 0.58], 0.7, null); p.box([0, -0.24, 0.62], [0.3, 0.06, 0.05], 0.55, false);
    for (const x of [-0.26, 0.26]) p.line([x, -0.3, 0.62], [x, -0.82, 0.62], 0.4, null);
    for (const x of [-0.1, 0.06]) p.quad([x, -0.8, 0.42], [0.07, 0, 0], [0, 0.12, 0.06], 0.7, null);
    // Three screens around the driver, each with its part of the road.
    const road = (a, o, part) => {
        const P = (x, y) => rot(a, [x, y, 0], o);
        p.add([P(-0.36, -0.21), P(0.36, -0.21), P(0.36, 0.21), P(-0.36, 0.21), P(-0.36, -0.21)], 0.95, null);
        p.add([P(-0.385, -0.235), P(0.385, -0.235), P(0.385, 0.235), P(-0.385, 0.235), P(-0.385, -0.235)], 0.4, null);
        p.line(P(0, -0.235), rot(a, [0, -0.6, -0.02], o), 0.35, null);
        p.line(P(-0.36, 0.02), P(0.36, 0.02), 0.5, null);                                   // horizon
        const far = -part * 0.74;                                                             // where the road ends, seen from this screen
        const clip = (x0, y0, x1, y1) => { const out = []; for (let i = 0; i <= 12; i++) { const x = x0 + ((x1 - x0) * i) / 12, y = y0 + ((y1 - y0) * i) / 12; if (Math.abs(x) <= 0.36 && Math.abs(y) <= 0.21) out.push(P(x, y)); } return out; };
        for (const e of [-0.5, 0.5]) { const s = clip(far, 0.02, far + e * 1.3, -0.21); if (s.length > 1) p.add(s, 0.8, null); }
        for (let i = 0; i < 5; i++) { const t0 = 0.12 + i * 0.19, s = clip(far, 0.02 - 0.23 * t0, far, 0.02 - 0.23 * (t0 + 0.09)); if (s.length > 1) p.add(s, 0.7, null); }
    };
    road(0, [0, 0.12, 0.92], 0); road(0.82, [-0.66, 0.12, 0.66], -1); road(-0.82, [0.66, 0.12, 0.66], 1);
    // Seen over the driver's shoulder: the screens stand at the back.
    return p.list.map((s) => ({ ...s, pts: s.pts.map(([x, y, z]) => [-x, y, -z + 0.1]) }));
}

// A photo studio as set.a.light 3D simulates it: backdrop, a softbox, a camera and someone to light.
function studio() {
    const p = pen(), floor = -0.9;
    const sweep = (x) => [[x, floor, 0.75], [x, floor, -0.25], ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI * 0.5; return [x, floor + 0.3 - cos(a) * 0.3, -0.25 - sin(a) * 0.3]; }), [x, 0.55, -0.55]];
    for (let i = 0; i <= 8; i++) p.add(sweep(-0.85 + i * 0.2125), i % 8 === 0 ? 0.5 : 0.2, null);
    for (const z of [0.75, 0.4, 0.05]) p.line([-0.85, floor, z], [0.85, floor, z], z === 0.75 ? 0.5 : 0.2, null);
    for (const y of [-0.3, 0.1, 0.55]) p.line([-0.85, y, -0.55], [0.85, y, -0.55], y === 0.55 ? 0.5 : 0.2, null);
    // Someone to light, as a stack of rings like a scan.
    const body = [[-0.9, 0.05, 0.07], [-0.5, 0.055, 0.07], [-0.2, 0.075, 0.075], [-0.12, 0.13, 0.085], [0, 0.115, 0.075], [0.12, 0.1, 0.07], [0.26, 0.125, 0.08], [0.36, 0.14, 0.075], [0.42, 0.06, 0.05], [0.46, 0.04, 0.04], [0.5, 0.06, 0.065], [0.57, 0.072, 0.08], [0.64, 0.062, 0.07], [0.69, 0.02, 0.03]];
    const at = (y) => { for (let i = 1; i < body.length; i++) if (y <= body[i][0]) { const [y0, a0, b0] = body[i - 1], [y1, a1, b1] = body[i], t = (y - y0) / (y1 - y0); return [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t]; } return [0.01, 0.01]; };
    for (let y = -0.9; y <= 0.69; y += 0.026) {
        const [a, b] = at(y), legs = y < -0.16;
        for (const x of legs ? [-0.065, 0.065] : [0]) p.add(Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * TAU; return [0.1 + x + cos(t) * (legs ? a : a), y, -0.05 + sin(t) * b]; }), 0.6, (q) => [q[0] - 0.1 - x, 0, q[2] + 0.05]);
    }
    // The softbox: an octagon on a stand, turned towards the subject, and its light.
    const L = [-0.55, 0.42, 0.42], to = [0.1, 0.25, -0.05], d = [to[0] - L[0], to[1] - L[1], to[2] - L[2]], dl = hypot(...d), n = d.map((v) => v / dl);
    const u = [n[2], 0, -n[0]].map((v) => v / hypot(n[2], n[0])), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const oct = (r, k) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU + PI / 8; return [0, 1, 2].map((j) => L[j] + n[j] * k + r * (cos(a) * u[j] + sin(a) * v[j])); });
    p.add(oct(0.3, 0), 1, null); p.add(oct(0.26, 0), 0.7, null); p.add(oct(0.06, -0.24), 0.8, null);
    for (let i = 0; i < 8; i++) p.line(oct(0.3, 0)[i], oct(0.06, -0.24)[i], 0.7, null);
    const back = [0, 1, 2].map((j) => L[j] - n[j] * 0.3);
    p.line(back, [back[0], floor + 0.25, back[2]], 0.7, null);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; p.line([back[0], floor + 0.25, back[2]], [back[0] + cos(a) * 0.2, floor, back[2] + sin(a) * 0.2], 0.6, null); }
    for (const [x, y] of [[0, 0], [0.16, 0.1], [-0.16, 0.1], [0.14, -0.14], [-0.14, -0.14]]) {
        const from = [0, 1, 2].map((j) => L[j] + u[j] * x + v[j] * y), end = [0.1 + x * 0.5, 0.25 + y * 2.2, -0.02];
        p.add(Array.from({ length: 9 }, (_, i) => from.map((q, j) => q + ((end[j] - q) * (i + 1)) / 9.5)), 0.28, null);
    }
    // The camera on its tripod.
    const C = [0.5, -0.02, 0.6];
    p.box(C, [0.09, 0.06, 0.05], 0.9, false);
    p.box([C[0], C[1] + 0.075, C[2]], [0.035, 0.018, 0.035], 0.6, false);
    const aim = [0.1 - C[0], 0.2 - C[1], -0.05 - C[2]], al = hypot(...aim), an = aim.map((q) => q / al), cu = [an[2], 0, -an[0]].map((q) => q / hypot(an[2], an[0])), cv = [an[1] * cu[2] - an[2] * cu[1], an[2] * cu[0] - an[0] * cu[2], an[0] * cu[1] - an[1] * cu[0]];
    for (const k of [0.05, 0.11, 0.17]) p.ring([0, 1, 2].map((j) => C[j] + an[j] * k), k > 0.15 ? 0.05 : 0.043, cu, cv, 0.85, null, 20);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; p.line([0, 1, 2].map((j) => C[j] + an[j] * 0.05 + 0.043 * (cos(a) * cu[j] + sin(a) * cv[j])), [0, 1, 2].map((j) => C[j] + an[j] * 0.17 + 0.05 * (cos(a) * cu[j] + sin(a) * cv[j])), 0.6, null); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.2; p.line([C[0], C[1] - 0.06, C[2]], [C[0] + cos(a) * 0.24, floor, C[2] + sin(a) * 0.24], 0.65, null); }
    return p.list;
}

export const drawn = { parking: tower, vending: coffee, wheel: simulator, softbox: studio };
