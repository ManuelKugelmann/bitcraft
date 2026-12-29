import * as THREE from 'three';
import { Sculpture } from './sculpture.js';
import { Lines } from './lines.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const FOCUS = 5.2;
// Where bubbles wait around the object, in fractions of the half window.
// Four places at the corners of the object; the next four projects wait there, later ones gather behind it.
const WIDE = [[0.37, 0.7], [-0.37, -0.5], [-0.37, 0.7], [0.37, -0.5]];
const TALL = [[-0.7, 0.33], [0.7, -0.33], [0.7, 0.33], [-0.7, -0.33]];

const quadVertex = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

const backdrop = {
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
varying vec2 vUv;
uniform vec3 uTint; uniform float uTime, uAspect, uTravel; uniform vec2 uCenter;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0), q = p - uCenter;
    float a = atan(q.y, q.x), r = length(q);
    // Smoke that streams outwards from the vanishing point as the flight goes on.
    vec2 s = vec2(cos(a), sin(a)) * 1.6 + vec2(log(r + 0.08) * 1.4 - uTravel * 0.8);
    float n = noise(s * 1.7 + uTime * 0.02) * 0.6 + noise(s * 4.1 - uTime * 0.03) * 0.4;
    vec3 c = vec3(0.0055, 0.0052, 0.0075);
    c += uTint * (0.040 * exp(-r * r * 4.0) + 0.034 * n * n * exp(-r * 1.3));
    c += vec3(0.022, 0.016, 0.010) * n * smoothstep(0.9, 0.0, length(p));
    c *= 1.0 - 0.55 * smoothstep(0.45, 1.15, length(p));
    c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.004;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
}`
};

const bubbleFragment = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uMap; uniform vec3 uTint; uniform float uAlpha, uHover, uOpen, uHas;
void main() {
    vec2 p = vUv * 2.0 - 1.0; float r = length(p), w = fwidth(r);
    if (r > 1.0) discard;
    float z = sqrt(1.0 - r * r), rim = pow(1.0 - z, 2.6);
    vec2 q = p * mix(0.62, 1.02, r * r);                       // glass ball: magnified centre, squeezed edge
    vec3 pic = vec3(texture2D(uMap, q * 0.5 * 0.985 + 0.5).r, texture2D(uMap, q * 0.5 + 0.5).g, texture2D(uMap, q * 0.5 * 1.015 + 0.5).b) * uHas;
    vec3 c = pic * (1.15 + 0.35 * uHover) * (1.0 - 0.6 * rim) * (1.0 - uOpen);
    c += (uTint * 0.8 + 0.25) * rim * (0.75 + 0.6 * uHover);
    vec3 n = vec3(p, z);
    c += vec3(1.0, 0.95, 0.88) * (smoothstep(0.965, 0.995, dot(n, normalize(vec3(-0.5, 0.62, 0.6)))) * 0.75 + smoothstep(0.985, 0.998, dot(n, normalize(vec3(0.55, -0.6, 0.58)))) * 0.25);
    float solid = mix(0.93, 0.0, uOpen);
    float a = max(solid, rim * 0.9) * smoothstep(1.0, 1.0 - 2.0 * w, r) * uAlpha;
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
}`;

function textTexture(draw, w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
}

function wrap(g, text, width) {
    const lines = ['']; 
    for (const word of text.split(' ')) {
        const next = `${lines.at(-1)} ${word}`.trim();
        if (g.measureText(next).width > width && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next;
    }
    return lines;
}

const labelTexture = (s) => textTexture((g, w) => {
    g.textAlign = 'center'; g.fillStyle = '#f3ead9';
    g.shadowColor = 'rgba(0, 0, 0, .85)'; g.shadowBlur = 12;
    g.font = '500 58px "Bodoni Moda Variable", serif';
    const lines = wrap(g, s.short || s.title, 440).slice(0, 2);
    lines.forEach((l, i) => g.fillText(l, w / 2, 62 + i * 62));
    g.fillStyle = s.accent; g.font = '400 30px "IBM Plex Mono", monospace';
    g.fillText(s.years, w / 2, 62 + lines.length * 62 - 12);
}, 640, 200);

const yearTexture = (y) => textTexture((g, w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 330px "Bodoni Moda Variable", serif';
    g.lineWidth = 3; g.strokeStyle = '#e8c98a'; g.strokeText(y, w / 2, h / 2 + 12);
}, 1024, 400);

// The backdrop stays a warm dark; the colour of a station only shades it.
const UMBER = new THREE.Color('#b08a5a');

export class Flight {
    /** `stops` are all places of the flight: the opening, the stations, the end. */
    constructor(canvas, stops, base, look = 'solid') {
        this.look = look;
        this.stops = stops;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
        this.renderer.setClearColor(0x050507, 1);
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
        this.cap = Math.min(window.devicePixelRatio || 1, 1.75);
        this.ratio = Math.min(this.cap, 1.25);
        this.times = [];
        this.pointer = new THREE.Vector2(); this.look = new THREE.Vector2();
        this.tint = new THREE.Color(stops[0].accent);
        this.hover = -1;
        /** Project markers in the distance; off: the reel shows one object at a time. */
        this.markers = false;
        // Dragging turns the object; it runs on and comes back by itself.
        this.spin = 0; this.spinV = 0; this.dragging = false;
        /** The text that is on show, as window rectangles `lines` with a strength k; bubbles fade where they would cover it. */
        this.avoid = null;

        this.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
            ...backdrop, depthTest: false, depthWrite: false,
            uniforms: { uTint: { value: this.tint }, uTime: { value: 0 }, uAspect: { value: 1 }, uTravel: { value: 0 }, uCenter: { value: new THREE.Vector2() } }
        }));
        this.back.frustumCulled = false; this.back.renderOrder = -10;
        this.scene.add(this.back);

        this.sculpture = look === 'lines' ? new Lines(base) : new Sculpture(base);
        this.scene.add(this.sculpture.mesh);
        this.addDust();
        this.addBubbles(base);
        this.addYears();
        this.resize();
    }

    addDust() {
        const n = 900, pos = new Float32Array(n * 3), seed = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const a = Math.random() * 6.283, r = 0.9 + Math.sqrt(Math.random()) * 9;
            pos.set([Math.cos(a) * r, Math.sin(a) * r, Math.random()], i * 3); seed[i] = Math.random();
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
        this.dust = new THREE.Points(g, new THREE.ShaderMaterial({
            transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
            uniforms: { uTravel: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 } },
            vertexShader: /* glsl */ `attribute float seed; uniform float uTravel, uTime, uScale; varying float vA;
void main() {
    float z = -36.0 * (1.0 - fract(position.z + uTravel * 0.16 + uTime * 0.002));
    vec3 p = vec3(position.xy + 0.15 * sin(uTime * 0.2 + seed * vec2(40.0, 70.0)), z);
    vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
    gl_PointSize = clamp(uScale * (0.012 + 0.03 * seed * seed) / -v.z, 1.0, 9.0);
    vA = smoothstep(-36.0, -22.0, z) * smoothstep(-0.5, -4.0, z) * (0.25 + 0.75 * seed);
}`,
            fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.84, 0.6) * vA * smoothstep(0.5, 0.0, d) * 0.7, 1.0); }'
        }));
        this.dust.frustumCulled = false; this.dust.renderOrder = 60;
        this.scene.add(this.dust);
    }

    addBubbles(base) {
        const quad = new THREE.PlaneGeometry(2, 2), loader = new THREE.TextureLoader(), blank = new THREE.Texture();
        this.bubbles = this.stops.map((s, i) => {
            if (!s.title) return null;
            const ball = new THREE.Mesh(quad, new THREE.ShaderMaterial({
                vertexShader: quadVertex, fragmentShader: bubbleFragment, transparent: true, depthTest: false, depthWrite: false,
                uniforms: { uMap: { value: blank }, uHas: { value: 0 }, uTint: { value: new THREE.Color(s.accent) }, uAlpha: { value: 0 }, uHover: { value: 0 }, uOpen: { value: 0 } }
            }));
            loader.load(`${base}thumbs/${s.id}.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; ball.material.uniforms.uMap.value = t; ball.material.uniforms.uHas.value = 1; });
            const label = new THREE.Mesh(new THREE.PlaneGeometry(1, 200 / 640), new THREE.MeshBasicMaterial({ map: labelTexture(s), transparent: true, depthTest: false, depthWrite: false }));
            this.scene.add(ball, label);
            return { i, ball, label, hover: 0, screen: { x: 0, y: 0, r: 0 } };
        });
    }

    addYears() {
        this.years = this.stops.map((s, i) => {
            const year = s.years?.match(/\d{4}/)?.[0];
            if (!year || (i > 0 && this.stops[i - 1].years?.startsWith(year))) return null;
            const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.5), new THREE.MeshBasicMaterial({ map: yearTexture(year), transparent: true, depthTest: false, depthWrite: false, opacity: 0 }));
            m.renderOrder = -5; this.scene.add(m);
            return m;
        });
    }

    resize() {
        const w = window.innerWidth, h = window.innerHeight;
        this.wide = w / h > 1.05;
        this.renderer.setPixelRatio(this.ratio);
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.fov = this.wide ? 34 : 46;
        this.camera.updateProjectionMatrix();
        this.back.material.uniforms.uAspect.value = w / h;
        this.dust.material.uniforms.uScale.value = h * this.ratio * 1.8;
        this.sculpture.material.uniforms.uPixel.value = (2 * Math.tan((this.camera.fov * Math.PI) / 360)) / (h * this.ratio);
        this.sculpture.material.uniforms.uRes?.value.set(w * this.ratio * 0.5, h * this.ratio * 0.5);
        if (this.sculpture.material.uniforms.uWidth) this.sculpture.material.uniforms.uWidth.value = Math.max(3.5, 4.5 * this.ratio * Math.min(1.4, h / 800));
    }

    /** Where the object of a stop stands: beside the text on wide screens, above it on tall ones. */
    place(i) {
        const n = this.stops.length - 1;
        if (!this.wide) {
            // Between the bar at the top and the text: centred there, and no larger than the room.
            const H = FOCUS * Math.tan((this.camera.fov * Math.PI) / 360), top = 0.09, free = Math.max(this.free?.[i] ?? 0.45, top + 0.12);
            return [0, H * (1 - (top + free)), Math.min(0.95, (free - top) * H * 0.98)];
        }
        const reach = Math.min(1.3, this.camera.aspect * 0.72);
        if (i === 0) return [reach * 0.92, 0.05, 0.92];
        if (i === n) return [reach * 0.9, 0, 0.9];
        return [(i % 2 ? 1 : -1) * reach * 0.92, 0, 1];
    }

    /** Loads what the flight needs around a stop. */
    async prepare(i) {
        const id = (k) => this.stops[clamp(k, 0, this.stops.length - 1)].id;
        const near = [id(i), id(i + 1), id(i - 1)];
        this.sculpture.keep([...near, id(i + 2), id(i - 2)]);
        await Promise.all(near.slice(0, 1).map((x) => this.sculpture.load(x)));
        near.slice(1).forEach((x) => this.sculpture.load(x).catch(() => {}));
    }

    /** `p` runs from 0 to the last stop; whole numbers are stops. */
    render(p, time, dt, dim = 1) {
        const n = this.stops.length - 1, k = Math.min(Math.floor(p), n - 1), f = p - k;
        const P = k + smooth(0.12, 0.92, f), morph = smooth(0.2, 0.84, f);
        const want = f > 0.5 ? k + 1 : k;
        if (k !== this.stop || ((this.shown ?? 0) < 0.02 && time > (this.again ?? 0))) { this.stop = k; this.again = time + 2.5; this.prepare(want).catch(() => {}); }
        const A = this.stops[k], B = this.stops[k + 1];
        this.look.lerp(this.pointer, 1 - Math.exp(-dt * 4));
        if (!this.dragging) {
            this.spin += this.spinV * dt; this.spinV *= Math.exp(-dt * 2.2);
            if (Math.abs(this.spinV) < 0.5) { this.spin -= Math.round(this.spin / (2 * Math.PI)) * 2 * Math.PI; this.spin *= Math.exp(-dt * 0.9); }
        }

        this.camera.position.set(this.look.x * 0.28, this.look.y * 0.18, 0);
        this.camera.lookAt(this.look.x * 0.08, this.look.y * 0.05, -FOCUS);
        this.tint.set(A.accent).lerp(new THREE.Color(B.accent), smooth(0.35, 0.65, f));

        const from = this.place(k), to = this.place(k + 1), e = smooth(0.1, 0.9, f);
        const mesh = this.sculpture.mesh, swell = Math.sin(Math.PI * morph);
        mesh.position.set(mix(from[0], to[0], e), mix(from[1], to[1], e) + Math.sin(time * 0.6) * 0.02, -FOCUS + swell * 0.35);
        // On a tall screen the object shares the height with the text, so nothing grows past its box there.
        const size = (s) => (this.wide ? s.size ?? 1 : Math.min(s.size ?? 1, 1));
        mesh.scale.setScalar(mix(from[2] * size(A), to[2] * size(B), e) * (1 + swell * 0.06));
        const ya = A.turn ?? -0.45, yb = (B.turn ?? -0.45) + Math.PI * 2;
        mesh.rotation.set(0.2 - this.look.y * 0.22 + (A.tilt ?? 0) * (1 - e) + (B.tilt ?? 0) * e, mix(ya, yb, e) + Math.sin(time * 0.35) * 0.3 + this.look.x * 0.4 + this.spin, 0);
        mesh.updateMatrixWorld();
        const u = this.sculpture.material.uniforms;
        u.uToWorld.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(mesh.rotation));
        u.uTime.value = time;
        mesh.visible = this.sculpture.show(A.id, B.id, morph, A.accent, B.accent);
        this.shown = mix(this.shown ?? 0, mesh.visible ? 1 : 0, 1 - Math.exp(-dt * 3));
        u.uFade.value = this.shown; u.uBright.value = dim;
        // Lines keep their weight against the figure, whatever the screen and its pixel density.
        if (u.uWidth) u.uWidth.value = clamp(((window.innerHeight * this.ratio) / 2 / (FOCUS * Math.tan((this.camera.fov * Math.PI) / 360))) * mesh.scale.x * 0.011, 2, 9);

        this.side = (mesh.position.x / FOCUS) / (Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect);
        this.lift = mesh.position.y / FOCUS / Math.tan((this.camera.fov * Math.PI) / 360);
        for (const b of this.bubbles) if (b) this.placeBubble(b, b.i - P, time, dt, dim);
        this.years.forEach((m, i) => {
            if (!m) return;
            // Behind its own object, never behind the text.
            const rel = i - P, z = -(4.6 + rel * 7.5) - 3.4, [fx, fy] = this.place(i), out = -z / FOCUS;
            m.visible = rel > -0.6 && rel < 1.1;
            if (!m.visible) return;
            m.scale.setScalar(this.wide ? 0.72 : 0.48);
            m.position.set(fx * out, fy * out + (this.wide ? 0.72 + 0.2 * Math.sin(i * 2.3) : 0.5), z);
            m.material.opacity = 0.3 * dim * smooth(1.1, 0.35, rel) * smooth(-0.6, -0.15, rel);
        });

        const bg = this.back.material.uniforms;
        bg.uTime.value = time; bg.uTravel.value = P; bg.uTint.value = this.tint.clone().lerp(UMBER, 0.62).multiplyScalar(dim);
        const c = mesh.position.clone().project(this.camera); bg.uCenter.value.set((c.x * this.camera.aspect) / 2, c.y / 2);
        this.dust.material.uniforms.uTime.value = time; this.dust.material.uniforms.uTravel.value = P;
        this.renderer.render(this.scene, this.camera);
        this.adapt(dt);
    }

    placeBubble(b, rel, time, dt, dim) {
        const { ball, label, i } = b, u = ball.material.uniforms;
        ball.visible = label.visible = this.markers && rel > 0.04 && rel < 9 && dim > 0.3;
        b.screen.r = 0;
        if (!ball.visible) return;
        // Four places around the object, so that neighbours never meet. From there each bubble closes in on the spot
        // where its own object will stand.
        const [fx, fy, fs] = this.place(i), away = smooth(0.0, 0.9, rel), depth = FOCUS + rel * 3.1;
        const half = depth * Math.tan((this.camera.fov * Math.PI) / 360), slot = (this.wide ? WIDE : TALL)[i % 4], close = mix(1, 0.2, smooth(3.7, 7, rel));
        const x = mix(fx, (this.side + slot[0] * close) * half * this.camera.aspect, away), y = mix(fy, (this.lift + slot[1] * close) * half, away);
        const bob = Math.sin(time * 0.5 + i * 1.7) * 0.05 * away;
        b.hover = mix(b.hover, this.hover === i ? 1 : 0, 1 - Math.exp(-dt * 9));
        const size = mix(1.28 * fs, this.wide ? 0.48 : 0.3, smooth(0.05, 0.85, rel)) * (1 + 0.09 * b.hover);
        ball.position.set(x, y + bob, -depth); ball.scale.setScalar(size); ball.quaternion.copy(this.camera.quaternion);
        ball.renderOrder = 20 - rel;
        const fog = smooth(9, 3.5, rel), arrive = smooth(0.03, 0.3, rel);
        u.uHover.value = b.hover; u.uOpen.value = smooth(0.8, 0.42, rel);
        const wide = depth * (this.wide ? mix(0.2, 0.16, clamp((rel - 1) / 3)) : 0.15) * (1 + 0.05 * b.hover);
        label.scale.setScalar(wide); label.quaternion.copy(this.camera.quaternion);
        label.position.set(x, y + bob - size - wide * 0.155, -depth); label.renderOrder = 70 - rel;
        const named = this.wide ? smooth(4.6, 3.9, rel) * smooth(0.62, 0.95, rel) : 0;
        // In window pixels: the ball, and the title below it.
        const s = ball.position.clone().project(this.camera), h = window.innerHeight, a = this.avoid, m = 12;
        const px = (v) => (v / depth / Math.tan((this.camera.fov * Math.PI) / 360)) * (h / 2);
        const sx = ((s.x + 1) / 2) * window.innerWidth, sy = ((1 - s.y) / 2) * h, r = px(size), lw = px(wide * 0.36), lb = sy + r + px(wide * 0.27);
        let covers = 0;
        if (a && rel > 0.45) {
            const half = named > 0.05 ? Math.max(r, lw) : r, low = named > 0.05 ? lb : sy + r;
            for (const q of a.lines) if (sx + half > q.left - m && sx - half < q.right + m && low > q.top - m && sy - r < q.bottom + m) { covers = a.k; break; }
        }
        b.hide = mix(b.hide ?? 0, covers, 1 - Math.exp(-dt * 8));
        u.uAlpha.value = fog * arrive * dim * (1 - b.hide);
        label.material.opacity = named * dim * (1 - b.hide);
        b.screen = { x: sx, y: sy, r: rel > 0.5 && rel < 4.6 && b.hide < 0.5 ? r : 0, rel };
    }

    /** The bubble under a point of the window, nearest first; -1 for none. */
    pick(x, y) {
        let best = -1, near = 99;
        for (const b of this.bubbles) if (b?.screen.r && Math.hypot(x - b.screen.x, y - b.screen.y) < b.screen.r * 1.1 && b.screen.rel < near) { best = b.i; near = b.screen.rel; }
        return best;
    }

    /** Trades resolution for a steady frame rate. */
    adapt(dt) {
        if (this.fixed) return;
        this.times.push(dt); this.span = (this.span ?? 0) + dt;
        if (this.times.length < 45 && this.span < 3) return;
        const mean = this.times.sort((a, b) => a - b)[this.times.length >> 1]; this.times = []; this.span = 0;
        // Too slow even at the lowest resolution: the page offers its flat view instead.
        this.slow = this.ratio <= 0.5 && mean > 0.055 ? (this.slow ?? 0) + 1 : 0;
        if (this.slow === 2) this.onSlow?.();
        const next = mean > 0.1 ? 0.5 : mean > 0.024 ? Math.max(0.5, this.ratio * 0.82) : mean < 0.0125 ? Math.min(this.cap, this.ratio * 1.1) : this.ratio;
        if (Math.abs(next - this.ratio) > 0.02) { this.ratio = next; this.sculpture.material.uniforms.uSteps.value = next < 0.8 ? 64 : 90; this.resize(); }
    }
}
