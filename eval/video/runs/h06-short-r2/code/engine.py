"""Tiny software 3D renderer (numba) for chunky, lit pixel art.

Ground plane is ray-cast per pixel (procedural grass, ring road, curbs, shadows).
Boxes are rasterised with a z-buffer, flat-shaded into banded colour ramps,
then outlined. Rendered at low resolution and scaled up with nearest-neighbour.
"""
import math
import numpy as np
from numba import njit, prange

W, H = 270, 480
SUN = np.array([-0.46, 0.80, -0.38]); SUN = SUN / np.linalg.norm(SUN)

BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float64) + 0.5) / 16.0


# ---------------------------------------------------------------- colour ramps
def _rgb2hsv(c):
    r, g, b = c
    mx, mn = max(c), min(c)
    v = mx
    s = 0 if mx == 0 else (mx - mn) / mx
    if mx == mn:
        h = 0.0
    elif mx == r:
        h = ((g - b) / (mx - mn)) % 6
    elif mx == g:
        h = (b - r) / (mx - mn) + 2
    else:
        h = (r - g) / (mx - mn) + 4
    return h / 6.0, s, v


def _hsv2rgb(h, s, v):
    h = (h % 1.0) * 6
    i = int(h); f = h - i
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    return [(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)][i % 6]


def make_ramp(base, n=6):
    """Pixel-art ramp: shadows shift toward blue/purple, highlights toward warm."""
    b = np.array(base, dtype=float) / 255.0
    h, s, v = _rgb2hsv(b)
    out = []
    for i in range(n):
        k = i / (n - 1)            # 0 dark .. 1 light
        dv = 0.30 + 0.85 * k
        hh = h
        # hue shift toward 0.66 (blue) in shadow, toward 0.12 (warm) in light
        target = 0.68 if k < 0.6 else 0.12
        amt = (0.6 - k) * 0.18 if k < 0.6 else (k - 0.6) * 0.10
        dh = ((target - h + 0.5) % 1.0) - 0.5
        hh = h + dh * amt
        ss = min(1.0, s * (1.05 + 0.25 * (0.6 - k))) if s > 0.05 else s
        vv = min(1.0, v * dv)
        if k > 0.85:
            ss *= 0.85
        out.append(_hsv2rgb(hh, ss, vv))
    return (np.clip(np.array(out), 0, 1) * 255).astype(np.uint8)


# ---------------------------------------------------------------- kernels
@njit(cache=True, fastmath=True)
def _hash2(ix, iz):
    h = (ix * 374761393 + iz * 668265263) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFF) / 65535.0


@njit(cache=True, fastmath=True)
def _in_shadow(px, py, pz, casters, sun):
    for k in range(casters.shape[0]):
        cx = casters[k, 0]; cz = casters[k, 2]
        dx = px - cx; dz = pz - cz
        rr = casters[k, 8]
        if dx * dx + dz * dz > rr * rr:
            continue
        cy = casters[k, 1]
        hx = casters[k, 3]; hy = casters[k, 4]; hz = casters[k, 5]
        fx = casters[k, 6]; fz = casters[k, 7]
        # local coords: X=fwd, Y=up, Z=side(-fz, fx)
        ox = dx * fx + dz * fz
        oy = py - cy
        oz = -dx * fz + dz * fx
        sx = sun[0] * fx + sun[2] * fz
        sy = sun[1]
        sz = -sun[0] * fz + sun[2] * fx
        t0 = 0.0; t1 = 1e9
        ok = True
        for a in range(3):
            if a == 0:
                o = ox; d = sx; hh = hx
            elif a == 1:
                o = oy; d = sy; hh = hy
            else:
                o = oz; d = sz; hh = hz
            if abs(d) < 1e-9:
                if o < -hh or o > hh:
                    ok = False
                    break
            else:
                ta = (-hh - o) / d; tb = (hh - o) / d
                if ta > tb:
                    ta, tb = tb, ta
                if ta > t0:
                    t0 = ta
                if tb < t1:
                    t1 = tb
                if t0 > t1:
                    ok = False
                    break
        if ok:
            return True
    return False


@njit(cache=True, parallel=True, fastmath=True)
def ground_pass(cbuf, zbuf, ibuf, eye, fw, rt, up, focal, casters, sun, heat, heat_alpha,
                R, bayer, sky_lo, sky_hi, haze):
    h, w = zbuf.shape
    for j in prange(h):
        for i in range(w):
            px = (i + 0.5 - w * 0.5) / focal
            py = (j + 0.5 - h * 0.5) / focal
            dx = fw[0] + px * rt[0] - py * up[0]
            dy = fw[1] + px * rt[1] - py * up[1]
            dz = fw[2] + px * rt[2] - py * up[2]
            bv = bayer[j & 3, i & 3]
            t = 1e9
            if dy < -1e-5:
                t = -eye[1] / dy
            if t > 1400.0:
                # sky + distant hills
                ln = math.sqrt(dx * dx + dy * dy + dz * dz)
                e = dy / ln
                az = math.atan2(dz, dx)
                h1 = 0.030 + 0.016 * math.sin(3 * az + 1.0) + 0.010 * math.sin(7 * az + 2.0) + 0.005 * math.sin(17 * az)
                h2 = 0.012 + 0.010 * math.sin(5 * az + 0.4) + 0.006 * math.sin(11 * az + 1.3)
                if e < h2:
                    r_, g_, b_ = 112.0, 156.0, 134.0
                elif e < h1:
                    r_, g_, b_ = 146.0, 178.0, 186.0
                else:
                    s = min(1.0, max(0.0, e / 0.45))
                    band = math.floor(s * 5.0 + bv) / 5.0
                    r_ = sky_lo[0] + (sky_hi[0] - sky_lo[0]) * band
                    g_ = sky_lo[1] + (sky_hi[1] - sky_lo[1]) * band
                    b_ = sky_lo[2] + (sky_hi[2] - sky_lo[2]) * band
                cbuf[j, i, 0] = r_; cbuf[j, i, 1] = g_; cbuf[j, i, 2] = b_
                zbuf[j, i] = 1e9
                ibuf[j, i] = 0
                continue
            X = eye[0] + t * dx
            Z = eye[2] + t * dz
            r = math.sqrt(X * X + Z * Z)
            d = r - R
            ad = abs(d)
            ang = math.atan2(Z, X)
            if ang < 0:
                ang += 2 * math.pi
            if ad < 3.0:
                hh = _hash2(int(math.floor(X * 2.5)), int(math.floor(Z * 2.5)))
                if hh < 0.12:
                    r_, g_, b_ = 70.0, 72.0, 86.0
                elif hh > 0.92:
                    r_, g_, b_ = 98.0, 100.0, 114.0
                else:
                    r_, g_, b_ = 82.0, 84.0, 98.0
                if ad > 2.35 and ad < 2.7:
                    r_, g_, b_ = 228.0, 226.0, 210.0
                if heat_alpha > 0:
                    k = int(ang / (2 * math.pi) * heat.shape[0]) % heat.shape[0]
                    s = heat[k] * heat_alpha
                    s = math.floor(s * 4.0 + bv * 0.999) / 4.0
                    if s > 0:
                        s = min(s, 1.0) * 0.85
                        r_ = r_ + (232.0 - r_) * s
                        g_ = g_ + (58.0 - g_) * s
                        b_ = b_ + (64.0 - b_) * s
            elif ad < 3.7:
                seg = int(math.floor(ang * r / 1.6))
                if seg & 1:
                    r_, g_, b_ = 206.0, 62.0, 66.0
                else:
                    r_, g_, b_ = 238.0, 236.0, 228.0
            else:
                tile = (int(math.floor(X / 4.0)) + int(math.floor(Z / 4.0))) & 1
                if tile:
                    r_, g_, b_ = 104.0, 172.0, 78.0
                else:
                    r_, g_, b_ = 94.0, 160.0, 70.0
                if ad < 4.6:
                    r_, g_, b_ = 86.0, 146.0, 66.0
                hh = _hash2(int(math.floor(X * 2.0)) + 7, int(math.floor(Z * 2.0)) - 3)
                if hh < 0.05:
                    r_, g_, b_ = 70.0, 128.0, 60.0
                elif hh > 0.992:
                    r_, g_, b_ = 246.0, 226.0, 120.0
                elif hh > 0.986:
                    r_, g_, b_ = 244.0, 244.0, 240.0
            if _in_shadow(X, 0.0, Z, casters, sun):
                r_ *= 0.50; g_ *= 0.55; b_ *= 0.74
            # fog
            f = min(0.9, max(0.0, (t - 140.0) / 320.0))
            f = math.floor(f * 4.0 + bv) / 4.0
            if f > 0:
                r_ += (haze[0] - r_) * f; g_ += (haze[1] - g_) * f; b_ += (haze[2] - b_) * f
            cbuf[j, i, 0] = r_; cbuf[j, i, 1] = g_; cbuf[j, i, 2] = b_
            zbuf[j, i] = t
            ibuf[j, i] = 1


@njit(cache=True, fastmath=True)
def _raster_tri(sx0, sy0, z0, sx1, sy1, z1, sx2, sy2, z2, cr, cg, cb, oid, cbuf, zbuf, ibuf):
    h, w = zbuf.shape
    area = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0)
    if abs(area) < 1e-9:
        return
    minx = max(0, int(math.floor(min(sx0, min(sx1, sx2)))))
    maxx = min(w - 1, int(math.ceil(max(sx0, max(sx1, sx2)))))
    miny = max(0, int(math.floor(min(sy0, min(sy1, sy2)))))
    maxy = min(h - 1, int(math.ceil(max(sy0, max(sy1, sy2)))))
    iw0 = 1.0 / z0; iw1 = 1.0 / z1; iw2 = 1.0 / z2
    inv = 1.0 / area
    for y in range(miny, maxy + 1):
        py = y + 0.5
        for x in range(minx, maxx + 1):
            px = x + 0.5
            a0 = ((sx1 - px) * (sy2 - py) - (sy1 - py) * (sx2 - px)) * inv
            a1 = ((sx2 - px) * (sy0 - py) - (sy2 - py) * (sx0 - px)) * inv
            a2 = 1.0 - a0 - a1
            if a0 < 0 or a1 < 0 or a2 < 0:
                continue
            iz = a0 * iw0 + a1 * iw1 + a2 * iw2
            z = 1.0 / iz
            if z < zbuf[y, x]:
                zbuf[y, x] = z
                cbuf[y, x, 0] = cr; cbuf[y, x, 1] = cg; cbuf[y, x, 2] = cb
                ibuf[y, x] = oid


FACES = np.array([[4, 5, 7, 6], [0, 1, 3, 2], [2, 3, 7, 6], [0, 1, 5, 4], [1, 3, 7, 5], [0, 2, 6, 4]], dtype=np.int64)


@njit(cache=True, fastmath=True)
def box_pass(cbuf, zbuf, ibuf, eye, fw, rt, up, focal, boxes, ramps, sun, haze, faces):
    """boxes: (n, 12) cx cy cz hx hy hz fx fz mat oid emissive brightness_bias"""
    h, w = zbuf.shape
    corners = np.zeros((8, 3))
    scr = np.zeros((8, 3))
    for b in range(boxes.shape[0]):
        cx, cy, cz = boxes[b, 0], boxes[b, 1], boxes[b, 2]
        hx, hy, hz = boxes[b, 3], boxes[b, 4], boxes[b, 5]
        fx, fz = boxes[b, 6], boxes[b, 7]
        mat = int(boxes[b, 8]); oid = int(boxes[b, 9]); emis = boxes[b, 10]; bias = boxes[b, 11]
        # quick reject: behind camera
        vx = cx - eye[0]; vy = cy - eye[1]; vz = cz - eye[2]
        zc = vx * fw[0] + vy * fw[1] + vz * fw[2]
        rad = math.sqrt(hx * hx + hy * hy + hz * hz)
        if zc < -rad:
            continue
        bad = False
        for k in range(8):
            sxx = 1.0 if (k & 4) else -1.0
            syy = 1.0 if (k & 2) else -1.0
            szz = 1.0 if (k & 1) else -1.0
            px = cx + sxx * hx * fx + szz * hz * (-fz)
            py = cy + syy * hy
            pz = cz + sxx * hx * fz + szz * hz * fx
            corners[k, 0] = px; corners[k, 1] = py; corners[k, 2] = pz
            dx = px - eye[0]; dy = py - eye[1]; dz = pz - eye[2]
            zz = dx * fw[0] + dy * fw[1] + dz * fw[2]
            if zz < 0.4:
                bad = True
                break
            xx = dx * rt[0] + dy * rt[1] + dz * rt[2]
            yy = dx * up[0] + dy * up[1] + dz * up[2]
            scr[k, 0] = w * 0.5 + xx / zz * focal
            scr[k, 1] = h * 0.5 - yy / zz * focal
            scr[k, 2] = zz
        if bad:
            continue
        dist = math.sqrt(vx * vx + vy * vy + vz * vz)
        fog = min(0.9, max(0.0, (dist - 140.0) / 320.0))
        fog = math.floor(fog * 4.0) / 4.0
        for fi in range(6):
            if fi == 0:
                nx, ny, nz = fx, 0.0, fz
            elif fi == 1:
                nx, ny, nz = -fx, 0.0, -fz
            elif fi == 2:
                nx, ny, nz = 0.0, 1.0, 0.0
            elif fi == 3:
                continue
            elif fi == 4:
                nx, ny, nz = -fz, 0.0, fx
            else:
                nx, ny, nz = fz, 0.0, -fx
            a = faces[fi, 0]; bb = faces[fi, 1]; c = faces[fi, 2]; d = faces[fi, 3]
            mx = (corners[a, 0] + corners[c, 0]) * 0.5 - eye[0]
            my = (corners[a, 1] + corners[c, 1]) * 0.5 - eye[1]
            mz = (corners[a, 2] + corners[c, 2]) * 0.5 - eye[2]
            if mx * nx + my * ny + mz * nz >= 0:
                continue
            if emis > 0.5:
                li = 5
            else:
                lam = max(0.0, nx * sun[0] + ny * sun[1] + nz * sun[2])
                inten = 0.22 + 0.78 * lam + 0.10 * max(ny, 0.0) + bias
                li = int(inten * 5.0)
                if li < 0:
                    li = 0
                if li > 5:
                    li = 5
            cr = float(ramps[mat, li, 0]); cg = float(ramps[mat, li, 1]); cb = float(ramps[mat, li, 2])
            if fog > 0:
                cr += (haze[0] - cr) * fog; cg += (haze[1] - cg) * fog; cb += (haze[2] - cb) * fog
            _raster_tri(scr[a, 0], scr[a, 1], scr[a, 2], scr[bb, 0], scr[bb, 1], scr[bb, 2],
                        scr[c, 0], scr[c, 1], scr[c, 2], cr, cg, cb, oid, cbuf, zbuf, ibuf)
            _raster_tri(scr[a, 0], scr[a, 1], scr[a, 2], scr[c, 0], scr[c, 1], scr[c, 2],
                        scr[d, 0], scr[d, 1], scr[d, 2], cr, cg, cb, oid, cbuf, zbuf, ibuf)


@njit(cache=True, fastmath=True)
def outline_pass(cbuf, zbuf, ibuf, out):
    h, w = zbuf.shape
    for y in range(h):
        for x in range(w):
            out[y, x, 0] = cbuf[y, x, 0]; out[y, x, 1] = cbuf[y, x, 1]; out[y, x, 2] = cbuf[y, x, 2]
            me = ibuf[y, x]
            if me < 2:
                continue
            z = zbuf[y, x]
            edge = False
            for k in range(4):
                if k == 0:
                    xx, yy = x + 1, y
                elif k == 1:
                    xx, yy = x - 1, y
                elif k == 2:
                    xx, yy = x, y + 1
                else:
                    xx, yy = x, y - 1
                if xx < 0 or yy < 0 or xx >= w or yy >= h:
                    continue
                if ibuf[yy, xx] != me and zbuf[yy, xx] > z + 0.35:
                    edge = True
                    break
            if edge:
                out[y, x, 0] = cbuf[y, x, 0] * 0.30 + 10
                out[y, x, 1] = cbuf[y, x, 1] * 0.28 + 8
                out[y, x, 2] = cbuf[y, x, 2] * 0.34 + 22


class Camera:
    def __init__(self, eye, target, fov_deg=60.0):
        self.eye = np.asarray(eye, dtype=np.float64)
        target = np.asarray(target, dtype=np.float64)
        f = target - self.eye; f /= np.linalg.norm(f)
        r = np.cross(f, [0.0, 1.0, 0.0]); r /= np.linalg.norm(r)
        u = np.cross(r, f)
        self.fw, self.rt, self.up = f, r, u
        self.focal = (H * 0.5) / math.tan(math.radians(fov_deg) * 0.5)

    def project(self, p):
        d = np.asarray(p, dtype=np.float64) - self.eye
        z = d @ self.fw
        if z < 0.4:
            return None
        return (W * 0.5 + (d @ self.rt) / z * self.focal, H * 0.5 - (d @ self.up) / z * self.focal, z)


SKY_LO = np.array([200.0, 228.0, 238.0])
SKY_HI = np.array([78.0, 128.0, 206.0])
HAZE = np.array([176.0, 206.0, 222.0])


def render(cam, boxes, casters, ramps, heat, heat_alpha, R):
    cbuf = np.zeros((H, W, 3), dtype=np.float64)
    zbuf = np.zeros((H, W), dtype=np.float64)
    ibuf = np.zeros((H, W), dtype=np.int64)
    ground_pass(cbuf, zbuf, ibuf, cam.eye, cam.fw, cam.rt, cam.up, cam.focal, casters, SUN,
                heat, heat_alpha, R, BAYER, SKY_LO, SKY_HI, HAZE)
    box_pass(cbuf, zbuf, ibuf, cam.eye, cam.fw, cam.rt, cam.up, cam.focal, boxes, ramps, SUN, HAZE, FACES)
    out = np.zeros_like(cbuf)
    outline_pass(cbuf, zbuf, ibuf, out)
    return np.clip(out, 0, 255).astype(np.uint8), zbuf, ibuf
