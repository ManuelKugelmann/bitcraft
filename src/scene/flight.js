import * as THREE from 'three';
import { Lines } from './lines.js';
import { Dots } from './dots.js';
import { EYE } from './lines-format.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const FOCUS = 5.2;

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
    // A faint haze that streams outwards from the figure as the reel goes on.
    vec2 s = vec2(cos(a), sin(a)) * 1.6 + vec2(log(r + 0.08) * 1.4 - uTravel * 0.8);
    float n = noise(s * 1.7 + uTime * 0.02) * 0.6 + noise(s * 4.1 - uTime * 0.03) * 0.4;
    vec3 c = vec3(0.0055, 0.0055, 0.0075);
    c += uTint * (0.030 * exp(-r * r * 4.0) + 0.022 * n * n * exp(-r * 1.3));
    c *= 1.0 - 0.55 * smoothstep(0.45, 1.15, length(p));
    c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.004;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
}`
};

// The backdrop stays a cool dark; the colour of a station only shades it.
const SLATE = new THREE.Color('#6f7f96');

export class Flight {
    /** `stops` are all places of the reel: the opening, the stations, the end. */
    constructor(canvas, stops, base) {
        this.stops = stops; this.base = base;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
        this.renderer.setClearColor(0x050507, 1);
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
        this.cap = Math.min(window.devicePixelRatio || 1, 2);
        this.ratio = Math.min(this.cap, 1.5);
        this.times = [];
        this.pointer = new THREE.Vector2(); this.look = new THREE.Vector2();
        this.tint = new THREE.Color(stops[0].accent);
        // Dragging turns the figure; it runs on and comes back by itself.
        this.spin = 0; this.spinV = 0; this.dragging = false;
        /** Asked for by the page: show the picture a figure is rebuilt from. `revealed` runs from 0 to 1 with it. */
        this.reveal = false; this.revealed = 0;
        this.eye = new THREE.Vector3(0, 0, EYE);
        this.pictures = new Map();
        this.box = { x: 0, y: 0, w: 0, h: 0 };

        this.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
            ...backdrop, depthTest: false, depthWrite: false,
            uniforms: { uTint: { value: this.tint }, uTime: { value: 0 }, uAspect: { value: 1 }, uTravel: { value: 0 }, uCenter: { value: new THREE.Vector2() } }
        }));
        this.back.frustumCulled = false; this.back.renderOrder = -10;
        this.scene.add(this.back);

        this.photo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
        this.photo.renderOrder = 40; this.photo.visible = false;
        this.scene.add(this.photo);
        this.dots = new Dots();
        this.dots.mesh.renderOrder = 38;
        this.scene.add(this.dots.mesh);

        this.lines = new Lines(base);
        this.scene.add(this.lines.mesh);
        this.addDust();
        this.resize();
    }

    addDust() {
        const n = 500, pos = new Float32Array(n * 3), seed = new Float32Array(n);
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
    gl_PointSize = clamp(uScale * (0.01 + 0.02 * seed * seed) / -v.z, 1.0, 6.0);
    vA = smoothstep(-36.0, -22.0, z) * smoothstep(-0.5, -4.0, z) * (0.25 + 0.75 * seed);
}`,
            fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.8, 0.86, 1.0) * vA * smoothstep(0.5, 0.0, d) * 0.5, 1.0); }'
        }));
        this.dust.frustumCulled = false; this.dust.renderOrder = 60;
        this.scene.add(this.dust);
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
        this.lines.material.uniforms.uRes.value.set(w * this.ratio * 0.5, h * this.ratio * 0.5);
    }

    /** Half the height of the view at the distance of the figure, in scene units. */
    get half() { return FOCUS * Math.tan((this.camera.fov * Math.PI) / 360); }

    /** Where the figure of a stop stands: beside the text on wide screens, above it on tall ones. */
    place(i) {
        const room = this.room?.[i], [ex, ey] = this.stops[i].extent ?? [0.85, 0.85], H = this.half * 2, W = H * this.camera.aspect;
        // The last stop is the CV: the figure stays behind the sheet.
        if (!room) return [W * 0.2, 0, 0.9];
        // The page says which part of the window the text leaves free. The figure stands in its middle, as large as
        // fits, but never more than two thirds of the height or half of the width of the window.
        const w = Math.max(0.05, room.x1 - room.x0) * W, h = Math.max(0.05, room.y1 - room.y0) * H;
        const fit = Math.min(w / ex, h / ey, (W * (this.wide ? 0.5 : 1)) / ex, (H * 0.66) / ey) / 2 * 0.96;
        return [((room.x0 + room.x1) / 2 - 0.5) * W, (0.5 - (room.y0 + room.y1) / 2) * H, fit];
    }

    /** Loads what the reel needs around a stop. */
    async prepare(i) {
        const at = (k) => this.stops[clamp(k, 0, this.stops.length - 1)];
        const near = [at(i), at(i + 1), at(i - 1)];
        for (const s of near) if (s.image && !this.pictures.has(s.id)) {
            const entry = { texture: null, depth: null, x: 1, y: 1 };
            this.pictures.set(s.id, entry);
            new THREE.TextureLoader().load(`${this.base}img/${s.image.src}`, (t) => {
                t.colorSpace = THREE.SRGBColorSpace;
                const a = t.image.width / t.image.height;
                entry.x = a >= 1 ? 1 : a; entry.y = a >= 1 ? 1 / a : 1; entry.texture = t;
            });
            // The depth of the picture, for showing it as points in space. Without it the picture comes up flat.
            new THREE.TextureLoader().load(`${this.base}img/${s.image.src.replace(/\.\w+$/, '-depth.png')}`, (t) => {
                t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; entry.depth = t;
            });
        }
        await this.lines.load(near[0].id);
        near.slice(1).forEach((s) => this.lines.load(s.id).catch(() => {}));
    }

    /** `p` runs from 0 to the last stop; whole numbers are stops. */
    render(p, time, dt, dim = 1) {
        const n = this.stops.length - 1, k = Math.min(Math.floor(p), n - 1), f = p - k;
        const P = k + smooth(0.12, 0.92, f), morph = smooth(0.2, 0.84, f);
        const want = f > 0.5 ? k + 1 : k;
        if (k !== this.stop || ((this.shown ?? 0) < 0.02 && time > (this.again ?? 0))) { this.stop = k; this.again = time + 2.5; this.prepare(want).catch(() => {}); }
        const A = this.stops[k], B = this.stops[k + 1], here = this.stops[want];
        this.look.lerp(this.pointer, 1 - Math.exp(-dt * 4));
        if (!this.dragging) {
            this.spin += this.spinV * dt; this.spinV *= Math.exp(-dt * 2.2);
            if (Math.abs(this.spinV) < 0.5) { this.spin -= Math.round(this.spin / (2 * Math.PI)) * 2 * Math.PI; this.spin *= Math.exp(-dt * 0.9); }
        }
        // The picture a figure is rebuilt from comes up at rest on a stop only. First as points in space, each pixel at
        // its depth; then the figure turns to where the picture was taken from, and there the points close into it.
        const picture = this.pictures.get(here.id), rest = 1 - smooth(0.06, 0.16, Math.abs(p - want));
        const goal = this.reveal && picture?.texture && !this.dragging ? rest : 0;
        this.revealed = goal > this.revealed ? Math.min(goal, this.revealed + dt / 1.6) : Math.max(goal, this.revealed - dt / 0.7);
        const r = this.revealed, home = smooth(0.22, 0.8, r), face = 1 - home;

        this.camera.position.set(this.look.x * 0.28 * face, this.look.y * 0.18 * face, 0);
        this.camera.lookAt(this.look.x * 0.08 * face, this.look.y * 0.05 * face, -FOCUS);
        this.tint.set(A.accent).lerp(new THREE.Color(B.accent), smooth(0.35, 0.65, f));

        const from = this.place(k), to = this.place(k + 1), e = smooth(0.1, 0.9, f);
        const mesh = this.lines.mesh, swell = Math.sin(Math.PI * morph);
        mesh.position.set(mix(from[0], to[0], e), mix(from[1], to[1], e) + Math.sin(time * 0.6) * 0.02 * face, -FOCUS + swell * 0.35);
        mesh.scale.setScalar(mix(from[2], to[2], e) * (1 + swell * 0.06));
        // The figures are reliefs, so they swing a little on the way from stop to stop and never show their edge;
        // for its picture a figure comes back to where that picture was taken from.
        const turn = mix(A.turn ?? -0.45, B.turn ?? -0.45, e) + Math.sin(Math.PI * e) * 0.5, whole = 0;
        mesh.rotation.set(
            (0.1 - this.look.y * 0.2 + (A.tilt ?? 0) * (1 - e) + (B.tilt ?? 0) * e) * face,
            whole + (turn - whole) * face + (Math.sin(time * 0.35) * 0.22 + this.look.x * 0.35 + this.spin) * face, 0);
        mesh.updateMatrixWorld();
        const u = this.lines.material.uniforms;
        // The eye the figure is built for moves from its own axis to where the camera is: seen from there every
        // line lies on its pixel of the picture, wherever the figure stands in the window.
        this.camera.updateMatrixWorld();
        this.eye.set(0, 0, EYE).lerp(mesh.worldToLocal(this.camera.position.clone()), home);
        u.uEye.value.copy(this.eye);
        u.uTime.value = time;
        mesh.visible = this.lines.show(A.id, B.id, morph, A.accent, B.accent);
        this.shown = mix(this.shown ?? 0, mesh.visible ? 1 : 0, 1 - Math.exp(-dt * 3));
        u.uFade.value = this.shown; u.uBright.value = dim * (1 - 0.6 * smooth(0.3, 1, r));
        // Lines keep their weight against the figure, whatever the screen and its pixel density.
        const unit = ((window.innerHeight * this.ratio) / 2 / this.half) * mesh.scale.x;
        u.uWidth.value = clamp(unit * 0.0105, 1.8, 8) * (this.bold ?? 1);

        const cloud = Boolean(picture?.depth), grown = smooth(0.55, 0.93, r);
        this.dots.mesh.visible = cloud && r > 0.002 && r < 1;
        if (this.dots.mesh.visible) {
            this.dots.mesh.position.copy(mesh.position); this.dots.mesh.rotation.copy(mesh.rotation); this.dots.mesh.scale.copy(mesh.scale);
            this.dots.show(picture, mesh.scale.x, unit, 5.5 * this.ratio, this.eye, grown, smooth(0, 0.18, r) * dim, u.uRes.value.y);
        }
        // The picture itself takes over when the points have closed, so it is as sharp as it comes.
        const sharp = cloud ? smooth(0.9, 1, r) : r;
        this.photo.visible = sharp > 0.002 && Boolean(picture?.texture);
        if (this.photo.visible) {
            if (this.photo.material.map !== picture.texture) { this.photo.material.map = picture.texture; this.photo.material.needsUpdate = true; }
            this.photo.position.copy(mesh.position); this.photo.rotation.copy(mesh.rotation);
            this.photo.scale.set(mesh.scale.x * picture.x, mesh.scale.y * picture.y, 1);
            this.photo.material.opacity = sharp * dim;
        }
        // The figure's place in the window, for the page to know when the pointer is on it.
        const c = mesh.position.clone().project(this.camera), px = (window.innerHeight / 2 / this.half) * mesh.scale.x;
        this.box = { x: ((c.x + 1) / 2) * window.innerWidth, y: ((1 - c.y) / 2) * window.innerHeight, w: px * (here.extent?.[0] ?? 0.85), h: px * (here.extent?.[1] ?? 0.85), has: Boolean(picture?.texture) && rest > 0.5 };

        const bg = this.back.material.uniforms;
        bg.uTime.value = time; bg.uTravel.value = P; bg.uTint.value = this.tint.clone().lerp(SLATE, 0.7).multiplyScalar(dim * (1 - 0.7 * smooth(0.2, 1, r)));
        bg.uCenter.value.set((c.x * this.camera.aspect) / 2, c.y / 2);
        this.dust.material.uniforms.uTime.value = time; this.dust.material.uniforms.uTravel.value = P;
        this.renderer.render(this.scene, this.camera);
        this.adapt(dt);
    }

    /** Whether a point of the window lies on the figure, and that figure has a picture to show. */
    over(x, y) { return this.box.has && Math.abs(x - this.box.x) < this.box.w && Math.abs(y - this.box.y) < this.box.h; }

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
        if (Math.abs(next - this.ratio) > 0.02) { this.ratio = next; this.resize(); }
    }
}
