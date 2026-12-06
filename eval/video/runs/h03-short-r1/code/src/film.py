"""WHY DOES A BOOMERANG COME BACK? -- a 60 s vertical pixel-art explainer.

Run:  python src/film.py            -> renders ./film.mp4
      python src/film.py still T    -> writes a preview PNG of time T (seconds)
"""
import math
import os
import sys
import subprocess
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import *  # noqa

I3 = np.eye(3)
FPS = 60
SCALE = 6
TAU = 2 * math.pi

# ============================================================================
# assets
# ============================================================================
BOOM_INFO = {}


def make_boomerang():
    Ns, Nt = 84, 10
    s = np.linspace(0, 1, Ns + 1)
    P0, P1, P2 = np.array([-0.95, -0.30]), np.array([0.0, 0.66]), np.array([0.95, -0.30])
    C = ((1 - s) ** 2)[:, None] * P0 + (2 * (1 - s) * s)[:, None] * P1 + (s ** 2)[:, None] * P2
    D = (2 * (1 - s))[:, None] * (P1 - P0) + (2 * s)[:, None] * (P2 - P1)
    T = D / np.linalg.norm(D, axis=1, keepdims=True)
    Nr = np.stack([-T[:, 1], T[:, 0]], 1)
    e = np.minimum(s, 1 - s) / 0.065
    wf = np.where(e < 1, np.sqrt(np.clip(e * (2 - e), 0, 1)), 1.0)
    width = 0.20 * (1 + 0.35 * np.exp(-((s - 0.5) / 0.09) ** 2)) * wf
    thick = 0.05 * (0.4 + 0.6 * wf)
    cen = (C * width[:, None]).sum(0) / width.sum()
    C = C - cen
    t = np.linspace(0, 1, Nt + 1)
    k = np.where(s < 0.5, 0.72, 1.39)
    blend = smooth_arr((s - 0.42) / 0.16)
    top, bot = [], []
    for i in range(Ns + 1):
        tt = t ** 0.72 * (1 - blend[i]) + t ** 1.39 * blend[i]
        hump = np.sin(np.pi * tt) ** 0.65
        uv = C[i][None, :] + Nr[i][None, :] * ((t - 0.5) * width[i])[:, None]
        for j in range(Nt + 1):
            top.append([uv[j, 0], thick[i] * hump[j], uv[j, 1]])
            bot.append([uv[j, 0], -0.22 * thick[i] * hump[j], uv[j, 1]])
    top, bot = np.array(top), np.array(bot)
    F, Mt, Fb = [], [], []
    for i in range(Ns):
        sc = (i + 0.5) / Ns
        if sc < 0.13:
            m = PAINT_Y
        elif sc > 0.87:
            m = PAINT_T
        elif 0.455 < sc < 0.545:
            m = PAINT_R
        elif 0.16 < sc < 0.19 or 0.81 < sc < 0.84:
            m = PAINT_R
        else:
            m = WOOD
        for j in range(Nt):
            a, b = i * (Nt + 1) + j, (i + 1) * (Nt + 1) + j
            F += [(a, b, b + 1), (a, b + 1, a + 1)]
            Mt += [m, m]
            Fb += [(a, b + 1, b), (a, a + 1, b + 1)]
    F, Fb = np.array(F), np.array(Fb)
    Nt_ = vertex_normals(top, F)
    if Nt_[:, 1].mean() < 0:
        Nt_ = -Nt_
    Nb_ = vertex_normals(bot, Fb)
    if Nb_[:, 1].mean() > 0:
        Nb_ = -Nb_
    mtop = Mesh(top, Nt_, F, Mt)
    mbot = Mesh(bot, Nb_, Fb, np.full(len(Fb), WOOD_L))
    BOOM_INFO.update(C=C, Nr=Nr, width=width, thick=thick, s=s)
    return merge([mtop, mbot])


def smooth_arr(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def boom_slice(sv, n=9):
    i = int(round(sv * (len(BOOM_INFO['s']) - 1)))
    C, Nr, w, th = BOOM_INFO['C'][i], BOOM_INFO['Nr'][i], BOOM_INFO['width'][i], BOOM_INFO['thick'][i]
    pts = []
    for tt in np.linspace(-0.62, 0.62, n):
        uv = C + Nr * tt * w
        pts.append([uv[0], th * 1.25, uv[1]])
    return np.array(pts)


def make_airfoil(chord=2.4, tmax=0.17, span=2.2, n=30):
    xc = (1 - np.cos(np.linspace(0, np.pi, n))) / 2
    yt = 5 * tmax * (0.2969 * np.sqrt(xc) - 0.1260 * xc - 0.3516 * xc ** 2 + 0.2843 * xc ** 3 - 0.1036 * xc ** 4)
    x = (xc - 0.5) * chord
    yu = 1.7 * yt * chord
    yl = -0.12 * yt * chord
    z0, z1 = -span / 2, span / 2
    parts = []
    for ys, sg in ((yu, 1), (yl, -1)):
        P = np.stack([x, ys], 1)
        e = np.gradient(P, axis=0)
        nn = np.stack([-e[:, 1], e[:, 0]], 1) * sg
        nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        V = np.concatenate([np.stack([x, ys, np.full(n, z0)], 1), np.stack([x, ys, np.full(n, z1)], 1)])
        N3 = np.concatenate([np.stack([nn[:, 0], nn[:, 1], np.zeros(n)], 1)] * 2)
        F = []
        for i in range(n - 1):
            F += [(i, i + 1, n + i + 1), (i, n + i + 1, n + i)]
        parts.append(Mesh(V, N3, F, np.full(len(F), WOOD)))
    loop = np.concatenate([np.stack([x, yu], 1), np.stack([x[::-1], yl[::-1]], 1)[1:-1]])
    cen = loop.mean(0)
    m = len(loop)
    for zz, sg in ((z0, -1), (z1, 1)):
        V = np.concatenate([np.column_stack([loop, np.full(m, zz)]), [[cen[0], cen[1], zz]]])
        F = [(i, (i + 1) % m, m) for i in range(m)]
        parts.append(Mesh(V, np.tile([0, 0, sg], (m + 1, 1)), F, np.full(m, WOOD_L)))
    return merge(parts), x, yu


def make_thrower():
    parts = [
        box(-0.07, 0.07, 0.08, 0.86, 0.03, 0.17, PANTS), box(-0.07, 0.07, 0.08, 0.86, -0.17, -0.03, PANTS),
        box(-0.08, 0.15, 0.0, 0.09, 0.02, 0.18, SHOE), box(-0.08, 0.15, 0.0, 0.09, -0.18, -0.02, SHOE),
        box(-0.12, 0.12, 0.84, 1.46, -0.21, 0.21, SHIRT),
        box(-0.05, 0.05, 1.44, 1.50, -0.05, 0.05, SKIN),
        box(-0.12, 0.12, 1.49, 1.75, -0.11, 0.11, SKIN),
        box(-0.135, 0.07, 1.68, 1.79, -0.125, 0.125, HAIR),
        box(-0.135, -0.09, 1.50, 1.70, -0.125, 0.125, HAIR),
        box(0.12, 0.13, 1.60, 1.64, 0.035, 0.07, HAIR), box(0.12, 0.13, 1.60, 1.64, -0.07, -0.035, HAIR),
        box(-0.06, 0.06, 0.92, 1.44, -0.30, -0.21, SHIRT), box(-0.05, 0.05, 0.80, 0.92, -0.29, -0.22, SKIN),
    ]
    arm = merge([box(-0.06, 0.06, -0.50, 0.04, -0.045, 0.045, SHIRT),
                 box(-0.05, 0.05, -0.66, -0.50, -0.04, 0.04, SKIN)])
    return merge(parts), arm


PIVOT = np.array([0.0, 1.40, 0.255])


def thrower_items(phi, base=(0, 0, 0), yaw=0.0, oid=10, sc=1.0):
    Ry = ry(yaw)
    base = np.asarray(base, float)
    Ra = Ry @ rz(phi) @ rx(-0.12)
    items = [(BODY, Ry, base, sc, oid, True), (ARM, Ra, base + Ry @ PIVOT * sc, sc, oid + 1, True)]
    hand = base + (Ry @ PIVOT + Ra @ np.array([0, -0.62, 0])) * sc
    return items, hand


def make_tree(rng):
    h = rng.uniform(0.8, 1.6)
    trunk = cylinder(0.2, 0.14, 1.3, 6, TRUNK, smooth_sides=False)
    c1 = cylinder(1.25, 0.0, 2.0, 7, LEAF, smooth_sides=False, y0=0.9)
    c2 = cylinder(0.9, 0.0, 1.6, 7, LEAF, smooth_sides=False, y0=2.0)
    return transform(merge([trunk, c1, c2]), ry(rng.uniform(0, 6.3)), (0, 0, 0), h)


def make_forest():
    rng = np.random.default_rng(7)
    parts = []
    tries = 0
    while len(parts) < 300 and tries < 20000:
        tries += 1
        x, z = rng.uniform(-140, 260), rng.uniform(-170, 110)
        if math.hypot(x, z) < 16:
            continue
        if math.hypot(x, z + 10) < 25:
            continue
        if x > -10 and abs(z) < 12:
            continue
        parts.append(transform(make_tree(rng), I3, (x, 0, z)))
    for _ in range(40):
        x, z = rng.uniform(-60, 120), rng.uniform(-90, 60)
        if math.hypot(x, z + 10) < 24 or (x > -10 and abs(z) < 10) or math.hypot(x, z) < 12:
            continue
        r = rng.uniform(0.3, 0.8)
        parts.append(transform(box(-r, r, 0, r * 0.9, -r * 0.8, r * 0.8, ROCK), ry(rng.uniform(0, 6)), (x, 0, z)))
    return merge(parts)


def make_mountains():
    rng = np.random.default_rng(3)
    parts = []
    n = 30
    for k in range(n):
        a = TAU * k / n + rng.uniform(-0.08, 0.08)
        r = rng.uniform(430, 520)
        h = rng.uniform(55, 130)
        rad = rng.uniform(70, 120)
        cone = cylinder(rad, 0.0, h, 5, MOUNT, smooth_sides=False, caps=False)
        cap = cylinder(rad * 0.24, 0.0, h * 0.24, 5, WHITE, smooth_sides=False, caps=False, y0=h * 0.765)
        parts.append(transform(merge([cone, cap]), ry(rng.uniform(0, 6)), (r * math.cos(a), -8, r * math.sin(a))))
    return merge(parts)


def make_ruler():
    parts = []
    for i in range(0, 230):
        x = i * 2.0 + 0.4
        parts.append(box(x, x + 1.2, 0.0, 0.03, -0.12, 0.12, POST))
    for i in range(0, 46):
        x = i * 10.0
        h = 1.2 if i % 5 == 0 else 0.6
        m = A_RED if i % 5 == 0 else POST
        parts.append(box(x - 0.1, x + 0.1, 0, h, 0.6, 0.8, m))
        parts.append(box(x - 0.1, x + 0.1, 0, h, -0.8, -0.6, m))
    return merge(parts)


BOOM = make_boomerang()
AIRFOIL, AF_X, AF_YU = make_airfoil()
BODY, ARM = make_thrower()
FOREST = make_forest()
MOUNTS = make_mountains()
RULER = make_ruler()

STUDIO = np.zeros((H, W, 3))
_yy = np.arange(H)[:, None] / H
_lv = np.floor(np.clip(_yy * 7 + BAYER - 0.5, 0, 6) + 0.5) / 6
STUDIO[:] = (np.array([58, 66, 128.0]) * (1 - _lv[..., None]) + np.array([20, 18, 44.0]) * _lv[..., None])


def env_items(cam):
    return [(FOREST, I3, (0, 0, 0), 1.0, 50, True),
            (MOUNTS, I3, (cam.eye[0], 0, cam.eye[2]), 1.0, 51, False)]


def boom_item(R, p, s, oid=1):
    return (BOOM, R, p, s, oid, True)


def lerp(a, b, t):
    return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t


YEL = (255, 222, 90)
RED = (255, 110, 96)
CYAN = (120, 230, 255)
GRN = (130, 240, 150)
WHT = (250, 248, 240)


# ============================================================================
# flight model (scripted circle; plane yaws with heading, lays over with time)
# ============================================================================
FT = 6.0
FR = 10.0


def flight(tau, p_rel, spin_t=None, spin_rate=3.0, R=FR, hs=1.0):
    u = clamp01(tau / FT)
    th = TAU * u
    pos = np.asarray(p_rel, float) + np.array([R * math.sin(th), hs * 3.2 * math.sin(math.pi * u) * (1 - 0.25 * u),
                                               -R * (1 - math.cos(th))])
    delta = math.radians(16 + 62 * u ** 1.6)
    st = tau if spin_t is None else spin_t
    Rm = ry(th) @ rx(-math.pi / 2 + delta) @ ry(TAU * spin_rate * st)
    return pos, Rm


# ============================================================================
# scenes  (each: f(t) -> HxWx3 float image)
# ============================================================================
def s_title(t):
    bp = np.array([0, 3.0 + 0.08 * math.sin(t * 2.1), 0])
    cam = Cam((-3.7 + 0.25 * t / 5, 2.15, 1.0 - 0.5 * t / 5), (0, 2.62, 0), 50)
    R = ry(0.25 * math.sin(t * 0.7)) @ rz(0.95 + 0.08 * math.sin(t * 1.3)) @ ry(TAU * 0.55 * t)
    items = [boom_item(R, bp, 0.72)] + env_items(cam)
    fr = render(cam, items, t=t)
    img = fr.img
    # swirl dots suggesting spin
    for k in range(18):
        a = -TAU * 0.55 * t * 1.0 + k * TAU / 18
        if k % 3 == 0:
            continue
        p = bp + R @ np.array([0.95 * math.cos(a), 0.0, 0.95 * math.sin(a)]) * 0.72 / 0.72 * 0.75
        dot3d(fr, p, (255, 250, 230))
    n = int(max(0, t - 0.25) * 22)
    text3d(img, "WHY DOES A", W / 2, 24, 2, (255, 246, 214), (255, 214, 120), (176, 92, 52), 3, n_chars=n)
    text3d(img, "BOOMERANG", W / 2, 46, 3, (255, 236, 120), (255, 176, 60), (170, 70, 40), 4, n_chars=n - 10)
    text3d(img, "COME BACK?", W / 2, 78, 2, (255, 246, 214), (255, 214, 120), (176, 92, 52), 3, n_chars=n - 19)
    if t > 2.6:
        text(img, "PIXEL PHYSICS IN 60 SECONDS", W / 2, 292, (232, 232, 250), n_chars=int((t - 2.6) * 30),
             outline=(30, 24, 60), shadow=None)
    return img


def s_wing(t):
    TB = 3.4
    if t < TB + 0.3:
        a = s_wing_a(t)
        if t < TB:
            return a
        return dissolve(a, s_wing_b(t), (t - TB) / 0.3)
    return s_wing_b(t)


def s_wing_a(t):
    ang = 0.35 + 0.12 * t
    bp = np.array([0, 1.1, 0])
    cam = Cam((-3.0 * math.cos(ang), 3.0, 3.0 * math.sin(ang)), (0.0, 0.85, 0.0), 50)
    R = ry(0.6 + 0.05 * t)
    items = [boom_item(R, bp, 1.0)] + env_items(cam)
    fr = render(cam, items, t=t + 5)
    pts = boom_slice(0.25)
    pulse = (int(t * 6) % 2) == 0
    col = YEL if pulse else (255, 255, 255)
    W2 = [bp + R @ p for p in pts]
    for i in range(len(W2) - 1):
        a = fr.cam.p2(W2[i]); b = fr.cam.p2(W2[i + 1])
        line(fr.img, a[0], a[1], b[0], b[1], col)
    label3d(fr, W2[-1], "SLICE", YEL, dy=-12, dx=8)
    caption(fr.img, ["LOOK CLOSELY AT ONE ARM:", "IT IS SHAPED LIKE A WING"], t, 0.15, 3.7)
    return fr.img


def stream_y(x, y0):
    yu = np.interp(x, AF_X, AF_YU, left=0, right=0)
    if y0 > 0:
        xs = np.linspace(-4, 4, 161)
        g = np.interp(xs, AF_X, AF_YU, left=0, right=0)
        ker = np.exp(-((np.arange(-15, 16) * 0.05) / 0.28) ** 2)
        ker /= ker.sum()
        gs = np.convolve(g, ker, mode='same')
        gx = np.interp(x, xs, gs)
        dec = math.exp(-y0 / 0.9)
        return y0 + np.maximum(gx * dec, yu * dec + 0.0) + np.where(np.abs(x) < 1.25, 0.0, 0.0)
    return y0 - 0.04 * np.exp(-(x / 1.2) ** 2)


LANES = [(0.08, 1), (0.36, 1), (0.72, 1), (1.12, 1), (-0.14, 0), (-0.45, 0), (-0.85, 0)]


def s_wing_b(t):
    lt = t - 3.4
    cam = Cam((-1.5 + 0.12 * lt, 1.25, 6.4), (0.1, 0.25, 0), 50)
    items = [(AIRFOIL, I3, (0, 0, 0), 1.0, 1, False)]
    lift = ease_out(seg(t, 5.9, 6.7))
    if lift > 0:
        items.append((arrow((0, 0.5, 0.0), (0, 0.5 + 1.25 * lift, 0.0), 0.06, A_RED), I3, (0, 0, 0), 1, 2, False))
    fr = render(cam, items, ground=False, sky=False, bg=STUDIO, fog=False)
    img = fr.img
    for (y0, up) in LANES:
        spd = 2.3 if up else 1.45
        for zi, z in enumerate((-0.9, 0.0, 0.9)):
            for k in range(3):
                ph = (k * 2.0 + zi * 0.7 + y0 * 3.1) % 6.0
                xh = ((ph + spd * lt) % 6.0) - 3.0
                xs = np.linspace(xh - 0.55, xh, 6)
                ys = stream_y(xs, y0)
                pts = np.stack([xs, ys, np.full(6, z)], 1)
                sx, sy, iz = cam.project(pts)
                col = np.array(CYAN if up else (160, 190, 255), float)
                for i in range(5):
                    if iz[i] <= 0:
                        continue
                    c = col * (0.45 + 0.55 * (i + 1) / 5)
                    x0, y0p, x1, y1p = sx[i], sy[i], sx[i + 1], sy[i + 1]
                    nstep = int(max(abs(x1 - x0), abs(y1p - y0p))) + 1
                    for s_ in range(nstep + 1):
                        u = s_ / nstep
                        px, py = int(x0 + (x1 - x0) * u), int(y0p + (y1p - y0p) * u)
                        dz = 1 / (iz[i] * (1 - u) + iz[i + 1] * u)
                        if 0 <= px < W and 0 <= py < H and dz < fr.z[py, px] + 0.02:
                            img[py, px] = c
    label3d(fr, (-2.6, 0.9, 0.9), "AIR", CYAN, dy=-4)
    a = cam.p2((-2.15, 0.62, 0.9)); b = cam.p2((-1.65, 0.62, 0.9))
    if lift > 0.6:
        label3d(fr, (0, 0.5 + 1.25 * lift, 0), "LIFT", RED, dy=-12)
    caption(img, ["CURVED ON TOP, FLAT BELOW,", "JUST LIKE A PLANE'S WING"], t, 3.6, 5.85)
    caption(img, ["AIR RUSHING PAST IT MAKES", "LIFT: A PUSH TOWARD THE", "CURVED SIDE"], t, 5.85, 8.1)
    return img


def s_throw(t):
    # arm
    if t < 1.5:
        phi = math.radians(70 + 155 * ease_io(t / 1.5))
    elif t < 1.9:
        u = (t - 1.5) / 0.4
        phi = math.radians(225 - 130 * u ** 1.6)
    else:
        phi = math.radians(95 - 55 * ease_out((t - 1.9) / 0.7))
    t_r = 1.8
    items, hand = thrower_items(phi)
    # release point (fixed)
    _, p_rel = thrower_items(math.radians(225 - 130 * ((t_r - 1.5) / 0.4) ** 1.6))
    SLOW = 2.12
    if t < t_r:
        bp = hand + np.array([0.05, 0.12, 0])
        Rm = rx(-math.pi / 2 + math.radians(16)) @ ry(0.4)
        tau = 0
    else:
        tau = (t - t_r) if t < SLOW else (SLOW - t_r) + 0.09 * (t - SLOW)
        spin_t = tau if t < SLOW else (SLOW - t_r) + 0.22 * (t - SLOW)
        bp, Rm = flight(tau, p_rel + np.array([0.05, 0.12, 0]), spin_t=spin_t, spin_rate=3.0)
    # camera
    e0, g0 = np.array([-2.7, 2.0, 1.35]), np.array([3.0, 1.45, -0.4])
    u = smooth(seg(t, 1.85, 2.5))
    tgt = lerp(g0, bp, u)
    v = smooth(seg(t, 1.9, SLOW + 0.9))
    th = TAU * tau / FT
    hd, rt = ry(th) @ np.array([1.0, 0, 0]), ry(th) @ np.array([0, 0, 1.0])
    e1 = bp - hd * 1.9 + np.array([0, 0.75, 0]) + rt * 1.9
    tgt = lerp(tgt, bp - rt * 0.45 + hd * 0.2, v)
    eye = lerp(e0 + (tgt - g0) * 0.25 * u, e1, v)
    cam = Cam(eye, tgt, 50)
    items = items + [boom_item(Rm, bp, 0.45)] + env_items(cam)
    lift = ease_out(seg(t, 4.2, 5.0))
    nvec = Rm @ np.array([0, 1.0, 0])
    if lift > 0:
        items.append((arrow(bp + nvec * 0.05, bp + nvec * (0.05 + 0.95 * lift), 0.03, A_RED), I3, (0, 0, 0), 1, 3, True))
    lt_ = nrm(lerp(nrm(LIGHT * 0.5 + nrm(eye - bp) * 0.5), nrm(nrm(eye - bp) + np.array([0, 0.35, 0])), smooth(seg(t, 2.0, 3.0))))
    fr = render(cam, items, t=t + 13, light=lt_)
    if lift > 0.5:
        label3d(fr, bp + nvec * (0.05 + 0.95 * lift), "LIFT", RED, dy=-12)
    caption(fr.img, ["THROW IT NEARLY UPRIGHT,", "WITH A FAST SPIN"], t, 0.2, 3.5)
    caption(fr.img, ["SO NOW ITS LIFT POINTS", "SIDEWAYS: TO THE LEFT,", "NOT UP!"], t, 3.6, 9.1)
    if t > 6.4:
        caption(fr.img, ["(FOR A RIGHT-HANDED THROW)"], t, 6.4, 9.1, y=286)
    return fr.img


def disk_ring(fr, C, Rm, r, col, n=28, skip=3, phase=0.0):
    for k in range(n):
        if k % skip == 0:
            continue
        a = phase + k * TAU / n
        dot3d(fr, C + Rm @ np.array([r * math.cos(a), 0, r * math.sin(a)]), col)


def arc_arrow(C, Rplane, r, a0, a1, rad, mat, n=16, head=0.16):
    """arc in local x/y plane of Rplane from angle a0 to a1"""
    pts = [C + Rplane @ np.array([r * math.cos(a), r * math.sin(a), 0]) for a in np.linspace(a0, a1, n)]
    return tube(pts, rad, 8, mat, head=head)


def s_uneven(t):
    v = 5.0
    C = np.array([v * t, 22.0, 0.0])
    eye = C + np.array([3.3, 1.3, -5.6])
    cam = Cam(eye, C + np.array([0.45, -0.1, 0]), 48)
    spin = TAU * 0.75 * t
    Rm = rx(-math.pi / 2) @ ry(spin)
    items = [boom_item(Rm, C, 1.0)] + env_items(cam)
    r = 0.62
    Pt, Pb = C + np.array([0, r, 0]), C + np.array([0, -r, 0])
    p1 = seg(t, 0.25, 0.8)
    if 0 < p1 and t < 7.0:
        g = ease_out(p1)
        items.append((arc_arrow(C + np.array([0, 0, -0.12]), I3, 1.08, math.radians(150), math.radians(150 - 110 * g),
                                0.03, A_BLUE), I3, (0, 0, 0), 1, 4, False))
        items.append((arc_arrow(C + np.array([0, 0, -0.12]), I3, 1.08, math.radians(330), math.radians(330 - 110 * g),
                                0.03, A_BLUE), I3, (0, 0, 0), 1, 5, False))
    if 0 < p1 and t < 3.2:
        g = ease_out(p1)
        items.append((arrow(C + np.array([-0.5, -1.45, 0]), C + np.array([-0.5 + 1.9 * g, -1.45, 0]), 0.05, A_GREEN),
                      I3, (0, 0, 0), 1, 6, False))
    p2 = ease_out(seg(t, 3.2, 3.9))
    if p2 > 0:
        items.append((arrow(Pt, Pt + np.array([1.3 * p2, 0, 0]), 0.045, A_YEL), I3, (0, 0, 0), 1, 7, False))
        items.append((arrow(Pb, Pb + np.array([0.36 * p2, 0, 0]), 0.045, A_YEL), I3, (0, 0, 0), 1, 8, False))
    p3 = ease_out(seg(t, 7.1, 7.8))
    if p3 > 0:
        items.append((arrow(Pt, Pt + np.array([0, 0, -1.4 * p3]), 0.05, A_RED), I3, (0, 0, 0), 1, 9, False))
        items.append((arrow(Pb, Pb + np.array([0, 0, -0.4 * p3]), 0.05, A_RED), I3, (0, 0, 0), 1, 10, False))
    fr = render(cam, items, t=t + 22)
    disk_ring(fr, C + np.array([0, 0, 0.0]), rx(-math.pi / 2), 0.98, (230, 230, 255), n=36, skip=2, phase=spin * 0.0)
    img = fr.img
    if 0.5 < p1 and t < 7.0:
        label3d(fr, C + np.array([0, 1.12, -0.12]), "SPIN", (150, 205, 255), dy=-12)
    if 0.5 < p1 and t < 3.2:
        label3d(fr, C + np.array([0.45, -1.45, 0]), "FLIGHT", GRN, dy=6)
    if p2 > 0.6 and p3 < 0.3:
        label3d(fr, Pt + np.array([1.35, 0, 0]), "FAST AIR", YEL, dy=-13, dx=4)
        label3d(fr, Pb + np.array([0.5, 0, 0]), "SLOW AIR", YEL, dy=5, dx=-2)
    if p3 > 0.6:
        label3d(fr, Pt + np.array([0, 0, -1.4]), "MORE LIFT", RED, dy=-13, dx=-22)
        label3d(fr, Pb + np.array([0, 0, -0.4]), "LESS LIFT", RED, dy=7, dx=4)
    caption(img, ["IN FLIGHT IT MOVES FORWARD", "AND SPINS AT THE SAME TIME"], t, 0.15, 3.1)
    caption(img, ["THE TOP ARM SPINS FORWARD,", "THE BOTTOM ARM SPINS BACK,", "SO THE TOP MEETS FASTER AIR"],
            t, 3.15, 7.05)
    caption(img, ["FASTER AIR = MORE LIFT,", "SO THE TOP GETS PUSHED", "HARDER THAN THE BOTTOM"], t, 7.1, 11.1)
    return img


def s_precess(t):
    TB = 3.6
    if t < TB + 0.3:
        a = s_precess_a(t)
        if t < TB:
            return a
        return dissolve(a, s_precess_b(t), (t - TB) / 0.3)
    return s_precess_b(t)


def _prec_cam(C, yaw=0.0):
    return Cam(C + ry(yaw) @ np.array([-5.0, 4.4, -2.4]), C + ry(yaw) @ np.array([0.7, -0.1, -0.4]), 48)


def s_precess_a(t):
    v = 5.0
    C = np.array([v * t, 22.0, 0.0])
    cam = _prec_cam(C)
    tip = math.radians(82) * ease_io(seg(t, 1.2, 2.6))
    Rm = rx(-tip) @ rx(-math.pi / 2) @ ry(0.3)
    items = [boom_item(Rm, C, 1.0)] + env_items(cam)
    push = ease_out(seg(t, 0.4, 1.0)) * (1 - seg(t, 1.6, 2.0))
    top = C + rx(-tip) @ np.array([0, 0.62, 0])
    if push > 0.01:
        items.append((arrow(top, top + np.array([0, 0, -1.2 * push]), 0.05, A_RED), I3, (0, 0, 0), 1, 9, False))
    fr = render(cam, items, t=t + 33)
    if push > 0.6:
        label3d(fr, top + np.array([0, 0, -1.2]), "PUSH", RED, dy=-12)
    if t > 2.6:
        sx, sy, d = cam.p2(C)
        if int(t * 4) % 2 == 0 or t > 3.0:
            text(fr.img, "FLIPS!", sx, sy + 26, RED, outline=(20, 14, 40), shadow=None)
    caption(fr.img, ["IF IT WEREN'T SPINNING,", "THAT PUSH WOULD JUST", "FLIP IT OVER"], t, 0.15, 3.9)
    return fr.img


def s_precess_b(t):
    lt = t - 3.6
    v = 5.0
    yaw_of = lambda tt: math.radians(70) * ease_io(seg(tt, 1.2, 5.2))
    # integrate position along heading
    C = np.array([v * 3.6, 22.0, 0.0])
    steps = 60
    for i in range(steps):
        tt = lt * (i + 0.5) / steps
        a = yaw_of(tt)
        C = C + v * (lt / steps) * np.array([math.cos(a), 0, -math.sin(a)])
    psi = yaw_of(lt)
    cam = _prec_cam(C, psi * 0.6)
    spin = TAU * 1.0 * lt
    Rm = ry(psi) @ rx(-math.pi / 2) @ ry(spin)
    items = [boom_item(Rm, C, 1.0)] + env_items(cam)
    top = C + ry(psi) @ np.array([0, 0.62, 0])
    push = ease_out(seg(lt, 0.3, 0.9))
    if push > 0:
        items.append((arrow(top, top + ry(psi) @ np.array([0, 0, -1.2 * push]), 0.05, A_RED), I3, (0, 0, 0), 1, 9, False))
    tg = ease_out(seg(lt, 1.3, 2.2))
    hd = np.array([math.cos(psi), 0, -math.sin(psi)])
    items.append((arrow(C + hd * 1.05 + np.array([0, -0.15, 0]), C + hd * 2.3 + np.array([0, -0.15, 0]), 0.05, A_GREEN),
                  I3, (0, 0, 0), 1, 12, False))
    if tg > 0:
        a0 = psi - math.radians(25)
        pts = [C + np.array([1.25 * math.cos(a), 1.15, -1.25 * math.sin(a)]) for a in np.linspace(a0, a0 + math.radians(80) * tg, 16)]
        items.append((tube(pts, 0.045, 8, A_YEL, head=0.2), I3, (0, 0, 0), 1, 11, False))
    fr = render(cam, items, t=t + 33)
    disk_ring(fr, C, ry(psi) @ rx(-math.pi / 2), 0.98, (230, 230, 255), n=36, skip=2)
    if push > 0.6:
        label3d(fr, top + ry(psi) @ np.array([0, 0, -1.2]), "PUSH", RED, dy=-12)
    if tg > 0.7:
        a = psi - math.radians(25) + math.radians(80)
        label3d(fr, C + np.array([1.25 * math.cos(a), 1.15, -1.25 * math.sin(a)]), "TURNS LEFT", YEL, dy=-13)
    label3d(fr, C + hd * 2.3 + np.array([0, -0.15, 0]), "HEADING", GRN, dy=6)
    caption(fr.img, ["BUT A SPINNING OBJECT", "DOESN'T TIP. IT TURNS"], t, 3.8, 6.4)
    caption(fr.img, ["GYROSCOPIC PRECESSION:", "THE PUSH STEERS IT LEFT"], t, 6.4, 9.1,
            cols=[YEL, WHT])
    return fr.img


TS, CR = 1.9, 7.0


def s_circle(t):
    if t < 0.3:
        phi = math.radians(225)
    elif t < 0.62:
        phi = math.radians(225 - 130 * ((t - 0.3) / 0.32) ** 1.6)
    elif t < 5.9:
        phi = math.radians(95 - 55 * ease_out((t - 0.62) / 0.7))
    else:
        phi = math.radians(40 + 100 * ease_out((t - 5.9) / 0.6))
    t_r = 0.6
    items, hand = thrower_items(phi, sc=TS)
    _, p_rel = thrower_items(math.radians(225 - 130 * ((t_r - 0.3) / 0.32) ** 1.6), sc=TS)
    p_rel = p_rel + np.array([0.05, 0.12, 0])
    tau = clamp01((t - t_r) / FT) * FT
    if t < t_r:
        bp, Rm = hand + np.array([0.05, 0.12, 0]), rx(-math.pi / 2 + math.radians(16))
    else:
        bp, Rm = flight(tau, p_rel, spin_rate=3.0, R=CR, hs=1.0)
    dz = 1.2 * t / 8.5
    cam = Cam((0.3, 26.0 - 2 * dz, 8.5 - 2 * dz), (0.3, 0.5, -8.0), 56)
    items = items + [boom_item(Rm, bp, 1.25)] + env_items(cam)
    nvec = Rm @ np.array([0, 1.0, 0])
    la = ease_out(seg(t, 1.2, 1.8)) * (1 - seg(t, 6.3, 6.6))
    if la > 0:
        items.append((arrow(bp, bp + nvec * 2.8 * la, 0.13, A_RED), I3, (0, 0, 0), 1, 3, False))
    fr = render(cam, items, t=t + 41)
    # whole path faintly on the ground, bright trail behind
    for k in range(120):
        u = k / 120
        if u * FT > tau:
            p, _ = flight(u * FT, p_rel, R=CR, hs=1.0)
            if k % 3 != 2:
                dot3d(fr, np.array([p[0], 0.02, p[2]]), (40, 90, 60), size=2)
    for k in range(0, 160):
        tt = tau - k * 0.035
        if tt < 0:
            break
        p, _ = flight(tt, p_rel, R=CR, hs=1.0)
        c = np.array([255, 245, 200.0]) * (1 - k / 200)
        dot3d(fr, p, c, size=2 if k < 60 else 1)
    if la > 0.6:
        label3d(fr, bp + nvec * 2.8 * la, "LIFT", RED, dy=-12)
    caption(fr.img, ["IT KEEPS STEERING AS IT", "FLIES, SO ITS PATH BENDS", "INTO A BIG CIRCLE..."], t, 0.2, 5.2)
    caption(fr.img, ["...RIGHT BACK TO YOU!"], t, 5.3, 8.6, cols=[YEL])
    if t < 5.2 and t > 1.9:
        caption(fr.img, ["LIFT ALWAYS POINTS INWARD"], t, 1.9, 5.2, y=290, cols=[RED])
    return fr.img


RECORD = 427.2


def s_record(t):
    phi = math.radians(40)
    items, hand = thrower_items(phi)
    tf = seg(t, 0.0, 3.0)
    x = 6 + 380 * ease_out(tf)
    bp = np.array([x, 2 + 22 * math.sin(math.pi * min(1, tf * 0.9)), -0.4 * x * 0.05])
    Rm = rx(-math.pi / 2 + math.radians(40)) @ ry(TAU * 3 * t)
    cam = Cam((-4.5, 2.4, 3.6), (30.0, 3.0, -2.2), 50)
    items = items + [boom_item(Rm, bp, 0.6), (RULER, I3, (0, 0, 0), 1.0, 20, True)] + env_items(cam)
    fr = render(cam, items, t=t + 50)
    for k in range(1, 80):
        tt = tf - k * 0.008
        if tt < 0:
            break
        xx = 6 + 380 * ease_out(tt)
        p = np.array([xx, 2 + 22 * math.sin(math.pi * min(1, tt * 0.9)), -0.4 * xx * 0.05])
        dot3d(fr, p, (255, 245, 210), zbias=5)
    img = fr.img
    val = RECORD * ease_out(seg(t, 0.2, 2.6))
    s = f"{val:.1f} m"
    panel(img, 6, 16, W - 6, 112)
    text3d(img, s, W / 2, 26, 4, (255, 244, 150), (255, 190, 70), (168, 76, 40), 4)
    if t > 1.0:
        n = int((t - 1.0) * 40)
        text(img, "BOOMERANG WORLD RECORD:", W / 2, 70, YEL, n_chars=n)
        text(img, "LONGEST THROW OF ANY OBJECT", W / 2, 81, WHT, n_chars=n - 23)
        text(img, "WITHOUT A TAIL OR AID", W / 2, 92, WHT, n_chars=n - 50)
    if t > 2.2:
        caption(img, ["GUINNESS WORLD RECORDS:", "DAVID SCHUMMY, 2005"], t, 2.2, 99, y=272, cols=[(200, 210, 255)] * 2)
    return img


def s_end(t):
    bp = np.array([0, 2.3 - 0.25 * t / 3.5, 0])
    cam = Cam((-3.0, 2.9, 1.1), (0, 1.75, 0), 50)
    R = rz(0.25) @ ry(TAU * 1.6 * t)
    items = [boom_item(R, bp, 0.62)] + env_items(cam)
    fr = render(cam, items, t=t + 56.5)
    for k in range(40):
        a = -TAU * 0.5 * t + k * TAU / 40
        if k % 4 == 0:
            continue
        dot3d(fr, bp + np.array([1.0 * math.cos(a), -0.05 + 0.02 * math.sin(3 * a), 1.0 * math.sin(a)]), (255, 248, 220))
    img = fr.img
    caption(img, ["SPIN + SIDEWAYS LIFT", "+ PRECESSION ="], t, 0.1, 99)
    n = int(max(0, t - 0.8) * 22)
    text3d(img, "IT COMES", W / 2, 54, 2, (255, 236, 120), (255, 176, 60), (170, 70, 40), 3, n_chars=n)
    text3d(img, "BACK!", W / 2, 76, 3, (255, 236, 120), (255, 176, 60), (170, 70, 40), 4, n_chars=n - 8)
    return img


SCENES = [
    (5.0, s_title),
    (8.0, s_wing),
    (9.0, s_throw),
    (11.0, s_uneven),
    (9.0, s_precess),
    (8.5, s_circle),
    (6.0, s_record),
    (3.5, s_end),
]
STARTS = np.cumsum([0] + [d for d, _ in SCENES])
TOTAL = STARTS[-1]
TR = 0.3
_last_cache = {}


def frame_at(t):
    k = int(np.searchsorted(STARTS, t, side='right') - 1)
    k = min(k, len(SCENES) - 1)
    lt = t - STARTS[k]
    img = SCENES[k][1](lt)
    if k > 0 and lt < TR:
        if k not in _last_cache:
            d, f = SCENES[k - 1]
            _last_cache[k] = f(d - 1.0 / FPS)
        img = dissolve(_last_cache[k], img, lt / TR)
    return np.clip(img, 0, 255).astype(np.uint8)


def frame_bytes(i):
    return frame_at(i / FPS).tobytes()


def big(img):
    return np.repeat(np.repeat(img, SCALE, 0), SCALE, 1)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'still':
        from PIL import Image
        outdir = sys.argv[2]
        for ts in sys.argv[3:]:
            img = frame_at(float(ts))
            Image.fromarray(np.repeat(np.repeat(img, 2, 0), 2, 1)).save(os.path.join(outdir, f"still_{float(ts):05.2f}.png"))
        sys.exit(0)
    from multiprocessing import Pool
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'film.mp4')
    nf = int(round(TOTAL * FPS))
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
           '-i', '-', '-vf', f'scale={W * SCALE}:{H * SCALE}:flags=neighbor', '-c:v', 'libx264', '-preset', 'slow',
           '-crf', '14', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-movflags', '+faststart', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(max(1, (os.cpu_count() or 4) - 1)) as pool:
        for i, b in enumerate(pool.imap(frame_bytes, range(nf), chunksize=6)):
            p.stdin.write(b)
            if i % 300 == 0:
                print(f"frame {i}/{nf}", flush=True)
    p.stdin.close()
    p.wait()
    print("done", out)
