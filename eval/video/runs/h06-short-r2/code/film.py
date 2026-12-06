"""Builds ./film.mp4: "Why do traffic jams appear from nowhere?" (1080x1920, 60 fps, ~60 s).

Everything is drawn in code: sim.py (traffic), engine.py (3D pixel renderer), font.py.
Usage:  python film.py            -> film.mp4
        python film.py preview 3.0 14.5 ...   -> preview PNGs in ./preview/
"""
import math
import os
import subprocess
import sys

import numpy as np

import engine as E
import sim as S
from font import text_mask, text_width

FPS = 60
TOTAL = 60.0
NF = int(TOTAL * FPS)
SCALE = 4
R = S.R
W, H = E.W, E.H

# ------------------------------------------------------------------ materials
MAT_COLORS = {
    'red': (214, 64, 60), 'blue': (60, 110, 220), 'orange': (236, 132, 48), 'purple': (150, 84, 196),
    'green': (70, 170, 96), 'white': (226, 228, 232), 'pink': (232, 104, 156), 'navy': (52, 64, 120),
    'yellow': (246, 200, 52), 'cyan': (56, 214, 222),
    'glass': (70, 96, 136), 'tire': (44, 42, 52), 'head': (255, 246, 196), 'brake': (255, 70, 60),
    'tail': (120, 30, 40), 'trunk': (122, 82, 54), 'leaf': (70, 150, 66), 'leaf2': (52, 128, 82),
    'leaf3': (128, 170, 60), 'rock': (140, 140, 150), 'tent': (236, 232, 222), 'tentroof': (214, 70, 64),
    'stand': (150, 156, 170), 'gold': (250, 180, 50), 'pole': (200, 200, 210),
}
MAT_NAMES = list(MAT_COLORS)
MID = {n: i for i, n in enumerate(MAT_NAMES)}
RAMPS = np.stack([E.make_ramp(MAT_COLORS[n]) for n in MAT_NAMES])
RAMPS[MID['brake']][:] = (255, 36, 28)
RAMPS[MID['head']][:] = (255, 248, 206)
RAMPS[MID['tail']] = E.make_ramp((70, 22, 30))
REACH = math.hypot(E.SUN[0], E.SUN[2]) / E.SUN[1]

CAR_COLORS = ['red', 'blue', 'orange', 'purple', 'green', 'white', 'pink', 'navy']


def box(c, half, fwd, mat, oid, emis=0.0, bias=0.0):
    return [c[0], c[1], c[2], half[0], half[1], half[2], fwd[0], fwd[1], mat, oid, emis, bias]


def caster_of(b):
    rr = math.hypot(b[3], b[5]) + (b[1] + b[4]) * REACH + 0.3
    return [b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], rr, 0]


# ------------------------------------------------------------------ static scene
def build_static():
    rng = np.random.default_rng(7)
    boxes, cast = [], []
    oid = 100

    def add(b, shadow=True):
        boxes.append(b)
        if shadow:
            cast.append(caster_of(b))

    def tree(x, z, s, kind):
        nonlocal oid
        a = rng.uniform(0, math.pi)
        f = (math.cos(a), math.sin(a))
        leaf = ['leaf', 'leaf2', 'leaf3'][kind % 3]
        add(box((x, 1.1 * s, z), (0.32 * s, 1.1 * s, 0.32 * s), f, MID['trunk'], oid))
        if kind == 1:   # pine: stacked tiers
            for k, (hw, y) in enumerate([(1.7, 2.5), (1.25, 3.9), (0.8, 5.1), (0.4, 6.0)]):
                add(box((x, y * s, z), (hw * s, 0.55 * s, hw * s), f, MID['leaf2'], oid))
        else:
            add(box((x, 2.9 * s, z), (1.5 * s, 1.1 * s, 1.5 * s), f, MID[leaf], oid))
            add(box((x + 0.2 * s, 4.55 * s, z - 0.15 * s), (1.0 * s, 0.6 * s, 1.0 * s), f, MID[leaf], oid))
        oid += 1

    placed = []

    def free(x, z, d):
        return all((x - px) ** 2 + (z - pz) ** 2 > d * d for px, pz in placed)

    # inner trees (keep the centre clear for the big number)
    n = 0
    while n < 9:
        r = rng.uniform(17, 29); a = rng.uniform(0, 2 * math.pi)
        x, z = r * math.cos(a), r * math.sin(a)
        if free(x, z, 7):
            placed.append((x, z)); tree(x, z, rng.uniform(0.8, 1.2), int(rng.integers(0, 3))); n += 1
    # tents + grandstand outside
    for a in (0.35, 2.4, 4.3):
        x, z = 54 * math.cos(a), 54 * math.sin(a)
        f = (-math.sin(a), math.cos(a))
        add(box((x, 1.2, z), (3.0, 1.2, 2.4), f, MID['tent'], oid))
        add(box((x, 2.65, z), (3.3, 0.25, 2.7), f, MID['tentroof'], oid))
        placed.append((x, z)); oid += 1
    a = 1.35
    f = (-math.sin(a), math.cos(a))
    for k in range(3):
        r = 50 + k * 2.2
        add(box((r * math.cos(a), 0.6 + k * 0.6, r * math.sin(a)), (9.0, 0.6 + k * 0.6, 1.1), f, MID['stand'], oid))
    placed.append((52 * math.cos(a), 52 * math.sin(a))); placed.append((52 * math.cos(a + .2), 52 * math.sin(a + .2)))
    placed.append((52 * math.cos(a - .2), 52 * math.sin(a - .2)))
    oid += 1
    # outer trees
    n = 0
    while n < 75:
        r = 53 + rng.exponential(30); a = rng.uniform(0, 2 * math.pi)
        if r > 170:
            continue
        x, z = r * math.cos(a), r * math.sin(a)
        if free(x, z, 6.5):
            placed.append((x, z)); tree(x, z, rng.uniform(0.9, 1.5), int(rng.integers(0, 3))); n += 1
    # bushes and rocks along the outer edge
    for k in range(26):
        r = rng.uniform(49.0, 51.5); a = rng.uniform(0, 2 * math.pi)
        x, z = r * math.cos(a), r * math.sin(a)
        if not free(x, z, 3):
            continue
        ang = rng.uniform(0, 3); f = (math.cos(ang), math.sin(ang))
        if k % 3 == 0:
            add(box((x, 0.35, z), (0.7, 0.35, 0.55), f, MID['rock'], oid))
        else:
            add(box((x, 0.5, z), (0.9, 0.5, 0.9), f, MID['leaf3' if k % 2 else 'leaf'], oid))
        oid += 1
    return np.array(boxes, dtype=np.float64), np.array(cast, dtype=np.float64)


# ------------------------------------------------------------------ traffic data
print("simulating traffic...", flush=True)
SIM = S.simulate()
XS, VS, AS = SIM['x'], SIM['v'], SIM['a']
CALM = SIM['calm']
BRAKER = S.BRAKER
FOLLOW = (BRAKER - 3) % S.N

# brake lights: braking or standing, de-flickered
raw = (AS < -0.45) | (VS < 0.8)
BRAKE = raw.copy()
for k in range(1, 7):
    BRAKE[:-k] |= raw[k:]
    BRAKE[k:] |= raw[:-k]

rng = np.random.default_rng(11)
CAR_MAT = [MID[CAR_COLORS[i % len(CAR_COLORS)]] for i in rng.permutation(S.N)]
CAR_MAT[BRAKER] = MID['yellow']
CAR_MAT[CALM] = MID['cyan']


def arc_pos(s, r=R, y=0.0):
    th = s / R
    return np.array([r * math.cos(th), y, r * math.sin(th)])


def arc_fwd(s):
    th = s / R
    return (-math.sin(th), math.cos(th))


def car_boxes(f):
    out, cast = [], []
    for i in range(S.N):
        s = XS[f, i]
        th = s / R
        cx, cz = R * math.cos(th), R * math.sin(th)
        fx, fz = -math.sin(th), math.cos(th)
        sx, sz = -fz, fx
        oid = 1000 + i
        mat = CAR_MAT[i]

        def p(a, y, b):
            return (cx + a * fx + b * sx, y, cz + a * fz + b * sz)

        body = box(p(0, 0.74, 0), (2.15, 0.36, 0.88), (fx, fz), mat, oid)
        cabin = box(p(-0.3, 1.38, 0), (1.15, 0.30, 0.78), (fx, fz), MID['glass'], oid)
        roof = box(p(-0.35, 1.72, 0), (1.05, 0.05, 0.80), (fx, fz), mat, oid, bias=0.05)
        out += [body, cabin, roof]
        cast += [caster_of(body), caster_of(cabin)]
        for a in (1.35, -1.35):
            for b in (0.84, -0.84):
                out.append(box(p(a, 0.38, b), (0.38, 0.38, 0.14), (fx, fz), MID['tire'], oid))
        for b in (0.56, -0.56):
            out.append(box(p(2.16, 0.82, b), (0.04, 0.11, 0.2), (fx, fz), MID['head'], oid, emis=1))
            if BRAKE[f, i]:
                out.append(box(p(-2.17, 0.86, b), (0.05, 0.13, 0.24), (fx, fz), MID['brake'], oid, emis=1))
            else:
                out.append(box(p(-2.16, 0.86, b), (0.04, 0.11, 0.2), (fx, fz), MID['tail'], oid))
    return out, cast


def heat_field(f, nb=512):
    order = np.argsort(XS[f])
    xs = XS[f][order]
    sl = np.clip((1 - VS[f][order] / S.V0 - 0.22) / 0.6, 0, 1)
    xs_ext = np.concatenate([xs - S.C, xs, xs + S.C])
    sl_ext = np.concatenate([sl, sl, sl])
    centers = (np.arange(nb) + 0.5) / nb * S.C
    return np.interp(centers, xs_ext, sl_ext)


# ------------------------------------------------------------------ helpers
def ss(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def lerp(a, b, k):
    return np.asarray(a) * (1 - k) + np.asarray(b) * k


def orbit(az, elev, dist, target=(0, 0, 0), lift=0.0):
    t = np.array(target, dtype=float)
    e = math.radians(elev)
    eye = t + dist * np.array([math.cos(e) * math.cos(az), math.sin(e), math.cos(e) * math.sin(az)])
    # aim a little past the target so the subject sits lower in the frame
    hor = t - eye; hor[1] = 0; hor /= (np.linalg.norm(hor) + 1e-9)
    return eye, t + hor * lift


def smooth_track(car, f, lag_frames=20):
    """Car arc position, low-pass filtered (unwrapped), so cameras glide."""
    lo = max(0, f - lag_frames)
    seg = np.unwrap(XS[lo:f + 1, car] / S.C * 2 * np.pi) * S.C / (2 * np.pi)
    wts = np.linspace(0.3, 1.0, len(seg))
    return float((seg * wts).sum() / wts.sum()) + (XS[f, car] - seg[-1])


def chase_cam(car, f, back, height, ahead, r_off=1.5, fov=60):
    s = smooth_track(car, f)
    eye = arc_pos(s - back, R + r_off, height)
    tgt = arc_pos(s + ahead, R - 1.0, 0.0)
    return eye, tgt, fov


AZ_FOLLOW_END = None


def camera_at(t, f):
    if t < 5.5:                                    # S1 title: wide orbit
        eye, tgt = orbit(2.2 + 0.035 * t, 52, 138, lift=14)
        return eye, tgt, 60
    if t < 12.0:                                   # S2 low tracking shot
        s0 = XS[int(5.5 * FPS), 4] + 4
        s = s0 + (t - 5.5) * S.V0 * 1.5 * 0.86
        eye = arc_pos(s, R + 10.0, 6.5)
        tgt = arc_pos(s + 11, R - 2.0, 0.4)
        return eye, tgt, 58
    if t < 30.0:                                   # S3 chase -> S4 crane up
        e1, t1, fov1 = chase_cam(FOLLOW, f, 8.5, 6.0, 18)
        k = ss((t - 20.3) / 4.5)
        if k <= 0:
            return e1, t1, fov1
        fe = int(20.3 * FPS)
        e0, _, _ = chase_cam(FOLLOW, fe, 8.5, 6.0, 18)
        az0 = math.atan2(e0[2], e0[0])
        e2, t2 = orbit(az0 + 0.06 * (t - 20.3), 60, 136, lift=6)
        return lerp(e1, e2, k), lerp(t1, t2, k), 60
    if t < 39.0:                                   # S5 near top-down
        fe = int(20.3 * FPS)
        e0, _, _ = chase_cam(FOLLOW, fe, 8.5, 6.0, 18)
        az0 = math.atan2(e0[2], e0[0]) + 0.06 * (30 - 20.3)
        eye, tgt = orbit(az0 + 0.03 * (t - 30), 62, 128, lift=5)
        return eye, tgt, 60
    if t < 47.0:                                   # S6 the number
        eye, tgt = orbit(NUM_AZ - 0.30 + 0.05 * (t - 39), 15 + 0.5 * (t - 39), 50, target=(0, 9.0, 0))
        return eye, tgt, 60
    if t < 56.0:                                   # S7 calm driver, then rise
        e1, t1, fov1 = chase_cam(CALM, f, 13.0, 11.0, 18, r_off=2)
        k = ss((t - 51.0) / 4.0)
        if k <= 0:
            return e1, t1, fov1
        az = math.atan2(e1[2], e1[0])
        e2, t2 = orbit(az, 58, 132, lift=6)
        return lerp(e1, e2, k), lerp(t1, t2, k), 60
    eye, tgt = orbit(4.0 + 0.04 * (t - 56), 50, 138, lift=-8)   # S8 end
    return eye, tgt, 60


NUM_AZ = 0.9


# ------------------------------------------------------------------ the voxel "22"
def number_boxes(t):
    if not (39.0 <= t < 47.0):
        return [], []
    from font import GLYPHS
    g = GLYPHS['2']
    cols = []
    for d in range(2):
        for c in range(5):
            cols.append((d * 6 + c, g[:, c]))
    vs = 2.4
    fx, fz = math.cos(NUM_AZ), math.sin(NUM_AZ)       # faces the camera azimuth
    sx, sz = -fz, fx
    out, cast = [], []
    for col, colbits in cols:
        for row in range(7):
            if not colbits[row]:
                continue
            u = (5 - col) * vs
            delay = 0.05 * col + 0.03 * (6 - row)
            p = min(1.0, max(0.0, (t - 39.35 - delay) / 0.55))
            # ease-out-back rise from below ground
            c1 = 1.9
            e = 1 + (c1 + 1) * (p - 1) ** 3 + c1 * (p - 1) ** 2
            y = (6 - row) * vs + vs * 0.5 + 0.3 - (1 - e) * 18
            b = box((u * sx, y, u * sz), (vs * 0.5, vs * 0.5, vs * 0.5), (fx, fz), MID['gold'], 2000)
            out.append(b)
            if y > 0:
                cast.append(caster_of(b))
    return out, cast


# ------------------------------------------------------------------ 2-D overlays
INK = np.array([24, 18, 40], dtype=np.uint8)


def dilate(m):
    d = m.copy()
    d[1:] |= m[:-1]; d[:-1] |= m[1:]
    d[:, 1:] |= d[:, :-1].copy(); d[:, :-1] |= d[:, 1:].copy()
    return d


def blit(img, mask, x, y, color, outline=True, shadow=True):
    h, w = mask.shape
    pad = 2
    big = np.zeros((h + 2 * pad, w + 2 * pad), dtype=bool)
    big[pad:pad + h, pad:pad + w] = mask
    layers = []
    if shadow:
        sh = np.zeros_like(big); sh[2:, 1:] = dilate(big)[:-2, :-1]
        layers.append((sh, INK))
    if outline:
        layers.append((dilate(big), INK))
    layers.append((big, np.array(color, dtype=np.uint8)))
    x0, y0 = x - pad, y - pad
    for m, col in layers:
        ys, xs = np.nonzero(m)
        ys = ys + y0; xs = xs + x0
        ok = (ys >= 0) & (ys < H) & (xs >= 0) & (xs < W)
        img[ys[ok], xs[ok]] = col


def panel(img, x0, y0, x1, y1, strength=0.55):
    x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(W, x1), min(H, y1)
    reg = img[y0:y1, x0:x1].astype(np.float32)
    reg = reg * (1 - strength) + np.array([20, 16, 40]) * strength
    img[y0:y1, x0:x1] = reg.astype(np.uint8)
    for (cx, cy) in ((x0, y0), (x1 - 1, y0), (x0, y1 - 1), (x1 - 1, y1 - 1)):
        pass


def caption(img, t, t0, t1, lines, scale=2, y=34, color=(255, 250, 236), cps=42, box_it=True,
            colors=None):
    if not (t0 <= t < t1):
        return
    shown = int((t - t0) * cps)
    lh = 9 * scale
    if box_it:
        wmax = max(text_width(s, scale) for s in lines)
        panel(img, (W - wmax) // 2 - 7, y - 6, (W + wmax) // 2 + 7, y + lh * len(lines) + 3, 0.5)
    for li, s in enumerate(lines):
        vis = s[:max(0, shown)]
        shown -= len(s)
        if not vis:
            break
        m = text_mask(s, scale)
        cut = text_width(vis, scale) + scale
        m = m.copy(); m[:, cut:] = False
        x = (W - m.shape[1]) // 2
        col = colors[li] if colors else color
        blit(img, m, x, y + li * lh, col)


ARROW = np.array([[c == '#' for c in r] for r in [
    "#########", ".#######.", "..#####..", "...###...", "....#...."]], dtype=bool)


def marker(img, cam, world, t, label, color):
    p = cam.project(world)
    if p is None:
        return
    x, y = int(round(p[0])), int(round(p[1]))
    bob = int(round(2 * math.sin(t * 7)))
    a2 = np.repeat(np.repeat(ARROW, 2, 0), 2, 1)
    blit(img, a2, x - 9, y - 12 + bob, color)
    m = text_mask(label, 2)
    blit(img, m, x - m.shape[1] // 2, y - 30 + bob, color)


def draw_line(img, pts, color, th=2):
    col = np.array(color, dtype=np.uint8)
    for layer, c, r in ((0, INK, th + 1), (1, col, th)):
        for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
            for k in range(n + 1):
                x = int(round(x0 + (x1 - x0) * k / n)); y = int(round(y0 + (y1 - y0) * k / n))
                img[max(0, y - r // 2 - (r % 2) + 1):min(H, y + r // 2 + 1),
                    max(0, x - r // 2 - (r % 2) + 1):min(W, x + r // 2 + 1)] = c


def arc_arrow(img, cam, s_from, s_to, radius, color, label):
    n = 18
    pts = []
    for k in range(n + 1):
        s = s_from + (s_to - s_from) * k / n
        p = cam.project(arc_pos(s, radius, 0.3))
        if p is None:
            return
        pts.append((p[0], p[1]))
    # arrow head
    tip = np.array(pts[-1]); prev = np.array(pts[-4])
    d = tip - prev; d /= (np.linalg.norm(d) + 1e-9)
    nrm = np.array([-d[1], d[0]])
    a1 = tip - d * 9 + nrm * 6; a2 = tip - d * 9 - nrm * 6
    draw_line(img, pts, color, 3)
    draw_line(img, [tuple(a1), tuple(tip), tuple(a2)], color, 3)
    mid = pts[n // 2]
    m = text_mask(label, 2)
    blit(img, m, int(mid[0]) - m.shape[1] // 2, int(mid[1]) - 22, color)


def dither_dark(img, amount):
    if amount <= 0:
        return img
    th = np.tile(E.BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    m = th < amount
    img[m] = (16, 12, 30)
    return img


# ------------------------------------------------------------------ captions script
CAPS = [
    # t0, t1, lines, scale, y
    (0.4, 5.4, ["WHY DO", "TRAFFIC JAMS", "APPEAR FROM", "NOWHERE?"], 3, 30),
    (5.8, 9.4, ["NO CRASH.", "NO ROADWORK.", "NO LANE CLOSURE."], 2, 34),
    (9.4, 11.9, ["JUST TRAFFIC,", "GOING IN A LOOP."], 2, 34),
    (12.3, 15.4, ["ONE DRIVER TAPS", "THE BRAKES."], 2, 34),
    (15.4, 18.0, ["THE NEXT ONE REACTS", "A MOMENT LATE..."], 2, 34),
    (18.0, 20.6, ["...AND BRAKES", "HARDER."], 2, 34),
    (20.9, 24.2, ["EACH DRIVER BRAKES", "A LITTLE MORE."], 2, 34),
    (24.2, 27.4, ["THE RIPPLE GROWS", "UNTIL CARS STOP."], 2, 34),
    (27.4, 29.9, ["A JAM, OUT OF", "NOWHERE."], 2, 34),
    (30.3, 33.4, ["THE JAM CREEPS", "BACKWARD..."], 2, 34),
    (33.4, 36.2, ["...WHILE EVERY CAR", "DRIVES FORWARD."], 2, 34),
    (36.2, 38.9, ["IT OUTLIVES THE TAP", "THAT STARTED IT."], 2, 34),
    (39.6, 46.9, ["IN A REAL EXPERIMENT:"], 2, 34),
    (40.8, 43.7, ["CARS ON A RING ROAD,", "ALL TOLD TO HOLD", "ONE STEADY SPEED."], 2, 338),
    (47.3, 51.0, ["THE FIX? LEAVE A GAP", "AND EASE OFF EARLY."], 2, 34),
    (51.0, 55.9, ["ONE CALM DRIVER", "CAN SOAK UP", "THE WAVE."], 2, 34),
    (56.3, 60.1, ["JAMS FROM", "NOWHERE ARE", "TINY BRAKES,", "AMPLIFIED."], 3, 30),
]
CUTS = [5.5, 12.0, 30.0, 39.0, 47.0, 56.0]


def heat_alpha_at(t):
    a = ss((t - 21.5) / 1.5)
    if 39.0 <= t < 47.0:
        a = 0.8
    if t >= 56.0:
        a = 1 - ss((t - 56.5) / 1.5)
    return a


# ------------------------------------------------------------------ frame
STATIC_B, STATIC_C = build_static()


def frame(f):
    t = f / FPS
    eye, tgt, fov = camera_at(t, f)
    cam = E.Camera(eye, tgt, fov)
    cb, cc = car_boxes(f)
    nb, nc = number_boxes(t)
    boxes = np.concatenate([STATIC_B, np.array(cb + nb, dtype=np.float64)])
    casters = np.concatenate([STATIC_C, np.array(cc + nc, dtype=np.float64)])
    ha = heat_alpha_at(t)
    heat = heat_field(f) if ha > 0 else np.zeros(512)
    img, _, _ = E.render(cam, boxes, casters, RAMPS, heat, ha, R)
    img = img.copy()

    # ---- markers & diagrams
    if 13.0 <= t < 16.0:
        marker(img, cam, arc_pos(XS[f, BRAKER], R, 3.4), t, "TAP!", (255, 222, 70))
    if 27.6 <= t < 39.0:
        # the jam: centred on the slowest stretch of road
        ht = heat_field(f)
        if ht.max() > 0.5:
            k = int(np.argmax(np.convolve(np.r_[ht[-20:], ht, ht[:20]], np.ones(21), 'same')[20:-20]))
            sj = (k + 0.5) / len(ht) * S.C
            if 30.0 <= t < 39.0:
                arc_arrow(img, cam, sj + 15, sj - 15, R - 7.5, (255, 92, 84), "JAM")
                if t >= 33.4:
                    arc_arrow(img, cam, sj - 15, sj + 15, R + 8.0, (120, 240, 120), "CARS")
            else:
                marker(img, cam, arc_pos(sj, R, 4.0), t, "JAM", (255, 92, 84))
    if 47.4 <= t < 56.0:
        marker(img, cam, arc_pos(XS[f, CALM], R, 2.9), t, "CALM", (90, 236, 246))
    if 22.5 <= t < 39.0:
        m = text_mask("RED ROAD = SLOW CARS", 1)
        blit(img, m, (W - m.shape[1]) // 2, H - 40, (255, 150, 140))

    # ---- captions
    for (t0, t1, lines, sc, y) in CAPS:
        caption(img, t, t0, t1, lines, sc, y)
    if 40.0 <= t < 47.0:
        a = "SOURCE: SUGIYAMA ET AL.,"
        b = "NEW JOURNAL OF PHYSICS (2008)"
        if t > 41.0:
            panel(img, 18, H - 50, W - 18, H - 20, 0.5)
            for i, s in enumerate((a, b)):
                m = text_mask(s, 1)
                blit(img, m, (W - m.shape[1]) // 2, H - 45 + i * 11, (220, 220, 230), shadow=False)
        caption(img, t, 43.7, 47.0, ["A JAM FORMED", "ANYWAY."], 2, 338, color=(255, 214, 90))

    # ---- transitions
    amt = 0.0
    for c in CUTS:
        d = abs(t - c)
        if d < 0.17:
            amt = max(amt, 1 - d / 0.17)
    amt = max(amt, 1 - t / 0.5, (t - 59.2) / 0.8)
    img = dither_dark(img, min(1.0, amt))
    return img


def upscale(img):
    return np.repeat(np.repeat(img, SCALE, 0), SCALE, 1)


def main():
    if len(sys.argv) > 1 and sys.argv[1] == 'preview':
        from PIL import Image
        os.makedirs('preview', exist_ok=True)
        for a in sys.argv[2:]:
            t = float(a)
            f = min(NF - 1, int(round(t * FPS)))
            Image.fromarray(upscale(frame(f))).save(f'preview/t{t:05.1f}.png')
            print('saved', t)
        return
    out = sys.argv[1] if len(sys.argv) > 1 else 'film.mp4'
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
           '-s', f'{W * SCALE}x{H * SCALE}', '-r', str(FPS), '-i', '-',
           '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
           '-tune', 'animation', '-movflags', '+faststart', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    import time
    t0 = time.time()
    for f in range(NF):
        p.stdin.write(upscale(frame(f)).tobytes())
        if f % 300 == 0:
            print(f'frame {f}/{NF}  {time.time() - t0:.0f}s', flush=True)
    p.stdin.close()
    p.wait()
    print('done', out, f'{time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
