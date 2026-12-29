import * as THREE from 'three';
import { N, EXTENT, HALO } from './volume-format.js';

// The object in the middle of the flight: two distance fields, blended and ray-marched as one surface.
const vertexShader = /* glsl */ `
varying vec3 vPos;
varying vec3 vEye;
void main() {
    vPos = position;
    vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentShader = /* glsl */ `
precision highp sampler3D;
varying vec3 vPos;
varying vec3 vEye;
uniform sampler3D uA, uB, uHaloA, uHaloB;
uniform float uMorph, uTime, uPixel, uFade, uBright;
uniform vec3 uGlowA, uGlowB;
uniform mat3 uToWorld;
uniform int uSteps;
const float E = ${EXTENT.toFixed(2)};
const float VOXEL = ${((2 * EXTENT) / N).toFixed(5)};

// How far this point has already turned into the next object: a narrow front that climbs and swirls, so that the
// old object still stands above it while the new one is finished below.
float front(vec3 p) {
    float w = 0.5 + 0.42 * p.y + 0.07 * sin(p.x * 4.0 + p.z * 3.0 + uTime) + 0.04 * sin(p.z * 7.0 - p.y * 5.0);
    float at = mix(-0.22, 1.24, uMorph);
    return 1.0 - smoothstep(at - 0.17, at + 0.17, w);
}

vec2 field(vec3 p) {
    vec3 q = p / (2.0 * E) + 0.5;
    vec2 r = texture(uA, q).rg;
    if (uMorph > 0.001) {
        vec2 b = texture(uB, q).rg;
        if (uMorph < 0.999) {
            float t = front(p), melt = 4.0 * t * (1.0 - t), all = sin(3.14159 * uMorph);
            vec2 m = mix(r, b, t);
            float ripple = sin(p.x * 9.0 + uTime * 1.7) * sin(p.y * 8.0 - uTime * 1.3) * sin(p.z * 9.0 + uTime);
            m.x -= melt * (0.035 + 0.03 * ripple);
            // A molten core keeps mass in the middle while thin parts dissolve.
            float core = length(p * vec3(1.0, 0.85, 1.0)) - 0.3 * all + 0.06 * ripple;
            float k = 0.18 * all + 0.001, h = max(k - abs(m.x - core), 0.0) / k;
            float c = clamp(0.5 + 0.5 * (m.x - core) / k, 0.0, 1.0);
            b = vec2(min(m.x, core) - h * h * k * 0.25, mix(m.y, 0.5, c * all));
        }
        r = b;
    }
    return r;
}

float halo(vec3 p) {
    vec3 q = p / (2.0 * E) + 0.5;
    // Fades towards the faces of the volume, so that a glow never ends in a straight line.
    vec3 m = smoothstep(vec3(E), vec3(E * 0.72), abs(p));
    return mix(texture(uHaloA, q).r, texture(uHaloB, q).r, smoothstep(0.15, 0.85, uMorph)) * m.x * m.y * m.z;
}

vec3 normal(vec3 p) {
    const vec2 e = vec2(1.0, -1.0) * VOXEL * 0.75;
    return normalize(e.xyy * field(p + e.xyy).x + e.yyx * field(p + e.yyx).x + e.yxy * field(p + e.yxy).x + e.xxx * field(p + e.xxx).x);
}

float panel(vec3 d, vec3 c, vec3 u, vec2 s, float soft) {
    vec3 w = normalize(c), v = cross(w, u);
    float f = dot(d, w);
    if (f <= 0.0) return 0.0;
    vec2 q = abs(vec2(dot(d, u), dot(d, v)) / f) - s;
    return smoothstep(soft, -soft, q.x) * smoothstep(soft, -soft, q.y);
}

// A dark studio: two tall strips, a large softbox above, warm floor, the project colour behind.
vec3 studio(vec3 d, float rough, vec3 tint) {
    float s = 0.05 + rough * 0.9;
    vec3 c = mix(vec3(0.010, 0.010, 0.016), vec3(0.055, 0.047, 0.042), smoothstep(-0.4, 1.0, d.y));
    c += vec3(1.0, 0.93, 0.82) * 3.4 * panel(d, vec3(-0.95, 0.25, 0.55), normalize(vec3(0.5, 0.0, 0.86)), vec2(0.14, 0.95), s);
    c += vec3(0.75, 0.86, 1.0) * 2.0 * panel(d, vec3(1.0, 0.1, 0.12), normalize(vec3(-0.12, 0.0, 1.0)), vec2(0.09, 1.2), s);
    c += vec3(1.0, 0.95, 0.88) * 1.9 * panel(d, vec3(0.1, 1.0, 0.25), vec3(1.0, 0.0, 0.0), vec2(0.6, 0.28), s);
    c += vec3(0.30, 0.17, 0.07) * smoothstep(0.1, -0.9, d.y) * 0.35;
    c += tint * 0.5 * smoothstep(-0.25, -1.0, d.z) * (0.35 + 0.65 * smoothstep(0.8, 0.0, abs(d.y)));
    return c;
}

vec3 shade(vec3 p, vec3 rd, vec3 tint, float mat) {
    vec3 n = normal(p);
    float ao = 1.0;
    for (int i = 1; i <= 4; i++) { float h = 0.05 * float(i); ao -= (h - clamp(field(p + n * h).x, 0.0, h)) * (1.9 / float(i)); }
    ao = clamp(ao, 0.0, 1.0);
    vec3 wn = normalize(uToWorld * n), wd = normalize(uToWorld * rd), r = reflect(wd, wn);
    float nv = clamp(dot(wn, -wd), 0.0, 1.0), fr = pow(1.0 - nv, 5.0);
    // Self-reflection: a short walk along the mirrored ray darkens what the object itself would hide.
    vec3 lr = reflect(rd, n); float open = 1.0, s = 0.06;
    for (int i = 0; i < 6; i++) { float d = field(p + lr * s).x; open = min(open, 0.15 + 7.0 * d / s * 0.5); s += clamp(d, 0.05, 0.25); }
    open = clamp(open, 0.12, 1.0);
    float gold = smoothstep(0.25, 0.45, mat), glow = smoothstep(0.72, 0.9, mat);
    vec3 key = normalize(vec3(-0.6, 0.65, 0.6));
    float dif = clamp(dot(wn, key), 0.0, 1.0) * open + 0.12;
    vec3 lac = vec3(0.012, 0.012, 0.016) * dif * 3.0 + studio(r, 0.05, tint) * mix(0.05, 1.0, fr) * open;
    lac += tint * 0.06 * pow(1.0 - nv, 2.0);
    vec3 f0 = vec3(1.0, 0.69, 0.30);
    vec3 au = studio(r, 0.22, tint) * mix(f0, vec3(1.0), fr) * open + f0 * vec3(0.30, 0.22, 0.14) * dif * 0.5;
    vec3 c = mix(lac, au, gold) * ao;
    vec3 neon = tint * (1.35 + 0.9 * nv) + vec3(0.30) * nv * nv;
    return mix(c, neon, glow);
}

void main() {
    vec3 rd = normalize(vPos - vEye), inv = 1.0 / rd;
    vec3 a = (-E - vEye) * inv, b = (E - vEye) * inv;
    float t0 = max(max(min(a.x, b.x), min(a.y, b.y)), max(min(a.z, b.z), 0.0));
    float t1 = min(min(max(a.x, b.x), max(a.y, b.y)), max(a.z, b.z));
    float t = t0 + 0.002, best = 1e9, at = t, bloom = 0.0;
    bool hit = false;
    vec3 tint = mix(uGlowA, uGlowB, smoothstep(0.35, 0.65, uMorph));
    for (int i = 0; i < uSteps; i++) {
        if (t > t1) break;
        vec2 f = field(vEye + rd * t);
        float px = uPixel * t, cone = f.x / px;
        if (cone < best) { best = cone; at = t; }
        float stride = max(f.x * 0.85, px * 0.6);
        float g = halo(vEye + rd * t);
        bloom += g * g * stride;
        if (f.x < px * 0.35) { hit = true; break; }
        t += stride;
    }
    float cover = hit ? 1.0 : clamp(1.0 - best, 0.0, 1.0);
    vec3 col = vec3(0.0);
    if (cover > 0.01) {
        vec3 p = vEye + rd * (hit ? t : at);
        col = shade(p, rd, tint, field(p).y) * cover;
    }
    vec3 shine = tint * bloom * 1.3;
    col = (col + shine) * uBright;
    float alpha = cover;
    col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
    col = mix(col * 12.92, 1.055 * pow(max(col, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
    gl_FragColor = vec4(col, alpha) * uFade;
}`;

export class Sculpture {
    constructor(base) {
        this.base = base;
        this.volumes = new Map();
        this.wanted = [];
        this.worker = new Worker(new URL('./volume-worker.js', import.meta.url), { type: 'module' });
        this.worker.onmessage = ({ data }) => this.arrived(data);
        const empty = new THREE.Data3DTexture(new Float32Array([1, 0]), 1, 1, 1);
        Object.assign(empty, { format: THREE.RGFormat, type: THREE.FloatType, needsUpdate: true });
        const dark = new THREE.Data3DTexture(new Uint8Array(1), 1, 1, 1);
        Object.assign(dark, { format: THREE.RedFormat, unpackAlignment: 1, needsUpdate: true });
        this.empty = empty; this.dark = dark;
        this.material = new THREE.ShaderMaterial({
            vertexShader, fragmentShader,
            transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.BackSide,
            uniforms: {
                uA: { value: empty }, uB: { value: empty }, uHaloA: { value: dark }, uHaloB: { value: dark }, uMorph: { value: 0 }, uTime: { value: 0 }, uPixel: { value: 0.002 },
                uFade: { value: 1 }, uBright: { value: 1 }, uSteps: { value: 90 },
                uGlowA: { value: new THREE.Color() }, uGlowB: { value: new THREE.Color() }, uToWorld: { value: new THREE.Matrix3() }
            }
        });
        this.mesh = new THREE.Mesh(new THREE.BoxGeometry(2 * EXTENT, 2 * EXTENT, 2 * EXTENT), this.material);
        this.mesh.renderOrder = 50;
        this.mesh.frustumCulled = false;
    }

    /** Loads a sculpture once; resolves when its texture is ready. */
    load(id) {
        if (!this.volumes.has(id)) {
            const entry = { texture: null, tries: 0, ask: { id, url: new URL(`${this.base}vol/${id}.vol`, location.href).href } };
            entry.ready = new Promise((ok, fail) => { entry.ok = ok; entry.fail = fail; });
            entry.ready.catch(() => {});
            this.volumes.set(id, entry);
            this.worker.postMessage(entry.ask);
        }
        return this.volumes.get(id).ready;
    }

    arrived({ id, data, halo, error }) {
        const entry = this.volumes.get(id);
        if (!entry) return;
        if (error) {
            // A download that failed is tried again; after that the entry goes, so that a later visit to the stop asks anew.
            if (++entry.tries < 3) { setTimeout(() => this.volumes.get(id) === entry && this.worker.postMessage(entry.ask), 600 * entry.tries); return; }
            console.error(error); this.volumes.delete(id); entry.fail(new Error(error)); return;
        }
        const t = new THREE.Data3DTexture(data, N, N, N);
        Object.assign(t, { format: THREE.RGFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
        entry.texture = t;
        entry.halo = new THREE.Data3DTexture(halo, HALO, HALO, HALO);
        Object.assign(entry.halo, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
        entry.ok(t);
    }

    /** Keeps only the sculptures near the current one in graphics memory. */
    keep(ids) {
        for (const [id, entry] of this.volumes) if (entry.texture && !ids.includes(id)) { entry.texture.dispose(); entry.halo.dispose(); this.volumes.delete(id); }
    }

    show(a, b, morph, glowA, glowB) {
        const u = this.material.uniforms, va = this.volumes.get(a), vb = this.volumes.get(b), ta = va?.texture, tb = vb?.texture;
        u.uHaloA.value = (ta ? va.halo : tb && vb.halo) || this.dark;
        u.uHaloB.value = (tb ? vb.halo : ta && va.halo) || this.dark;
        u.uA.value = ta || tb || this.empty;
        u.uB.value = tb || ta || this.empty;
        u.uMorph.value = ta && tb ? morph : 0;
        u.uGlowA.value.set(ta || !tb ? glowA : glowB); u.uGlowB.value.set(glowB);
        return Boolean(ta || tb);
    }
}
