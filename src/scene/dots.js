import * as THREE from 'three';
import { DEPTH } from './lines-format.js';

// The picture a figure is rebuilt from, as points in space: each stands for a small square of the picture and is put
// at the depth of its pixel, on the ray through that pixel, like the lines. Seen from where the picture was taken, the
// points stand in even rows; there they grow until they close into the picture.
const vertex = /* glsl */ `
uniform sampler2D uDepth;
uniform vec2 uHalf;
uniform vec3 uEye;
uniform float uCell, uGrow, uResY;
varying vec2 vUv;
varying float vSize, vPx;
void main() {
    vUv = position.xy;
    float z = (texture2D(uDepth, vUv).r - 0.5) * ${(2 * DEPTH).toFixed(3)};
    vec2 at = (vUv * 2.0 - 1.0) * uHalf;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(uEye.xy + (at - uEye.xy) * (1.0 - z / uEye.z), z, 1.0);
    // As large as its square is on the picture, so that grown points meet without a gap.
    vec4 plane = projectionMatrix * modelViewMatrix * vec4(at, 0.0, 1.0);
    vSize = mix(0.36, 1.04, uGrow);
    vPx = max(1.5, uCell * vSize * projectionMatrix[1][1] * uResY / plane.w);
    gl_PointSize = vPx;
}`;

const fragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uStep;
uniform float uGrow, uOpacity;
varying vec2 vUv;
varying float vSize, vPx;
void main() {
    vec2 c = gl_PointCoord - 0.5;
    // Round while small, square when they meet.
    float edge = (0.5 - mix(length(c), max(abs(c.x), abs(c.y)), uGrow)) * vPx;
    float a = mix(clamp(edge + 0.5, 0.0, 1.0), step(0.0, edge), uGrow);
    if (a < 0.3) discard;
    // Each point shows its own part of the picture.
    gl_FragColor = vec4(texture2D(uMap, vUv + vec2(c.x, -c.y) * uStep * vSize).rgb, uOpacity * a);
    #include <colorspace_fragment>
}`;

export class Dots {
    constructor() {
        this.material = new THREE.ShaderMaterial({
            vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: true, depthWrite: true,
            uniforms: {
                uDepth: { value: null }, uMap: { value: null }, uHalf: { value: new THREE.Vector2(1, 1) }, uEye: { value: new THREE.Vector3(0, 0, 4) },
                uStep: { value: new THREE.Vector2() }, uCell: { value: 0.01 }, uGrow: { value: 0 }, uOpacity: { value: 0 }, uResY: { value: 1 }
            }
        });
        this.mesh = new THREE.Points(new THREE.BufferGeometry(), this.material);
        this.mesh.frustumCulled = false; this.mesh.visible = false;
        this.grids = new Map();
    }

    /** Rows of points over the picture, `nx` across and `ny` down. */
    grid(nx, ny) {
        const key = `${nx}x${ny}`;
        if (!this.grids.has(key)) {
            const at = new Float32Array(nx * ny * 3);
            for (let y = 0, i = 0; y < ny; y++) for (let x = 0; x < nx; x++, i += 3) { at[i] = (x + 0.5) / nx; at[i + 1] = (y + 0.5) / ny; }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(at, 3));
            this.grids.set(key, g);
        }
        return this.grids.get(key);
    }

    /**
     * `picture` holds the texture, its depth and its half size in figure units; `scale` is that of the figure and `px`
     * the size of a figure unit on the screen. The points stand about `gap` pixels apart, never closer than the depth
     * picture has pixels.
     */
    show(picture, scale, px, gap, eye, grow, opacity, resY) {
        const u = this.material.uniforms, wide = (2 * picture.x * px) / gap;
        const nx = Math.max(8, Math.min(picture.depth.image.width, Math.round(wide))), cell = (2 * picture.x) / nx, ny = Math.max(8, Math.round((2 * picture.y) / cell));
        this.mesh.geometry = this.grid(nx, ny);
        u.uDepth.value = picture.depth; u.uMap.value = picture.texture; u.uHalf.value.set(picture.x, picture.y);
        u.uEye.value.copy(eye); u.uStep.value.set(cell / (2 * picture.x), cell / (2 * picture.y)); u.uCell.value = cell * scale;
        u.uGrow.value = grow; u.uOpacity.value = opacity; u.uResY.value = resY;
    }
}
