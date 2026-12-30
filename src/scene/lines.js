import * as THREE from 'three';
import { COUNT, REACH, BYTES, EYE } from './lines-format.js';

// Figures of light lines. Every figure is the same number of pieces, one after the other along its lines, so one
// figure turns into the next by moving each piece to its place in the other.
const vertex = /* glsl */ `
attribute vec2 corner;
attribute vec3 aA0, aA1, aB0, aB1;
attribute float aAw, aBw;
uniform float uMorph, uTime, uFade, uBright, uWidth;
uniform vec2 uRes;
uniform vec3 uEye;
varying float vSide, vLight, vHot, vWidth;
// Where a point of the line is on its way from one figure to the next. t is its place along the line, 0 to 1: the
// change runs through the line from its start, and both ends of two neighbouring pieces get the same answer, so a line
// stays in one piece while it bends into the next figure.
vec3 place(vec3 a, vec3 b, float t, out float e, out float fly) {
    float w = 0.5 + 0.42 * (2.0 * t - 1.0) + 0.07 * sin(t * 40.0);
    float at = mix(-0.3, 1.3, uMorph);
    e = 1.0 - smoothstep(at - 0.22, at + 0.22, w);
    e = e * e * (3.0 - 2.0 * e);
    fly = sin(3.14159 * e);
    vec3 loop = vec3(sin(t * 37.0 + uTime * 0.5), 0.6 * sin(t * 23.0 + 1.3) + 0.25, cos(t * 31.0 + uTime * 0.4));
    vec3 p = mix(a, b, e) * ${REACH.toFixed(3)};
    // A figure rebuilt from a picture holds each point on the ray from its pixel to an eye on its axis. Moved to the
    // ray towards uEye instead, the figure lies on its picture for that eye.
    p.xy = uEye.xy + (p.xy / (1.0 - p.z / ${EYE.toFixed(3)}) - uEye.xy) * (1.0 - p.z / uEye.z);
    return p + loop * fly * 0.26;
}
void main() {
    float id = float(gl_InstanceID), e, fly, e1, fly1;
    vec3 p0 = place(aA0, aB0, id / ${COUNT.toFixed(1)}, e, fly);
    vec3 p1 = place(aA1, aB1, (id + 1.0) / ${COUNT.toFixed(1)}, e1, fly1);

    vec4 v0 = modelViewMatrix * vec4(p0, 1.0), v1 = modelViewMatrix * vec4(p1, 1.0);
    vec4 c0 = projectionMatrix * v0, c1 = projectionMatrix * v1;
    vec2 s0 = c0.xy / c0.w * uRes, s1 = c1.xy / c1.w * uRes, d = s1 - s0;
    d = length(d) > 1e-4 ? normalize(d) : vec2(1.0, 0.0);
    vec4 c = mix(c0, c1, corner.x);
    // Pieces meet end to end without overlap, so a line is one even stroke of light.
    c.xy += vec2(-d.y, d.x) * corner.y * uWidth / uRes * c.w;
    gl_Position = c;

    float strength = mix(aAw, aBw, e);
    // Pulses of light run along the lines.
    float run = pow(max(0.0, sin(id * 0.012 - uTime * 1.3)), 30.0);
    vHot = run * 0.8 + fly * 0.25;
    vLight = strength * (0.82 + 0.5 * run) * mix(1.0, 0.7, fly) * uFade * uBright;
    vSide = corner.y; vWidth = uWidth;
}`;

const fragment = /* glsl */ `
uniform vec3 uGlowA, uGlowB; uniform float uMorph;
varying float vSide, vLight, vHot, vWidth;
void main() {
    float x = vSide * vWidth;
    float k = vWidth / 3.5, core = exp(-x * x / (0.5 * k * k)), halo = exp(-x * x / (vWidth * vWidth * 0.16));
    vec3 tint = mix(uGlowA, uGlowB, smoothstep(0.35, 0.65, uMorph));
    vec3 c = mix(mix(vec3(1.0, 0.86, 0.62), tint, 0.3), vec3(1.0, 0.97, 0.9), clamp(vHot, 0.0, 1.0)) * core + tint * halo * 0.16;
    gl_FragColor = vec4(c * vLight * 0.95, 1.0);
    #include <colorspace_fragment>
}`;

export class Lines {
    constructor(base) {
        this.base = base;
        this.figures = new Map();
        const g = this.geometry = new THREE.InstancedBufferGeometry();
        g.setAttribute('corner', new THREE.BufferAttribute(new Float32Array([0, -1, 1, -1, 1, 1, 0, 1]), 2));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        g.instanceCount = COUNT;
        this.material = new THREE.ShaderMaterial({
            vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: false, depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uMorph: { value: 0 }, uTime: { value: 0 }, uFade: { value: 1 }, uBright: { value: 1 }, uWidth: { value: 5 }, uRes: { value: new THREE.Vector2(1, 1) }, uEye: { value: new THREE.Vector3(0, 0, EYE) },
                uGlowA: { value: new THREE.Color() }, uGlowB: { value: new THREE.Color() }
            }
        });
        this.mesh = new THREE.Mesh(g, this.material);
        this.mesh.renderOrder = 50;
        this.mesh.frustumCulled = false;
        this.on = [null, null];
    }

    /** Loads a figure once; resolves when it can be drawn. */
    load(id) {
        if (!this.figures.has(id)) {
            const entry = { ready: null, points: null };
            entry.ready = (async () => {
                for (let tries = 0; ; tries++) {
                    try {
                        const res = await fetch(new URL(`${this.base}lines/${id}.lin`, location.href));
                        if (!res.ok) throw new Error(`${id}: ${res.status}`);
                        const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
                        if (raw.byteLength !== COUNT * BYTES) throw new Error(`${id}: ${raw.byteLength} bytes`);
                        const points = new THREE.InstancedInterleavedBuffer(new Int16Array(raw), 8);
                        entry.points = [new THREE.InterleavedBufferAttribute(points, 3, 0, true), new THREE.InterleavedBufferAttribute(points, 3, 3, true)];
                        entry.strength = new THREE.InterleavedBufferAttribute(new THREE.InstancedInterleavedBuffer(new Uint8Array(raw), 16), 1, 15, true);
                        return entry;
                    } catch (e) {
                        if (tries >= 2) { this.figures.delete(id); throw e; }
                        await new Promise((ok) => setTimeout(ok, 600 * (tries + 1)));
                    }
                }
            })();
            entry.ready.catch((e) => console.error(e));
            this.figures.set(id, entry);
        }
        return this.figures.get(id).ready;
    }

    show(a, b, morph, glowA, glowB) {
        const fa = this.figures.get(a), fb = this.figures.get(b), A = fa?.points ? fa : fb?.points ? fb : null, B = fb?.points ? fb : A;
        if (!A) return false;
        if (this.on[0] !== A || this.on[1] !== B) {
            const g = this.geometry;
            g.setAttribute('aA0', A.points[0]); g.setAttribute('aA1', A.points[1]); g.setAttribute('aAw', A.strength);
            g.setAttribute('aB0', B.points[0]); g.setAttribute('aB1', B.points[1]); g.setAttribute('aBw', B.strength);
            this.on = [A, B];
        }
        const u = this.material.uniforms;
        u.uMorph.value = A === B ? 0 : morph;
        u.uGlowA.value.set(fa?.points || !fb?.points ? glowA : glowB); u.uGlowB.value.set(glowB);
        return true;
    }
}
