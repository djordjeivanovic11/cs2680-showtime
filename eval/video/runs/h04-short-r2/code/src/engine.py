"""Tiny pixel-art 3D renderer.

Primitives (capsules + oriented ellipsoids) are ray-cast analytically into a
low-res G-buffer, then shaded with banded/dithered toon lighting and given
pixel outlines. Everything is drawn in code.
"""
import math
import numpy as np
from numba import njit

W, H = 270, 480          # internal resolution (upscaled 4x -> 1080x1920)
SCALE = 4

BAYER4 = (np.array([[0, 8, 2, 10],
                    [12, 4, 14, 6],
                    [3, 11, 1, 9],
                    [15, 7, 13, 5]], dtype=np.float64) + 0.5) / 16.0


# ---------------------------------------------------------------- camera
def look_at(pos, target, fov_deg=50.0, roll=0.0):
    pos = np.asarray(pos, float)
    f = np.asarray(target, float) - pos
    f /= np.linalg.norm(f)
    up = np.array([0.0, 1.0, 0.0])
    if abs(f @ up) > 0.999:
        up = np.array([0.0, 0.0, 1.0])
    r = np.cross(f, up); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    if roll:
        c, s = math.cos(roll), math.sin(roll)
        r, u = c * r + s * u, -s * r + c * u
    th = math.tan(math.radians(fov_deg) / 2)
    return np.concatenate([pos, r, u, f, [th]])


def project(cam, p):
    """World point -> (sx, sy, depth) in internal pixel coords."""
    p = np.asarray(p, float)
    d = p - cam[0:3]
    z = d @ cam[9:12]
    if z <= 1e-4:
        return None
    th = cam[12]
    x = (d @ cam[3:6]) / (z * th * (W / H))
    y = (d @ cam[6:9]) / (z * th)
    return ((x + 1) * 0.5 * W - 0.5, (1 - y) * 0.5 * H - 0.5, z)


# ---------------------------------------------------------------- kernels
@njit(cache=True, fastmath=True)
def _ray(cam, i, j, Wd, Hd):
    th = cam[12]
    asp = Wd / Hd
    x = ((i + 0.5) / Wd * 2.0 - 1.0) * asp * th
    y = (1.0 - (j + 0.5) / Hd * 2.0) * th
    dx = cam[9] + x * cam[3] + y * cam[6]
    dy = cam[10] + x * cam[4] + y * cam[7]
    dz = cam[11] + x * cam[5] + y * cam[8]
    n = math.sqrt(dx * dx + dy * dy + dz * dz)
    return dx / n, dy / n, dz / n


@njit(cache=True, fastmath=True)
def _proj(cam, px, py, pz, Wd, Hd):
    dx = px - cam[0]; dy = py - cam[1]; dz = pz - cam[2]
    z = dx * cam[9] + dy * cam[10] + dz * cam[11]
    if z < 1e-4:
        z = 1e-4
    th = cam[12]
    x = (dx * cam[3] + dy * cam[4] + dz * cam[5]) / (z * th * (Wd / Hd))
    y = (dx * cam[6] + dy * cam[7] + dz * cam[8]) / (z * th)
    return (x + 1) * 0.5 * Wd - 0.5, (1 - y) * 0.5 * Hd - 0.5, z


@njit(cache=True, fastmath=True)
def raster(cam, caps, ells, depth, nrm, mat, oid, tex):
    Hd, Wd = depth.shape
    th = cam[12]
    near = 0.02
    ox = cam[0]; oy = cam[1]; oz = cam[2]
    # ---------------- capsules: ax ay az bx by bz r mat oid minpx
    for k in range(caps.shape[0]):
        ax = caps[k, 0]; ay = caps[k, 1]; az = caps[k, 2]
        bx = caps[k, 3]; by = caps[k, 4]; bz = caps[k, 5]
        r = caps[k, 6]
        # clip the segment against the near plane
        za = (ax - ox) * cam[9] + (ay - oy) * cam[10] + (az - oz) * cam[11]
        zb = (bx - ox) * cam[9] + (by - oy) * cam[10] + (bz - oz) * cam[11]
        zc = near * 3.0 + r
        if za < zc and zb < zc:
            continue
        if za < zc:
            f = (zc - za) / (zb - za)
            ax = ax + (bx - ax) * f; ay = ay + (by - ay) * f; az = az + (bz - az) * f
        elif zb < zc:
            f = (zc - zb) / (za - zb)
            bx = bx + (ax - bx) * f; by = by + (ay - by) * f; bz = bz + (az - bz) * f
        sax, say, za = _proj(cam, ax, ay, az, Wd, Hd)
        sbx, sby, zb = _proj(cam, bx, by, bz, Wd, Hd)
        zmin = min(za, zb)
        zm = 0.5 * (za + zb)
        pw = 2.0 * zm * th / Hd
        re = max(r, caps[k, 9] * pw)
        rpx = re / (2.0 * zmin * th / Hd) + 1.5
        x0 = int(math.floor(min(sax, sbx) - rpx)); x1 = int(math.ceil(max(sax, sbx) + rpx))
        y0 = int(math.floor(min(say, sby) - rpx)); y1 = int(math.ceil(max(say, sby) + rpx))
        if x1 < 0 or y1 < 0 or x0 >= Wd or y0 >= Hd:
            continue
        x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, Wd - 1); y1 = min(y1, Hd - 1)
        bax = bx - ax; bay = by - ay; baz = bz - az
        baba = bax * bax + bay * bay + baz * baz
        if baba < 1e-12:
            baba = 1e-12
        oax = ox - ax; oay = oy - ay; oaz = oz - az
        baoa = bax * oax + bay * oay + baz * oaz
        oaoa = oax * oax + oay * oay + oaz * oaz
        for j in range(y0, y1 + 1):
            for i in range(x0, x1 + 1):
                rx, ry, rz = _ray(cam, i, j, Wd, Hd)
                bard = bax * rx + bay * ry + baz * rz
                rdoa = rx * oax + ry * oay + rz * oaz
                a = baba - bard * bard
                b = baba * rdoa - baoa * bard
                c = baba * oaoa - baoa * baoa - re * re * baba
                h = b * b - a * c
                t = -1.0
                if h >= 0.0 and a > 1e-12:
                    t = (-b - math.sqrt(h)) / a
                    y = baoa + t * bard
                    if not (y > 0.0 and y < baba):
                        t = -1.0
                        if y <= 0.0:
                            cx = oax; cy = oay; cz = oaz
                        else:
                            cx = ox - bx; cy = oy - by; cz = oz - bz
                        b2 = rx * cx + ry * cy + rz * cz
                        c2 = cx * cx + cy * cy + cz * cz - re * re
                        h2 = b2 * b2 - c2
                        if h2 > 0.0:
                            t = -b2 - math.sqrt(h2)
                if t > near and t < depth[j, i]:
                    px = ox + t * rx; py = oy + t * ry; pz = oz + t * rz
                    pax = px - ax; pay = py - ay; paz = pz - az
                    hh = (pax * bax + pay * bay + paz * baz) / baba
                    hh = min(max(hh, 0.0), 1.0)
                    nx = pax - hh * bax; ny = pay - hh * bay; nz = paz - hh * baz
                    nl = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12
                    depth[j, i] = t
                    nrm[j, i, 0] = nx / nl; nrm[j, i, 1] = ny / nl; nrm[j, i, 2] = nz / nl
                    mat[j, i] = int(caps[k, 7]); oid[j, i] = int(caps[k, 8])
                    tex[j, i] = hh
    # ------------- ellipsoids: cx cy cz r0 r1 r2 m00..m22 (rows=local axes) mat oid minpx
    for k in range(ells.shape[0]):
        cx = ells[k, 0]; cy = ells[k, 1]; cz = ells[k, 2]
        r0 = ells[k, 3]; r1 = ells[k, 4]; r2 = ells[k, 5]
        scx, scy, zc = _proj(cam, cx, cy, cz, Wd, Hd)
        R = max(r0, max(r1, r2))
        if zc - R < near:
            continue
        pw = 2.0 * zc * th / Hd
        rmin = min(r0, min(r1, r2))
        mp = ells[k, 17] * pw
        if rmin < mp:
            s = mp / rmin
            r0 *= s; r1 *= s; r2 *= s; R *= s
        rpx = R / (2.0 * (zc - R) * th / Hd) + 1.5
        x0 = int(math.floor(scx - rpx)); x1 = int(math.ceil(scx + rpx))
        y0 = int(math.floor(scy - rpx)); y1 = int(math.ceil(scy + rpx))
        if x1 < 0 or y1 < 0 or x0 >= Wd or y0 >= Hd:
            continue
        x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, Wd - 1); y1 = min(y1, Hd - 1)
        m = ells[k, 6:15]
        dx = ox - cx; dy = oy - cy; dz = oz - cz
        lo0 = (m[0] * dx + m[1] * dy + m[2] * dz) / r0
        lo1 = (m[3] * dx + m[4] * dy + m[5] * dz) / r1
        lo2 = (m[6] * dx + m[7] * dy + m[8] * dz) / r2
        cc = lo0 * lo0 + lo1 * lo1 + lo2 * lo2 - 1.0
        for j in range(y0, y1 + 1):
            for i in range(x0, x1 + 1):
                rx, ry, rz = _ray(cam, i, j, Wd, Hd)
                ld0 = (m[0] * rx + m[1] * ry + m[2] * rz) / r0
                ld1 = (m[3] * rx + m[4] * ry + m[5] * rz) / r1
                ld2 = (m[6] * rx + m[7] * ry + m[8] * rz) / r2
                aa = ld0 * ld0 + ld1 * ld1 + ld2 * ld2
                bb = lo0 * ld0 + lo1 * ld1 + lo2 * ld2
                h = bb * bb - aa * cc
                if h < 0.0:
                    continue
                t = (-bb - math.sqrt(h)) / aa
                if t > near and t < depth[j, i]:
                    p0 = lo0 + t * ld0; p1 = lo1 + t * ld1; p2 = lo2 + t * ld2
                    g0 = p0 / r0; g1 = p1 / r1; g2 = p2 / r2
                    nx = m[0] * g0 + m[3] * g1 + m[6] * g2
                    ny = m[1] * g0 + m[4] * g1 + m[7] * g2
                    nz = m[2] * g0 + m[5] * g1 + m[8] * g2
                    nl = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12
                    depth[j, i] = t
                    nrm[j, i, 0] = nx / nl; nrm[j, i, 1] = ny / nl; nrm[j, i, 2] = nz / nl
                    mat[j, i] = int(ells[k, 15]); oid[j, i] = int(ells[k, 16])
                    tex[j, i] = p0


# material table columns
# 0 ramp_start 1 ramp_len 2 ramp2_start 3 stripe_freq 4 stripe_phase
# 5 spec_strength 6 shininess 7 rim_strength 8 rim_ramp_idx(-1 none) 9 outline
# 10 ambient 11 spec_color_idx 12 flat(1=unlit) 13 stripe threshold
@njit(cache=True, fastmath=True)
def shade(cam, depth, nrm, mat, oid, tex, mats, ramps, light, fill, bg, bayer, out):
    Hd, Wd = depth.shape
    for j in range(Hd):
        for i in range(Wd):
            mi = mat[j, i]
            if mi < 0:
                out[j, i, 0] = bg[j, i, 0]; out[j, i, 1] = bg[j, i, 1]; out[j, i, 2] = bg[j, i, 2]
                continue
            M = mats[mi]
            rs = int(M[0]); rl = int(M[1])
            if M[3] > 0.0:
                if math.sin(tex[j, i] * M[3] + M[4]) > M[13]:
                    rs = int(M[2])
            b = bayer[j & 3, i & 3]
            if M[12] > 0.5:
                L = 1.0
            else:
                nx = nrm[j, i, 0]; ny = nrm[j, i, 1]; nz = nrm[j, i, 2]
                rx, ry, rz = _ray(cam, i, j, Wd, Hd)
                ndl = nx * light[0] + ny * light[1] + nz * light[2]
                ndf = nx * fill[0] + ny * fill[1] + nz * fill[2]
                diff = max(ndl, 0.0)
                amb = M[10]
                L = amb + (1.0 - amb) * (0.8 * diff + 0.2 * max(ndf, 0.0))
                ndv = -(nx * rx + ny * ry + nz * rz)
                rim = (1.0 - max(ndv, 0.0))
                rim = rim * rim * rim
                # reflection for spec
                rfx = light[0] - 2 * ndl * nx
                rfy = light[1] - 2 * ndl * ny
                rfz = light[2] - 2 * ndl * nz
                sp = max(rfx * rx + rfy * ry + rfz * rz, 0.0)
                sp = sp ** M[6] * M[5]
                if sp > 0.55 and diff > 0.0:
                    ci = int(M[11])
                    out[j, i, 0] = ramps[ci, 0]; out[j, i, 1] = ramps[ci, 1]; out[j, i, 2] = ramps[ci, 2]
                    continue
                if M[8] >= 0 and rim * M[7] > 0.35 + 0.3 * (b - 0.5):
                    ci = int(M[8])
                    out[j, i, 0] = ramps[ci, 0]; out[j, i, 1] = ramps[ci, 1]; out[j, i, 2] = ramps[ci, 2]
                    continue
                L += sp * 0.6
            v = L * (rl - 1) + (b - 0.5) * 0.85
            idx = int(math.floor(v + 0.5))
            if idx < 0:
                idx = 0
            if idx > rl - 1:
                idx = rl - 1
            ci = rs + idx
            out[j, i, 0] = ramps[ci, 0]; out[j, i, 1] = ramps[ci, 1]; out[j, i, 2] = ramps[ci, 2]


@njit(cache=True)
def outline(depth, mat, oid, mats, ramps, col_in, out):
    Hd, Wd = depth.shape
    src = out.copy()
    for j in range(Hd):
        for i in range(Wd):
            dp = depth[j, i]
            best = -1
            bestd = 1e30
            for q in range(4):
                if q == 0:
                    jj = j; ii = i - 1
                elif q == 1:
                    jj = j; ii = i + 1
                elif q == 2:
                    jj = j - 1; ii = i
                else:
                    jj = j + 1; ii = i
                if ii < 0 or jj < 0 or ii >= Wd or jj >= Hd:
                    continue
                mq = mat[jj, ii]
                if mq < 0:
                    continue
                if mats[mq, 9] < 0.5:
                    continue
                if oid[jj, ii] == oid[j, i]:
                    continue
                dq = depth[jj, ii]
                if dq < dp * 0.97 and dq < bestd:
                    bestd = dq; best = mq
            if best >= 0:
                if mat[j, i] < 0:
                    out[j, i, 0] = col_in[0]; out[j, i, 1] = col_in[1]; out[j, i, 2] = col_in[2]
                else:
                    out[j, i, 0] = src[j, i, 0] * 0.45
                    out[j, i, 1] = src[j, i, 1] * 0.45
                    out[j, i, 2] = src[j, i, 2] * 0.45 + 6


# ---------------------------------------------------------------- python side
class Palette:
    """Collects colour ramps + materials."""

    def __init__(self):
        self.ramps = []
        self.mats = []
        self.names = {}

    def ramp(self, cols):
        start = len(self.ramps)
        for c in cols:
            if isinstance(c, str):
                c = tuple(int(c.lstrip('#')[k:k + 2], 16) for k in (0, 2, 4))
            self.ramps.append(c)
        return start, len(cols)

    def color(self, c):
        return self.ramp([c])[0]

    def material(self, name, cols, cols2=None, stripe=0.0, phase=0.0, spec=0.0, shin=20.0,
                 rim=0.0, rim_col=None, outline=1, amb=0.25, spec_col='#ffffff', flat=0, thresh=0.0):
        rs, rl = self.ramp(cols)
        r2 = rs
        if cols2 is not None:
            r2, rl2 = self.ramp(cols2)
            assert rl2 == rl
        rim_i = self.color(rim_col) if rim_col else -1
        sc = self.color(spec_col)
        self.names[name] = len(self.mats)
        self.mats.append([rs, rl, r2, stripe, phase, spec, shin, rim, rim_i, outline, amb, sc, flat, thresh])
        return self.names[name]

    def arrays(self):
        return (np.array(self.mats, dtype=np.float64), np.array(self.ramps, dtype=np.float64))

    def __getitem__(self, k):
        return self.names[k]


class Scene:
    """Accumulates primitives for one frame."""

    def __init__(self):
        self.caps = []
        self.ells = []
        self.cap_arrays = []
        self.ell_arrays = []

    def capsule(self, a, b, r, mat, oid, minpx=0.0):
        self.caps.append([a[0], a[1], a[2], b[0], b[1], b[2], r, mat, oid, minpx])

    def ellipsoid(self, c, radii, axes, mat, oid, minpx=0.0):
        ax = np.asarray(axes, float).reshape(9)
        self.ells.append([c[0], c[1], c[2], radii[0], radii[1], radii[2], *ax, mat, oid, minpx])

    def sphere(self, c, r, mat, oid, minpx=0.0):
        self.ellipsoid(c, (r, r, r), np.eye(3), mat, oid, minpx)

    def add_caps(self, arr):
        if len(arr):
            self.cap_arrays.append(np.asarray(arr, float))

    def add_ells(self, arr):
        if len(arr):
            self.ell_arrays.append(np.asarray(arr, float))

    def build(self):
        caps = self.cap_arrays + ([np.array(self.caps, float)] if self.caps else [])
        ells = self.ell_arrays + ([np.array(self.ells, float)] if self.ells else [])
        c = np.concatenate(caps) if caps else np.zeros((0, 10))
        e = np.concatenate(ells) if ells else np.zeros((0, 18))
        return np.ascontiguousarray(c), np.ascontiguousarray(e)


def sphere_rows(centers, radii, mat, oid, minpx=0.0):
    centers = np.asarray(centers, float).reshape(-1, 3)
    n = len(centers)
    out = np.zeros((n, 18))
    out[:, 0:3] = centers
    r = np.broadcast_to(np.asarray(radii, float), (n,))
    out[:, 3] = r; out[:, 4] = r; out[:, 5] = r
    out[:, 6] = 1; out[:, 10] = 1; out[:, 14] = 1
    out[:, 15] = mat; out[:, 16] = oid; out[:, 17] = minpx
    return out


def cap_rows(a, b, r, mat, oid, minpx=0.0):
    a = np.asarray(a, float).reshape(-1, 3)
    b = np.asarray(b, float).reshape(-1, 3)
    n = len(a)
    out = np.zeros((n, 10))
    out[:, 0:3] = a; out[:, 3:6] = b
    out[:, 6] = np.broadcast_to(np.asarray(r, float), (n,))
    out[:, 7] = np.broadcast_to(np.asarray(mat, float), (n,))
    out[:, 8] = np.broadcast_to(np.asarray(oid, float), (n,))
    out[:, 9] = minpx
    return out


def render(cam, scene, pal_arrays, bg, light, fill=(0, -1, 0), outline_col=(18, 12, 30)):
    mats, ramps = pal_arrays
    caps, ells = scene.build()
    depth = np.full((H, W), 1e9)
    nrm = np.zeros((H, W, 3))
    mat = np.full((H, W), -1, np.int64)
    oid = np.full((H, W), -1, np.int64)
    tex = np.zeros((H, W))
    raster(cam, caps, ells, depth, nrm, mat, oid, tex)
    l = np.asarray(light, float); l = l / np.linalg.norm(l)
    fl = np.asarray(fill, float); fl = fl / np.linalg.norm(fl)
    out = np.zeros((H, W, 3))
    shade(cam, depth, nrm, mat, oid, tex, mats, ramps, l, fl, bg.astype(np.float64), BAYER4, out)
    outline(depth, mat, oid, mats, ramps, np.asarray(outline_col, float), out)
    return out, depth, mat
