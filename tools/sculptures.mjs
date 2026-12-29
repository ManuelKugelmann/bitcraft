// The sculptures of the flight. Each one is a list of parts [distance function, material].
import { sphere, ellipsoid, box, cylX, cylY, cylZ, torusZ, torusY, limb, prism, at, rotX, rotY, rotZ, scale, mirX, mirZ, any, cut, both, melt, shell } from './sdf.mjs';

export const LACQUER = 0, GOLD = 0.5, GLOW = 1;
const { sin, cos, abs, sqrt, PI, atan2, hypot, floor, max, min } = Math;
const range = (n) => [...Array(n).keys()];

function bits() {
    const parts = [];
    const gone = new Set(['2,2,2', '0,2,2', '2,0,0', '0,0,2']);
    for (const i of range(3)) for (const j of range(3)) for (const k of range(3)) {
        if (gone.has(`${i},${j},${k}`)) continue;
        const pick = (i * 7 + j * 5 + k * 3) % 8;
        const m = pick === 0 || pick === 5 ? GOLD : pick === 3 ? GLOW : LACQUER;
        parts.push([at(box(0.225, 0.225, 0.225, 0.045), (i - 1) * 0.5, (j - 1) * 0.5, (k - 1) * 0.5), m]);
    }
    return parts;
}

function cornell() {
    const room = cut(box(0.82, 0.82, 0.82, 0.02), at(box(0.72, 0.72, 0.82), 0, 0, 0.12));
    const frame = cut(at(box(0.86, 0.86, 0.05, 0.02), 0, 0, 0.8), box(0.73, 0.73, 2));
    return [
        [room, LACQUER], [frame, GOLD],
        [at(rotY(box(0.2, 0.46, 0.2, 0.015), 18), -0.27, -0.27, -0.22), GOLD],
        [at(rotY(box(0.19, 0.2, 0.19, 0.015), -20), 0.3, -0.53, 0.2), LACQUER],
        [at(sphere(0.19), 0.3, -0.14, 0.2), GOLD],
        [at(box(0.26, 0.025, 0.26, 0.01), 0, 0.71, 0), GLOW]
    ];
}

function egg() {
    const shape = (x, y, z) => ellipsoid(0.62, 0.86, 0.62)(x * (1 + 0.16 * y), y - 0.08, z * (1 + 0.16 * y));
    // Overlapping scales: rows around the egg, every second one moved by half a scale.
    const scales = (x, y, z) => {
        const v = (y + 0.9) * 6.2, a = atan2(z, x) / (2 * PI);
        let best = 0;
        for (const r of [floor(v), floor(v) + 1]) {
            const n = 15, u = a * n + (r & 1) * 0.5;
            const du = (u - Math.round(u)) * 1.15, dv = v - r + 0.25;
            best = max(best, (1 - hypot(du * 1.5, dv * 0.95)) * (0.55 + 0.45 * dv));
        }
        return min(max(best, 0), 0.6);
    };
    const skin = (x, y, z) => shape(x, y, z) - scales(x, y, z) * 0.095;
    const crack = (x, y, z) => {
        const a = atan2(x, z), line = 0.34 + 0.1 * (2 * abs(((a * 3.2) % 1 + 1) % 1 - 0.5) - 0.5) * 2;
        return max(abs(y - line) - 0.022, abs(a) - 1.35, -z);
    };
    const nest = range(26).map((i) => {
        const a = (i / 26) * 2 * PI, b = a + 0.75, r = 0.6 + 0.09 * sin(i * 2.4), h = -0.74 + 0.1 * sin(i * 1.7);
        return limb([cos(a) * r, h, sin(a) * r], [cos(b) * (r + 0.1), h + 0.1 * cos(i * 3.1), sin(b) * (r + 0.1)], 0.045, 0.03);
    });
    return [
        [cut(skin, crack), (x, y, z) => (scales(x, y, z) < 0.16 ? GOLD : LACQUER)],
        [(x, y, z) => max(shape(x, y, z) + 0.03, crack(x, y, z) - 0.02), GLOW],
        [any(...nest), GOLD]
    ];
}

function puffer() {
    const spikes = range(70).map((i) => {
        const y = 1 - (2 * (i + 0.5)) / 70, r = sqrt(1 - y * y), a = i * 2.39996;
        return [cos(a) * r, y, sin(a) * r];
    }).filter(([x, y, z]) => !(z > 0.62 && y < 0.5 && abs(x) < 0.72) && z > -0.9)
        .map(([x, y, z]) => limb([x * 0.52, y * 0.5, z * 0.52], [x * 0.79, y * 0.76, z * 0.79], 0.05, 0.006));
    const fan = (n, len, spread) => any(...range(n).map((i) => {
        const a = ((i / (n - 1)) - 0.5) * spread;
        return limb([0, 0, 0], [0, sin(a) * len, -cos(a) * len], 0.03, 0.045);
    }));
    return [
        [melt(0.12, ellipsoid(0.62, 0.58, 0.62), at(ellipsoid(0.26, 0.17, 0.2), 0, -0.1, 0.55)), LACQUER],
        [any(...spikes), GOLD],
        [mirX(at(sphere(0.165), 0.29, 0.2, 0.42)), GOLD],
        [mirX(at(sphere(0.125), 0.325, 0.215, 0.495)), GLOW],
        [mirX(at(sphere(0.062), 0.35, 0.23, 0.6)), LACQUER],
        [at(torusZ(0.075, 0.034), 0, -0.1, 0.74), GOLD],
        [at(fan(6, 0.42, 1.7), 0, 0, -0.56), GOLD],
        [mirX(at(rotY(fan(5, 0.32, 1.5), -62), 0.56, -0.1, 0.05)), GOLD],
        [at(rotX(fan(4, 0.27, 0.9), -62), 0, 0.5, -0.18), GOLD]
    ];
}

function palette() {
    const lean = (f) => rotY(rotX(f, 24), 0);
    const board = cut(melt(0.2, at(cylZ(0.6, 0.045, 0.03), -0.14, 0.04, 0), at(cylZ(0.46, 0.045, 0.03), 0.36, -0.12, 0)),
        at(cylZ(0.105, 0.3), 0.47, -0.3, 0), at(cylZ(0.16, 0.3), 0.86, -0.42, 0));
    const blob = (a, r, k) => at(ellipsoid(0.115 * k, 0.1 * k, 0.07), -0.14 + cos(a) * r, 0.04 + sin(a) * r, 0.07);
    const dabs = range(6).map((i) => blob(0.55 + i * 0.62, 0.43, 1 + 0.18 * sin(i * 2.2)));
    const swirl = range(9).map((i) => { const a = i * 0.9, r = 0.03 + i * 0.019; return at(sphere(0.075 - i * 0.004), 0.06 + cos(a) * r, -0.06 + sin(a) * r, 0.06 + i * 0.004); });
    const brush = [[-0.5, -0.02, 0.3], [0.78, -0.72, 0.36]];
    const along = (t) => brush[0].map((v, i) => v + (brush[1][i] - v) * t);
    return [
        [lean(board), LACQUER],
        [lean(any(dabs[0], dabs[2], dabs[4])), GLOW],
        [lean(any(dabs[1], dabs[3], dabs[5])), GOLD],
        [lean(melt(0.05, ...swirl)), GOLD],
        [lean(limb(along(0.3), along(1), 0.03, 0.022)), LACQUER],
        [lean(limb(along(0.16), along(0.3), 0.04, 0.034)), GOLD],
        [lean(limb(along(0), along(0.16), 0.012, 0.05)), GLOW]
    ];
}

function robot() {
    const head = box(0.64, 0.5, 0.5, 0.17);
    return [
        [cut(at(head, 0, 0.05, 0), at(box(0.5, 0.21, 0.2, 0.12), 0, 0.14, 0.5)), LACQUER],
        [cut(at(box(0.54, 0.25, 0.05, 0.14), 0, 0.14, 0.47), at(box(0.49, 0.2, 0.3, 0.11), 0, 0.14, 0.5)), GOLD],
        [mirX(at(ellipsoid(0.105, 0.13, 0.07), 0.22, 0.14, 0.34)), GLOW],
        [any(...range(5).map((i) => at(box(0.026, 0.065, 0.05, 0.012), (i - 2) * 0.09, -0.23, 0.49))), GOLD],
        [mirX(at(cylX(0.18, 0.07, 0.03), 0.69, 0.1, 0)), GOLD],
        [mirX(at(cylX(0.1, 0.05, 0.02), 0.77, 0.1, 0)), LACQUER],
        [limb([0, 0.5, 0], [0, 0.84, 0], 0.03), GOLD], [at(sphere(0.085), 0, 0.88, 0), GLOW],
        [any(...range(3).map((i) => at(cylY(0.25, 0.04, 0.03), 0, -0.52 - i * 0.09, 0))), GOLD],
        [at(cylY(0.52, 0.085, 0.07), 0, -0.86, 0), LACQUER]
    ];
}

function vending() {
    const parts = [
        [cut(box(0.56, 0.94, 0.42, 0.05), at(box(0.32, 0.56, 0.3, 0.02), -0.14, 0.25, 0.3), at(box(0.32, 0.12, 0.2, 0.03), -0.14, -0.6, 0.42)), LACQUER],
        [cut(at(box(0.37, 0.61, 0.03, 0.03), -0.14, 0.25, 0.42), at(box(0.32, 0.56, 1, 0.02), -0.14, 0.25, 0)), GOLD],
        [cut(at(box(0.37, 0.17, 0.03, 0.03), -0.14, -0.6, 0.42), at(box(0.32, 0.12, 1, 0.03), -0.14, -0.6, 0)), GOLD],
        [at(box(0.11, 0.13, 0.03, 0.02), 0.37, 0.48, 0.42), GLOW],
        [any(...range(9).map((i) => at(box(0.026, 0.026, 0.03, 0.01), 0.295 + (i % 3) * 0.075, 0.2 - floor(i / 3) * 0.075, 0.42))), GOLD],
        [at(box(0.1, 0.022, 0.03, 0.01), 0.37, -0.1, 0.43), GOLD],
        [any(...[-0.27, 0.1, 0.47].map((y) => at(box(0.33, 0.018, 0.14), -0.14, y, 0.18))), GOLD],
        [at(box(0.32, 0.03, 0.05, 0.02), -0.14, 0.76, 0.32), GLOW]
    ];
    const bottle = any(cylY(0.055, 0.1, 0.025), limb([0, 0.08, 0], [0, 0.19, 0], 0.035, 0.022));
    for (const [r, y] of [-0.15, 0.22, 0.59].entries()) for (const i of range(4)) {
        const kind = (i + r * 2) % 4;
        parts.push([at(bottle, -0.38 + i * 0.16, y, 0.2), kind === 1 ? GLOW : kind === 3 ? LACQUER : GOLD]);
    }
    return parts;
}

function wheel() {
    const tilt = (f) => rotX(f, -14);
    const spoke = (a) => rotZ(at(box(0.3, 0.075, 0.032, 0.03), 0.43, 0, -0.02), a);
    const grips = both(torusZ(0.76, 0.108), (x, y) => 0.42 - abs(y - 0.1) * 0 - abs(x));
    return [
        [tilt(torusZ(0.76, 0.092)), LACQUER],
        [tilt(both(grips, (x, y) => abs(y - 0.06) - 0.26)), GOLD],
        [tilt(any(spoke(4), spoke(176), at(box(0.07, 0.3, 0.03, 0.03), 0, -0.44, -0.02))), GOLD],
        [tilt(at(melt(0.1, box(0.24, 0.17, 0.09, 0.08), at(cylZ(0.19, 0.09, 0.05), 0, -0.05, 0)), 0, 0, 0.02)), LACQUER],
        [tilt(at(torusZ(0.1, 0.018), 0, 0, 0.12)), GOLD],
        [tilt(mirX(at(box(0.055, 0.04, 0.02, 0.015), 0.38, 0.03, 0.03))), GLOW],
        [limb([0, 0, -0.05], [0, -0.12, -0.7], 0.11, 0.15), LACQUER],
        [mirX(at(rotX(torusZ(0.225, 0.028), -14), 0.27, 0.3, -0.5)), GOLD],
        [mirX(at(rotX(cylZ(0.2, 0.02), -14), 0.27, 0.3, -0.53)), LACQUER],
        [limb([-0.27, 0.3, -0.48], [-0.16, 0.44, -0.47], 0.02, 0.012), GLOW],
        [limb([0.27, 0.3, -0.48], [0.14, 0.22, -0.47], 0.02, 0.012), GLOW]
    ];
}

function vr() {
    const visor = (x, y, z) => box(0.66, 0.34, 0.26, 0.15)(x, y, z + 0.32 * x * x);
    const strap = (x, y, z) => {
        const q = hypot(x / 0.62, (z + 0.25) / 0.72), d = (q - 1) * 0.6;
        return max(hypot(max(abs(d) - 0.018, 0), max(abs(y - 0.02 - 0.12 * max(-z - 0.3, 0)) - 0.085, 0)) - 0.014, z - 0.3);
    };
    const over = (x, y, z) => {
        const q = hypot((y + 0.02) / 0.66, (z + 0.25) / 0.72), d = (q - 1) * 0.6;
        return max(hypot(max(abs(d) - 0.018, 0), max(abs(x) - 0.08, 0)) - 0.014, -y);
    };
    return [
        [at(visor, 0, 0, 0.48), LACQUER],
        [(x, y, z) => max(visor(x, y, z - 0.48) - 0.022, abs(z - 0.42 + 0.32 * x * x) - 0.028), GOLD],
        [strap, LACQUER], [over, GOLD],
        [mirX(at(cylX(0.12, 0.05, 0.03), 0.63, 0.02, 0)), GOLD],
        [mirX(at(sphere(0.052), 0.42, 0.17, 0.655)), GLOW], [mirX(at(sphere(0.052), 0.42, -0.17, 0.655)), GLOW],
        [at(box(0.14, 0.014, 0.03, 0.01), 0, 0, 0.745), GLOW],
        [at(box(0.2, 0.13, 0.05, 0.04), 0, 0.06, -0.96), GOLD]
    ];
}

function book() {
    const top = (x) => -0.42 + 0.3 * sqrt(max(min(abs(x) / 0.3, 1) * (1.05 - abs(x) * 0.75), 0));
    const pages = (x, y, z) => max((y - top(x)) * 0.72, -0.5 - y, abs(x) - 0.84, abs(z) - 0.56);
    const line = (x, y, z) => (sin(y * 105) > 0.55 && (abs(z) > 0.545 || abs(x) > 0.825) ? GOLD : LACQUER);
    const tower = (h, r) => any(at(cylY(r, h, 0.01), 0, h, 0), at(limb([0, 0, 0], [0, r * 2.8, 0], r * 1.35, 0.008), 0, h * 2, 0));
    const wall = cut(at(box(0.27, 0.13, 0.05, 0.01), 0, 0.12, 0), at(box(0.07, 0.12, 0.2, 0.05), 0, 0.03, 0));
    const lift = (f) => at(f, 0, -0.24, 0);
    return [
        [pages, line],
        [at(box(0.9, 0.028, 0.62, 0.02), 0, -0.53, 0), GOLD],
        [lift(any(at(tower(0.24, 0.085), -0.3, 0, 0), at(tower(0.24, 0.085), 0.3, 0, 0), wall)), GOLD],
        [lift(at(tower(0.36, 0.12), 0, 0, -0.17)), LACQUER],
        [lift(any(at(box(0.03, 0.045, 0.02, 0.01), 0, 0.56, -0.05), at(sphere(0.03), -0.3, 0.33, 0.075), at(sphere(0.03), 0.3, 0.33, 0.075))), GLOW],
        [any(...range(7).map((i) => at(sphere(0.024 + 0.008 * (i % 3)), 0.62 * sin(i * 2.1 + 0.4), 0.28 + 0.09 * i, 0.3 * cos(i * 2.7)))), GLOW]
    ];
}

function softbox() {
    const aim = (f) => at(rotY(rotX(f, 16), -24), 0.02, 0.36, 0.06);
    const hood = (x, y, z) => { const k = 0.15 + (z + 0.5) * 0.66; return max(max(abs(x) * 0.86 - k * 0.95, abs(y) - k * 0.86) * 0.8, abs(z + 0.1) - 0.42); };
    const legs = range(3).map((i) => { const a = (i / 3) * 2 * PI + 0.5; return limb([0, -0.5, 0], [cos(a) * 0.52, -0.94, sin(a) * 0.52], 0.032, 0.026); });
    return [
        [aim(hood), LACQUER],
        [aim(cut(at(box(0.79, 0.55, 0.085, 0.02), 0, 0, 0.3), box(0.715, 0.475, 1))), GOLD],
        [aim(at(box(0.725, 0.485, 0.04), 0, 0, 0.335)), GLOW],
        [aim(at(cylZ(0.17, 0.2, 0.03), 0, 0, -0.56)), LACQUER],
        [aim(at(torusZ(0.18, 0.03), 0, 0, -0.44)), GOLD],
        [limb([0, 0.2, -0.25], [0, -0.9, 0], 0.036), GOLD],
        [any(...legs), GOLD], [at(cylY(0.065, 0.06, 0.02), 0, -0.48, 0), LACQUER]
    ];
}

function ship() {
    const pose = (f) => rotY(rotX(rotZ(f, 10), 14), 0);
    const wing = [[0.1, 0.3], [0.92, -0.42], [0.92, -0.68], [0.1, -0.52]];
    const trim = [[0.86, -0.3], [0.96, -0.4], [0.96, -0.74], [0.86, -0.7]];
    return [
        [pose(melt(0.12, limb([0, 0, 0.88], [0, 0.02, -0.1], 0.035, 0.19), limb([0, 0.02, -0.1], [0, 0.03, -0.72], 0.19, 0.15))), LACQUER],
        [pose(mirX(prism(wing, 0.035, 'xz', 0.02))), LACQUER],
        [pose(mirX(prism(trim, 0.05, 'xz', 0.02))), GOLD],
        [pose(mirX(limb([0.93, 0, -0.1], [0.93, 0, 0.3], 0.03, 0.016))), GOLD],
        [pose(mirX(prism([[-0.75, 0.05], [-0.35, 0.05], [-0.66, 0.46], [-0.82, 0.46]], 0.022, 'zy', 0.01))), GOLD],
        [pose(at(ellipsoid(0.11, 0.12, 0.27), 0, 0.15, 0.16)), GOLD],
        [pose(mirX(at(cylZ(0.12, 0.26, 0.03), 0.25, 0.0, -0.52))), LACQUER],
        [pose(mirX(at(torusZ(0.115, 0.026), 0.25, 0, -0.78))), GOLD],
        [pose(mirX(at(cylZ(0.09, 0.03, 0.02), 0.25, 0, -0.79))), GLOW],
        [pose(mirX(at(box(0.008, 0.018, 0.17), 0.5, 0.045, -0.4))), GLOW]
    ];
}

function walker() {
    const body = melt(0.09,
        limb([0, 0.12, 0], [0.01, 0.44, 0.03], 0.125, 0.165),
        limb([0.01, 0.5, 0.03], [0.02, 0.66, 0.05], 0.07, 0.06),
        limb([0.07, 0.06, 0], [0.1, -0.34, 0.2], 0.105, 0.075), limb([0.1, -0.34, 0.2], [0.1, -0.74, 0.32], 0.075, 0.05),
        limb([-0.07, 0.06, 0], [-0.1, -0.34, -0.06], 0.105, 0.075), limb([-0.1, -0.34, -0.06], [-0.1, -0.68, -0.36], 0.075, 0.05),
        limb([0.19, 0.5, 0.03], [0.27, 0.22, -0.13], 0.066, 0.052), limb([0.27, 0.22, -0.13], [0.26, 0, -0.02], 0.052, 0.04),
        limb([-0.17, 0.5, 0.03], [-0.26, 0.24, 0.13], 0.066, 0.052), limb([-0.26, 0.24, 0.13], [-0.22, 0.1, 0.34], 0.052, 0.04),
        limb([0.1, -0.78, 0.3], [0.1, -0.76, 0.46], 0.05, 0.04), limb([-0.1, -0.72, -0.38], [-0.1, -0.8, -0.24], 0.05, 0.04));
    const frame = (s) => cut(box(0.46, 0.93, 0.02, 0.01), box(0.42, 0.89, 1), at(box(0.28, 2, 1), 0, 0, 0), at(box(2, 0.72, 1), 0, 0, 0))(...s);
    return [
        [body, LACQUER],
        [at(ellipsoid(0.115, 0.145, 0.13), 0.02, 0.8, 0.07), GOLD],
        [any(...range(5).map((i) => at(box(0.42, 0.02, 0.075, 0.008), 0, -0.88, -0.64 + i * 0.32))), GOLD],
        [(x, y, z) => frame([x, y - 0.02, z - 0.03]), GLOW]
    ].map(([f, m]) => [scale(f, 0.93), m]);
}

const car = (len = 0.36) => {
    const side = [[-1, 0.02], [1, 0.02], [1, 0.27], [0.86, 0.38], [0.45, 0.43], [0.16, 0.72], [-0.52, 0.72], [-0.84, 0.44], [-1, 0.4]].map(([a, b]) => [a * len, b * len]);
    return {
        body: rotY(at(prism(side, len * 0.42, 'xy', 0.022), 0, len * 0.08, 0), 0),
        wheels: mirZ(any(at(cylZ(len * 0.17, len * 0.1, 0.01), len * 0.6, len * 0.1, len * 0.38), at(cylZ(len * 0.17, len * 0.1, 0.01), -len * 0.6, len * 0.1, len * 0.38)))
    };
};

function parking() {
    const c = car(0.33), parts = [];
    const levels = [-0.88, -0.3, 0.28, 0.86];
    parts.push([any(...levels.map((y) => at(box(0.88, 0.028, 0.3, 0.012), 0, y, 0))), LACQUER]);
    parts.push([mirX(mirZ(at(box(0.03, 0.92, 0.03, 0.01), 0.86, 0, 0.29))), GOLD]);
    parts.push([mirX(mirZ(at(box(0.022, 0.9, 0.022, 0.008), 0.045, 0, 0.29))), GOLD]);
    const spots = [[-0.45, 0, LACQUER], [0.45, 0, GOLD], [0.45, 1, LACQUER], [-0.45, 2, GOLD]];
    for (const [x, l, m] of spots) {
        parts.push([at(c.body, x, levels[l] + 0.045, 0), m]);
        parts.push([at(c.wheels, x, levels[l] + 0.045, 0), m === GOLD ? LACQUER : GOLD]);
    }
    parts.push([at(c.body, -0.45, levels[1] + 0.17, 0), GLOW]);
    parts.push([at(box(0.38, 0.018, 0.2, 0.008), -0.45, levels[1] + 0.12, 0), GOLD]);
    return parts;
}

function probe() {
    const dish = at(rotX(both(shell(sphere(0.5), 0.018), (x, y, z) => 0.27 + z), -52), 0, 0.62, 0.3);
    const panel = (s) => at(rotX(box(0.27, 0.012, 0.21, 0.006), 18), s * 0.67, 0.02, 0);
    const legs = range(4).map((i) => { const a = (i / 4 + 0.125) * 2 * PI; return any(limb([cos(a) * 0.2, -0.16, sin(a) * 0.2], [cos(a) * 0.52, -0.76, sin(a) * 0.52], 0.03, 0.022), at(cylY(0.1, 0.02, 0.012), cos(a) * 0.52, -0.79, sin(a) * 0.52)); });
    const cells = (x, y, z) => (abs(((x + 5) * 11) % 1 - 0.5) > 0.4 || abs(((z + 5) * 10) % 1 - 0.5) > 0.4 ? GOLD : LACQUER);
    return [
        [at(box(0.27, 0.2, 0.27, 0.05), 0, 0, 0), GOLD],
        [at(cylY(0.2, 0.06, 0.02), 0, -0.23, 0), LACQUER],
        [any(panel(1), panel(-1)), cells],
        [mirX(limb([0.25, 0.02, 0], [0.42, 0.02, 0], 0.025)), GOLD],
        [dish, LACQUER],
        [limb([0, 0.18, 0], [0, 0.4, 0.05], 0.045, 0.035), GOLD],
        [limb([0, 0.42, 0.08], [0, 0.72, 0.44], 0.014), GOLD], [at(sphere(0.05), 0, 0.73, 0.45), GLOW],
        [any(...legs), GOLD],
        [at(cylZ(0.105, 0.06, 0.03), 0, 0.01, 0.29), LACQUER], [at(sphere(0.075), 0, 0.01, 0.33), GLOW],
        [limb([-0.2, 0.18, -0.2], [-0.3, 0.86, -0.3], 0.014, 0.008), GOLD]
    ];
}

function crt() {
    const back = (x, y, z) => { const k = max(-z - 0.05, 0) * 0.42; return box(0.66 - k, 0.52 - k, 0.44, 0.07)(x, y, z + 0.1) * 0.85; };
    const screen = both(at(sphere(1.6), 0, 0, -1.2), box(0.49, 0.36, 0.6, 0.06));
    const pixels = ['01111110', '11011011', '11111111', '01100110', '00111100'];
    const face = [];
    pixels.forEach((row, j) => [...row].forEach((c, i) => c === '1' && face.push(at(box(0.036, 0.036, 0.05, 0.004), (i - 3.5) * 0.086, (2 - j) * 0.086, 0.385))));
    const keys = [];
    for (const j of range(3)) for (const i of range(11)) keys.push(at(box(0.036, 0.022, 0.034, 0.01), (i - 5) * 0.092, -0.735 - j * 0.012, 0.56 + j * 0.095));
    return [
        [at(cut(back, at(box(0.53, 0.4, 0.3, 0.07), 0, 0, 0.4)), 0, 0.26, 0), LACQUER],
        [at(cut(at(box(0.57, 0.44, 0.03, 0.03), 0, 0, 0.34), box(0.52, 0.39, 1, 0.06)), 0, 0.26, 0), GOLD],
        [at(at(screen, 0, 0, -0.1), 0, 0.26, 0), LACQUER],
        [at(any(...face), 0, 0.26, -0.03), GLOW],
        [any(at(cylY(0.2, 0.07, 0.02), 0, -0.36, -0.05), at(cylY(0.36, 0.035, 0.02), 0, -0.46, -0.02)), GOLD],
        [at(rotX(box(0.6, 0.035, 0.2, 0.025), 7), 0, -0.79, 0.655), LACQUER],
        [any(...keys), GOLD]
    ];
}

function turtle() {
    const dome = (x, y, z) => max(ellipsoid(0.54, 0.46, 0.64)(x, y + 0.22, z), -0.2 - y);
    const hex = (x, z) => {
        const s = 4.1, qx = x * s, qz = z * s * 1.1547;
        const cell = (a, b) => { const u = a - 2 * Math.round(a / 2), v = b - 1.1547 * 1.5 * 2 * Math.round(b / (1.1547 * 3)); return max(abs(u) * 0.5 + abs(v) * 0.866, abs(u)); };
        return min(cell(qx, qz), cell(qx + 1, qz + 1.732));
    };
    const plates = (x, y, z) => dome(x, y, z) - 0.035 * (1 - min(max((hex(x, z) - 0.72) * 6, 0), 1));
    const leg = (x, z, ox, oz) => limb([x, -0.24, z], [ox, -0.5, oz], 0.12, 0.085);
    const spiral = [];
    let px = 0, pz = 0;
    [[1, 0], [0, 1], [-1, 0], [0, -1]].concat([[1, 0], [0, 1], [-1, 0], [0, -1]]).forEach(([dx, dz], i) => {
        const l = 0.22 * (i + 1), nx = px + dx * l, nz = pz + dz * l;
        spiral.push(limb([px, -0.66, pz], [nx, -0.66, nz], 0.028)); px = nx; pz = nz;
    });
    return [
        [plates, (x, y, z) => (hex(x, z) > 0.78 ? GOLD : LACQUER)],
        [(x, y, z) => max((hypot(x / 0.6, z / 0.71) - 1) * 0.6, abs(y + 0.235) - 0.035), GOLD],
        [melt(0.08, limb([0, -0.2, 0.55], [0, 0.0, 0.8], 0.1, 0.1), at(ellipsoid(0.145, 0.13, 0.17), 0, 0.06, 0.84)), LACQUER],
        [mirX(at(sphere(0.035), 0.1, 0.11, 0.94)), GLOW],
        [any(mirX(leg(0.4, 0.42, 0.56, 0.52)), mirX(leg(0.38, -0.42, 0.52, -0.56))), LACQUER],
        [limb([0, -0.26, -0.6], [0, -0.32, -0.84], 0.05, 0.012), LACQUER],
        [at(any(...spiral), 0.1, 0, 0.1), GLOW]
    ];
}

export const sculptures = { bits, cornell, egg, puffer, palette, robot, vending, wheel, vr, book, softbox, ship, walker, parking, probe, crt, turtle };
