"""
"Why does a boomerang come back?" -- a 60 s vertical pixel-art explainer.

Everything is drawn in code: a tiny software rasterizer (numba) renders lit,
shaded 3D meshes into a 270x480 buffer, quantizes the lighting into palette
ramps with ordered dithering, adds 1-px outlines, then every pixel is scaled
4x (nearest neighbour) to 1080x1920 and piped to ffmpeg at 60 fps.

Number used on screen: 238 m -- "Farthest Long Distance Boomerang throw (male)",
Manuel Schuetz, Kloten, Switzerland, 1 May 1999. Source: Guinness World Records,
https://www.guinnessworldrecords.com/world-records/626079-farthest-long-distance-boomerang-throw-male

usage:  python make_film.py                 -> ./film.mp4
        python make_film.py still 12.5 ...  -> stills/t_12.50.png
"""
import math
import os
import subprocess
import sys

import numpy as np
from numba import njit

W, H = 270, 480
SCALE = 4
FPS = 60
DUR = 60.0
NFRAMES = int(DUR * FPS)
NEAR = 0.05

# ----------------------------------------------------------------------------
# palette
# ----------------------------------------------------------------------------


def hexc(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


RAMPS_HEX = {
    0: ["#000000"] * 5,
    1: ["#4a1424", "#8f2a2a", "#d0482e", "#f27a3a", "#ffb36b"],   # paint
    2: ["#5e3b3b", "#a0705a", "#e0b98a", "#f6e2b0", "#fff8e0"],   # stripe
    3: ["#3a2216", "#6b4026", "#9c6434", "#c98e4c", "#e8bc78"],   # wood
    4: ["#6b4026", "#a8743e", "#d6a565", "#f0cc8e", "#fff0c4"],   # cut wood
    5: ["#4a2a24", "#8a4f3a", "#c47e5a", "#e8a878", "#ffd2a8"],   # skin
    6: ["#1a2448", "#27407a", "#3a62b0", "#5a92dc", "#9cc8f4"],   # shirt
    7: ["#141420", "#22263a", "#343c58", "#4c5878", "#6c7c9c"],   # pants
    8: ["#5a3a10", "#a8701a", "#e8b020", "#ffe040", "#fff8a0"],   # yellow
    9: ["#0c2c4a", "#1468a0", "#20a8dc", "#60e0f8", "#c8fcff"],   # cyan
    10: ["#3a0c3a", "#80206a", "#c83c9c", "#f070c8", "#ffc0ec"],  # magenta
    11: ["#0c3020", "#1a6a34", "#34a84a", "#78dc5c", "#d0ffa0"],  # green
    12: ["#3a3a4a", "#6a6a80", "#a0a0b4", "#d0d0dc", "#ffffff"],  # white
    13: ["#120a08", "#2a1810", "#42261a", "#5a3424", "#744630"],  # hair
    14: ["#4a5a7a", "#7a8cb0", "#a8bcdc", "#d0e0f4", "#f4fbff"],  # ghost
    15: ["#3a0a14", "#7a1424", "#c02c30", "#f05a48", "#ffa080"],  # flag red
}
NMAT = 16
RAMPS = np.zeros((NMAT, 5, 3), np.float32)
for k, v in RAMPS_HEX.items():
    RAMPS[k] = np.array([hexc(c) for c in v], np.float32)

PAINT, STRIPE, WOOD, CUT, SKIN, SHIRT, PANTS = 1, 2, 3, 4, 5, 6, 7
YELLOW, CYAN, MAGENTA, GREEN, WHITE, HAIR, GHOST, RED = 8, 9, 10, 11, 12, 13, 14, 15

OUTLINE = np.array(hexc("#140c1c"), np.float32)
SKY = np.array([hexc(c) for c in
                ["#24356e", "#2e4d8f", "#3b67ad", "#4f84c8", "#6ea2dc", "#97c2ea", "#c4def2"]],
               np.float32)
GRASS = np.array([hexc(c) for c in
                  ["#16301e", "#22482a", "#2f6334", "#3f7f3c", "#57a04a", "#7cc25a"]], np.float32)
CLOUD_HI = np.array(hexc("#ffffff"), np.float32)
CLOUD_LO = np.array(hexc("#d4e2f2"), np.float32)
CLOUD_SH = np.array(hexc("#a9bfdc"), np.float32)

TXT = (255, 244, 216)
TXT_Y = (255, 216, 74)
TXT_C = (120, 232, 255)
TXT_DIM = (190, 200, 220)

B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]],
               np.float32) + 0.5) / 16.0
BAYER = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W]
CHECK = ((np.arange(H)[:, None] + np.arange(W)[None, :]) & 1).astype(bool)

# ----------------------------------------------------------------------------
# math helpers
# ----------------------------------------------------------------------------


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def sstep(a, b, x):
    t = clamp((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def nrm(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) + 1e-12)


def rot_axis(axis, ang):
    axis = nrm(axis)
    x, y, z = axis
    c, s = math.cos(ang), math.sin(ang)
    C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s],
                     [y * x * C + z * s, c + y * y * C, y * z * C - x * s],
                     [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def rot_z(a):
    return rot_axis((0, 0, 1), a)


def frame_z_to(d):
    """rotation whose local +z maps to direction d"""
    d = nrm(d)
    a = np.array([0, 0, 1.0]) if abs(d[2]) < 0.9 else np.array([1.0, 0, 0])
    x = nrm(np.cross(a, d))
    y = np.cross(d, x)
    return np.stack([x, y, d], axis=1)


# ----------------------------------------------------------------------------
# meshes: (V, N, F, M, A)  verts, normals, faces, face-material, vertex attrs(2)
# ----------------------------------------------------------------------------


def mesh(V, N, F, mat, A=None):
    V = np.asarray(V, np.float64)
    if A is None:
        A = np.zeros((len(V), 2))
    M = np.full(len(F), mat, np.int32) if np.isscalar(mat) else np.asarray(mat, np.int32)
    return (V, np.asarray(N, np.float64), np.asarray(F, np.int64), M, np.asarray(A, np.float64))


def xform(m, R=None, T=(0, 0, 0), s=1.0, mat=None):
    V, N, F, M, A = m
    if R is None:
        R = np.eye(3)
    V2 = (V * s) @ R.T + np.asarray(T, float)
    N2 = N @ R.T
    if mat is not None:
        M = np.full_like(M, mat)
    return (V2, N2, F, M, A)


def concat(ms):
    Vs, Ns, Fs, Ms, As = [], [], [], [], []
    off = 0
    for V, N, F, M, A in ms:
        Vs.append(V)
        Ns.append(N)
        Fs.append(F + off)
        Ms.append(M)
        As.append(A)
        off += len(V)
    return (np.concatenate(Vs), np.concatenate(Ns), np.concatenate(Fs),
            np.concatenate(Ms), np.concatenate(As))


def smooth_normals(V, F):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, F[:, k], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    return N


def grid_faces(nrows, ncols, wrap=True):
    F = []
    cmax = ncols if wrap else ncols - 1
    for i in range(nrows - 1):
        for j in range(cmax):
            a = i * ncols + j
            b = i * ncols + (j + 1) % ncols
            c = (i + 1) * ncols + (j + 1) % ncols
            d = (i + 1) * ncols + j
            F.append((a, d, c))
            F.append((a, c, b))
    return np.array(F, np.int64)


def naca(xi):
    xi = np.clip(xi, 0, 1)
    p = 0.2969 * np.sqrt(xi) - 0.1260 * xi - 0.3516 * xi ** 2 + 0.2843 * xi ** 3 - 0.1036 * xi ** 4
    return np.clip(p / 0.1001, 0, None)


def build_boomerang(L=0.5, beta=math.radians(52), Wd=0.15, Ht=0.042, Ns=110, Nc=11):
    s = np.linspace(-1, 1, Ns)
    eps = 0.2
    cx = L * math.sin(beta) * s
    cy = -L * math.cos(beta) * (np.sqrt(s * s + eps * eps) - eps)
    cy += 0.03 * (s ** 2) * 0  # (kept straight)
    dx, dy = np.gradient(cx), np.gradient(cy)
    ln = np.hypot(dx, dy)
    tx, ty = dx / ln, dy / ln
    npx, npy = -ty, tx
    a = np.abs(s)
    r = 0.16
    w = np.where(a < 1 - r, 1.0, np.sqrt(np.clip(1 - ((a - (1 - r)) / r) ** 2, 0, 1)))
    width = Wd * w * (1 - 0.12 * a)
    thick = Ht * np.sqrt(w) * (1 - 0.25 * a)
    k = np.clip(s / 0.35, -1, 1)
    j = np.arange(Nc)
    c = -np.cos(np.pi * j / (Nc - 1))
    ring_c = np.concatenate([c, c[::-1][1:-1]])
    ring_top = np.concatenate([np.ones(Nc), np.zeros(Nc - 2)])
    Nr = len(ring_c)
    V = np.zeros((Ns, Nr, 3))
    A = np.zeros((Ns, Nr, 2))
    for i in range(Ns):
        sg = 1.0 if k[i] >= 0 else -1.0
        xi = (1 - ring_c * sg) / 2
        sym = np.sqrt(np.clip(1 - ring_c ** 2, 0, 1))
        prof_top = abs(k[i]) * naca(xi) + (1 - abs(k[i])) * sym
        z = np.where(ring_top > 0, prof_top * thick[i], -0.28 * sym * thick[i])
        V[i, :, 0] = cx[i] + npx[i] * ring_c * width[i] / 2
        V[i, :, 1] = cy[i] + npy[i] * ring_c * width[i] / 2
        V[i, :, 2] = z
        A[i, :, 0] = s[i]
        A[i, :, 1] = ring_top
    V = V.reshape(-1, 3)
    A = A.reshape(-1, 2)
    F = grid_faces(Ns, Nr, wrap=True)
    # centre on area centroid of the centre line
    wts = width
    V[:, 0] -= np.sum(cx * wts) / np.sum(wts)
    V[:, 1] -= np.sum(cy * wts) / np.sum(wts)
    N = smooth_normals(V, F)
    top_mid = (Ns // 2) * Nr + Nc // 2
    if N[top_mid, 2] < 0:
        F = F[:, ::-1].copy()
        N = -N
    return mesh(V, N, F, PAINT, A)


BOOM = build_boomerang()
BOOM_TIP = 0.5 * math.sin(math.radians(52))


def build_wing(chord=0.8, x0=-1.6, x1=0.62, Ht=0.12, Nc=17):
    """straight extruded airfoil along x, chord along y (leading edge at -y)."""
    j = np.arange(Nc)
    c = (1 - np.cos(np.pi * j / (Nc - 1))) / 2  # 0..1 from leading edge
    top = naca(c) * Ht
    bot = -0.22 * np.sqrt(np.clip(1 - (2 * c - 1) ** 2, 0, 1)) * Ht
    ys = -chord / 2 + c * chord
    ring_y = np.concatenate([ys, ys[::-1][1:-1]])
    ring_z = np.concatenate([top, bot[::-1][1:-1]])
    ring_top = np.concatenate([np.ones(Nc), np.zeros(Nc - 2)])
    Nr = len(ring_y)
    xs = np.linspace(x0, x1, 12)
    V = np.zeros((len(xs), Nr, 3))
    A = np.zeros((len(xs), Nr, 2))
    for i, x in enumerate(xs):
        V[i, :, 0] = x
        V[i, :, 1] = ring_y
        V[i, :, 2] = ring_z
        A[i, :, 0] = 0.3
        A[i, :, 1] = ring_top
    V = V.reshape(-1, 3)
    A = A.reshape(-1, 2)
    F = grid_faces(len(xs), Nr, wrap=True)
    N = smooth_normals(V, F)
    if N[(len(xs) // 2) * Nr + Nc // 3, 2] < 0:
        F = F[:, ::-1].copy()
        N = -N
    side = mesh(V, N, F, PAINT, A)
    # end cap (cut face) at x1, flat normal +x
    cv = np.zeros((Nr + 1, 3))
    cv[:Nr, 0] = x1 + 0.0005
    cv[:Nr, 1] = ring_y
    cv[:Nr, 2] = ring_z
    cv[Nr] = (x1 + 0.0005, -chord / 2 + 0.3 * chord, 0.25 * Ht)
    cf = np.array([(Nr, i, (i + 1) % Nr) for i in range(Nr)])
    cap = mesh(cv, np.tile([1.0, 0, 0], (Nr + 1, 1)), cf, CUT)
    return concat([side, cap])


WING = build_wing()


def box_mesh(size, mat):
    sx, sy, sz = [v / 2 for v in size]
    faces = []
    V, N = [], []
    dirs = [((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)),
            ((0, 1, 0), (0, 0, 1), (1, 0, 0)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
            ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (0, 1, 0), (1, 0, 0))]
    ext = np.array([sx, sy, sz])
    for n, u, v in dirs:
        n, u, v = np.array(n, float), np.array(u, float), np.array(v, float)
        c = n * ext
        uu, vv = u * ext, v * ext
        b = len(V)
        for a, bb in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            V.append(c + a * uu + bb * vv)
            N.append(n)
        f1, f2 = (b, b + 1, b + 2), (b, b + 2, b + 3)
        faces += [f1, f2]
    return mesh(np.array(V), np.array(N), np.array(faces), mat)


UNIT_BOX = {}


def box(center, size, mat, R=None):
    m = box_mesh(size, mat)
    return xform(m, R, center)


def box_between(p0, p1, tx, ty, mat):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    d = p1 - p0
    L = np.linalg.norm(d)
    R = frame_z_to(d)
    return box((p0 + p1) / 2, (tx, ty, L), mat, R)


def arrow_mesh(length, r=0.028, mat=YELLOW, seg=12):
    hl = min(length * 0.5, r * 5.0)
    hr = r * 2.4
    z1 = max(length - hl, 0.0)
    ang = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    ca, sa = np.cos(ang), np.sin(ang)
    V, N, F = [], [], []
    # shaft side
    for z in (0.0, z1):
        for i in range(seg):
            V.append((r * ca[i], r * sa[i], z))
            N.append((ca[i], sa[i], 0))
    for i in range(seg):
        a, b = i, (i + 1) % seg
        F += [(a, b, seg + b), (a, seg + b, seg + a)]
    # base cap
    b0 = len(V)
    V.append((0, 0, 0))
    N.append((0, 0, -1))
    for i in range(seg):
        V.append((r * ca[i], r * sa[i], 0))
        N.append((0, 0, -1))
    for i in range(seg):
        F.append((b0, b0 + 1 + (i + 1) % seg, b0 + 1 + i))
    # head base disc
    b1 = len(V)
    V.append((0, 0, z1))
    N.append((0, 0, -1))
    for i in range(seg):
        V.append((hr * ca[i], hr * sa[i], z1))
        N.append((0, 0, -1))
    for i in range(seg):
        F.append((b1, b1 + 1 + (i + 1) % seg, b1 + 1 + i))
    # cone
    b2 = len(V)
    sl = hr / max(hl, 1e-6)
    for i in range(seg):
        n = nrm((ca[i], sa[i], sl))
        V.append((hr * ca[i], hr * sa[i], z1))
        N.append(n)
    for i in range(seg):
        am = ang[i] + np.pi / seg
        V.append((0, 0, length))
        N.append(nrm((math.cos(am), math.sin(am), sl)))
    for i in range(seg):
        F.append((b2 + i, b2 + (i + 1) % seg, b2 + seg + i))
    return mesh(np.array(V), np.array(N), np.array(F), mat)


def arrow(p0, d, length, mat, r=0.028):
    if length < 1e-3:
        return None
    return xform(arrow_mesh(length, r, mat), frame_z_to(d), p0)


def arc_arrow_mesh(radius, a0, a1, r=0.026, mat=MAGENTA, seg=8, na=28):
    """tube along a circle in local xy from angle a0 to a1, cone head at a1"""
    sgn = 1.0 if a1 >= a0 else -1.0
    hl = r * 5.0
    a_end = a1 - sgn * hl / radius
    angs = np.linspace(a0, a_end, na)
    ring = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    V, N = [], []
    for a in angs:
        c = np.array([radius * math.cos(a), radius * math.sin(a), 0])
        out = np.array([math.cos(a), math.sin(a), 0])
        up = np.array([0, 0, 1.0])
        for q in ring:
            n = out * math.cos(q) + up * math.sin(q)
            V.append(c + r * n)
            N.append(n)
    F = grid_faces(na, seg, wrap=True)
    tube = mesh(np.array(V), np.array(N), F, mat)
    ce = np.array([radius * math.cos(a_end), radius * math.sin(a_end), 0])
    tang = sgn * np.array([-math.sin(a_end), math.cos(a_end), 0])
    head = xform(arrow_mesh(hl, r, mat), frame_z_to(tang), ce - tang * (hl - hl))
    # arrow_mesh(hl) is all head when hl small relative: force a cone only
    hm = arrow_mesh(hl * 1.0001, r, mat)
    head = xform(hm, frame_z_to(tang), ce)
    return concat([tube, head])


def thrower(pos, yaw, th_r, th_l, scale=1.0):
    """blocky figure, local x right, y forward, z up. arm angle 0=down, pi/2 forward, pi up."""
    parts = []
    parts.append(box((-0.11, 0, 0.43), (0.17, 0.2, 0.86), PANTS))
    parts.append(box((0.11, 0, 0.43), (0.17, 0.2, 0.86), PANTS))
    parts.append(box((0, 0, 1.16), (0.46, 0.26, 0.62), SHIRT))
    parts.append(box((0, 0, 1.53), (0.12, 0.12, 0.1), SKIN))
    parts.append(box((0, 0.01, 1.70), (0.28, 0.28, 0.28), SKIN))
    parts.append(box((0, -0.02, 1.85), (0.31, 0.32, 0.07), HAIR))
    parts.append(box((0, -0.13, 1.74), (0.31, 0.07, 0.24), HAIR))
    parts.append(box((0, 0.165, 1.69), (0.2, 0.02, 0.04), HAIR))  # brow hint
    hands = []
    for side, th in ((1, th_r), (-1, th_l)):
        sh = np.array([side * 0.30, 0, 1.40])
        d = np.array([0, math.sin(th), -math.cos(th)])
        el = sh + 0.33 * d
        hd = sh + 0.66 * d
        parts.append(box_between(sh, el, 0.13, 0.13, SHIRT))
        parts.append(box_between(el, hd, 0.11, 0.11, SKIN))
        hands.append(hd)
    m = concat(parts)
    R = rot_z(yaw)
    m = xform(m, R, pos, scale)
    hands = [np.asarray(pos) + R @ (h * scale) for h in hands]
    return m, hands


# ----------------------------------------------------------------------------
# rasterizer
# ----------------------------------------------------------------------------


@njit(cache=True, fastmath=True)
def raster(sx, sy, iz, attrs, faces, fmat, zbuf, abuf, mbuf, ghost_id):
    Hh, Ww = zbuf.shape
    K = attrs.shape[1]
    for f in range(faces.shape[0]):
        i0, i1, i2 = faces[f, 0], faces[f, 1], faces[f, 2]
        z0, z1, z2 = iz[i0], iz[i1], iz[i2]
        if z0 <= 0 or z1 <= 0 or z2 <= 0:
            continue
        x0, y0, x1, y1, x2, y2 = sx[i0], sy[i0], sx[i1], sy[i1], sx[i2], sy[i2]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-12:
            continue
        minx = max(int(math.floor(min(x0, min(x1, x2)))), 0)
        maxx = min(int(math.ceil(max(x0, max(x1, x2)))), Ww - 1)
        miny = max(int(math.floor(min(y0, min(y1, y2)))), 0)
        maxy = min(int(math.ceil(max(y0, max(y1, y2)))), Hh - 1)
        if minx > maxx or miny > maxy:
            continue
        mt = fmat[f]
        inv = 1.0 / area
        for py in range(miny, maxy + 1):
            cy = py + 0.5
            for px in range(minx, maxx + 1):
                if mt == ghost_id and ((px + py) & 1) == 1:
                    continue
                cx = px + 0.5
                w0 = ((x1 - cx) * (y2 - cy) - (x2 - cx) * (y1 - cy)) * inv
                w1 = ((x2 - cx) * (y0 - cy) - (x0 - cx) * (y2 - cy)) * inv
                w2 = 1.0 - w0 - w1
                if w0 < -1e-7 or w1 < -1e-7 or w2 < -1e-7:
                    continue
                izp = w0 * z0 + w1 * z1 + w2 * z2
                if izp > zbuf[py, px]:
                    zbuf[py, px] = izp
                    mbuf[py, px] = mt
                    a0 = w0 * z0 / izp
                    a1 = w1 * z1 / izp
                    a2 = w2 * z2 / izp
                    for k in range(K):
                        abuf[py, px, k] = a0 * attrs[i0, k] + a1 * attrs[i1, k] + a2 * attrs[i2, k]


@njit(cache=True, fastmath=True)
def raster_mask(sx, sy, ok, faces, mask):
    Hh, Ww = mask.shape
    for f in range(faces.shape[0]):
        i0, i1, i2 = faces[f, 0], faces[f, 1], faces[f, 2]
        if not (ok[i0] and ok[i1] and ok[i2]):
            continue
        x0, y0, x1, y1, x2, y2 = sx[i0], sy[i0], sx[i1], sy[i1], sx[i2], sy[i2]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-12:
            continue
        minx = max(int(math.floor(min(x0, min(x1, x2)))), 0)
        maxx = min(int(math.ceil(max(x0, max(x1, x2)))), Ww - 1)
        miny = max(int(math.floor(min(y0, min(y1, y2)))), 0)
        maxy = min(int(math.ceil(max(y0, max(y1, y2)))), Hh - 1)
        inv = 1.0 / area
        for py in range(miny, maxy + 1):
            cy = py + 0.5
            for px in range(minx, maxx + 1):
                cx = px + 0.5
                w0 = ((x1 - cx) * (y2 - cy) - (x2 - cx) * (y1 - cy)) * inv
                w1 = ((x2 - cx) * (y0 - cy) - (x0 - cx) * (y2 - cy)) * inv
                w2 = 1.0 - w0 - w1
                if w0 < 0 or w1 < 0 or w2 < 0:
                    continue
                mask[py, px] = 1


class Cam:
    def __init__(self, eye, target, fov=50.0, up=(0, 0, 1)):
        self.eye = np.asarray(eye, float)
        f = nrm(np.asarray(target, float) - self.eye)
        r = np.cross(f, up)
        if np.linalg.norm(r) < 1e-6:
            r = np.cross(f, (0, 1, 0))
        r = nrm(r)
        u = np.cross(r, f)
        self.f, self.r, self.u = f, r, u
        self.fpx = (H / 2) / math.tan(math.radians(fov) / 2)

    def project(self, P):
        d = np.asarray(P, float) - self.eye
        xc, yc, zc = d @ self.r, d @ self.u, d @ self.f
        zs = np.where(zc > NEAR, zc, NEAR)
        sx = W / 2 + xc / zs * self.fpx
        sy = H / 2 - yc / zs * self.fpx
        iz = np.where(zc > NEAR, 1.0 / zs, -1.0)
        return sx, sy, iz

    def p1(self, P):
        sx, sy, iz = self.project(np.asarray(P, float)[None])
        return float(sx[0]), float(sy[0]), float(iz[0])

    def dirs(self):
        px = (np.arange(W) + 0.5 - W / 2) / self.fpx
        py = (H / 2 - (np.arange(H) + 0.5)) / self.fpx
        D = (self.f[None, None, :] + px[None, :, None] * self.r[None, None, :]
             + py[:, None, None] * self.u[None, None, :])
        return D / np.linalg.norm(D, axis=2, keepdims=True)


# ----------------------------------------------------------------------------
# background: sky + clouds + checker field
# ----------------------------------------------------------------------------


def hash2(x, y, seed=0.0):
    v = np.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
    return v - np.floor(v)


def vnoise(x, y, seed=0.0):
    xi, yi = np.floor(x), np.floor(y)
    xf, yf = x - xi, y - yi
    u, v = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
    a = hash2(xi, yi, seed)
    b = hash2(xi + 1, yi, seed)
    c = hash2(xi, yi + 1, seed)
    d = hash2(xi + 1, yi + 1, seed)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def fbm(x, y):
    return 0.55 * vnoise(x, y) + 0.3 * vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3) + 0.15 * vnoise(x * 4.3, y * 4.3 + 7.7)


def background(cam, shot, shadow_mask):
    D = cam.dirs()
    dz = D[..., 2]
    img = np.zeros((H, W, 3), np.float32)
    # sky
    lev = (1 - np.clip((dz + 0.02) / 0.6, 0, 1)) * 6 + (BAYER - 0.5) * 0.95
    idx = np.clip(np.floor(lev + 0.5), 0, 6).astype(np.int32)
    img[:] = SKY[idx]
    # clouds on a virtual plane
    up = dz > 0.03
    if up.any():
        dzz = np.maximum(dz, 0.03)
        u = D[..., 0] / dzz * 0.9 + shot.get('cloud_dx', 0.0)
        v = D[..., 1] / dzz * 0.9 + shot.get('cloud_dy', 0.0)
        dens = fbm(u * 0.55, v * 0.8)
        fade = np.clip((dz - 0.03) / 0.12, 0, 1)
        dd = dens * fade + (BAYER - 0.5) * 0.06
        dens2 = fbm(u * 0.55, v * 0.8 - 0.25) * fade
        c1 = up & (dd > 0.60)
        img[c1] = CLOUD_LO
        img[c1 & (dens2 < dens - 0.015)] = CLOUD_HI
        img[c1 & (dd < 0.625)] = CLOUD_SH
    # ground
    gz = shot.get('ground_z', 0.0)
    dn = dz < -1e-4
    if dn.any() and cam.eye[2] > gz:
        t = (gz - cam.eye[2]) / np.where(dn, dz, -1.0)
        P = cam.eye[None, None, :] + D * t[..., None]
        tile = shot.get('tile', 1.0)
        gx, gy = np.floor(P[..., 0] / tile), np.floor(P[..., 1] / tile)
        chk = ((gx + gy) % 2 == 0)
        nz = hash2(gx, gy, 3.0)
        lev = np.where(chk, 3.35, 2.7) + (nz - 0.5) * 0.5 + (BAYER - 0.5) * 0.8
        if shadow_mask is not None:
            lev = lev - shadow_mask * 1.7
        gi = np.clip(np.floor(lev), 0, 5).astype(np.int32)
        gcol = GRASS[gi]
        f0, f1 = shot.get('fog', (25.0, 80.0))
        fq = np.clip((t - f0) / (f1 - f0), 0, 1)
        q = np.clip(np.floor(fq * 3 + BAYER), 0, 3) / 3.0
        fogc = SKY[6]
        gcol = gcol * (1 - q[..., None]) + fogc[None, None, :] * q[..., None]
        img[dn] = gcol[dn]
    return img


# ----------------------------------------------------------------------------
# frame rendering
# ----------------------------------------------------------------------------


def render_shot(shot):
    cam = shot['cam']
    objs = [o for o in shot['objs'] if o is not None]
    zbuf = np.zeros((H, W), np.float64)
    mbuf = np.zeros((H, W), np.int32)
    abuf = np.zeros((H, W, 8), np.float64)
    shadow = None
    L = nrm(shot.get('light', (-0.55, -0.45, 0.75)))
    if objs:
        V, N, F, M, A = concat(objs)
        sx, sy, iz = cam.project(V)
        attrs = np.concatenate([N, V, A], axis=1)
        raster(sx, sy, iz, attrs, F, M, zbuf, abuf, mbuf, GHOST)
        if shot.get('shadows', False):
            gz = shot.get('ground_z', 0.0)
            hgt = V[:, 2] - gz
            Ps = V - L[None, :] * (hgt / L[2])[:, None]
            ssx, ssy, siz = cam.project(Ps)
            msk = np.zeros((H, W), np.uint8)
            raster_mask(ssx, ssy, siz > 0, F, msk)
            shadow = msk.astype(np.float32)
    img = background(cam, shot, shadow)
    geo = mbuf > 0
    if geo.any():
        n = abuf[..., 0:3]
        n = n / (np.linalg.norm(n, axis=2, keepdims=True) + 1e-9)
        P = abuf[..., 3:6]
        Vd = cam.eye[None, None, :] - P
        Vd = Vd / (np.linalg.norm(Vd, axis=2, keepdims=True) + 1e-9)
        flip = np.sum(n * Vd, axis=2) < 0
        n[flip] *= -1
        ndl = np.sum(n * L[None, None, :], axis=2)
        diff = np.clip(ndl, 0, 1)
        amb = 0.22 + 0.16 * (n[..., 2] * 0.5 + 0.5)
        I = amb + 0.82 * diff
        Rf = 2 * ndl[..., None] * n - L[None, None, :]
        spec = np.clip(np.sum(Rf * Vd, axis=2), 0, 1) ** 28 * (ndl > 0)
        lev = I * 4.1 + (BAYER - 0.5) * 0.9 - 0.35
        idx = np.clip(np.floor(lev), 0, 4).astype(np.int32)
        idx = np.where(spec > 0.55, 4, idx)
        mat = mbuf.copy()
        s_attr = np.abs(abuf[..., 6])
        top = abuf[..., 7] > 0.5
        isb = mbuf == PAINT
        stripe = ((s_attr > 0.50) & (s_attr < 0.58)) | ((s_attr > 0.66) & (s_attr < 0.74)) | (s_attr < 0.05)
        mat = np.where(isb & ~top, WOOD, mat)
        mat = np.where(isb & top & stripe, STRIPE, mat)
        col = RAMPS[mat, idx]
        img[geo] = col[geo]
        # outlines: outside silhouette + depth discontinuities
        out = np.zeros((H, W), bool)
        z = np.where(geo, 1.0 / np.maximum(zbuf, 1e-9), 1e9)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            g2 = np.roll(np.roll(geo, dy, 0), dx, 1)
            z2 = np.roll(np.roll(z, dy, 0), dx, 1)
            out |= (~geo) & g2
            out |= geo & g2 & (z - z2 > 0.06 * z2 + 0.02)
        img[out] = OUTLINE
    img = np.clip(img, 0, 255)
    ctx = {'cam': cam, 'zbuf': zbuf}
    for fn in shot.get('post', []):
        fn(img, ctx)
    return img


# ----------------------------------------------------------------------------
# 2D overlay: pixel font, panels, points, labels
# ----------------------------------------------------------------------------

FONT_SRC = {
    'A': "01110 10001 10001 11111 10001 10001 10001",
    'B': "11110 10001 10001 11110 10001 10001 11110",
    'C': "01110 10001 10000 10000 10000 10001 01110",
    'D': "11110 10001 10001 10001 10001 10001 11110",
    'E': "11111 10000 10000 11110 10000 10000 11111",
    'F': "11111 10000 10000 11110 10000 10000 10000",
    'G': "01110 10001 10000 10111 10001 10001 01111",
    'H': "10001 10001 10001 11111 10001 10001 10001",
    'I': "01110 00100 00100 00100 00100 00100 01110",
    'J': "00111 00010 00010 00010 00010 10010 01100",
    'K': "10001 10010 10100 11000 10100 10010 10001",
    'L': "10000 10000 10000 10000 10000 10000 11111",
    'M': "10001 11011 10101 10101 10001 10001 10001",
    'N': "10001 10001 11001 10101 10011 10001 10001",
    'O': "01110 10001 10001 10001 10001 10001 01110",
    'P': "11110 10001 10001 11110 10000 10000 10000",
    'Q': "01110 10001 10001 10001 10101 10010 01101",
    'R': "11110 10001 10001 11110 10100 10010 10001",
    'S': "01111 10000 10000 01110 00001 00001 11110",
    'T': "11111 00100 00100 00100 00100 00100 00100",
    'U': "10001 10001 10001 10001 10001 10001 01110",
    'V': "10001 10001 10001 10001 10001 01010 00100",
    'W': "10001 10001 10001 10101 10101 10101 01010",
    'X': "10001 10001 01010 00100 01010 10001 10001",
    'Y': "10001 10001 01010 00100 00100 00100 00100",
    'Z': "11111 00001 00010 00100 01000 10000 11111",
    'Ü': "01010 00000 10001 10001 10001 10001 01110",
    'm': "00000 00000 11010 10101 10101 10101 10101",
    '0': "01110 10001 10011 10101 11001 10001 01110",
    '1': "00100 01100 00100 00100 00100 00100 01110",
    '2': "01110 10001 00001 00010 00100 01000 11111",
    '3': "11111 00010 00100 00010 00001 10001 01110",
    '4': "00010 00110 01010 10010 11111 00010 00010",
    '5': "11111 10000 11110 00001 00001 10001 01110",
    '6': "00110 01000 10000 11110 10001 10001 01110",
    '7': "11111 00001 00010 00100 01000 01000 01000",
    '8': "01110 10001 10001 01110 10001 10001 01110",
    '9': "01110 10001 10001 01111 00001 00010 01100",
    ' ': "00000 00000 00000 00000 00000 00000 00000",
    '.': "00000 00000 00000 00000 00000 01100 01100",
    ',': "00000 00000 00000 00000 01100 00100 01000",
    '!': "00100 00100 00100 00100 00100 00000 00100",
    '?': "01110 10001 00001 00010 00100 00000 00100",
    "'": "00100 00100 01000 00000 00000 00000 00000",
    ':': "00000 01100 01100 00000 01100 01100 00000",
    '-': "00000 00000 00000 11111 00000 00000 00000",
    '+': "00000 00100 00100 11111 00100 00100 00000",
    '=': "00000 00000 11111 00000 11111 00000 00000",
    '(': "00010 00100 01000 01000 01000 00100 00010",
    ')': "01000 00100 00010 00010 00010 00100 01000",
    '/': "00001 00010 00010 00100 01000 01000 10000",
}
FONT = {k: np.array([[c == '1' for c in row] for row in v.split()], bool) for k, v in FONT_SRC.items()}


def text_mask(s, scale):
    if not s:
        return np.zeros((7 * scale, 0), bool)
    cols = []
    for i, ch in enumerate(s):
        g = FONT.get(ch, FONT['?'])
        cols.append(g)
        if i < len(s) - 1:
            cols.append(np.zeros((7, 1), bool))
    m = np.concatenate(cols, axis=1)
    return np.kron(m, np.ones((scale, scale), bool))


def text_width(s, scale):
    return max(0, len(s) * 6 * scale - scale)


def draw_text(img, s, x, y, scale=2, color=TXT, outline=True):
    m = text_mask(s, scale)
    if m.size == 0:
        return
    pad = 2
    hh, ww = m.shape
    big = np.zeros((hh + 2 * pad, ww + 2 * pad), bool)
    big[pad:pad + hh, pad:pad + ww] = m
    x0, y0 = int(x) - pad, int(y) - pad
    if outline:
        dil = big.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            dil |= np.roll(np.roll(big, dy, 0), dx, 1)
        dil |= np.roll(np.roll(big, 2, 0), 1, 1) if scale > 1 else dil
        _blit(img, dil & ~big, x0, y0, OUTLINE)
    _blit(img, big, x0, y0, np.array(color, np.float32))


def _blit(img, m, x0, y0, color):
    hh, ww = m.shape
    ys0, xs0 = max(0, -y0), max(0, -x0)
    ys1, xs1 = min(hh, H - y0), min(ww, W - x0)
    if ys1 <= ys0 or xs1 <= xs0:
        return
    sub = m[ys0:ys1, xs0:xs1]
    region = img[y0 + ys0:y0 + ys1, x0 + xs0:x0 + xs1]
    region[sub] = color


PANEL = np.array(hexc("#0e1226"), np.float32)
BORDER = np.array(hexc("#e8dec4"), np.float32)


def draw_panel(img, x0, y0, x1, y1, alpha=0.84):
    x0, y0, x1, y1 = max(0, int(x0)), max(0, int(y0)), min(W, int(x1)), min(H, int(y1))
    if x1 - x0 < 4 or y1 - y0 < 4:
        return
    reg = img[y0:y1, x0:x1]
    reg[:] = reg * (1 - alpha) + PANEL * alpha
    img[y0, x0 + 1:x1 - 1] = BORDER
    img[y1 - 1, x0 + 1:x1 - 1] = BORDER
    img[y0 + 1:y1 - 1, x0] = BORDER
    img[y0 + 1:y1 - 1, x1 - 1] = BORDER


def norm_lines(lines, scale, color):
    out = []
    for l in lines:
        if isinstance(l, str):
            out.append((l, scale, color))
        else:
            s = l[0]
            sc = l[1] if len(l) > 1 else scale
            co = l[2] if len(l) > 2 else color
            out.append((s, sc, co))
    return out


def text_block(t, t0, t1, lines, y, scale=2, color=TXT, cps=34, panel=True, anchor='top'):
    """returns post-callable that draws a typewriter text block between t0..t1"""
    L = norm_lines(lines, scale, color)

    def fn(img, ctx):
        if t < t0 or t >= t1:
            return
        n = int((t - t0) * cps) + 1
        heights = [7 * sc + (3 if sc == 1 else 2 * sc) for _, sc, _ in L]
        total = sum(heights) - (heights[-1] - 7 * L[-1][1])
        maxw = max(text_width(s, sc) for s, sc, _ in L)
        yy = y if anchor == 'top' else y - total
        pad = 7
        grow = sstep(0, 0.12, t - t0)
        if panel:
            cxm = W / 2
            hw = (maxw / 2 + pad) * (0.6 + 0.4 * grow)
            draw_panel(img, cxm - hw, yy - pad, cxm + hw + 1, yy + total + pad)
        cnt = n
        cy = yy
        for (s, sc, co), hgt in zip(L, heights):
            vis = s[:max(0, cnt)]
            cnt -= len(s)
            x = (W - text_width(s, sc)) // 2
            draw_text(img, vis, x, cy, sc, co)
            cy += hgt
    return fn


def label3d(t, t0, t1, P, s, color=TXT, dx=0, dy=0, scale=1):
    def fn(img, ctx):
        if t < t0 or t >= t1:
            return
        n = int((t - t0) * 40) + 1
        sx, sy, iz = ctx['cam'].p1(P)
        if iz <= 0:
            return
        vis = s[:n]
        x = int(sx + dx - text_width(s, scale) / 2)
        y = int(sy + dy - 7 * scale / 2)
        x = int(clamp(x, 3, W - 3 - text_width(s, scale)))
        draw_text(img, vis, x, y, scale, color)
    return fn


def plot_points(img, ctx, P, color, size=1, depth=True, mask_fn=None):
    if len(P) == 0:
        return
    P = np.asarray(P, float)
    sx, sy, iz = ctx['cam'].project(P)
    xi, yi = np.floor(sx).astype(int), np.floor(sy).astype(int)
    ok = (iz > 0) & (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
    if depth:
        zb = ctx['zbuf']
        okd = ok.copy()
        okd[ok] = (zb[yi[ok], xi[ok]] == 0) | (iz[ok] >= zb[yi[ok], xi[ok]] * 0.995)
        ok = okd
    col = np.asarray(color, np.float32)
    for oy in range(size):
        for ox in range(size):
            xx, yy = xi[ok] + ox - size // 2, yi[ok] + oy - size // 2
            k = (xx >= 0) & (xx < W) & (yy >= 0) & (yy < H)
            img[yy[k], xx[k]] = col


def poly_points(pts, step=0.04):
    """densify a 3D polyline"""
    pts = np.asarray(pts, float)
    out = [pts[:1]]
    for a, b in zip(pts[:-1], pts[1:]):
        L = np.linalg.norm(b - a)
        n = max(1, int(L / step))
        tt = np.linspace(0, 1, n + 1)[1:]
        out.append(a[None] + (b - a)[None] * tt[:, None])
    return np.concatenate(out)


# ----------------------------------------------------------------------------
# boomerang placement
# ----------------------------------------------------------------------------


def boom_frame(heading, left, layover, spin):
    """local plane xy, local +z (curved top) = normal. normal = cos(a) left + sin(a) up"""
    up = np.array([0, 0, 1.0])
    n = math.cos(layover) * left + math.sin(layover) * up
    e1 = nrm(heading - np.dot(heading, n) * n)
    e2 = np.cross(n, e1)
    B = np.stack([e1, e2, n], axis=1)
    return B @ rot_z(spin), n


def boom_at(R, T, s=1.0, mat=None):
    return xform(BOOM, R, T, s, mat)


# ----------------------------------------------------------------------------
# scenes
# ----------------------------------------------------------------------------

def hero_shot(t, lines_fn):
    """S1 / S8: floating boomerang close-up in the sky"""
    zc = 9.0
    yaw = 0.35 * math.sin(t * 0.7)
    n = nrm((0.25 * math.sin(t * 0.6), -1.0, 1.1 + 0.25 * math.sin(t * 0.9)))
    n = rot_z(yaw) @ n
    e1 = nrm(np.cross((0, 0, 1.0), n)) if abs(n[2]) < 0.99 else np.array([1.0, 0, 0])
    e2 = np.cross(n, e1)
    R = np.stack([e1, e2, n], axis=1) @ rot_z(t * 1.7 + 0.6)
    pos = np.array([0, 0, zc + 0.05 * math.sin(t * 2.0)])
    objs = [boom_at(R, pos, 1.0)]
    cam = Cam((0.35 * math.sin(t * 0.3), -2.35, zc + 0.75), (0, 0, zc - 0.12), fov=42)
    shot = dict(cam=cam, objs=objs, light=(-0.5, -0.7, 0.8), shadows=False,
                cloud_dx=t * 0.12, fog=(30, 140), tile=2.0)
    shot['post'] = lines_fn(t)
    return shot


def s1(t):
    def lines(t):
        return [text_block(t, 0.3, 99, [("WHY DOES A", 2), ("BOOMERANG", 3, TXT_Y), ("COME BACK?", 2)],
                           52, cps=22)]
    return hero_shot(t + 0.0, lines)


def s8(t):
    def lines(t):
        return [text_block(t, 0.15, 99, [("SPIN + LIFT", 3, TXT_Y), ("= IT COMES BACK.", 2)], 60, cps=26)]
    return hero_shot(t + 7.0, lines)


S2_R = 4.4
S2_TREL = 1.25
S2_TFLY = 6.0


def s2_arm(t):
    """right arm angle for the throw and catch"""
    if t < 0.35:
        return math.pi / 2 + 0.2
    if t < 0.95:  # wind-up, arm goes up and back
        return lerp(math.pi / 2 + 0.2, math.pi + 0.9, sstep(0.35, 0.95, t))
    if t < S2_TREL:  # whip forward
        return lerp(math.pi + 0.9, math.pi / 2 + 0.45, sstep(0.95, S2_TREL, t))
    if t < 1.9:
        return lerp(math.pi / 2 + 0.45, 0.35, sstep(S2_TREL, 1.9, t))
    tc = S2_TREL + S2_TFLY
    if t < tc - 0.9:
        return lerp(0.35, 0.1, sstep(1.9, 3.0, t))
    return lerp(0.1, math.pi / 2 + 0.25, sstep(tc - 0.9, tc - 0.15, t))


def s2_left_arm(t):
    tc = S2_TREL + S2_TFLY
    base = 0.15 + 0.25 * sstep(0.4, 1.0, t) - 0.25 * sstep(1.0, 1.6, t)
    return lerp(base, math.pi / 2 + 0.15, sstep(tc - 0.9, tc - 0.15, t))


def loop_flight(tau, S, R, h_amp=1.6, z_drop=0.25):
    """circle starting at S heading +y, turning left (CCW from above)."""
    C = S + np.array([-R, 0, 0])
    psi = 2 * math.pi * (0.4 * tau + 0.6 * (1 - (1 - tau) ** 2))
    p = C + np.array([R * math.cos(psi), R * math.sin(psi), 0])
    p[2] = S[2] + h_amp * math.sin(math.pi * tau) - z_drop * sstep(0.6, 1, tau)
    heading = np.array([-math.sin(psi), math.cos(psi), 0])
    left = np.array([-math.cos(psi), -math.sin(psi), 0])
    return p, heading, left, psi


def s2(t):
    tc = S2_TREL + S2_TFLY
    th_r = s2_arm(t)
    th_l = s2_left_arm(t)
    body, hands = thrower(np.zeros(3), 0.0, th_r, th_l)
    # release point (hand position at release, computed once)
    _, h_rel = thrower(np.zeros(3), 0.0, math.pi / 2 + 0.45, 0.15)
    S = h_rel[0] + np.array([0, 0.12, 0])
    objs = [body]
    trail = []
    if t < S2_TREL:
        hand = hands[0]
        n0 = nrm((-1.0, 0.0, 0.25))
        R, _ = boom_frame(np.array([0, 1.0, 0]), np.array([-1.0, 0, 0]), 0.25, 0.0)
        R = rot_axis((1, 0, 0), th_r - math.pi / 2) @ R
        bpos = hand + R @ np.array([0.22, 0.05, 0])
        objs.append(boom_at(R, bpos, 1.15))
        bp = bpos
    else:
        tau = clamp((t - S2_TREL) / S2_TFLY)
        p, hd, lf, psi = loop_flight(tau, S, S2_R)
        lay = math.radians(18 + 62 * tau)
        spin = 2 * math.pi * 3.2 * (t - S2_TREL)
        if t >= tc:  # caught: stays at hands
            mid = (hands[0] + hands[1]) / 2 + np.array([0, 0.05, 0.05])
            p = mid
            spin = 2 * math.pi * 3.2 * S2_TFLY
            lay = math.radians(80)
            hd = np.array([0, 1.0, 0])
            lf = np.array([-1.0, 0, 0])
        R, _ = boom_frame(hd, lf, lay, spin)
        objs.append(boom_at(R, p, 1.15))
        bp = p
        taus = np.linspace(0, tau, max(2, int(tau * 220)))
        trail = np.array([loop_flight(q, S, S2_R)[0] for q in taus])
    # follow camera
    head = np.array([0, 0, 1.6])
    tgt = 0.5 * (head + bp) + np.array([0, 0, 0.0])
    sep = np.linalg.norm((bp - head)[:2])
    tt = sstep(tc + 0.4, tc + 2.0, t)
    dist = 4.6 + 1.25 * sep
    dist = lerp(dist, 16.0, tt)
    tgt = lerp(tgt, np.array([-S2_R * 0.85, 0.5, 0.8]), tt)
    off = nrm((0.55, -0.85, 0.52 + 0.35 * tt))
    eye = tgt + off * dist
    cam = Cam(eye, tgt, fov=50)
    post = []

    def draw_trail(img, ctx, trail=trail):
        if len(trail) < 2:
            return
        pts = poly_points(trail, 0.05)
        k = np.arange(len(pts))
        sel = (k // 3) % 2 == 0
        plot_points(img, ctx, pts[sel], (255, 240, 170), 1, depth=True)
    post.append(draw_trail)
    post.append(text_block(t, 0.2, 4.4, ["THROW IT ALMOST", "UPRIGHT, WITH", "LOTS OF SPIN..."], 34))
    post.append(text_block(t, 4.4, 9.6, ["...AND IT CURVES", "AROUND AND COMES", "BACK TO YOU."], 34))
    post.append(text_block(t, 7.4, 9.6, [("WHY? TWO IDEAS:", 2, TXT_Y)], 410))
    return dict(cam=cam, objs=objs, shadows=True, light=(-0.55, -0.6, 0.75), post=post,
                tile=1.0, fog=(22, 60), cloud_dx=t * 0.05)


def wing_stream_z(y, z0):
    """streamline height at chordwise position y for a line starting at z0 (wing at y in [-.4,.4])"""
    xi = (y + 0.4) / 0.8
    inside = (xi >= 0) & (xi <= 1)
    top = np.where(inside, naca(np.clip(xi, 0, 1)) * 0.12, 0.0)
    # extend the bump smoothly in front of / behind the wing
    ahead = np.exp(-((y + 0.4) / 0.25) ** 2) * 0.05
    bump = np.where(inside, top + 0.0, ahead * (y < -0.4))
    if z0 > 0:
        z = z0 + (bump + 0.012) * math.exp(-(z0 - 0.06) / 0.3) * 1.35
    else:
        z = z0 + bump * 0.3 * math.exp(z0 / 0.2)
    down = -0.20 * np.clip((y + 0.1) / 1.2, 0, 1) ** 1.3 * math.exp(-abs(z0) / 0.7)
    up = 0.05 * np.exp(-((y + 0.65) / 0.35) ** 2) * math.exp(-abs(z0) / 0.5)
    return z + down + up


def s3(t):
    objs = [xform(WING, None, (0, 0, 0))]
    az = math.radians(lerp(14, 30, sstep(0, 9, t)))
    rr = 3.6
    eye = np.array([rr * math.cos(az) + 0.3, -rr * math.sin(az) * 0.45 + 0.1, 0.95 - 0.2 * sstep(0, 9, t)])
    tgt = np.array([0.1, 0.3, 0.05])
    cam = Cam(eye, tgt, fov=42)
    post = []
    lift_g = sstep(4.6, 5.4, t)
    if lift_g > 0:
        objs.append(arrow((0.3, -0.08, 0.1), (0, 0, 1), 0.55 * lift_g + 0.01, CYAN, r=0.035))
    dw_g = sstep(4.0, 4.6, t)
    if dw_g > 0:
        objs.append(arrow((0.3, 0.62, -0.02), (0, 0.5, -1), 0.36 * dw_g + 0.01, WHITE, r=0.025))

    z0s = [-0.42, -0.28, -0.16, 0.075, 0.17, 0.3, 0.46]
    xs = [0.66, 0.1, -0.5]

    def flow(img, ctx):
        ys_line = np.linspace(-1.5, 1.6, 160)
        for xi_, xv in enumerate(xs):
            for z0 in z0s:
                zs = wing_stream_z(ys_line, z0)
                P = np.stack([np.full_like(ys_line, xv), ys_line, zs], 1)
                if xi_ == 0:
                    sel = (np.arange(len(P)) % 4) == 0
                    plot_points(img, ctx, P[sel], (150, 190, 225), 1)
                # moving dashes
                spd = 0.95 if z0 > 0 else 0.7
                spacing = 0.42
                for k in range(8):
                    y0 = -1.5 + ((t * spd + k * spacing + z0 * 1.7 + xv) % 3.3)
                    yy = np.linspace(y0 - 0.12, y0, 5)
                    zz = wing_stream_z(yy, z0)
                    Pd = np.stack([np.full_like(yy, xv), yy, zz], 1)
                    col = (255, 255, 255) if xi_ == 0 else (170, 210, 240)
                    plot_points(img, ctx, Pd, col, 2 if xi_ == 0 else 1)
    post.append(flow)
    post.append(label3d(t, 0.6, 9, (0.66, -1.25, 0.5), "AIR", TXT, dy=0))
    post.append(label3d(t, 1.6, 9, (0.62, -0.05, -0.1), "ONE ARM, SLICED", TXT, dy=10))
    post.append(label3d(t, 5.2, 9, (0.3, -0.08, 0.66), "LIFT", TXT_C, dy=-8, scale=2))
    post.append(label3d(t, 4.4, 9, (0.3, 0.8, -0.4), "AIR BENT DOWN", TXT, dy=8))
    post.append(text_block(t, 0.2, 9.2, ["1. EACH ARM", "IS A WING"], 34, color=TXT_Y))
    post.append(text_block(t, 2.4, 9.2, ["AIR RUSHING PAST", "IS BENT ONE WAY...", "SO THE ARM IS", "PUSHED THE OTHER", "WAY: LIFT."],
                           362))
    return dict(cam=cam, objs=objs, shadows=False, light=(0.7, -0.5, 0.75), post=post,
                fog=(30, 120), tile=2.0, cloud_dx=t * 0.25, ground_z=-25)


# ----- S4/S5: spinning boomerang, 3/4 view ---------------------------------

def spin_cam(t, dz=0.0, daz=0.0):
    az = math.radians(49.5) + daz
    eye = np.array([3.62 * math.cos(az), 3.62 * math.sin(az), 0.75 + dz])
    return Cam(eye, (0.0, 0.0, -0.08 + 0.1 * dz / 1.6), fov=48)


def wind(t, seed=1, count=26, speed=2.4):
    rng = np.random.default_rng(seed)
    ys = rng.uniform(-1.4, 1.6, count)
    zs = rng.uniform(-1.2, 1.2, count)
    off = rng.uniform(0, 6, count)
    sp = speed * rng.uniform(0.8, 1.2, count)

    def fn(img, ctx):
        for y, z, o, s in zip(ys, zs, off, sp):
            x = 3.0 - ((t * s + o) % 6.0)
            # air moves backward (-x) relative to the boomerang flying +x
            P = np.stack([np.linspace(x, x + 0.35, 6), np.full(6, y), np.full(6, z)], 1)
            plot_points(img, ctx, P, (230, 240, 255), 1)
    return fn


def s4(t):
    lay = math.radians(8)
    spin = 2 * math.pi * 0.42 * t + 0.5
    R, n = boom_frame(np.array([1.0, 0, 0]), np.array([0, 1.0, 0]), lay, spin)
    objs = [boom_at(R, (0, 0, 0), 1.25)]
    upv = nrm(np.cross(np.array([1.0, 0, 0]), n))  # in-plane "up"
    rr = 0.52
    Pt, Pb = upv * rr, -upv * rr
    fwd = np.array([1.0, 0, 0])
    gF = sstep(2.5, 2.9, t)
    gS = sstep(3.9, 4.4, t)
    gL = sstep(6.3, 6.9, t)
    fl = 0.42 * gF
    sp = 0.32 * gS
    if gF > 0:
        objs.append(arrow(Pt, fwd, fl, WHITE, r=0.022))
        objs.append(arrow(Pb, fwd, fl, WHITE, r=0.022))
    if gS > 0:
        objs.append(arrow(Pt + fwd * (fl - 0.02) + upv * 0.08, fwd, sp, YELLOW, r=0.024))
        objs.append(arrow(Pb + fwd * (fl - 0.02) - upv * 0.08, -fwd, sp, YELLOW, r=0.024))
    if gL > 0:
        objs.append(arrow(Pt, n, 0.85 * gL, CYAN, r=0.032))
        objs.append(arrow(Pb, n, 0.25 * gL, CYAN, r=0.032))
    cam = spin_cam(t)
    post = [wind(t, 4)]
    post.append(label3d(t, 2.6, 4.2, Pt + fwd * 0.3 + upv * 0.2, "FLIGHT", TXT))
    post.append(label3d(t, 4.2, 6.3, Pt + fwd * 0.6 + upv * 0.25, "FLIGHT+SPIN", TXT))
    post.append(label3d(t, 4.6, 6.3, Pt + fwd * 0.95, "FAST", TXT_Y, dx=-18, scale=2))
    post.append(label3d(t, 4.6, 6.3, Pb + fwd * 0.3, "SLOW", TXT_Y, dx=-40, scale=2))
    post.append(label3d(t, 6.6, 9.6, Pt + n * 0.95, "MORE LIFT", TXT_C, dy=-8))
    post.append(label3d(t, 6.6, 9.6, Pb + n * 0.3 - upv * 0.12, "LESS LIFT", TXT_C, dy=10))
    post.append(text_block(t, 0.2, 9.6, ["2. IT SPINS", "WHILE IT FLIES"], 34, color=TXT_Y))
    post.append(text_block(t, 2.5, 6.3, ["ON TOP, THE SPIN", "ADDS TO FLIGHT", "SPEED. AT THE", "BOTTOM, IT TAKES", "SPEED AWAY."], 362))
    post.append(text_block(t, 6.3, 9.6, ["FASTER AIR MEANS", "MORE LIFT, SO THE", "TOP GETS PUSHED", "HARDER."], 370))
    return dict(cam=cam, objs=objs, shadows=False, light=(0.45, 0.85, 0.65), post=post,
                fog=(40, 160), tile=3.0, cloud_dx=-t * 0.35, ground_z=-28)


def s5(t):
    lay = math.radians(8)
    spin = 2 * math.pi * 0.42 * (t + 9.5) + 0.5
    yaw = math.radians(62) * sstep(4.8, 8.6, t)
    left0 = np.array([0, 1.0, 0])
    fwd0 = np.array([1.0, 0, 0])
    Ry = rot_z(yaw)
    R, n = boom_frame(Ry @ fwd0, Ry @ left0, lay, spin)
    objs = [boom_at(R, (0, 0, 0), 1.25)]
    upv = nrm(np.cross(Ry @ fwd0, n))
    rr = 0.52
    Pt, Pb = upv * rr, -upv * rr
    gL = 1.0 - sstep(4.0, 4.4, t) * 0.0
    objs.append(arrow(Pt, n, 0.85, CYAN, r=0.032))
    objs.append(arrow(Pb, n, 0.25, CYAN, r=0.032))
    # ghost: the tipping that would happen without spin
    gT = sstep(1.0, 1.4, t) * (1 - sstep(4.2, 4.6, t))
    if gT > 0:
        tip = math.radians(38) * sstep(1.4, 3.4, t)
        Rg = rot_axis((-1, 0, 0), tip) @ R
        objs.append(boom_at(Rg, (0, 0, 0), 1.25, GHOST))
        am = arc_arrow_mesh(0.78, math.radians(70), math.radians(70 + 70 * min(1, gT * 1.0)), r=0.03, mat=MAGENTA)
        # arc in the y-z plane: local x->y, local y->z, local z->x
        Rp = np.array([[0, 0, 1.0], [1.0, 0, 0], [0, 1.0, 0]])
        # arc from near +z (top) toward +y
        am = arc_arrow_mesh(0.8, math.radians(100), math.radians(100 - 65 * gT), r=0.03, mat=MAGENTA)
        objs.append(xform(am, Rp, (0.0, 0, 0)))
    gY = sstep(4.6, 5.0, t)
    if gY > 0:
        am = arc_arrow_mesh(0.72, math.radians(5), math.radians(5 + 125 * gY), r=0.03, mat=GREEN)
        objs.append(xform(am, None, (0, 0, 0.72)))
        objs.append(arrow((0, 0, 0), n, 0.62, GREEN, r=0.03))
    cam = spin_cam(t, 1.5 * sstep(4.0, 5.4, t), math.radians(32) * sstep(4.8, 8.6, t))
    post = [wind(t + 9.5, 4)]
    post.append(label3d(t, 1.6, 4.4, (0.0, 0.85, 0.75), "TIP?", (255, 150, 220)))
    post.append(label3d(t, 5.4, 9.6, (0.72 * math.cos(math.radians(70)), 0.72 * math.sin(math.radians(70)), 0.72), "TURNS LEFT", (190, 255, 150), dy=-12))
    post.append(label3d(t, 6.0, 9.6, n * 0.66, "SPIN AXIS", (190, 255, 150), dy=10))
    post.append(text_block(t, 0.0, 4.4, ["THAT UNEVEN PUSH", "TRIES TO TIP IT", "OVER..."], 34))
    post.append(text_block(t, 4.4, 9.6, ["...BUT SPINNING", "THINGS DON'T TIP.", ("THEY TURN.", 2, TXT_Y)], 34))
    post.append(text_block(t, 5.6, 9.6, [("LIKE A SPINNING TOP:", 1, TXT_DIM), ("GYROSCOPIC PRECESSION", 1, TXT_DIM)], 425))
    return dict(cam=cam, objs=objs, shadows=False, light=(0.45, 0.85, 0.65), post=post,
                fog=(40, 160), tile=3.0, cloud_dx=-(t + 9.5) * 0.35, ground_z=-28)


# ----- S6: overhead loop with strobe ---------------------------------------

S6_R = 5.0


def s6_flight(tau):
    psi = -math.pi / 2 + 2 * math.pi * (0.55 * tau + 0.45 * (1 - (1 - tau) ** 2))
    p = np.array([S6_R * math.cos(psi), S6_R * math.sin(psi), 1.7 + 0.9 * math.sin(math.pi * tau)])
    hd = np.array([-math.sin(psi), math.cos(psi), 0])
    lf = np.array([-math.cos(psi), -math.sin(psi), 0])
    return p, hd, lf, psi


def s6(t):
    T0, TF = 0.4, 6.4
    tau = clamp((t - T0) / TF)
    body, hands = thrower(np.array([0.05, -S6_R - 0.45, 0]), -math.pi / 2,
                          0.35 if tau < 0.97 else math.pi / 2, 0.2 if tau < 0.97 else math.pi / 2, 1.0)
    objs = [body]
    p, hd, lf, psi = s6_flight(tau)
    lay = math.radians(40)
    R, n = boom_frame(hd, lf, lay, 2 * math.pi * 2.5 * t)
    objs.append(boom_at(R, p, 1.7))
    # strobe ghosts every 45 deg with lift arrows toward the centre
    ghost_lbl = []
    for k in range(1, 8):
        tk = None
        # find tau where psi passes -pi/2 + k*pi/4
        target = -math.pi / 2 + k * math.pi / 4
        lo, hi = 0.0, 1.0
        for _ in range(30):
            mid = (lo + hi) / 2
            if s6_flight(mid)[3] < target:
                lo = mid
            else:
                hi = mid
        tk = lo
        if tau >= tk:
            pk, hk, lk, _ = s6_flight(tk)
            Rk, nk = boom_frame(hk, lk, lay, 1.3 * k)
            objs.append(boom_at(Rk, pk, 1.7, GHOST))
            ga = sstep(0, 0.12, tau - tk)
            objs.append(arrow(pk + np.array([0, 0, 0.0]), lk, 1.5 * ga + 0.01, CYAN, r=0.07))
            ghost_lbl.append(pk + lk * 1.9)
    eye = np.array([0.0, -S6_R - 10.5, 14.5])
    tgt = np.array([0.0, 1.4, 0.0])
    cam = Cam(eye, tgt, fov=54)
    taus = np.linspace(0, tau, max(2, int(tau * 260)))
    trail = np.array([s6_flight(q)[0] for q in taus])

    def draw_trail(img, ctx):
        if len(trail) < 2:
            return
        pts = poly_points(trail, 0.08)
        sel = (np.arange(len(pts)) // 3) % 2 == 0
        plot_points(img, ctx, pts[sel], (255, 240, 170), 1, depth=True)
        # ground shadow of path
        g = pts.copy()
        g[:, 2] = 0.0
        plot_points(img, ctx, g[sel], (30, 60, 36), 1, depth=True)
    post = [draw_trail]
    if ghost_lbl:
        post.append(label3d(t, 0, 99, ghost_lbl[0] + np.array([0.0, 0, 0.3]), "LIFT", TXT_C))
    post.append(text_block(t, 0.2, 3.8, ["SO IT KEEPS", "TURNING, ALL", "FLIGHT LONG..."], 34))
    post.append(text_block(t, 3.8, 8.2, ["...SO ITS LIFT", "ALWAYS POINTS IN,", "BENDING THE PATH", ("INTO A CIRCLE.", 2, TXT_Y)], 34))
    return dict(cam=cam, objs=objs, shadows=True, light=(-0.5, -0.55, 0.8), post=post,
                tile=1.0, fog=(30, 70))


# ----- S7: the number -------------------------------------------------------

D_REC = 238.0


def s7_path(tau):
    y = D_REC * math.sin(math.pi * tau) ** 1.15
    x = 24.0 * math.sin(2 * math.pi * tau)
    z = 1.8 + 12 * math.sin(math.pi * tau) ** 2
    return np.array([x, y, z])


def s7(t):
    T0, TF = 0.6, 5.2
    tau = clamp((t - T0) / TF)
    th = math.pi / 2 + 0.35 if t < 0.5 else (0.35 if tau < 0.98 else math.pi / 2)
    body, hands = thrower(np.zeros(3), 0.0, th, 0.2 if tau < 0.98 else math.pi / 2, 1.0)
    objs = [body]
    p = s7_path(tau)
    flags = []
    for d in (50, 100, 150, 200):
        objs.append(box((-9, d, 1.0), (0.4, 0.4, 2.0), WHITE))
        objs.append(box((9, d, 1.0), (0.4, 0.4, 2.0), WHITE))
    objs.append(box((0, D_REC, 3.0), (0.6, 0.6, 6.0), WHITE))
    objs.append(box((1.6, D_REC, 5.2), (2.6, 0.2, 1.6), RED))
    grow = sstep(0.0, 0.5, t)
    eye = np.array([3.5, -13.0, 7.5 + 4.0 * grow])
    tgt = np.array([0.0, 60.0 + 20 * grow, 0.0])
    cam = Cam(eye, tgt, fov=50)
    taus = np.linspace(0, tau, max(2, int(tau * 600)))
    trail = np.array([s7_path(q) for q in taus])

    def extra(img, ctx):
        # field lines across at markers
        for d in (50, 100, 150, 200):
            xs = np.linspace(-9, 9, 120)
            P = np.stack([xs, np.full_like(xs, d), np.zeros_like(xs)], 1)
            plot_points(img, ctx, P, (210, 230, 200), 1)
        if len(trail) > 1:
            pts = poly_points(trail, 0.4)
            sel = (np.arange(len(pts)) // 4) % 2 == 0
            plot_points(img, ctx, pts[sel], (255, 236, 150), 1)
            g = pts.copy()
            g[:, 2] = 0
            plot_points(img, ctx, g[sel], (25, 55, 32), 1)
        if t > T0 and tau < 0.995:
            plot_points(img, ctx, [p], (255, 120, 60), 3, depth=False)
            plot_points(img, ctx, [p], (255, 250, 220), 1, depth=False)
        # distance labels
        for d in (50, 100, 150, 200):
            sx, sy, iz = ctx['cam'].p1((-11.5, d, 0.5))
            if iz > 0:
                draw_text(img, str(d), int(sx) - text_width(str(d), 1) - 2, int(sy) - 3, 1, TXT_DIM)
        sx, sy, iz = ctx['cam'].p1((0, D_REC, 7.2))
        if iz > 0 and t > 1.2:
            s = "238 m"
            draw_text(img, s, int(sx) - text_width(s, 1) // 2, int(sy) - 10, 1, TXT_Y)
    post = [extra]
    post.append(text_block(t, 0.3, 99, [("238 m", 6, TXT_Y)], 30, cps=12))
    post.append(text_block(t, 1.0, 99, ["FARTHEST A", "BOOMERANG HAS", "FLOWN OUT AND", "STILL COME BACK"], 92, cps=30))
    post.append(text_block(t, 2.4, 99, [("WORLD RECORD - MANUEL SCHÜTZ, 1999", 1, TXT_DIM),
                                        ("SOURCE: GUINNESS WORLD RECORDS", 1, TXT_DIM)], 432, cps=40))
    return dict(cam=cam, objs=objs, shadows=True, light=(-0.4, -0.6, 0.7), post=post,
                tile=10.0, fog=(70, 330))


# ----------------------------------------------------------------------------
# timeline
# ----------------------------------------------------------------------------

SCENES = [
    (0.0, 5.0, s1),
    (5.0, 14.5, s2),
    (14.5, 23.5, s3),
    (23.5, 33.0, s4),
    (33.0, 42.5, s5),
    (42.5, 50.5, s6),
    (50.5, 57.5, s7),
    (57.5, 60.0, s8),
]
XFADE = 0.35


def render_time(T):
    idx = 0
    for i, (a, b, fn) in enumerate(SCENES):
        if a <= T < b or (i == len(SCENES) - 1 and T >= a):
            idx = i
            break
    a, b, fn = SCENES[idx]
    img = render_shot(fn(T - a))
    # pixel dissolve into the next scene near the end
    if idx + 1 < len(SCENES) and T > b - XFADE:
        a2, b2, fn2 = SCENES[idx + 1]
        img2 = render_shot(fn2(T - a2 if T >= a2 else 0.0))
        k = (T - (b - XFADE)) / XFADE
        m = BAYER < k
        img[m] = img2[m]
    return img


def upscale(img):
    a = np.clip(img + 0.5, 0, 255).astype(np.uint8)
    return np.repeat(np.repeat(a, SCALE, 0), SCALE, 1)


def save_png(img, path):
    from PIL import Image
    Image.fromarray(upscale(img)).save(path)


def encode(out_path, f0=0, f1=NFRAMES):
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W * SCALE}x{H * SCALE}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-tune", "animation",
           "-pix_fmt", "yuv420p", "-r", str(FPS), out_path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(f0, f1):
        T = f / FPS
        p.stdin.write(upscale(render_time(T)).tobytes())
        if f % 120 == 0:
            print(f"{out_path}: frame {f}/{f1}", flush=True)
    p.stdin.close()
    p.wait()


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "still":
        os.makedirs("stills", exist_ok=True)
        for a in sys.argv[2:]:
            T = float(a)
            save_png(render_time(T), f"stills/t_{T:05.2f}.png")
            print("saved", T)
    elif len(sys.argv) > 1 and sys.argv[1] == "segment":
        f0, f1, out = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
        encode(out, f0, f1)
    else:
        encode("film.mp4")
