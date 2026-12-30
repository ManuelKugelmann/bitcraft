"""Reconstructs a reference picture as a figure of few clear lines in space.

    python -I tools/trace.py <picture> <id> [--crop=l,t,r,b] [--keep=40] [--photo=10] [--creases=12] [--min=0.06] [--rounds=0] [--preview=out.jpg] [--no-picture]

1. A depth estimate of the picture (Depth Anything V2, small, on the CPU).
2. Lines: where the depth jumps (the outline of each thing), where the surface folds (creases), and a few of the
   strongest edges of the picture itself for what is flat (a screen, a stripe).
3. Each line is rebuilt from simple parts: an ellipse where it closes into one, straight runs between corners,
   circular arcs and smooth curves for the rest. With --rounds=n, up to n round things of the picture itself
   (wheels, dials, buttons, lenses) are found as ellipses and drawn as such.
4. Each point is put back into space at its depth, so that the figure matches the picture from the front and is a
   relief from the side. The depth along a line is rebuilt as well: an ellipse lies in one plane, a straight run
   stays straight in space, a curve keeps a smooth depth through a few fitted points (--raw-depth leaves it as read).

Writes traces/<id>.json for tools/figures.mjs and, unless --no-picture, the cropped picture to public/img/<id>.webp
and its depth to public/img/<id>-depth.png.
With --no-picture the drawing is fitted to its own bounds.
"""
import sys, json, math
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import PchipInterpolator

args = [a for a in sys.argv[1:] if not a.startswith('--')]
flags = [a for a in sys.argv[1:] if a.startswith('--')]
opt = dict(a[2:].split('=', 1) for a in flags if '=' in a)
src, name = args[0], args[1]
keep = int(opt.get('keep', 40)); photo = int(opt.get('photo', 10)); creases = int(opt.get('creases', 6))
relief = float(opt.get('relief', 0.4)); size = 900
EYE = 4.3; DEPTH = 0.5; GRID = 256       # as in src/scene/lines-format.js

img = cv2.imdecode(np.fromfile(src, np.uint8), cv2.IMREAD_COLOR)
if 'crop' in opt:
    l, t, r, b = [float(v) for v in opt['crop'].split(',')]; H, W = img.shape[:2]
    img = img[int(t * H):int(b * H), int(l * W):int(r * W)]
full = img
H, W = img.shape[:2]; k = size / max(H, W)
img = cv2.resize(img, (round(W * k), round(H * k)), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); H, W = img.shape[:2]


def depth_of(bgr):
    from transformers import pipeline
    from PIL import Image
    p = pipeline('depth-estimation', model='depth-anything/Depth-Anything-V2-Small-hf')
    d = np.asarray(p(Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)))['predicted_depth'], np.float32)
    d = cv2.resize(d, (bgr.shape[1], bgr.shape[0]), interpolation=cv2.INTER_CUBIC)
    return (d - d.min()) / (d.max() - d.min() + 1e-6)          # 1 is near


depth = depth_of(img)
soft = cv2.GaussianBlur(depth, (0, 0), 2.0)
outline = cv2.Canny((soft * 255).astype(np.uint8), int(opt.get('jump', 12)), int(opt.get('jump', 12)) * 2.5)
wide = cv2.dilate(outline, np.ones((9, 9), np.uint8))

# Creases: where the direction of the surface changes without a jump.
calm = cv2.GaussianBlur(depth, (0, 0), 4.0)
nx, ny = cv2.Sobel(calm, cv2.CV_32F, 1, 0, ksize=5), cv2.Sobel(calm, cv2.CV_32F, 0, 1, ksize=5)
bend = np.hypot(cv2.Sobel(nx, cv2.CV_32F, 1, 0), cv2.Sobel(nx, cv2.CV_32F, 0, 1)) + np.hypot(cv2.Sobel(ny, cv2.CV_32F, 1, 0), cv2.Sobel(ny, cv2.CV_32F, 0, 1))
bend[cv2.dilate(outline, np.ones((41, 41), np.uint8)) > 0] = 0       # a fold right beside an outline is that outline again
ridge = (bend > np.percentile(bend, 96)).astype(np.uint8) * 255
ridge = cv2.ximgproc.thinning(ridge) if hasattr(cv2, 'ximgproc') else None

grey = cv2.cvtColor(cv2.bilateralFilter(img, 9, 60, 9), cv2.COLOR_BGR2GRAY)
grey = cv2.GaussianBlur(cv2.createCLAHE(2.0, (6, 6)).apply(grey), (0, 0), 2.2)
gx, gy = cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1)
top = float(np.percentile(np.hypot(gx, gy), float(opt.get('inner', 92))))
inner = cv2.Canny(gx.astype(np.int16), gy.astype(np.int16), top * 0.45, top)
inner[wide > 0] = 0


def thin(mask):
    """Zhang-Suen thinning, for builds of OpenCV without it."""
    m = (mask > 0).astype(np.uint8)
    while True:
        changed = False
        for step in (0, 1):
            p = np.pad(m, 1)
            n = [p[:-2, 1:-1], p[:-2, 2:], p[1:-1, 2:], p[2:, 2:], p[2:, 1:-1], p[2:, :-2], p[1:-1, :-2], p[:-2, :-2]]
            b = sum(n); a = sum(((n[i] == 0) & (n[(i + 1) % 8] == 1)) for i in range(8))
            c = (n[0] * n[2] * n[4] == 0) & (n[2] * n[4] * n[6] == 0) if step == 0 else (n[0] * n[2] * n[6] == 0) & (n[0] * n[4] * n[6] == 0)
            kill = (m == 1) & (b >= 2) & (b <= 6) & (a == 1) & c
            if kill.any(): m[kill] = 0; changed = True
        if not changed: return m * 255


if ridge is None: ridge = thin((bend > np.percentile(bend, 96)).astype(np.uint8))


def chains(edges):
    """Follows one-pixel lines from end to end."""
    on = edges > 0; h, w = on.shape; seen = np.zeros_like(on); res = []
    nb = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    ys, xs = np.nonzero(on)
    count = lambda y, x: sum(1 for dy, dx in nb if 0 <= y + dy < h and 0 <= x + dx < w and on[y + dy, x + dx])
    for y0, x0 in sorted(zip(ys.tolist(), xs.tolist()), key=lambda p: count(*p)):
        if seen[y0, x0]: continue
        seen[y0, x0] = True; line = [(x0, y0)]
        for end in (0, 1):
            y, x = y0, x0
            while True:
                step = next(((y + dy, x + dx) for dy, dx in nb if 0 <= y + dy < h and 0 <= x + dx < w and on[y + dy, x + dx] and not seen[y + dy, x + dx]), None)
                if not step: break
                y, x = step; seen[y, x] = True
                line.append((x, y)) if end == 0 else line.insert(0, (x, y))
        if len(line) > 10: res.append(np.array(line, np.float32))
    return res


length = lambda l: float(np.hypot(*np.diff(l, axis=0).T).sum())


def join(lines, reach=14):
    """Lines that end where another begins, heading the same way, are one line."""
    lines = [l for l in lines]; again = True
    while again:
        again = False
        for i in range(len(lines)):
            for j in range(len(lines)):
                if i == j or lines[i] is None or lines[j] is None: continue
                a, b = lines[i], lines[j]
                for A in (a, a[::-1]):
                    for B in (b, b[::-1]):
                        gap = B[0] - A[-1]; g = float(np.hypot(*gap))
                        if g > reach or len(A) < 8 or len(B) < 8: continue
                        da, db = A[-1] - A[-8], B[7] - B[0]; da /= np.hypot(*da) + 1e-6; db /= np.hypot(*db) + 1e-6
                        if da @ db > 0.8 and (g < 2 or da @ (gap / g) > 0.7):
                            lines[i] = np.vstack([A, B]); lines[j] = None; again = True; break
                    if lines[j] is None: break
    return [l for l in lines if l is not None]


def circle(p):
    """The circle through a run of points, by least squares: centre, radius, and how far the points stray."""
    A = np.c_[2 * p, np.ones(len(p))]; sol, *_ = np.linalg.lstsq(A, (p ** 2).sum(1), rcond=None)
    c = sol[:2]; r = math.sqrt(max(sol[2] + c @ c, 1e-6))
    return c, r, float(np.abs(np.hypot(*(p - c).T) - r).max())


def rebuild(line):
    """One traced line as an ellipse, or as straight runs, arcs and smooth curves between its corners."""
    closed = np.hypot(*(line[0] - line[-1])) < 5 and len(line) > 40
    s = 4.0
    q = np.stack([gaussian_filter1d(line[:, i], s, mode='wrap' if closed else 'nearest') for i in (0, 1)], 1)
    if closed and len(q) > 50:
        (cx, cy), (ma, mi), ang = cv2.fitEllipse(q)
        if mi > 6 and ma / max(mi, 1) < 6:
            t = np.deg2rad(ang); R = np.array([[math.cos(t), math.sin(t)], [-math.sin(t), math.cos(t)]])
            u = (q - (cx, cy)) @ R.T / (ma / 2, mi / 2)
            if np.abs(np.hypot(*u.T) - 1).max() * min(ma, mi) / 2 < 3.0:
                a = np.linspace(0, 2 * math.pi, 73)
                return np.c_[np.cos(a) * ma / 2, np.sin(a) * mi / 2] @ R + (cx, cy)
    if closed: q = np.vstack([q, q[:1]])
    corners = cv2.approxPolyDP(q.reshape(-1, 1, 2), 5.0, False).reshape(-1, 2)
    idx = sorted({int(np.argmin(np.hypot(*(q - c).T))) for c in corners} | {0, len(q) - 1})
    out = [q[0]]
    for a, b in zip(idx, idx[1:]):
        run = q[a:b + 1]; chord = run[-1] - run[0]; cl = float(np.hypot(*chord)) + 1e-6
        off = np.abs((run[:, 0] - run[0, 0]) * chord[1] - (run[:, 1] - run[0, 1]) * chord[0]) / cl
        if off.max() < max(2.0, cl * 0.012) or len(run) < 6:
            out.append(run[-1]); continue                       # straight
        c, r, err = circle(run)
        if err < 1.6 and r < 3 * max(H, W):
            a0, a1 = math.atan2(*(run[0] - c)[::-1]), math.atan2(*(run[-1] - c)[::-1]); am = math.atan2(*(run[len(run) // 2] - c)[::-1])
            d1 = (a1 - a0) % (2 * math.pi); dm = (am - a0) % (2 * math.pi)
            if dm > d1: d1 -= 2 * math.pi
            n = max(4, int(abs(d1) * r / 6)); t = a0 + d1 * np.arange(1, n + 1) / n
            out.extend(np.c_[c[0] + r * np.cos(t), c[1] + r * np.sin(t)]); continue
        out.extend(run[3::3]); out.append(run[-1])
    return np.array(out, np.float32)


def best(edges, count, weight, floor):
    ls = [l for l in join(chains(edges)) if length(l) > floor]
    return [(l, weight) for l in sorted(ls, key=length, reverse=True)[:count]]


def turned(ang):
    t = np.deg2rad(ang); return np.array([[math.cos(t), math.sin(t)], [-math.sin(t), math.cos(t)]])


def rounds(count):
    """Round things in the picture: closed edges that are ellipses, the largest first, none inside another."""
    g = cv2.createCLAHE(2.0, (8, 8)).apply(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
    found = []
    for c in cv2.findContours(cv2.Canny(cv2.GaussianBlur(g, (0, 0), 1.4), 50, 130), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)[0]:
        p = c.reshape(-1, 2).astype(np.float32)
        if len(p) < 40: continue
        (cx, cy), (d0, d1), ang = cv2.fitEllipse(p); big, small = max(d0, d1), min(d0, d1)
        if not 0.025 * max(H, W) < big < 0.4 * max(H, W) or small < 0.35 * big: continue
        u = (p - (cx, cy)) @ turned(ang).T / (d0 / 2, d1 / 2); off = np.abs(np.hypot(*u.T) - 1)
        around = len(set(((np.arctan2(u[:, 1], u[:, 0]) / (2 * math.pi) * 24).astype(int) % 24).tolist())) / 24
        if off.mean() > 0.05 or np.percentile(off, 95) > 0.12 or around < 0.75: continue
        found.append((around * big, cx, cy, d0, d1, ang))
    out = []
    for f in sorted(found, reverse=True):
        if len(out) < count and all(math.hypot(f[1] - o[1], f[2] - o[2]) > 0.5 * max(o[3], o[4]) for o in out): out.append(f)
    return out


floor = float(opt.get('min', 0.06)) * max(H, W)
lines = best(outline, keep, 1.0, floor) + best(ridge, creases, 0.7, floor * 1.5) + best(inner, photo, 0.55, floor * 1.2)
# A line along the frame of the picture is the frame, not a thing in it.
edge = lambda l: np.mean((l[:, 0] < 5) | (l[:, 1] < 5) | (l[:, 0] > W - 6) | (l[:, 1] > H - 6)) > 0.5
lines = [(rebuild(l), w) for l, w in lines if not edge(l)]
for _, cx, cy, d0, d1, ang in rounds(int(opt.get('rounds', 0))):
    # A traced line that runs along the ellipse is the same thing, less exact: the ellipse replaces it.
    on = lambda l: np.mean(np.abs(np.hypot(*((l - (cx, cy)) @ turned(ang).T / (d0 / 2, d1 / 2)).T) - 1) * min(d0, d1) / 2 < 5) > 0.6
    a = np.linspace(0, 2 * math.pi, 73)
    lines = [(l, w) for l, w in lines if not on(l)] + [((np.c_[np.cos(a) * d0 / 2, np.sin(a) * d1 / 2] @ turned(ang) + (cx, cy)).astype(np.float32), 0.8)]

def solve(A, z):
    """Least squares that gives in to outliers: where the depth was read off the wrong thing."""
    w = np.ones(len(z))
    for _ in range(4):
        sol, *_ = np.linalg.lstsq(A * w[:, None], z * w, rcond=None)
        r = np.abs(A @ sol - z); w = 1 / np.maximum(1, r / max(1.5 * float(np.median(r)), 0.01))
    return sol


def deep(p, z, ring):
    """The depth along a line, rebuilt: one plane for an ellipse, straight runs straight in space, smooth between."""
    n = len(p)
    if n < 5: return np.full(n, float(np.median(z)))
    if ring:
        # Depth read off the background can tip the plane over: it may lean, not stand on edge.
        c = p.mean(0); A = np.c_[(p - c) / half, np.ones(n)]; sol = solve(A, z)
        lean = float(np.hypot(*sol[:2])); sol[:2] *= min(1, 1.2 / max(lean, 1e-6))
        return A @ sol
    corners = cv2.approxPolyDP(p.astype(np.float32).reshape(-1, 1, 2), 2.0, False).reshape(-1, 2)
    idx = sorted({int(np.argmin(np.hypot(*(p - c).T))) for c in corners} | {0, n - 1})
    runs, knots = [], {0, n - 1}
    for a, b in zip(idx, idx[1:]):
        run = p[a:b + 1]; chord = run[-1] - run[0]; cl = float(np.hypot(*chord)) + 1e-6
        off = np.abs((run[:, 0] - run[0, 0]) * chord[1] - (run[:, 1] - run[0, 1]) * chord[0]) / cl
        straight = off.max() < 1.0
        runs.append((a, b, straight)); knots |= {a, b}
        if not straight: knots |= set(np.linspace(a, b, max(2, round((b - a) / 9) + 1)).round().astype(int).tolist())
    knots = np.array(sorted(knots)); t = np.arange(n)
    # A depth that runs straight from knot to knot, fitted to what was read.
    hats = np.stack([np.interp(t, knots, np.eye(len(knots))[k]) for k in range(len(knots))], 1)
    if np.hypot(*(p[0] - p[-1])) < 1.5 and len(knots) > 3:
        # A closed line ends where it began, in depth as well.
        hats[:, 0] += hats[:, -1]; sol = solve(hats[:, :-1], z); sol = np.r_[sol, sol[0]]
    else: sol = solve(hats, z)
    at = dict(zip(knots.tolist(), sol.tolist())); out = np.empty(n)
    for a, b, straight in runs:
        if straight:
            # Along a straight line in space the depth is not even on the picture: the near half takes more of it.
            w0, w1 = 1 - at[a] / EYE, 1 - at[b] / EYE; chord = p[b] - p[a]
            s = np.clip((p[a:b + 1] - p[a]) @ chord / max(float(chord @ chord), 1e-6), 0, 1)
            out[a:b + 1] = (1 - (w0 + s * w0 / (w1 - s * (w1 - w0)) * (w1 - w0))) * EYE
        else:
            ks = [k for k in knots.tolist() if a <= k <= b]
            out[a:b + 1] = PchipInterpolator(ks, [at[k] for k in ks])(t[a:b + 1]) if len(ks) > 2 else np.interp(t[a:b + 1], ks, [at[k] for k in ks])
    return out


# Back into space. An outline belongs to the thing in front, so it takes the nearer depth beside it.
near = cv2.GaussianBlur(cv2.dilate(depth, np.ones((13, 13), np.uint8)), (0, 0), 3.0)
flat = cv2.GaussianBlur(depth, (0, 0), 5.0)
half = max(H, W) / 2; mid = np.array([W / 2, H / 2]); box = np.array([W, H], float); strokes = []
if '--no-picture' in flags and lines:
    # No picture to lie on: the drawing fills its own bounds instead of those of the picture.
    every = np.concatenate([l for l, _ in lines]); lo, hi = every.min(0) - 6, every.max(0) + 6
    mid, box = (lo + hi) / 2, hi - lo; half = float(box.max() / 2)
for l, w in lines:
    # Even steps along the line, so depth is read everywhere and straight runs stay straight.
    seg = np.hypot(*np.diff(l, axis=0).T); at = np.r_[0, np.cumsum(seg)]
    n = max(2, int(at[-1] / 5)); t = np.linspace(0, at[-1], n)
    p = np.c_[np.interp(t, at, l[:, 0]), np.interp(t, at, l[:, 1])]
    xi = np.clip(p[:, 0].round().astype(int), 0, W - 1); yi = np.clip(p[:, 1].round().astype(int), 0, H - 1)
    z = gaussian_filter1d((near if w == 1.0 else flat)[yi, xi], 8, mode='nearest')
    z = (z - 0.5) * 2 * relief
    if '--raw-depth' not in flags: z = deep(p, z, len(l) == 73 and np.hypot(*(l[0] - l[-1])) < 1.5)
    x, y = (p[:, 0] - mid[0]) / half, (mid[1] - p[:, 1]) / half
    # Seen from the eye of the flight, a point in front has to stand closer to the axis to stay on its pixel.
    pts = np.c_[x * (1 - z / EYE), y * (1 - z / EYE), z]
    strokes.append({'w': round(w * float(0.62 + 0.38 * np.clip(z.mean() / relief * 0.5 + 0.5, 0, 1)), 3), 'pts': np.round(pts, 4).tolist()})

json.dump({'source': src.replace('\\', '/'), 'extent': [round(float(box[0] / 2 / half), 4), round(float(box[1] / 2 / half), 4)], 'strokes': strokes}, open(f'traces/{name}.json', 'w'))
print(f'{name}: {len(strokes)} lines, {sum(len(s["pts"]) for s in strokes)} points, {W}x{H}')

if '--no-picture' not in flags:
    h, w = full.shape[:2]; k = min(1, 1200 / max(h, w))
    cv2.imencode('.webp', cv2.resize(full, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])[1].tofile(f'public/img/{name}.webp')
    # The depth of the picture itself, for showing it as points in space: one byte for -DEPTH to DEPTH, one point
    # for each of its pixels. Taken without blending across a jump, so no point hangs between two things.
    k = GRID / max(H, W); z = (cv2.medianBlur(depth, 5) - 0.5) * 2 * relief
    z = cv2.resize(z, (round(W * k), round(H * k)), interpolation=cv2.INTER_NEAREST)
    cv2.imencode('.png', np.round(np.clip(z / DEPTH * 0.5 + 0.5, 0, 1) * 255).astype(np.uint8))[1].tofile(f'public/img/{name}-depth.png')

if 'preview' in opt:
    can = np.zeros((H, W, 3), np.uint8)
    for l, w in lines: cv2.polylines(can, [l.round().astype(np.int32)], False, (255, 255, 255) if w == 1.0 else (120, 220, 120) if w == 0.7 else (90, 200, 255) if w == 0.8 else (150, 190, 255), 2, cv2.LINE_AA)
    cv2.imencode('.jpg', np.hstack([img, can]), [cv2.IMWRITE_JPEG_QUALITY, 85])[1].tofile(opt['preview'])
