"""Tiny software 3D renderer that outputs lit, banded, dithered pixel art.

Everything (meshes, sky, ground, text) is generated procedurally in code.
"""
import math
import numpy as np
from numba import njit

W, H = 180, 320  # internal pixel grid (upscaled x6 -> 1080x1920)


# ----------------------------------------------------------------------------
# math helpers
# ----------------------------------------------------------------------------
def nrm(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], float)


def ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], float)


def rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def rot_from_to(a, b):
    a, b = nrm(a), nrm(b)
    v = np.cross(a, b)
    c = float(np.dot(a, b))
    if c < -0.99999:
        p = np.cross(a, [1, 0, 0])
        if np.linalg.norm(p) < 1e-6:
            p = np.cross(a, [0, 0, 1])
        p = nrm(p)
        return 2 * np.outer(p, p) - np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K * (1.0 / (1.0 + c))


def clamp01(x):
    return min(1.0, max(0.0, x))


def seg(t, a, b):
    return clamp01((t - a) / (b - a))


def smooth(x):
    x = clamp01(x)
    return x * x * (3 - 2 * x)


def ease_out(x):
    x = clamp01(x)
    return 1 - (1 - x) ** 3


def ease_io(x):
    x = clamp01(x)
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


# ----------------------------------------------------------------------------
# materials: each gets a 7-step hue-shifted ramp (shadow -> highlight -> spec)
# ----------------------------------------------------------------------------
MAT = dict(
    WOOD=(1, (204, 122, 64), 1), PAINT_Y=(2, (246, 196, 58), 1), PAINT_T=(3, (36, 168, 172), 1),
    PAINT_R=(4, (214, 62, 58), 1), SKIN=(5, (232, 168, 126), 0), SHIRT=(6, (64, 112, 206), 0),
    PANTS=(7, (62, 62, 96), 0), HAIR=(8, (72, 46, 36), 0), A_RED=(9, (238, 72, 60), 1),
    A_YEL=(10, (252, 208, 66), 1), A_BLUE=(11, (82, 172, 250), 1), LEAF=(12, (72, 146, 74), 0),
    TRUNK=(13, (124, 82, 52), 0), MOUNT=(14, (118, 128, 178), 0), WHITE=(15, (236, 236, 242), 1),
    A_GREEN=(16, (96, 222, 120), 1), SHOE=(17, (52, 40, 44), 0), WOOD_L=(18, (228, 168, 108), 0),
    ROCK=(19, (150, 146, 150), 0), POST=(20, (240, 240, 236), 0),
)
for k, v in MAT.items():
    globals()[k] = v[0]
NMAT = 24


def _mix(a, b, t):
    return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t


def make_ramp(base):
    base = np.asarray(base, float)
    k0 = _mix(base * 0.28, (34, 22, 72), 0.55)
    k1 = base
    k2 = np.clip(_mix(base * 1.18 + 18, (255, 246, 214), 0.30), 0, 255)
    out = []
    for i in range(6):
        if i <= 3:
            out.append(_mix(k0, k1, i / 3))
        else:
            out.append(_mix(k1, k2, (i - 3) / 2))
    out.append(_mix(k2, (255, 255, 250), 0.65))
    return np.clip(np.array(out), 0, 255)


RAMPS = np.zeros((NMAT, 7, 3))
SPEC = np.zeros(NMAT, bool)
for k, (i, col, sp) in MAT.items():
    RAMPS[i] = make_ramp(col)
    SPEC[i] = bool(sp)
OUTLINE = RAMPS[:, 0, :] * 0.55


# ----------------------------------------------------------------------------
# dithering
# ----------------------------------------------------------------------------
def _bayer(n):
    m = np.array([[0, 2], [3, 1]])
    while m.shape[0] < n:
        m = np.block([[4 * m, 4 * m + 2], [4 * m + 3, 4 * m + 1]])
    return m


B8 = (_bayer(8) + 0.5) / 64.0
BAYER = np.tile(B8, (H // 8 + 1, W // 8 + 1))[:H, :W]
B4 = (_bayer(4) + 0.5) / 16.0
BAYER4 = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W]


def dissolve(a, b, p):
    """Ordered-dither dissolve from image a to image b."""
    m = BAYER < p
    out = a.copy()
    out[m] = b[m]
    return out


# ----------------------------------------------------------------------------
# meshes
# ----------------------------------------------------------------------------
class Mesh:
    __slots__ = ("V", "N", "F", "M")

    def __init__(self, V, N, F, M):
        self.V = np.asarray(V, float)
        self.N = np.asarray(N, float)
        self.F = np.asarray(F, np.int64).reshape(-1, 3)
        self.M = np.asarray(M, np.int64).reshape(-1)


def face_normals(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    l = np.linalg.norm(n, axis=1, keepdims=True)
    l[l == 0] = 1
    return n / l


def vertex_normals(V, F):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, F[:, k], fn)
    l = np.linalg.norm(N, axis=1, keepdims=True)
    l[l == 0] = 1
    return N / l


def flat_mesh(V, F, M):
    V = np.asarray(V, float)
    F = np.asarray(F, np.int64).reshape(-1, 3)
    V2 = V[F].reshape(-1, 3)
    F2 = np.arange(len(V2)).reshape(-1, 3)
    N2 = np.repeat(face_normals(V, F), 3, axis=0)
    M = np.broadcast_to(np.asarray(M), (len(F),))
    return Mesh(V2, N2, F2, M)


def merge(ms):
    V, N, F, M = [], [], [], []
    off = 0
    for m in ms:
        V.append(m.V); N.append(m.N); F.append(m.F + off); M.append(m.M)
        off += len(m.V)
    return Mesh(np.concatenate(V), np.concatenate(N), np.concatenate(F), np.concatenate(M))


def transform(m, R=np.eye(3), t=(0, 0, 0), s=1.0):
    return Mesh(m.V * s @ R.T + np.asarray(t, float), m.N @ R.T, m.F, m.M)


def box(x0, x1, y0, y1, z0, z1, mat):
    P = np.array([[x, y, z] for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], float)
    quads = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    F = []
    for q in quads:
        F += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    return flat_mesh(P, F, mat)


def cylinder(r0, r1, h, n, mat, smooth_sides=True, caps=True, y0=0.0, cap_mat=None):
    a = np.arange(n) * 2 * math.pi / n
    c, s = np.cos(a), np.sin(a)
    ring0 = np.stack([r0 * c, np.full(n, y0), r0 * s], 1)
    ring1 = np.stack([r1 * c, np.full(n, y0 + h), r1 * s], 1)
    V = np.concatenate([ring0, ring1])
    F = []
    for i in range(n):
        j = (i + 1) % n
        F += [(i, j, n + j), (i, n + j, n + i)]
    F = np.array(F)
    slope = (r0 - r1) / h
    if smooth_sides:
        nn = np.stack([c, np.full(n, slope), s], 1)
        nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        side = Mesh(V, np.concatenate([nn, nn]), F, np.full(len(F), mat))
    else:
        side = flat_mesh(V, F, mat)
    parts = [side]
    if caps:
        cm = mat if cap_mat is None else cap_mat
        for ring, yy, sg, rr in ((ring0, y0, -1, r0), (ring1, y0 + h, 1, r1)):
            if rr <= 0:
                continue
            Vc = np.concatenate([ring, [[0, yy, 0]]])
            Fc = [(i, (i + 1) % n, n) for i in range(n)]
            parts.append(Mesh(Vc, np.tile([0, sg, 0], (n + 1, 1)), Fc, np.full(n, cm)))
    return merge(parts)


def tube(P, r, n, mat, head=0.0, head_r=None):
    """Tube along polyline P (k,3), optional cone arrow head at the end."""
    P = np.asarray(P, float)
    k = len(P)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    a0 = np.cross(T[0], [0, 1, 0])
    if np.linalg.norm(a0) < 1e-3:
        a0 = np.cross(T[0], [1, 0, 0])
    Nn = [nrm(a0)]
    for i in range(1, k):
        v = Nn[-1] - T[i] * np.dot(Nn[-1], T[i])
        Nn.append(nrm(v))
    Nn = np.array(Nn)
    Bn = np.cross(T, Nn)
    ang = np.arange(n) * 2 * math.pi / n
    V, Nv = [], []
    for i in range(k):
        for a in ang:
            d = math.cos(a) * Nn[i] + math.sin(a) * Bn[i]
            V.append(P[i] + r * d)
            Nv.append(d)
    F = []
    for i in range(k - 1):
        for j in range(n):
            jj = (j + 1) % n
            a, b, c, d = i * n + j, i * n + jj, (i + 1) * n + jj, (i + 1) * n + j
            F += [(a, b, c), (a, c, d)]
    parts = [Mesh(V, Nv, F, np.full(len(F), mat))]
    if head > 0:
        hr = head_r if head_r else r * 2.4
        cone = cylinder(hr, 0.0, head, n, mat)
        parts.append(transform(cone, rot_from_to([0, 1, 0], T[-1]), P[-1]))
    return merge(parts)


def arrow(p0, p1, r, mat, n=10):
    p0 = np.asarray(p0, float)
    d = np.asarray(p1, float) - p0
    L = float(np.linalg.norm(d))
    if L < 1e-4:
        return None
    head = min(L * 0.5, r * 5.0)
    shaft = cylinder(r, r, max(L - head, 1e-3), n, mat)
    cone = cylinder(r * 2.5, 0.0, head, n, mat, y0=L - head)
    m = merge([shaft, cone])
    return transform(m, rot_from_to([0, 1, 0], d / L), p0)


# ----------------------------------------------------------------------------
# camera
# ----------------------------------------------------------------------------
class Cam:
    def __init__(self, eye, target, fovy=50.0, upw=(0, 1, 0)):
        self.eye = np.asarray(eye, float)
        self.fwd = nrm(np.asarray(target, float) - self.eye)
        self.right = nrm(np.cross(self.fwd, upw))
        self.up = np.cross(self.right, self.fwd)
        self.f = (H / 2) / math.tan(math.radians(fovy) / 2)

    def project(self, P):
        P = np.atleast_2d(np.asarray(P, float))
        d = P - self.eye
        z = d @ self.fwd
        x = d @ self.right
        y = d @ self.up
        iz = np.where(z > 0.05, 1.0 / np.maximum(z, 1e-9), -1.0)
        return W / 2 + self.f * x * iz, H / 2 - self.f * y * iz, iz

    def p2(self, p):
        sx, sy, iz = self.project(p)
        return float(sx[0]), float(sy[0]), (1 / iz[0] if iz[0] > 0 else -1)

    def ray_dirs(self):
        xs = (np.arange(W) + 0.5 - W / 2) / self.f
        ys = (np.arange(H) + 0.5 - H / 2) / self.f
        X, Y = np.meshgrid(xs, ys)
        return (self.fwd[None, None, :] + X[..., None] * self.right[None, None, :]
                - Y[..., None] * self.up[None, None, :])


# ----------------------------------------------------------------------------
# rasterizers (numba)
# ----------------------------------------------------------------------------
@njit(cache=True)
def raster(sx, sy, iz, N, F, Mf, Of, zbuf, nbuf, mbuf, obuf):
    Hh, Ww = zbuf.shape
    for t in range(F.shape[0]):
        a = F[t, 0]; b = F[t, 1]; c = F[t, 2]
        if iz[a] <= 0 or iz[b] <= 0 or iz[c] <= 0:
            continue
        x0 = sx[a]; y0 = sy[a]; x1 = sx[b]; y1 = sy[b]; x2 = sx[c]; y2 = sy[c]
        A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(A) < 1e-12:
            continue
        minx = max(int(math.floor(min(x0, min(x1, x2)))), 0)
        maxx = min(int(math.ceil(max(x0, max(x1, x2)))), Ww - 1)
        miny = max(int(math.floor(min(y0, min(y1, y2)))), 0)
        maxy = min(int(math.ceil(max(y0, max(y1, y2)))), Hh - 1)
        if minx > maxx or miny > maxy:
            continue
        invA = 1.0 / A
        for y in range(miny, maxy + 1):
            fy = y + 0.5
            for x in range(minx, maxx + 1):
                fx = x + 0.5
                w0 = ((x1 - fx) * (y2 - fy) - (x2 - fx) * (y1 - fy)) * invA
                w1 = ((fx - x0) * (y2 - y0) - (x2 - x0) * (fy - y0)) * invA
                w2 = 1.0 - w0 - w1
                if w0 < 0 or w1 < 0 or w2 < 0:
                    continue
                q0 = w0 * iz[a]; q1 = w1 * iz[b]; q2 = w2 * iz[c]
                s = q0 + q1 + q2
                z = 1.0 / s
                if z < zbuf[y, x]:
                    zbuf[y, x] = z
                    for k in range(3):
                        nbuf[y, x, k] = (q0 * N[a, k] + q1 * N[b, k] + q2 * N[c, k]) / s
                    mbuf[y, x] = Mf[t]
                    obuf[y, x] = Of[t]


@njit(cache=True)
def raster_mask(sx, sy, iz, F, mask):
    Hh, Ww = mask.shape
    for t in range(F.shape[0]):
        a = F[t, 0]; b = F[t, 1]; c = F[t, 2]
        if iz[a] <= 0 or iz[b] <= 0 or iz[c] <= 0:
            continue
        x0 = sx[a]; y0 = sy[a]; x1 = sx[b]; y1 = sy[b]; x2 = sx[c]; y2 = sy[c]
        A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(A) < 1e-12:
            continue
        minx = max(int(math.floor(min(x0, min(x1, x2)))), 0)
        maxx = min(int(math.ceil(max(x0, max(x1, x2)))), Ww - 1)
        miny = max(int(math.floor(min(y0, min(y1, y2)))), 0)
        maxy = min(int(math.ceil(max(y0, max(y1, y2)))), Hh - 1)
        invA = 1.0 / A
        for y in range(miny, maxy + 1):
            fy = y + 0.5
            for x in range(minx, maxx + 1):
                fx = x + 0.5
                w0 = ((x1 - fx) * (y2 - fy) - (x2 - fx) * (y1 - fy)) * invA
                w1 = ((fx - x0) * (y2 - y0) - (x2 - x0) * (fy - y0)) * invA
                if w0 < 0 or w1 < 0 or w0 + w1 > 1.0:
                    continue
                mask[y, x] = True


# ----------------------------------------------------------------------------
# environment: sky, clouds, ground
# ----------------------------------------------------------------------------
SKY_TOP = np.array([46, 78, 162.0])
SKY_MID = np.array([104, 158, 224.0])
SKY_HOR = np.array([236, 208, 172.0])
FOG = np.array([214, 206, 196.0])
LIGHT = nrm([-0.40, 0.82, 0.42])
FILL = nrm([0.45, 0.2, -0.85])

CLOUDS = [(-0.25, 0.30, 0.20), (0.45, 0.42, 0.16), (1.2, 0.22, 0.24), (2.0, 0.36, 0.18),
          (2.8, 0.25, 0.22), (3.6, 0.40, 0.15), (4.4, 0.20, 0.25), (5.3, 0.33, 0.19),
          (0.15, 0.62, 0.13), (1.6, 0.58, 0.12), (3.2, 0.66, 0.14), (4.9, 0.55, 0.12)]
PUFFS = [(0.0, 0.0, 1.0), (-0.95, -0.25, 0.68), (0.95, -0.3, 0.62), (0.45, 0.38, 0.62),
         (-0.45, 0.32, 0.56), (1.6, -0.45, 0.4), (-1.55, -0.45, 0.42)]


def sky_color(d, t=0.0):
    """d: (...,3) normalized directions -> colors"""
    el = d[..., 1]
    u = np.clip(el / 0.75, 0, 1) ** 0.7
    lv = u * 9.0 + BAYER[:d.shape[0], :d.shape[1]] - 0.5
    q = np.clip(np.floor(lv + 0.5), 0, 9) / 9.0
    q = q[..., None]
    c = np.where(q < 0.35, _mix(SKY_HOR, SKY_MID, q / 0.35), _mix(SKY_MID, SKY_TOP, (q - 0.35) / 0.65))
    # clouds
    az = np.arctan2(d[..., 0], -d[..., 2])
    elv = np.arcsin(np.clip(el, -1, 1))
    for (a0, e0, w) in CLOUDS:
        a0 = a0 + t * 0.012
        du = (np.mod(az - a0 + math.pi, 2 * math.pi) - math.pi) / w
        dv = (elv - e0) / (w * 0.42)
        if not np.any((np.abs(du) < 2.2) & (np.abs(dv) < 1.6)):
            continue
        inside = np.zeros(el.shape, bool)
        for (px, py, pr) in PUFFS:
            inside |= (du - px) ** 2 + (dv - py) ** 2 < pr * pr
        inside &= dv > -0.62
        lit = dv + 0.25 * BAYER[:d.shape[0], :d.shape[1]] > -0.05
        cc = np.where(lit[..., None], np.array([252, 250, 246.0]), np.array([206, 202, 232.0]))
        c = np.where(inside[..., None], cc, c)
    return c


TILE = 2.0


def ground_color(P, dist, shadow, t_scroll=0.0):
    gx = np.floor(P[..., 0] / TILE).astype(np.int64)
    gz = np.floor(P[..., 2] / TILE).astype(np.int64)
    h = (gx * 73856093 ^ gz * 19349663) & 1023
    checker = ((gx + gz) & 1).astype(float)
    var = (h % 3) / 2.0
    contrast = np.clip(1 - dist / 70.0, 0, 1)
    dith = BAYER[:P.shape[0], :P.shape[1]]
    pick = (checker * 0.7 + var * 0.3) * contrast
    lvl = np.floor(pick * 2.99 + dith * 0.9)
    pal = np.array([[90, 160, 76], [100, 174, 82], [112, 186, 88], [118, 192, 92.0]])
    c = pal[np.clip(lvl, 0, 3).astype(int)]
    # speckles of grass up close
    hx = np.floor(P[..., 0] / 0.35).astype(np.int64)
    hz = np.floor(P[..., 2] / 0.35).astype(np.int64)
    sp = ((hx * 92837111 ^ hz * 689287499) & 255) < 14
    sp &= dist < 22
    c = np.where(sp[..., None], np.array([140, 206, 104.0]), c)
    sp2 = ((hx * 31337 ^ hz * 77777) & 255) < 10
    sp2 &= dist < 22
    c = np.where(sp2[..., None], np.array([70, 132, 70.0]), c)
    shc = np.array([58, 104, 92.0])
    c = np.where(shadow[..., None], c * 0.45 + shc * 0.55, c)
    return c


def apply_fog(c, dist, dith, start=35.0, span=700.0, maxf=0.9):
    ff = np.clip((dist - start) / span, 0, maxf)
    q = np.floor(ff * 8 + dith) / 8.0
    return c * (1 - q[..., None]) + FOG * q[..., None]


# ----------------------------------------------------------------------------
# main render
# ----------------------------------------------------------------------------
class Frame:
    def __init__(self, img, z, o, cam):
        self.img, self.z, self.o, self.cam = img, z, o, cam


def render(cam, items, ground=True, gy=0.0, sky=True, t=0.0, bg=None, fog=True, light=LIGHT,
           outline=True):
    """items: list of (mesh, R, pos, scale, oid, casts_shadow)."""
    Vs, Ns, Fs, Ms, Os, SV, SF = [], [], [], [], [], [], []
    off = soff = 0
    for it in items:
        m, R, p, s, oid, sh = it
        if m is None:
            continue
        V = m.V * s @ R.T + np.asarray(p, float)
        Vs.append(V); Ns.append(m.N @ R.T); Fs.append(m.F + off); Ms.append(m.M)
        Os.append(np.full(len(m.F), oid, np.int64))
        off += len(V)
        if sh and ground:
            SV.append(V); SF.append(m.F + soff); soff += len(V)
    zbuf = np.full((H, W), np.inf)
    nbuf = np.zeros((H, W, 3))
    mbuf = np.zeros((H, W), np.int64)
    obuf = np.full((H, W), -1, np.int64)
    if Vs:
        V = np.concatenate(Vs); N = np.concatenate(Ns); F = np.concatenate(Fs)
        sx, sy, iz = cam.project(V)
        raster(sx, sy, iz, N, F, np.concatenate(Ms), np.concatenate(Os), zbuf, nbuf, mbuf, obuf)

    D = cam.ray_dirs()
    Dn = D / np.linalg.norm(D, axis=2, keepdims=True)
    img = np.zeros((H, W, 3))
    empty = obuf < 0
    if sky:
        img[:] = sky_color(Dn, t)
    elif bg is not None:
        img[:] = bg
    if ground:
        down = D[..., 1] < -1e-6
        tg = np.where(down, (gy - cam.eye[1]) / np.where(down, D[..., 1], -1), np.inf)
        tg = np.where(tg > 0, tg, np.inf)
        gmask = empty & np.isfinite(tg)
        P = cam.eye[None, None, :] + D * np.where(gmask, tg, 0.0)[..., None]
        shadow = np.zeros((H, W), bool)
        if SV:
            SVc = np.concatenate(SV)
            L = light
            k = (SVc[:, 1] - gy) / L[1]
            G = SVc - L[None, :] * k[:, None]
            G[:, 1] = gy + 0.01
            ssx, ssy, siz = cam.project(G)
            raster_mask(ssx, ssy, siz, np.concatenate(SF), shadow)
        gc = ground_color(P, np.where(gmask, tg, 0), shadow)
        gc = apply_fog(gc, np.where(gmask, tg * np.linalg.norm(D, axis=2), 0), BAYER)
        img[gmask] = gc[gmask]
        zbuf = np.where(gmask, tg, zbuf)
        obuf = np.where(gmask, 0, obuf)

    om = obuf >= 1
    if np.any(om):
        n = nbuf[om]
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        v = Dn[om]
        flip = np.sum(n * v, axis=1) > 0
        n[flip] *= -1
        diff = np.clip(n @ light, 0, 1)
        amb = 0.30 + 0.12 * n[:, 1]
        fill = np.clip(n @ FILL, 0, 1)
        lev = amb + 0.80 * diff + 0.32 * fill
        idx = np.clip(np.floor(lev * 4.4 + BAYER[om]), 0, 5).astype(int)
        hv = light[None, :] - v
        hv /= np.linalg.norm(hv, axis=1, keepdims=True)
        sp = np.clip(np.sum(n * hv, axis=1), 0, 1) ** 36
        mat = mbuf[om]
        idx = np.where(SPEC[mat] & (sp > 0.55), 6, idx)
        col = RAMPS[mat, idx]
        if fog:
            dist = zbuf[om] * np.linalg.norm(D[om], axis=1)
            col = apply_fog(col[None], dist[None], BAYER[om][None], maxf=0.6)[0]
        img[om] = col
        if outline:
            # outline drawn on the pixel just OUTSIDE a nearer object (keeps thin parts coloured)
            zp = np.pad(zbuf, 1, constant_values=np.inf)
            op = np.pad(obuf, 1, constant_values=-1)
            mp = np.pad(mbuf, 1, constant_values=0)
            for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
                nz = zp[dy:dy + H, dx:dx + W]
                no = op[dy:dy + H, dx:dx + W]
                nm = mp[dy:dy + H, dx:dx + W]
                edge = (no >= 1) & (no != obuf) & (nz * 1.04 + 0.03 < zbuf) & (nz < 160)
                img[edge] = OUTLINE[nm[edge]]
    return Frame(img, zbuf, obuf, cam)


# ----------------------------------------------------------------------------
# 2D overlay drawing
# ----------------------------------------------------------------------------
FONT_SRC = {
    'A': ".###.|#...#|#...#|#####|#...#|#...#|#...#",
    'B': "####.|#...#|#...#|####.|#...#|#...#|####.",
    'C': ".###.|#...#|#....|#....|#....|#...#|.###.",
    'D': "####.|#...#|#...#|#...#|#...#|#...#|####.",
    'E': "#####|#....|#....|####.|#....|#....|#####",
    'F': "#####|#....|#....|####.|#....|#....|#....",
    'G': ".###.|#...#|#....|#.###|#...#|#...#|.####",
    'H': "#...#|#...#|#...#|#####|#...#|#...#|#...#",
    'I': ".###.|..#..|..#..|..#..|..#..|..#..|.###.",
    'J': "..###|...#.|...#.|...#.|...#.|#..#.|.##..",
    'K': "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#",
    'L': "#....|#....|#....|#....|#....|#....|#####",
    'M': "#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#",
    'N': "#...#|#...#|##..#|#.#.#|#..##|#...#|#...#",
    'O': ".###.|#...#|#...#|#...#|#...#|#...#|.###.",
    'P': "####.|#...#|#...#|####.|#....|#....|#....",
    'Q': ".###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#",
    'R': "####.|#...#|#...#|####.|#.#..|#..#.|#...#",
    'S': ".####|#....|#....|.###.|....#|....#|####.",
    'T': "#####|..#..|..#..|..#..|..#..|..#..|..#..",
    'U': "#...#|#...#|#...#|#...#|#...#|#...#|.###.",
    'V': "#...#|#...#|#...#|#...#|#...#|.#.#.|..#..",
    'W': "#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.",
    'X': "#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#",
    'Y': "#...#|#...#|.#.#.|..#..|..#..|..#..|..#..",
    'Z': "#####|....#|...#.|..#..|.#...|#....|#####",
    '0': ".###.|#...#|#..##|#.#.#|##..#|#...#|.###.",
    '1': "..#..|.##..|..#..|..#..|..#..|..#..|.###.",
    '2': ".###.|#...#|....#|...#.|..#..|.#...|#####",
    '3': "####.|....#|....#|.###.|....#|....#|####.",
    '4': "...#.|..##.|.#.#.|#..#.|#####|...#.|...#.",
    '5': "#####|#....|####.|....#|....#|#...#|.###.",
    '6': "..##.|.#...|#....|####.|#...#|#...#|.###.",
    '7': "#####|....#|...#.|..#..|.#...|.#...|.#...",
    '8': ".###.|#...#|#...#|.###.|#...#|#...#|.###.",
    '9': ".###.|#...#|#...#|.####|....#|...#.|.##..",
    '.': ".....|.....|.....|.....|.....|.##..|.##..",
    ',': ".....|.....|.....|.....|.##..|..#..|.#...",
    ':': ".....|.##..|.##..|.....|.##..|.##..|.....",
    '?': ".###.|#...#|....#|...#.|..#..|.....|..#..",
    '!': "..#..|..#..|..#..|..#..|..#..|.....|..#..",
    '-': ".....|.....|.....|#####|.....|.....|.....",
    '+': ".....|..#..|..#..|#####|..#..|..#..|.....",
    '=': ".....|.....|#####|.....|#####|.....|.....",
    "'": "..#..|..#..|.#...|.....|.....|.....|.....",
    '(': "...#.|..#..|.#...|.#...|.#...|..#..|...#.",
    ')': ".#...|..#..|...#.|...#.|...#.|..#..|.#...",
    '/': "....#|....#|...#.|..#..|.#...|#....|#....",
    'm': ".....|.....|##.#.|#.#.#|#.#.#|#.#.#|#.#.#",
    '>': ".#...|..#..|...#.|....#|...#.|..#..|.#...",
    ' ': ".....|.....|.....|.....|.....|.....|.....",
}
FONT = {k: np.array([[ch == '#' for ch in row] for row in v.split('|')]) for k, v in FONT_SRC.items()}


def put(img, x, y, col):
    x, y = int(x), int(y)
    if 0 <= x < W and 0 <= y < H:
        img[y, x] = col


def rect(img, x0, y0, x1, y1, col):
    x0, y0 = max(int(x0), 0), max(int(y0), 0)
    x1, y1 = min(int(x1), W), min(int(y1), H)
    if x1 > x0 and y1 > y0:
        img[y0:y1, x0:x1] = col


def text_w(s, sc=1):
    return len(s) * 6 * sc - sc


def glyph_mask(s, sc=1):
    w = text_w(s, sc)
    m = np.zeros((7 * sc, max(w, 1)), bool)
    for i, ch in enumerate(s):
        g = FONT.get(ch, FONT.get(ch.upper(), FONT[' ']))
        g = np.kron(g, np.ones((sc, sc), bool))
        x = i * 6 * sc
        m[:, x:x + 5 * sc] |= g
    return m


def blit_mask(img, m, x, y, col):
    h, w = m.shape
    x, y = int(round(x)), int(round(y))
    ys, xs = np.nonzero(m)
    ys = ys + y; xs = xs + x
    ok = (ys >= 0) & (ys < H) & (xs >= 0) & (xs < W)
    img[ys[ok], xs[ok]] = col


def text(img, s, x, y, col=(250, 248, 240), sc=1, align='c', shadow=(20, 16, 44), outline=None,
         n_chars=None):
    if n_chars is not None:
        full = s
        s = s[:max(0, n_chars)]
        if align == 'c':
            x = x - text_w(full, sc) / 2
            align = 'l'
    if not s:
        return
    m = glyph_mask(s, sc)
    if align == 'c':
        x = x - m.shape[1] / 2
    elif align == 'r':
        x = x - m.shape[1]
    if outline is not None:
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)):
            blit_mask(img, m, x + dx, y + dy, outline)
    if shadow is not None:
        blit_mask(img, m, x + max(1, sc // 2), y + max(1, sc // 2), shadow)
    blit_mask(img, m, x, y, col)


def text3d(img, s, cx, y, sc, face_hi, face_lo, side, depth, outline=(18, 12, 40), n_chars=None):
    """Chunky extruded pixel text."""
    if n_chars is not None:
        s_full = s
        s = s[:max(0, n_chars)]
        x = cx - text_w(s_full, sc) / 2
    else:
        x = cx - text_w(s, sc) / 2
    if not s:
        return
    m = glyph_mask(s, sc)
    # outline around full extrusion
    for d in range(depth + 1):
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            blit_mask(img, m, x + d + dx, y + d + dy, outline)
    for d in range(depth, 0, -1):
        sh = np.asarray(side, float) * (0.75 + 0.25 * (depth - d) / max(depth, 1))
        blit_mask(img, m, x + d, y + d, sh)
    h = m.shape[0]
    top = m.copy(); top[h // 2:] = False
    bot = m.copy(); bot[:h // 2] = False
    blit_mask(img, top, x, y, face_hi)
    blit_mask(img, bot, x, y, face_lo)


def panel(img, x0, y0, x1, y1, border=(118, 128, 196)):
    x0, y0, x1, y1 = int(x0), int(y0), int(x1), int(y1)
    x0c, y0c, x1c, y1c = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
    if x1c <= x0c or y1c <= y0c:
        return
    reg = img[y0c:y1c, x0c:x1c]
    img[y0c:y1c, x0c:x1c] = reg * 0.22 + np.array([16, 16, 42.0]) * 0.78
    border = np.asarray(border, float)
    rect(img, x0 + 1, y0, x1 - 1, y0 + 1, border)
    rect(img, x0 + 1, y1 - 1, x1 - 1, y1, border * 0.7)
    rect(img, x0, y0 + 1, x0 + 1, y1 - 1, border * 0.85)
    rect(img, x1 - 1, y0 + 1, x1, y1 - 1, border * 0.85)


def caption(img, lines, t, t0, t1, y=12, cps=40.0, cols=None):
    if not (t0 <= t < t1):
        return
    n = int((t - t0) * cps)
    wmax = max(text_w(l) for l in lines)
    pw = wmax + 12
    ph = len(lines) * 10 + 7
    grow = min(1.0, (t - t0) / 0.12)
    cx = W // 2
    hw = int(pw / 2 * grow)
    panel(img, cx - hw, y, cx + hw + (pw % 2), y + ph)
    if grow < 1:
        return
    for i, l in enumerate(lines):
        col = (250, 248, 240) if cols is None else cols[i]
        text(img, l, cx, y + 4 + 10 * i, col, n_chars=n)
        n -= len(l)


def line(img, x0, y0, x1, y1, col):
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx = 1 if x0 < x1 else -1
    sy = 1 if y0 < y1 else -1
    err = dx + dy
    for _ in range(2000):
        put(img, x0, y0, col)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy; x0 += sx
        if e2 <= dx:
            err += dx; y0 += sy


def dot3d(fr, p, col, size=1, zbias=0.05):
    sx, sy, d = fr.cam.p2(p)
    if d <= 0:
        return
    x, y = int(sx), int(sy)
    for yy in range(y, y + size):
        for xx in range(x, x + size):
            if 0 <= xx < W and 0 <= yy < H and d < fr.z[yy, xx] + zbias:
                fr.img[yy, xx] = col


def label3d(fr, p, s, col, dy=-10, dx=0):
    sx, sy, d = fr.cam.p2(p)
    if d <= 0:
        return
    text(fr.img, s, sx + dx, sy + dy, col, outline=(20, 14, 40), shadow=None)
