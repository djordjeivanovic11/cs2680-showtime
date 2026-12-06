"""Tiny analytic-primitive 3D rasterizer (spheres, capsules, ellipsoids) + pixel-art shader.

Everything is ray-intersected per pixel inside each primitive's screen bounding box,
z-buffered, then shaded with banded, Bayer-dithered palettes and outlined.
"""
import numpy as np
from numba import njit

W, H = 270, 480          # internal pixel-art resolution (x4 -> 1080x1920)

# primitive layout (float64 row of length NP)
SPH, CAP, ELL = 0.0, 1.0, 2.0
NP = 24
# flags
F_MINW = 1      # keep at least ~1px wide (threads)
F_SKIPTINY = 2  # skip if sub-pixel (droplets)
F_NOOUT = 4     # never outlined
F_NOCAST = 8    # (unused)


class Scene:
    def __init__(self):
        self.rows = []
        self.oid = 1

    def _row(self, typ, mat, flags, oid):
        r = np.zeros(NP)
        r[0] = typ; r[1] = mat; r[2] = flags
        if oid is None:
            oid = self.oid; self.oid += 1
        r[3] = oid
        return r

    def new_id(self):
        o = self.oid; self.oid += 1
        return o

    def sphere(self, c, rad, mat, flags=0, oid=None):
        r = self._row(SPH, mat, flags, oid)
        r[4:7] = c; r[10] = rad
        self.rows.append(r)

    def capsule(self, a, b, rad, mat, flags=0, oid=None):
        r = self._row(CAP, mat, flags, oid)
        r[4:7] = a; r[7:10] = b; r[10] = rad
        self.rows.append(r)

    def ellipsoid(self, c, radii, R, mat, flags=0, oid=None):
        """R: 3x3 rotation, columns = local axes in world."""
        r = self._row(ELL, mat, flags, oid)
        r[4:7] = c; r[10] = max(radii); r[11:14] = radii; r[14:23] = np.asarray(R).reshape(9)
        self.rows.append(r)

    def array(self):
        if not self.rows:
            return np.zeros((0, NP))
        return np.array(self.rows)


@njit(cache=True, fastmath=True)
def _dot(ax, ay, az, bx, by, bz):
    return ax * bx + ay * by + az * bz


@njit(cache=True, fastmath=True)
def raster(prims, cam, right, up, fwd, focal, depth, nrm, mat, oid, loc):
    Hh, Ww = depth.shape
    n = prims.shape[0]
    cx = Ww * 0.5
    cy = Hh * 0.5
    near = 0.02
    for i in range(n):
        typ = prims[i, 0]
        m = prims[i, 1]
        flags = int(prims[i, 2])
        ob = prims[i, 3]
        ax = prims[i, 4]; ay = prims[i, 5]; az = prims[i, 6]
        rad = prims[i, 10]
        if typ == 1.0:
            bx = prims[i, 7]; by = prims[i, 8]; bz = prims[i, 9]
        else:
            bx = ax; by = ay; bz = az
        # depths of endpoints
        za = _dot(ax - cam[0], ay - cam[1], az - cam[2], fwd[0], fwd[1], fwd[2])
        zb = _dot(bx - cam[0], by - cam[1], bz - cam[2], fwd[0], fwd[1], fwd[2])
        if za < near + rad and zb < near + rad:
            continue
        zmin = min(za, zb)
        zmax = max(za, zb)
        if zmin < near:
            zmin = near
        # min width / skip tiny
        if flags & 2:
            if rad * focal / zmax < 0.3:
                continue
        if flags & 1:
            mr = 0.55 * zmax / focal
            if rad < mr:
                rad = mr
        # bbox
        xa_ = _dot(ax - cam[0], ay - cam[1], az - cam[2], right[0], right[1], right[2])
        ya_ = _dot(ax - cam[0], ay - cam[1], az - cam[2], up[0], up[1], up[2])
        xb_ = _dot(bx - cam[0], by - cam[1], bz - cam[2], right[0], right[1], right[2])
        yb_ = _dot(bx - cam[0], by - cam[1], bz - cam[2], up[0], up[1], up[2])
        if za < near or zb < near:
            # clip conservatively: fall back to full screen if crossing near plane
            x0 = 0; x1 = Ww - 1; y0 = 0; y1 = Hh - 1
        else:
            pxa = cx + xa_ * focal / za; pya = cy - ya_ * focal / za
            pxb = cx + xb_ * focal / zb; pyb = cy - yb_ * focal / zb
            zz = zmin - rad
            if zz < near:
                zz = near
            pr = rad * focal / zz + 1.5
            x0 = int(min(pxa, pxb) - pr); x1 = int(max(pxa, pxb) + pr) + 1
            y0 = int(min(pya, pyb) - pr); y1 = int(max(pya, pyb) + pr) + 1
            if x0 < 0: x0 = 0
            if y0 < 0: y0 = 0
            if x1 > Ww - 1: x1 = Ww - 1
            if y1 > Hh - 1: y1 = Hh - 1
            if x0 > x1 or y0 > y1:
                continue
        if typ == 2.0:
            r0 = prims[i, 11]; r1 = prims[i, 12]; r2 = prims[i, 13]
            R00 = prims[i, 14]; R01 = prims[i, 15]; R02 = prims[i, 16]
            R10 = prims[i, 17]; R11 = prims[i, 18]; R12 = prims[i, 19]
            R20 = prims[i, 20]; R21 = prims[i, 21]; R22 = prims[i, 22]
            # local ray origin
            ox = cam[0] - ax; oy = cam[1] - ay; oz = cam[2] - az
            lox = (R00 * ox + R10 * oy + R20 * oz) / r0
            loy = (R01 * ox + R11 * oy + R21 * oz) / r1
            loz = (R02 * ox + R12 * oy + R22 * oz) / r2
        for py in range(y0, y1 + 1):
            for px in range(x0, x1 + 1):
                sx = (px + 0.5 - cx)
                sy = (cy - py - 0.5)
                dx = fwd[0] * focal + right[0] * sx + up[0] * sy
                dy = fwd[1] * focal + right[1] * sx + up[1] * sy
                dz = fwd[2] * focal + right[2] * sx + up[2] * sy
                il = 1.0 / np.sqrt(dx * dx + dy * dy + dz * dz)
                dx *= il; dy *= il; dz *= il
                t = -1.0
                nx = 0.0; ny = 0.0; nz = 0.0
                lu = 0.0; lv = 0.0; lw = 0.0
                if typ == 0.0:
                    ox = cam[0] - ax; oy = cam[1] - ay; oz = cam[2] - az
                    b = ox * dx + oy * dy + oz * dz
                    c = ox * ox + oy * oy + oz * oz - rad * rad
                    h = b * b - c
                    if h >= 0.0:
                        t = -b - np.sqrt(h)
                        if t > 0.0:
                            hx = cam[0] + dx * t; hy = cam[1] + dy * t; hz = cam[2] + dz * t
                            nx = (hx - ax) / rad; ny = (hy - ay) / rad; nz = (hz - az) / rad
                            lu = nx; lv = ny; lw = nz
                elif typ == 1.0:
                    bax = bx - ax; bay = by - ay; baz = bz - az
                    oax = cam[0] - ax; oay = cam[1] - ay; oaz = cam[2] - az
                    baba = bax * bax + bay * bay + baz * baz
                    bard = bax * dx + bay * dy + baz * dz
                    baoa = bax * oax + bay * oay + baz * oaz
                    rdoa = dx * oax + dy * oay + dz * oaz
                    oaoa = oax * oax + oay * oay + oaz * oaz
                    a = baba - bard * bard
                    b = baba * rdoa - baoa * bard
                    c = baba * oaoa - baoa * baoa - rad * rad * baba
                    h = b * b - a * c
                    if h >= 0.0 and a > 1e-12:
                        t = (-b - np.sqrt(h)) / a
                        y = baoa + t * bard
                        if not (y > 0.0 and y < baba):
                            if y <= 0.0:
                                ocx = oax; ocy = oay; ocz = oaz
                            else:
                                ocx = cam[0] - bx; ocy = cam[1] - by; ocz = cam[2] - bz
                            b2 = dx * ocx + dy * ocy + dz * ocz
                            c2 = ocx * ocx + ocy * ocy + ocz * ocz - rad * rad
                            h2 = b2 * b2 - c2
                            if h2 > 0.0:
                                t = -b2 - np.sqrt(h2)
                            else:
                                t = -1.0
                    elif a <= 1e-12:
                        # parallel to axis: treat as sphere at nearer end
                        ocx = oax; ocy = oay; ocz = oaz
                        b2 = dx * ocx + dy * ocy + dz * ocz
                        c2 = ocx * ocx + ocy * ocy + ocz * ocz - rad * rad
                        h2 = b2 * b2 - c2
                        if h2 > 0.0:
                            t = -b2 - np.sqrt(h2)
                    if t > 0.0:
                        hx = cam[0] + dx * t; hy = cam[1] + dy * t; hz = cam[2] + dz * t
                        k = ((hx - ax) * bax + (hy - ay) * bay + (hz - az) * baz) / baba
                        if k < 0.0: k = 0.0
                        if k > 1.0: k = 1.0
                        nx = hx - (ax + bax * k); ny = hy - (ay + bay * k); nz = hz - (az + baz * k)
                        ln = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12
                        nx /= ln; ny /= ln; nz /= ln
                        lu = k; lv = 0.0; lw = 0.0
                else:
                    ldx = (R00 * dx + R10 * dy + R20 * dz) / r0
                    ldy = (R01 * dx + R11 * dy + R21 * dz) / r1
                    ldz = (R02 * dx + R12 * dy + R22 * dz) / r2
                    a = ldx * ldx + ldy * ldy + ldz * ldz
                    b = lox * ldx + loy * ldy + loz * ldz
                    c = lox * lox + loy * loy + loz * loz - 1.0
                    h = b * b - a * c
                    if h >= 0.0:
                        t = (-b - np.sqrt(h)) / a
                        if t > 0.0:
                            ux = lox + ldx * t; uy = loy + ldy * t; uz = loz + ldz * t
                            lu = ux; lv = uy; lw = uz
                            gx = ux / r0; gy = uy / r1; gz = uz / r2
                            nx = R00 * gx + R01 * gy + R02 * gz
                            ny = R10 * gx + R11 * gy + R12 * gz
                            nz = R20 * gx + R21 * gy + R22 * gz
                            ln = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12
                            nx /= ln; ny /= ln; nz /= ln
                if t > 0.0 and t < depth[py, px]:
                    depth[py, px] = t
                    nrm[py, px, 0] = nx; nrm[py, px, 1] = ny; nrm[py, px, 2] = nz
                    mat[py, px] = int(m)
                    oid[py, px] = int(ob)
                    loc[py, px, 0] = lu; loc[py, px, 1] = lv; loc[py, px, 2] = lw


BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16.0


@njit(cache=True, fastmath=True)
def shade(depth, nrm, mat, oid, loc, bg, pal, matinfo, light, cam, right, up, fwd, focal,
          fogcol, fog0, fog1, bayer, out, outline_flags):
    """pal: (nmat, K, 3) uint8.  matinfo: (nmat, 4) = [spec, shininess, rim, special]."""
    Hh, Ww = depth.shape
    K = pal.shape[1]
    cx = Ww * 0.5; cy = Hh * 0.5
    for py in range(Hh):
        for px in range(Ww):
            m = mat[py, px]
            if m < 0:
                out[py, px, 0] = bg[py, px, 0]; out[py, px, 1] = bg[py, px, 1]; out[py, px, 2] = bg[py, px, 2]
                continue
            nx = nrm[py, px, 0]; ny = nrm[py, px, 1]; nz = nrm[py, px, 2]
            sx = (px + 0.5 - cx); sy = (cy - py - 0.5)
            dx = fwd[0] * focal + right[0] * sx + up[0] * sy
            dy = fwd[1] * focal + right[1] * sx + up[1] * sy
            dz = fwd[2] * focal + right[2] * sx + up[2] * sy
            il = 1.0 / np.sqrt(dx * dx + dy * dy + dz * dz)
            dx *= il; dy *= il; dz *= il
            # face the camera for thin things seen from behind
            ndv = nx * dx + ny * dy + nz * dz
            if ndv > 0.0:
                nx = -nx; ny = -ny; nz = -nz
                ndv = -ndv
            dif = nx * light[0] + ny * light[1] + nz * light[2]
            if dif < 0.0:
                dif = 0.0
            amb = 0.30 + 0.12 * ny
            # specular
            rx = light[0] - 2.0 * dif * nx
            hx = light[0] - dx; hy = light[1] - dy; hz = light[2] - dz
            hl = np.sqrt(hx * hx + hy * hy + hz * hz) + 1e-9
            nh = (nx * hx + ny * hy + nz * hz) / hl
            if nh < 0.0:
                nh = 0.0
            spec = matinfo[m, 0] * nh ** matinfo[m, 1]
            rim = matinfo[m, 2] * (1.0 + ndv) ** 3
            inten = amb + 0.75 * dif + rim
            # special materials
            mm = m
            sp = matinfo[m, 3]
            if sp == 1.0:
                # striped abdomen: loc = unit-sphere coords. long axis = local y
                v = loc[py, px, 1]
                u = loc[py, px, 0]
                band = np.sin(v * 9.0 + 0.6 * np.cos(u * 3.0))
                if band > 0.35:
                    mm = int(matinfo[m, 3] * 0 + 5)   # dark
                elif band > -0.25 and abs(u) < 0.75:
                    mm = m
                else:
                    mm = m + 1                         # light/cream
            elif sp == 2.0:
                # banded legs: loc[0] = position along capsule
                if loc[py, px, 0] > 0.55:
                    mm = m + 1
            q = inten * (K - 1) + (bayer[py & 3, px & 3] - 0.5) * 0.9
            idx = int(q + 0.5)
            if idx < 0: idx = 0
            if idx > K - 1: idx = K - 1
            r = float(pal[mm, idx, 0]); g = float(pal[mm, idx, 1]); b = float(pal[mm, idx, 2])
            if spec > 0.5 + (bayer[py & 3, px & 3] - 0.5) * 0.3:
                r = 0.35 * r + 0.65 * 255.0; g = 0.35 * g + 0.65 * 250.0; b = 0.35 * b + 0.65 * 235.0
            # outline
            if outline_flags[py, px] == 0:
                d0 = depth[py, px]
                o0 = oid[py, px]
                edge = False
                for k in range(4):
                    qx = px; qy = py
                    if k == 0: qx = px - 1
                    elif k == 1: qx = px + 1
                    elif k == 2: qy = py - 1
                    else: qy = py + 1
                    if qx < 0 or qy < 0 or qx >= Ww or qy >= Hh:
                        continue
                    if oid[qy, qx] != o0:
                        if mat[qy, qx] < 0 or depth[qy, qx] > d0 * 1.04 + 0.002:
                            edge = True
                if edge:
                    r = pal[mm, 0, 0] * 0.55; g = pal[mm, 0, 1] * 0.55; b = pal[mm, 0, 2] * 0.6
            # fog (dithered, 4 levels)
            d = depth[py, px]
            f = (d - fog0) / (fog1 - fog0)
            if f > 0.0:
                if f > 1.0: f = 1.0
                fq = int(f * 4.0 + bayer[py & 3, px & 3]) / 4.0
                if fq > 0.85: fq = 0.85
                r = r + (fogcol[0] - r) * fq; g = g + (fogcol[1] - g) * fq; b = b + (fogcol[2] - b) * fq
            out[py, px, 0] = min(255.0, max(0.0, r))
            out[py, px, 1] = min(255.0, max(0.0, g))
            out[py, px, 2] = min(255.0, max(0.0, b))


def look_at(cam, target, roll=0.0):
    cam = np.asarray(cam, float); target = np.asarray(target, float)
    fwd = target - cam; fwd /= np.linalg.norm(fwd)
    wup = np.array([np.sin(roll), np.cos(roll), 0.0])
    right = np.cross(fwd, wup); right /= np.linalg.norm(right)
    up = np.cross(right, fwd)
    return cam, right, up, fwd


def render(prims, camera, bg, pal, matinfo, light, fov_deg=40.0, fogcol=(0, 0, 0), fog=(50, 60)):
    cam, right, up, fwd = camera
    focal = (W * 0.5) / np.tan(np.radians(fov_deg) * 0.5)
    depth = np.full((H, W), 1e9)
    nrm = np.zeros((H, W, 3))
    mat = np.full((H, W), -1, np.int64)
    oid = np.zeros((H, W), np.int64)
    loc = np.zeros((H, W, 3))
    if len(prims):
        raster(prims, cam, right, up, fwd, focal, depth, nrm, mat, oid, loc)
    # pixels whose primitive has F_NOOUT
    noout_ids = prims[(prims[:, 2].astype(int) & F_NOOUT) > 0, 3].astype(np.int64) if len(prims) else np.zeros(0, np.int64)
    oflags = np.isin(oid, noout_ids).astype(np.int64)
    out = np.zeros((H, W, 3))
    l = np.asarray(light, float); l = l / np.linalg.norm(l)
    shade(depth, nrm, mat, oid, loc, bg.astype(np.float64), pal, matinfo, l, cam, right, up, fwd, focal,
          np.asarray(fogcol, float), fog[0], fog[1], BAYER, out, oflags)
    return out.astype(np.uint8), depth, mat


def project(p, camera, fov_deg=40.0):
    cam, right, up, fwd = camera
    focal = (W * 0.5) / np.tan(np.radians(fov_deg) * 0.5)
    d = np.asarray(p, float) - cam
    z = d @ fwd
    return np.array([W * 0.5 + (d @ right) * focal / z, H * 0.5 - (d @ up) * focal / z]), z
