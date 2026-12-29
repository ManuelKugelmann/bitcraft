import * as THREE from 'three';
import { COUNT, REACH, BYTES } from './lines-format.js';

// Figures of light lines. Every figure has the same number of segments in a shared order, so one figure turns into
// the next by moving each segment to its place in the other.
const vertex = /* glsl */ `
attribute vec2 corner;
attribute vec3 aA0, aA1, aB0, aB1;
attribute vec3 aAn, aBn;
attribute float aAw, aBw;
uniform float uMorph, uTime, uFade, uBright, uWidth;
uniform vec2 uRes;
varying float vSide, vLight, vHot, vWidth;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
    float id = float(gl_InstanceID), r = hash(id), r2 = hash(id + 0.5);
    vec3 mA = (aA0 + aA1) * 0.5, mB = (aB0 + aB1) * 0.5;
    // A front that climbs through the figure; each line leaves a little earlier or later.
    float w = 0.5 + 0.36 * mix(mA.y, mB.y, 0.5) + 0.16 * (r - 0.5);
    float at = mix(-0.3, 1.3, uMorph);
    float e = 1.0 - smoothstep(at - 0.2, at + 0.2, w);
    e = e * e * (3.0 - 2.0 * e);
    float fly = sin(3.14159 * e);
    vec3 dir = mB - mA, side = normalize(cross(dir, vec3(0.0, 1.0, 0.0)) + 1e-4);
    vec3 off = side * fly * (r2 - 0.5) * 0.7 + vec3(0.0, fly * 0.1, 0.0) + 0.03 * fly * sin(vec3(mA.y, mA.z, mA.x) * 9.0 + uTime * 1.7 + r * 6.3);
    // In flight a line stretches along its way.
    vec3 p0 = mix(aA0, aB0, e) * ${REACH.toFixed(3)} + off - dir * fly * 0.06;
    vec3 p1 = mix(aA1, aB1, e) * ${REACH.toFixed(3)} + off + dir * fly * 0.06;

    vec4 v0 = modelViewMatrix * vec4(p0, 1.0), v1 = modelViewMatrix * vec4(p1, 1.0);
    vec4 c0 = projectionMatrix * v0, c1 = projectionMatrix * v1;
    vec2 s0 = c0.xy / c0.w * uRes, s1 = c1.xy / c1.w * uRes, d = s1 - s0;
    d = length(d) > 1e-4 ? normalize(d) : vec2(1.0, 0.0);
    vec4 c = mix(c0, c1, corner.x);
    c.xy += (vec2(-d.y, d.x) * corner.y + d * (corner.x * 2.0 - 1.0) * 0.35) * uWidth / uRes * c.w;
    gl_Position = c;

    // Lines on the far side of the object stay faint, so that the figure reads as a solid.
    vec3 n = mix(aAn, aBn, e);
    float facing = dot(normalize(normalMatrix * n + 1e-5), normalize(-mix(v0.xyz, v1.xyz, 0.5)));
    // A line without a direction shows from all sides.
    float front = mix(1.0, mix(0.1, 1.0, smoothstep(-0.2, 0.35, facing)), step(0.1, length(n)));
    front = mix(front, 0.75, fly);
    float strength = mix(aAw, aBw, e);
    // Light that runs along the lines, in their shared order.
    float run = pow(max(0.0, sin(id * 0.012 - uTime * 2.2 + floor(id / 640.0) * 1.7)), 30.0);
    vHot = run + fly * 0.25;
    // In flight the lines cross each other, so each one gives less light.
    vLight = strength * front * (0.5 + 0.9 * run) * mix(1.0, 0.3, fly) * uFade * uBright;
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
    gl_FragColor = vec4(c * vLight * 0.5, 1.0);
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
                uMorph: { value: 0 }, uTime: { value: 0 }, uFade: { value: 1 }, uBright: { value: 1 }, uWidth: { value: 5 }, uRes: { value: new THREE.Vector2(1, 1) },
                uGlowA: { value: new THREE.Color() }, uGlowB: { value: new THREE.Color() },
                // Asked for by the flight, which also drives the solid sculptures.
                uToWorld: { value: new THREE.Matrix3() }, uPixel: { value: 0 }, uSteps: { value: 0 }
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
                        const points = new THREE.InstancedInterleavedBuffer(new Int16Array(raw), 8), bytes = new THREE.InstancedInterleavedBuffer(new Int8Array(raw), 16);
                        entry.points = [new THREE.InterleavedBufferAttribute(points, 3, 0, true), new THREE.InterleavedBufferAttribute(points, 3, 3, true)];
                        entry.normal = new THREE.InterleavedBufferAttribute(bytes, 3, 12, true);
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

    keep() {}

    show(a, b, morph, glowA, glowB) {
        const fa = this.figures.get(a), fb = this.figures.get(b), A = fa?.points ? fa : fb?.points ? fb : null, B = fb?.points ? fb : A;
        if (!A) return false;
        if (this.on[0] !== A || this.on[1] !== B) {
            const g = this.geometry;
            g.setAttribute('aA0', A.points[0]); g.setAttribute('aA1', A.points[1]); g.setAttribute('aAn', A.normal); g.setAttribute('aAw', A.strength);
            g.setAttribute('aB0', B.points[0]); g.setAttribute('aB1', B.points[1]); g.setAttribute('aBn', B.normal); g.setAttribute('aBw', B.strength);
            this.on = [A, B];
        }
        const u = this.material.uniforms;
        u.uMorph.value = A === B ? 0 : morph;
        u.uGlowA.value.set(fa?.points || !fb?.points ? glowA : glowB); u.uGlowB.value.set(glowB);
        return true;
    }
}
