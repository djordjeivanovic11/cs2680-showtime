"""Why don't spiders stick to their own webs?  -- 60 s pixel-art 3D explainer.

Everything (geometry, lighting, font, backgrounds) is generated in code.
Usage:
    python film.py preview 3.0 12.5 ...   # writes PNG stills
    python film.py render                 # writes ../film.mp4
"""
import math
import os
import subprocess
import sys

import numpy as np

from engine import (W, H, SCALE, BAYER4, Palette, Scene, look_at, project, render,
                    sphere_rows, cap_rows)
from font import draw_text, panel, line, text_width

FPS = 60
DURATION = 60.0
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'film.mp4')

WHITE = (244, 236, 216)
YELLOW = (255, 210, 90)
CYAN = (130, 240, 255)
ORANGE = (255, 140, 70)
RED = (240, 70, 70)
GREEN = (120, 230, 120)
INK = (18, 12, 30)


def hexc(h):
    return tuple(int(h.lstrip('#')[k:k + 2], 16) for k in (0, 2, 4))


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def norm(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


# =================================================================== palette
P = Palette()
M_SILK = P.material('silk', ['#4c5a88', '#7f93c0', '#bccbe8', '#eef3ff'], outline=0, amb=0.55)
M_DRY = P.material('dry', ['#3fb8d0', '#7fe6f4', '#c8fbff', '#ffffff'], outline=0, amb=0.7)
M_GLUE = P.material('glue', ['#7a3e10', '#c8761c', '#f4b234', '#ffe680'], spec=1.0, shin=12,
                    outline=0, amb=0.45, spec_col='#fffbe8')
M_GLUE_HOT = P.material('glue_hot', ['#c85a10', '#ff9a20', '#ffd040', '#fff4a0'], spec=1.0,
                        shin=12, outline=0, amb=0.6, spec_col='#ffffff')
M_GLUE_BIG = P.material('glue_big', ['#5a2c0c', '#9a5414', '#d88a20', '#f8bc3c', '#ffe27a'],
                        spec=1.0, shin=40, outline=1, amb=0.3, rim=1.3, rim_col='#fff0a8',
                        spec_col='#ffffff')
M_ABD = P.material('abd', ['#6a5212', '#b8921e', '#f2cc3a', '#fff29a'],
                   cols2=['#0e0c14', '#211d2b', '#363042', '#4e4860'], stripe=17.0, phase=0.6,
                   thresh=0.55, spec=0.5, shin=25, amb=0.3)
M_CEPH = P.material('ceph', ['#3c3c4e', '#7c7c92', '#babacb', '#f0f0f8'], spec=0.6, shin=25, amb=0.3)
M_LEG = P.material('leg', ['#1a1012', '#3e2618', '#6e4626', '#a8743a'],
                   cols2=['#0c080c', '#1e1418', '#352a2e', '#52444a'], stripe=13.0, amb=0.3,
                   spec=0.4, shin=20)
M_EYE = P.material('eye', ['#050308', '#1c1422'], spec=1.0, shin=30, amb=0.2)
M_BARK = P.material('bark', ['#1e120c', '#3e2616', '#643e22', '#8c5e34'], amb=0.25)
M_LEAF = P.material('leaf', ['#0c2618', '#18482a', '#2c7436', '#5ca640', '#9ad65a'], amb=0.3,
                    spec=0.3, shin=10)
M_FLY = P.material('fly', ['#121216', '#26262e', '#42424e', '#6c6c7c'], spec=0.8, shin=25, amb=0.3)
M_FLYEYE = P.material('flyeye', ['#3a0808', '#8c1616', '#d43a2a', '#ff7a52'], spec=0.8, shin=20, amb=0.3)
M_WING = P.material('wing', ['#5a6890', '#8a9ec8', '#c4d4f4', '#eef4ff'], amb=0.55, spec=0.6,
                    shin=10)
M_MOON = P.material('moon', ['#8a7f9a', '#c4bccc', '#ece6e0', '#fffaf0'], amb=0.15, outline=0)
M_HAIR = P.material('hair', ['#3a2614', '#6e4e2a', '#b08a52', '#e8cc8a'], outline=0, amb=0.4)
M_HAIR_HOT = P.material('hair_hot', ['#ffffff', '#ffffff'], outline=0, flat=1)
M_LEGMAC = P.material('legmac', ['#140c0c', '#2c1a14', '#4c3020', '#74502e', '#a8783e'],
                      cols2=['#0c080a', '#1a1216', '#2c2228', '#44383e', '#62545a'], stripe=7.0,
                      amb=0.25, spec=0.5, shin=25)
M_COAT = P.material('coat', ['#140c0c', '#2c1a14', '#4c3020', '#74502e', '#a8783e'],
                    cols2=['#0c080a', '#1a1216', '#2c2228', '#44383e', '#62545a'], stripe=7.0,
                    amb=0.25, spec=1.0, shin=12, rim=1.6, rim_col='#8ff4ff', spec_col='#d8ffff')
M_WASHED = P.material('washed', ['#1e1814', '#3a2e24', '#5a4836', '#7c664c', '#9c8462'],
                      cols2=['#16120e', '#2a221c', '#40362c', '#5a4c3e', '#746452'], stripe=7.0,
                      amb=0.3)
M_CLAW = P.material('claw', ['#0a0606', '#2a1c16', '#5c4434', '#8c6c50'], amb=0.3, spec=0.6, shin=20)
M_THREAD = P.material('thread', ['#5a6890', '#9aaed4', '#dce8ff', '#ffffff'], outline=0, amb=0.5)
M_STRAND = P.material('strand', ['#9a5414', '#d88a20', '#f8bc3c', '#ffe27a'], outline=0,
                      amb=0.5, spec=1.0, shin=10)
PAL = P.arrays()

LIGHT = (-0.55, 0.75, 0.65)
FILL = (0.5, -0.6, 0.4)


# =================================================================== backgrounds
def dither_gradient(stops, Hd=H, Wd=W, offset=0.0):
    """Vertical gradient quantised to `stops` colours with Bayer dithering."""
    cols = np.array([hexc(c) for c in stops], float)
    n = len(cols)
    y = (np.arange(Hd)[:, None] + 0.5) / Hd + offset
    v = np.clip(y, 0, 1) * (n - 1)
    b = np.tile(BAYER4, (Hd // 4 + 1, Wd // 4 + 1))[:Hd, :Wd]
    idx = np.clip(np.floor(v + b).astype(int), 0, n - 1)
    return cols[idx]


_rng = np.random.default_rng(7)
STARS = np.stack([_rng.integers(0, W, 90), _rng.integers(0, int(H * 0.55), 90),
                  _rng.random(90) * 6.28, _rng.random(90)], 1)
HILLS = []
for k in range(3):
    xs = np.arange(W)
    hgt = (H * (0.80 + 0.06 * k)
           + 10 * np.sin(xs * (0.021 + 0.007 * k) + k * 2)
           + 6 * np.sin(xs * (0.063 + 0.011 * k) + k)
           + 3 * np.sin(xs * 0.17 + k * 3))
    HILLS.append(hgt)
DUSK_SKY = dither_gradient(['#0a0820', '#141030', '#1e1640', '#2c1c50', '#45245e', '#6a2e66',
                            '#9a4066', '#c8605c', '#e88a5a'])
HILL_COLS = [hexc('#1a1030'), hexc('#120a22'), hexc('#0a0616')]


def dusk_bg(t, pan=0.0):
    img = DUSK_SKY.copy()
    for (x, y, ph, br) in STARS:
        x = int(x + pan * 0.15) % W
        tw = 0.5 + 0.5 * math.sin(t * (1.5 + br * 3) + ph)
        if tw > 0.35:
            c = 255 if tw > 0.8 and br > 0.6 else 180
            img[int(y), x] = (c, c, min(255, c + 20))
    for k, hgt in enumerate(HILLS):
        shift = int(pan * (0.2 + 0.3 * k))
        hh = np.roll(hgt, shift)
        mask = np.arange(H)[:, None] > hh[None, :]
        img[mask] = HILL_COLS[k]
    return img


def bokeh_bg(t, seed=3, stops=('#06121a', '#0a1c24', '#0e2a28', '#16382a', '#1e4428')):
    img = dither_gradient(list(stops))
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W]
    b = np.tile(BAYER4, (H // 4 + 1, W // 4 + 1))[:H, :W]
    cols = [hexc('#2e6a3a'), hexc('#4a8a3a'), hexc('#8aa63e'), hexc('#2a5a5e'), hexc('#c8b45a')]
    for k in range(14):
        cx = rng.random() * W + 6 * math.sin(t * 0.3 + k)
        cy = rng.random() * H + 4 * math.cos(t * 0.25 + k * 1.7)
        r = 12 + rng.random() * 30
        a = 0.25 + rng.random() * 0.35
        col = np.array(cols[k % len(cols)], float)
        d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
        alpha = np.where(d < 1, a * (0.6 + 0.4 * (d > 0.85)), 0)
        m = alpha > b
        img[m] = img[m] * 0.4 + col * 0.6
    return img


# =================================================================== web geometry
class Web:
    def __init__(self, seed=11, n_spokes=26, spacing=0.026, r_in=0.2):
        rng = np.random.default_rng(seed)
        base = np.arange(n_spokes) / n_spokes * 2 * np.pi
        ang = base + rng.normal(0, 0.035, n_spokes)
        R = 1.0 + 0.07 * np.sin(ang * 2 + 1) + rng.normal(0, 0.025, n_spokes)
        R *= np.where(np.sin(ang) > 0, 1.0, 1.08)        # orb webs are bottom-heavy
        self.ang, self.R = ang, R
        dirs = np.stack([np.cos(ang), np.sin(ang), np.zeros_like(ang)], 1)
        self.dirs = dirs
        ends = dirs * R[:, None]
        self.ends = ends
        # spokes, subdivided
        a, b = [], []
        nseg = 10
        for k in range(n_spokes):
            for s in range(nseg):
                a.append(dirs[k] * (0.012 + R[k] * s / nseg))
                b.append(dirs[k] * (0.012 + R[k] * (s + 1) / nseg))
        self.spoke_a, self.spoke_b = np.array(a), np.array(b)
        # frame polygon
        self.frame_a = ends
        self.frame_b = np.roll(ends, -1, 0)
        # hub (dense irregular mesh)
        ha, hb = [], []
        for rr in (0.03, 0.045, 0.06, 0.075):
            for k in range(n_spokes):
                k2 = (k + 1) % n_spokes
                ha.append(dirs[k] * rr * (1 + 0.1 * rng.normal()))
                hb.append(dirs[k2] * rr * (1 + 0.1 * rng.normal()))
        self.hub_a, self.hub_b = np.array(ha), np.array(hb)
        # capture spiral: built outside-in
        r_out = 0.9
        turns = (r_out - r_in) / spacing
        nsteps = int(turns * n_spokes)
        pts, order = [], []
        for i in range(nsteps + 1):
            k = i % n_spokes
            frac = i / nsteps
            rr = (r_out - (r_out - r_in) * frac) * R[k]
            pts.append(dirs[k] * rr)
            order.append(frac)
        pts = np.array(pts)
        self.sp_a, self.sp_b = pts[:-1], pts[1:]
        self.sp_order = np.array(order[:-1])
        # glue droplets along spiral
        dp, dord = [], []
        for i in range(len(self.sp_a)):
            seg = self.sp_b[i] - self.sp_a[i]
            L = np.linalg.norm(seg)
            n = max(1, int(L / 0.019))
            for q in range(n):
                f = (q + 0.5 + rng.uniform(-0.2, 0.2)) / n
                dp.append(self.sp_a[i] + seg * f)
                dord.append(self.sp_order[i] + f / nsteps)
        self.drops = np.array(dp)
        self.drop_order = np.array(dord)
        self.drop_r = 0.0029 + rng.random(len(dp)) * 0.0008
        # anchors
        self.anchor_a, self.anchor_b = [], []
        for k in range(n_spokes):
            e = ends[k]
            if e[1] > 0.55:
                tgt = np.array([e[0] * 1.15, 1.32 + 0.03 * math.sin(e[0] * 5), -0.04])
            elif abs(e[0]) > 0.85:
                if e[1] >= 0:
                    tgt = np.array([np.sign(e[0]) * 1.9, 1.36, -0.06])
                else:
                    tgt = np.array([np.sign(e[0]) * 1.7, -2.6, -0.1])
            elif e[1] < -0.75 and k % 2 == 0:
                tgt = np.array([e[0] * 1.4, -2.6, -0.1])
            else:
                continue
            self.anchor_a.append(e)
            self.anchor_b.append(tgt)
        self.anchor_a, self.anchor_b = np.array(self.anchor_a), np.array(self.anchor_b)

    def spiral_point(self, frac):
        i = int(clamp(frac) * (len(self.sp_a) - 1))
        return self.sp_a[i]

    def spoke_near(self, angle):
        k = int(np.argmin(np.abs(np.angle(np.exp(1j * (self.ang - angle))))))
        return k

    def add(self, sc, disp=None, spoke_mat=M_SILK, drop_mat=M_GLUE, progress=1.0, drop_scale=1.0,
            thread_r=0.0016, minpx=0.5):
        def D(p):
            return p if disp is None else disp(p)
        sc.add_caps(cap_rows(D(self.spoke_a), D(self.spoke_b), thread_r, spoke_mat, 1, minpx))
        sc.add_caps(cap_rows(D(self.frame_a), D(self.frame_b), thread_r * 1.3, spoke_mat, 1, minpx))
        sc.add_caps(cap_rows(D(self.hub_a), D(self.hub_b), thread_r, spoke_mat, 1, minpx))
        sc.add_caps(cap_rows(D(self.anchor_a), self.anchor_b, thread_r * 1.3, spoke_mat, 1, minpx))
        m = self.sp_order <= progress
        if m.any():
            sc.add_caps(cap_rows(D(self.sp_a[m]), D(self.sp_b[m]), thread_r * 0.8, M_SILK, 2, minpx))
        m = self.drop_order <= progress
        if m.any():
            sc.add_ells(sphere_rows(D(self.drops[m]), self.drop_r[m] * drop_scale, drop_mat, 3, 0.42))


WEB = Web()


def add_scenery(sc, t=0.0):
    """Branches, leaves and a 3D moon around the web."""
    rng = np.random.default_rng(5)
    xs = np.linspace(-2.6, 2.6, 18)
    pts = [np.array([x, 1.34 + 0.06 * math.sin(x * 2.1) + 0.02 * x, -0.06]) for x in xs]
    for i in range(len(pts) - 1):
        sc.capsule(pts[i], pts[i + 1], 0.045 - 0.004 * abs(xs[i]), M_BARK, 50)
    # twig hanging
    sc.capsule((0.6, 1.36, -0.06), (0.95, 1.12, 0.0), 0.016, M_BARK, 51)
    sc.capsule((-0.7, 1.33, -0.06), (-1.05, 1.05, -0.05), 0.018, M_BARK, 52)
    leaves = [((0.95, 1.12, 0.0), 0.7), ((-1.05, 1.05, -0.05), -0.6), ((0.25, 1.4, 0.05), 2.4),
              ((-0.35, 1.38, -0.02), 3.6), ((1.5, 1.32, 0.0), 1.2), ((-1.6, 1.3, 0.0), -1.0)]
    for i, (c, a) in enumerate(leaves):
        sway = 0.08 * math.sin(t * 1.3 + i)
        a = a + sway
        d = np.array([math.sin(a), -math.cos(a), 0.15])
        d /= np.linalg.norm(d)
        n = np.array([0.2, 0.1, 1.0]); n -= d * (n @ d); n /= np.linalg.norm(n)
        side = np.cross(d, n)
        ctr = np.array(c) + d * 0.16
        sc.ellipsoid(ctr, (0.17, 0.075, 0.012), np.stack([d, side, n]), M_LEAF, 60 + i)
    # moon far behind
    sc.sphere((-11.0, 17.0, -45.0), 1.5, M_MOON, 70)


# =================================================================== spider
REST = [(28, 0.215), (62, 0.19), (108, 0.13), (152, 0.19)]  # deg from forward, reach
PHASE = [0.0, 0.5, 0.0, 0.5, 0.5, 0.0, 0.5, 0.0]


def leg_offsets(F, S, s):
    offs = []
    for side in (1, -1):
        for ang, reach in REST:
            a = math.radians(ang)
            offs.append((F * math.cos(a) + S * side * math.sin(a)) * reach * s)
    return offs


def gait_feet(t, path, s, U=np.array([0, 0, 1.0]), T=0.42, duty=0.62, lift=0.035):
    """Procedural tetrapod gait. path(t) -> (pos, F). Returns feet + time since touchdown."""
    feet, since = [], []
    for i in range(8):
        ph = PHASE[i] + 0.07 * (i % 4)
        u = t / T + ph
        k = math.floor(u)
        f = u - k

        def plant(kk):
            tm = (kk + duty / 2 - ph) * T
            p, F = path(tm)
            S = np.cross(F, U)
            return p + leg_offsets(F, S, s)[i]
        if f < duty:
            a = plant(k)
            b = plant(k - 1)
            moved = np.linalg.norm(a - b) > 1e-4
            feet.append(a)
            since.append(f * T if moved else 99.0)
        else:
            q = (f - duty) / (1 - duty)
            a, b = plant(k), plant(k + 1)
            if np.linalg.norm(a - b) < 1e-4:
                feet.append(a); since.append(99.0)
            else:
                feet.append(a + (b - a) * smooth(q) + U * lift * s * math.sin(math.pi * q))
                since.append(99.0)
    return feet, since


def two_bone(hip, target, L1, L2, pole):
    d = target - hip
    dist = np.linalg.norm(d)
    dist_c = min(dist, (L1 + L2) * 0.999)
    dn = d / (dist + 1e-9)
    a = (L1 * L1 - L2 * L2 + dist_c * dist_c) / (2 * dist_c)
    h = math.sqrt(max(L1 * L1 - a * a, 0.0))
    pp = pole - dn * (pole @ dn)
    pp /= (np.linalg.norm(pp) + 1e-9)
    knee = hip + dn * a + pp * h
    end = hip + dn * dist_c
    return knee, end


def add_spider(sc, pos, F, feet, s=1.0, U=np.array([0, 0, 1.0]), oid=100, breathe=0.0):
    F = norm(F)
    S = np.cross(F, U)
    h = 0.03 * s
    ceph = pos + F * 0.035 * s + U * h
    abd = pos - F * 0.07 * s + U * (h + 0.012 * s)
    ax = np.stack([F, S, U])
    sc.ellipsoid(ceph, (0.04 * s, 0.033 * s, 0.021 * s), ax, M_CEPH, oid, 0.6)
    sc.ellipsoid(abd, (0.075 * s * (1 + breathe), 0.055 * s, 0.038 * s), ax, M_ABD, oid + 1, 0.6)
    # eyes + chelicerae + palps
    for sd in (1, -1):
        sc.sphere(ceph + F * 0.036 * s + S * sd * 0.01 * s + U * 0.012 * s, 0.0065 * s, M_EYE, oid + 2, 0.4)
        sc.capsule(ceph + F * 0.035 * s + S * sd * 0.008 * s, ceph + F * 0.05 * s + S * sd * 0.007 * s - U * 0.015 * s,
                   0.0055 * s, M_LEG, oid + 3, 0.4)
        sc.capsule(ceph + F * 0.03 * s + S * sd * 0.02 * s, ceph + F * 0.075 * s + S * sd * 0.03 * s - U * 0.012 * s,
                   0.004 * s, M_LEG, oid + 4, 0.4)
    # legs
    for i in range(8):
        side = 1 if i < 4 else -1
        leg = i % 4
        hip = ceph + F * (0.022 - 0.016 * leg) * s + S * side * 0.026 * s
        foot = feet[i]
        reach = REST[leg][1] * s
        tot = reach * 1.45
        L1, L2, L3 = tot * 0.44, tot * 0.40, tot * 0.20
        out = foot - hip
        out_pl = out - U * (out @ U)
        on = out_pl / (np.linalg.norm(out_pl) + 1e-9)
        ankle = foot + norm(U * 0.9 + on * -0.45) * L3
        knee, ankle2 = two_bone(hip, ankle, L1, L2, U * 1.0 + on * 0.25)
        r = 0.0075 * s
        sc.capsule(hip, knee, r, M_LEG, oid + 10 + i * 3, 0.5)
        sc.capsule(knee, ankle2, r * 0.85, M_LEG, oid + 11 + i * 3, 0.5)
        sc.capsule(ankle2, foot, r * 0.6, M_LEG, oid + 12 + i * 3, 0.5)


def static_path(p, F):
    p = np.asarray(p, float); F = norm(F)
    return lambda t: (p, F)


# =================================================================== fly
def add_fly(sc, pos, heading, t, flap=True, oid=300, s=1.0, up=np.array([0, 0, 1.0])):
    Fh = norm(heading)
    Uv = up - Fh * (up @ Fh); Uv = norm(Uv)
    S = np.cross(Fh, Uv)
    ax = np.stack([Fh, S, Uv])
    sc.ellipsoid(pos, (0.04 * s, 0.024 * s, 0.024 * s), ax, M_FLY, oid, 0.6)
    sc.ellipsoid(pos - Fh * 0.045 * s, (0.035 * s, 0.022 * s, 0.02 * s), ax, M_FLY, oid + 1, 0.6)
    head = pos + Fh * 0.05 * s
    sc.sphere(head, 0.02 * s, M_FLY, oid + 2, 0.5)
    for sd in (1, -1):
        sc.sphere(head + S * sd * 0.014 * s + Fh * 0.006 * s + Uv * 0.004 * s, 0.013 * s, M_FLYEYE, oid + 3, 0.4)
    ang = (0.6 * math.sin(t * 70)) if flap else 0.25
    for sd in (1, -1):
        wd = norm(-Fh * 0.6 + S * sd * math.cos(ang) + Uv * math.sin(ang))
        wn = norm(np.cross(wd, Fh))
        root = pos + Uv * 0.018 * s + S * sd * 0.01 * s
        sc.ellipsoid(root + wd * 0.045 * s, (0.05 * s, 0.02 * s, 0.003 * s),
                     np.stack([wd, norm(np.cross(wn, wd)), wn]), M_WING, oid + 5 + (sd > 0), 0.4)
    for sd in (1, -1):
        for q in range(3):
            a = pos + S * sd * 0.012 * s + Fh * (0.02 - 0.02 * q) * s - Uv * 0.01 * s
            b = a + S * sd * 0.03 * s - Uv * 0.03 * s + Fh * (0.01 - 0.01 * q) * s
            sc.capsule(a, b, 0.003 * s, M_FLY, oid + 8, 0.4)


# =================================================================== macro leg
class MacroLeg:
    """A big tarsus with branched drip-tip setae and claws. Built around tip=origin."""

    def __init__(self, seed=4, D=(-0.35, 1.0, 0.3), hairy=True, nh=150):
        rng = np.random.default_rng(seed)
        D = norm(D)
        self.D = D
        e1 = norm(np.cross(D, [0, 0, 1.0]))
        e2 = np.cross(D, e1)
        caps_seg = []
        self.base_r = 0.1
        caps_seg.append((D * 0.06, D * 1.5, 0.095))
        D2 = norm(D + np.array([-0.4, 0.1, -0.1]))
        caps_seg.append((D * 1.5, D * 1.5 + D2 * 3.0, 0.115))
        self.segs = caps_seg
        hairs, branches, tips = [], [], []
        if hairy:
            for q in range(nh):
                t = 0.04 + 1.5 * (q / nh) ** 1.1 + rng.uniform(-0.02, 0.02)
                phi = q * 2.39996 + rng.uniform(-0.3, 0.3)
                rad = e1 * math.cos(phi) + e2 * math.sin(phi)
                r = 0.095 if t < 1.5 else 0.115
                base = D * t + rad * r * 0.9
                hd = norm(rad * 0.55 - D * 0.85 + rng.normal(0, 0.08, 3))
                L = 0.24 + 0.1 * rng.random()
                tip = base + hd * L
                hairs.append((base, tip))
                tips.append(tip)
                side = norm(np.cross(hd, rad))
                for f, sd in ((0.45, 1), (0.7, -1)):
                    p = base + hd * L * f
                    bd = norm(hd * 0.7 + side * sd * 0.7 + rad * 0.2)
                    bt = p + bd * 0.08
                    branches.append((p, bt))
                    tips.append(bt)
        self.hairs, self.branches = hairs, branches
        # claws
        claws = []
        for sd, k in ((1, 0.035), (-1, 0.035), (0, 0.0)):
            a = D * 0.02 + e1 * sd * k
            b = a - D * 0.1 + e2 * 0.02
            c = b - D * 0.04 - e2 * 0.06 + e1 * sd * 0.01
            claws.append((a, b)); claws.append((b, c))
            tips.append(c)
        self.claws = claws
        self.tips = np.array(tips)
        self.low = float(self.tips[:, 1].min())

    def place(self, cx, gap):
        """Tip position so the lowest hair tips rest on the droplet at x=cx (gap=0: touching)."""
        if not hasattr(self, '_yoff'):
            low = np.argsort(self.tips[:, 1])[:6]
            self._sx, self._sz = self.tips[low][:, 0].mean(), self.tips[low][:, 2].mean()
            rel = self.tips - np.array([self._sx, 0.0, self._sz])
            dh = np.hypot(rel[:, 0], rel[:, 2])
            m = dh < DROP_R
            self._yoff = float((np.sqrt(DROP_R ** 2 - dh[m] ** 2) - rel[m, 1]).max())
        return np.array([cx - self._sx, self._yoff + gap, -self._sz])

    def add(self, sc, tip, mat_leg=M_LEGMAC, oid=400, hot_tips=None, hair_mat=M_HAIR):
        tip = np.asarray(tip, float)
        for k, (a, b, r) in enumerate(self.segs):
            sc.capsule(tip + a, tip + b, r, mat_leg, oid + k, 0.5)
        if self.hairs:
            hs = np.array(self.hairs)
            sc.add_caps(cap_rows(tip + hs[:, 0], tip + hs[:, 1], 0.011, hair_mat, oid + 5, 0.5))
            bs = np.array(self.branches)
            sc.add_caps(cap_rows(tip + bs[:, 0], tip + bs[:, 1], 0.007, hair_mat, oid + 5, 0.45))
        cs = np.array(self.claws)
        sc.add_caps(cap_rows(tip + cs[:, 0], tip + cs[:, 1], 0.012, M_CLAW, oid + 6, 0.5))
        if hot_tips is not None and len(hot_tips):
            sc.add_ells(sphere_rows(hot_tips, 0.022, M_HAIR_HOT, oid + 7, 0.6))


DROP_X = np.arange(-6, 7) * 0.6
DROP_R = 0.16


def add_thread(sc, pull=None, drop_mat=M_GLUE_BIG, stretch=None, oid=500, spacing=0.6):
    """Horizontal capture thread with big glue droplets. pull(x)->dy."""
    drop_x = np.arange(-8, 9) * spacing
    xs = np.linspace(-4.0, 4.0, 81)
    ys = np.zeros_like(xs) if pull is None else np.array([pull(x) for x in xs])
    pts = np.stack([xs, ys, np.zeros_like(xs)], 1)
    sc.add_caps(cap_rows(pts[:-1], pts[1:], 0.028, M_THREAD, oid, 0.5))
    for k, x in enumerate(drop_x):
        y = 0.0 if pull is None else pull(x)
        st = 0.0 if stretch is None else stretch.get(k, 0.0)
        c = np.array([x, y + DROP_R * 0.6 * st, 0.0])
        sc.ellipsoid(c, (DROP_R * (1 - 0.15 * st), DROP_R * (1 + 0.6 * st), DROP_R * (1 - 0.15 * st)),
                     np.eye(3), drop_mat, oid + 1 + k, 0.5)
        # satellite droplets
        for f in (0.33, 0.66):
            xx = x + spacing * f
            yy = 0.0 if pull is None else pull(xx)
            sc.sphere((xx, yy, 0.0), 0.045, drop_mat, oid + 30 + k, 0.5)


# =================================================================== text helpers
def caption(img, lines, y, t, t0, color=WHITE, scale=2, cps=40, pad=6, colors=None, box=True):
    """Typewriter caption block centred horizontally, starting at row y."""
    if t < t0:
        return
    n = (t - t0) * cps
    lh = 7 * scale + 5
    if box:
        wmax = max(text_width(s, scale) for s in lines)
        alpha = clamp((t - t0) * 6)
        panel(img, W // 2 - wmax // 2 - pad - 2, y - pad, W // 2 + wmax // 2 + pad + 2,
              y + lh * len(lines) - 5 + pad, alpha=0.78 * alpha)
    for k, s in enumerate(lines):
        c = colors[k] if colors else color
        draw_text(img, s, W // 2, y + k * lh, scale, c, nchars=n)
        n -= len(s)
        if n <= 0:
            break


def label(img, cam, p3, text, t, t0, dx, dy, color=WHITE):
    """Pointer label to a 3D point."""
    if t < t0:
        return
    pr = project(cam, p3)
    if pr is None:
        return
    sx, sy, _ = pr
    lx, ly = sx + dx, sy + dy
    k = clamp((t - t0) * 4)
    ex, ey = sx + (lx - sx) * k, sy + (ly - sy) * k
    line(img, sx, sy, ex, ey, color)
    img[int(round(sy)) - 1:int(round(sy)) + 2, int(round(sx)) - 1:int(round(sx)) + 2] = color
    if k >= 1:
        wv = text_width(text, 1)
        bx = int(lx - wv / 2)
        bx = max(4, min(W - wv - 4, bx))
        panel(img, bx - 4, int(ly) - 6, bx + wv + 3, int(ly) + 8, alpha=0.85, border=color)
        draw_text(img, text, bx, int(ly) - 3, 1, color, align='left', nchars=(t - t0 - 0.25) * 40)


def sparkle(img, x, y, size, color=(255, 255, 255)):
    x, y = int(round(x)), int(round(y))
    for d in range(-size, size + 1):
        for (xx, yy) in ((x + d, y), (x, y + d)):
            if 0 <= xx < W and 0 <= yy < H:
                img[yy, xx] = color


def finalize(img):
    return np.clip(img, 0, 255)


# =================================================================== scenes
FLY_HIT = np.array([0.44, -0.40, 0.0])
T_HIT = 2.2


def fly_disp_fn(t):
    """Web bounce after the fly impact (z displacement)."""
    if t < T_HIT:
        return None
    dt = t - T_HIT
    amp = -0.07 * math.exp(-2.5 * dt) * math.cos(13 * dt)

    def D(p):
        p = np.array(p, float, copy=True)
        if p.ndim == 1:
            d2 = np.sum((p[:2] - FLY_HIT[:2]) ** 2)
            p[2] += amp * math.exp(-d2 / 0.08)
        else:
            d2 = np.sum((p[:, :2] - FLY_HIT[:2]) ** 2, 1)
            p[:, 2] += amp * np.exp(-d2 / 0.08)
        return p
    return D


def fly_state(t):
    """Fly position and heading (flight then stuck with struggle)."""
    if t < T_HIT:
        s = t / T_HIT
        p0 = np.array([1.6, 0.6, 1.1])
        p1 = FLY_HIT + np.array([0, 0, 0.03])
        mid = np.array([1.1, -0.6, 0.9])
        p = (1 - s) ** 2 * p0 + 2 * (1 - s) * s * mid + s * s * p1
        dp = 2 * (1 - s) * (mid - p0) + 2 * s * (p1 - mid)
        p = p + np.array([0, 0.02 * math.sin(t * 9), 0])
        return p, dp, True
    dt = t - T_HIT
    D = fly_disp_fn(t)
    p = D(FLY_HIT + np.array([0, 0, 0.03]))
    wig = 0.25 * math.sin(dt * 23) * (0.4 + 0.6 * (math.sin(dt * 2.3) > 0))
    hd = np.array([-math.cos(2.3 + wig), math.sin(2.3 + wig) * 0.6, 0.0])
    flap = (math.sin(dt * 2.3) > 0.3)
    return p, hd, flap


def spider_s1_path(t):
    hub = np.array([0.0, 0.0, 0.0])
    tgt = FLY_HIT - norm(FLY_HIT) * 0.17
    down = np.array([0.0, -1.0, 0.0])
    dirn = norm(tgt - hub)
    if t < 3.1:
        return hub, down
    k = smooth((t - 3.1) / 0.6)
    F = norm(down * (1 - k) + dirn * k)
    d = ease_out((t - 3.5) / 3.2) * np.linalg.norm(tgt - hub)
    return hub + dirn * max(d, 0.0), F


SP_S = 1.0


def scene_hook(t):
    cam = look_at((0.32 - 0.03 * t, 0.12, 3.45 - 0.07 * t), (0.08, -0.06, 0), 50)
    sc = Scene()
    D = fly_disp_fn(t)
    WEB.add(sc, disp=D)
    add_scenery(sc, t)
    fp, fh, flap = fly_state(t)
    add_fly(sc, fp, fh, t, flap=flap)
    feet, _ = gait_feet(t, spider_s1_path, SP_S)
    p, F = spider_s1_path(t)
    add_spider(sc, p, F, feet, SP_S, breathe=0.02 * math.sin(t * 3))
    img, _, _ = render(cam, sc, PAL, dusk_bg(t), LIGHT, FILL)
    if T_HIT <= t < T_HIT + 0.35:
        pr = project(cam, FLY_HIT)
        k = int((t - T_HIT) * 20)
        for a in range(8):
            ang = a * math.pi / 4
            r1, r2 = 6 + k * 3, 9 + k * 4
            line(img, pr[0] + math.cos(ang) * r1, pr[1] + math.sin(ang) * r1,
                 pr[0] + math.cos(ang) * r2, pr[1] + math.sin(ang) * r2, YELLOW)
    if t < 3.6:
        caption(img, ["A FLY HITS THE WEB..."], 30, t, 0.4)
        if t > 2.35:
            caption(img, ["...AND IT'S STUCK."], 56, t, 2.35, color=YELLOW, box=True)
    else:
        lines = ["SO WHY DOESN'T", "THE SPIDER", "GET STUCK?"]
        caption(img, lines, 26, t, 3.6, scale=3, cps=30, colors=[WHITE, YELLOW, YELLOW], pad=8)
    return img


def s2_path(t):
    k = WEB.spoke_near(-math.pi / 2 + 0.05)
    d = WEB.dirs[k]
    start = d * 0.68
    p = start - d * 0.055 * max(t, 0.0)
    return p, -d


def scene_spokes(t):
    ang = math.radians(-28 + 14 * smooth(t / 8))
    tgt = np.array([0.0, -0.34, 0.0])
    cam = look_at(tgt + np.array([math.sin(ang) * 1.25, 0.1, math.cos(ang) * 1.25]), tgt, 50)
    sc = Scene()
    pulse = 0.5 + 0.5 * math.sin(t * 5)
    spoke_mat = M_DRY if (t > 1.2 and (t < 4.0 or pulse > 0.25)) else M_SILK
    drop_mat = M_GLUE_HOT if t > 2.6 else M_GLUE
    WEB.add(sc, spoke_mat=spoke_mat, drop_mat=drop_mat, drop_scale=1.0 + 0.25 * smooth((t - 2.6) / 0.4))
    add_scenery(sc, t + 7)
    fp, fh, _ = fly_state(t + 7)
    add_fly(sc, fp, fh, t + 7, flap=False)
    feet, _ = gait_feet(t, s2_path, SP_S)
    p, F = s2_path(t)
    add_spider(sc, p, F, feet, SP_S)
    img, _, _ = render(cam, sc, PAL, dusk_bg(t + 7, pan=ang * 40), LIGHT, FILL)
    caption(img, ["TRICK 1"], 18, t, 0.2, color=YELLOW, scale=2)
    caption(img, ["NOT ALL SILK", "IS STICKY"], 48, t, 0.5, scale=3, cps=30)
    # labels
    kL = WEB.spoke_near(math.radians(200))
    label(img, cam, WEB.dirs[kL] * 0.5, "DRY SPOKES", t, 1.3, 10, 46, CYAN)
    i = int(np.argmin(np.linalg.norm(WEB.drops - np.array([0.33, -0.33, 0]), axis=1)))
    label(img, cam, WEB.drops[i], "GLUE SPIRAL", t, 2.7, -40, 52, YELLOW)
    caption(img, ["SPIDERS TEND TO", "WALK ON THE", "DRY SPOKES."], 372, t, 4.4)
    return img


def scene_number(t):
    ang = math.radians(10 * math.sin(t * 0.25))
    tgt = np.array([0.0, 0.05, 0.0])
    cam = look_at(tgt + np.array([math.sin(ang) * 4.4, 0.0, math.cos(ang) * 4.4]), tgt, 50)
    prog = ease_out((t - 0.5) / 4.6) if t > 0.5 else 0.0
    sc = Scene()
    WEB.add(sc, progress=prog if t > 0.5 else 0.0)
    add_scenery(sc, t + 15)
    feet, _ = gait_feet(t, static_path((0, 0, 0), (0, -1, 0)), SP_S)
    add_spider(sc, np.zeros(3), np.array([0, -1.0, 0]), feet, SP_S, breathe=0.02 * math.sin(t * 3))
    fp, fh, _ = fly_state(t + 15)
    add_fly(sc, fp, fh, t + 15, flap=False)
    img, _, _ = render(cam, sc, PAL, dusk_bg(t + 15, pan=ang * 40), LIGHT, FILL)
    # spider "laying" sparkle at the build front
    if 0.5 < t < 5.1:
        pr = project(cam, WEB.spiral_point(prog))
        if pr:
            sparkle(img, pr[0], pr[1], 2 + int(t * 8) % 2, YELLOW)
    caption(img, ["HOW MUCH GLUE LINE", "IS IN ONE WEB?"], 20, t, 0.2)
    val = int(round(2321 * prog))
    num = f"{val:,} CM"
    y0 = 300
    panel(img, 10, y0 - 10, W - 11, y0 + 128, alpha=0.82)
    draw_text(img, num, W // 2, y0, 4, YELLOW)
    caption(img, ["OF STICKY CAPTURE", "SPIRAL THREAD"], y0 + 40, t, 1.2, box=False)
    caption(img, ["AVERAGE FOR ONE WEB OF THE", "BANDED GARDEN SPIDER"], y0 + 82, t, 2.2,
            scale=1, box=False, cps=60, colors=[WHITE, YELLOW])
    if t > 5.6:
        caption(img, ["THAT'S OVER 23 METERS!"], y0 + 108, t, 5.6, scale=1, color=CYAN, box=False, cps=40)
    caption(img, ["SOURCE: OPELL 2021, J. ARACHNOLOGY", "48:278-283, TABLE 1"], 446, t, 2.6,
            scale=1, cps=80, color=(190, 180, 210), pad=4)
    return img


def s4_path(t):
    start = np.array([0.42, 0.28, 0.0])
    dirn = norm(np.array([-1.0, 0.35, 0.0]))
    return start + dirn * 0.075 * max(t, 0.0), dirn


def scene_touch(t):
    p, F = s4_path(t)
    tgt = p + np.array([0.0, -0.02, 0.0])
    cam = look_at(tgt + np.array([0.36, -0.55, 0.58]), tgt, 50, roll=0.0)
    sc = Scene()
    WEB.add(sc)
    add_scenery(sc, t + 25)
    feet, since = gait_feet(t, s4_path, SP_S, T=0.38)
    add_spider(sc, p, F, feet, SP_S)
    img, _, _ = render(cam, sc, PAL, dusk_bg(t + 25, pan=-60), LIGHT, FILL)
    for f, sn in zip(feet, since):
        if sn < 0.16:
            pr = project(cam, f)
            if pr:
                sparkle(img, pr[0], pr[1], 3 - int(sn * 15), YELLOW)
    caption(img, ["BUT WHILE BUILDING", "EACH WEB, ITS LEGS", "PUSH ON GLUE LINES"], 18, t, 0.2)
    caption(img, ["HUNDREDS TO", "THOUSANDS", "OF TIMES."], 318, t, 1.8, scale=3, color=YELLOW, cps=26)
    caption(img, ["SO IT NEEDS", "MORE TRICKS..."], 410, t, 4.0)
    return img


MLEG = MacroLeg(seed=4)
MLEG_SMOOTH = None


def leg_gap(t, t_down=(0.3, 2.6), t_up=(5.0, 7.2), low=-0.035, high=1.4, top=1.1):
    if t < t_down[0]:
        return high
    if t < t_down[1]:
        return high + (low - high) * smooth((t - t_down[0]) / (t_down[1] - t_down[0]))
    if t < t_up[0]:
        return low
    return low + (top - low) * smooth((t - t_up[0]) / (t_up[1] - t_up[0]))


def contacts(leg, tip, cx):
    pts = tip + leg.tips
    c = np.array([cx, 0.0, 0.0])
    d = np.linalg.norm(pts - c, axis=1)
    return pts[d < DROP_R * 1.01]


def scene_hairs(t):
    ang = math.radians(28 - 30 * smooth(t / 9))
    tgt = np.array([0.0, 0.24, 0.0])
    dist = 1.9 - 0.3 * smooth((t - 2) / 3)
    cam = look_at(tgt + np.array([math.sin(ang) * dist, 0.3, math.cos(ang) * dist]), tgt, 46)
    gap = leg_gap(t, top=0.7)
    tip = MLEG.place(0.0, gap)
    hot = contacts(MLEG, tip, 0.0)
    sc = Scene()
    wob = 0.0
    if t > 5.0:
        wob = 0.22 * math.exp(-2.5 * (t - 5.0)) * math.sin(15 * (t - 5.0))
    add_thread(sc, stretch={8: wob})
    MLEG.add(sc, tip, hot_tips=hot if (int(t * 10) % 2 == 0) else None)
    img, _, _ = render(cam, sc, PAL, bokeh_bg(t), (-0.4, 0.8, 0.6), FILL)
    caption(img, ["TRICK 2"], 18, t, 0.2, color=YELLOW)
    caption(img, ["HAIRY FEET"], 44, t, 0.5, scale=3, cps=30)
    if t < 5.2:
        caption(img, ["BRANCHED HAIRS MEAN", "ONLY TINY TIPS", "TOUCH THE GLUE."], 392, t, 1.6)
    else:
        caption(img, ["LIKE RAIN OFF A LEAF,", "GLUE SLIDES OFF", "THEIR POINTED TIPS."], 392, t, 5.2)
    if len(hot) and gap < 0.0:
        c = hot.mean(0)
        label(img, cam, c, "CONTACT POINTS", t, 2.6, 50, -70, WHITE)
    return img


MLEG_A = MacroLeg(seed=9, nh=80, D=(-0.12, 1.0, 0.3))
MLEG_B = MacroLeg(seed=9, nh=80, D=(-0.12, 1.0, 0.3))


def scene_coat(t):
    tgt = np.array([-0.1, 0.5, 0.0])
    ang = math.radians(8 * math.sin(t * 0.3))
    cam = look_at(tgt + np.array([math.sin(ang) * 3.2, 0.3, math.cos(ang) * 3.2]), tgt, 46)
    xl, xr = -0.45, 0.45
    gl = leg_gap(t, (0.2, 2.0), (3.2, 5.0), high=0.75, top=0.62)
    # washed leg: gets held, strand stretches
    held_top = 0.2
    if t < 3.2:
        gr = gl
        pull = 0.0
    else:
        k = smooth((t - 3.2) / 1.8)
        gr = -0.035 + (held_top + 0.035) * k
        jit = 0.025 * math.sin(t * 31) * smooth((t - 4.5) / 0.5)
        gr += jit
        pull = 0.22 * k + jit * 0.5
    stretch = {9: clamp(pull / 0.22) * 0.8}

    def pull_fn(x):
        return pull * math.exp(-((x - xr) / 0.7) ** 2)
    tipL = MLEG_A.place(xl, gl)
    tipR = MLEG_B.place(xr, gr + pull)
    sc = Scene()
    add_thread(sc, pull=pull_fn, stretch=stretch, spacing=0.45)
    MLEG_A.add(sc, tipL, mat_leg=M_COAT, oid=400)
    MLEG_B.add(sc, tipR, mat_leg=M_WASHED, oid=420)
    if t > 3.2:
        top = np.array([xr, pull + DROP_R * (1 + 0.6 * 0.8 * clamp(pull / 0.22)) + DROP_R * 0.5 * clamp(pull / 0.22), 0])
        lows = np.argsort(MLEG_B.tips[:, 1])[:5]
        for k, li in enumerate(lows):
            low_pt = tipR + MLEG_B.tips[li]
            L = max(np.linalg.norm(low_pt - top), 1e-3)
            rr = max(0.009, 0.026 * math.sqrt(0.12 / L)) * (1.0 if k == 0 else 0.6)
            base = top + (low_pt - top) * np.array([0.25, 0.0, 0.25]) - np.array([0, 0.03, 0])
            sc.capsule(base, low_pt, rr, M_STRAND, 600)
    img, _, _ = render(cam, sc, PAL, bokeh_bg(t, seed=8), (-0.4, 0.8, 0.6), FILL)
    # coating shimmer on the coated leg
    for k in range(5):
        u = (t * 0.6 + k / 5) % 1.0
        p = tipL + MLEG_A.D * (0.2 + 1.8 * u) + np.array([0.08, 0, 0.1])
        pr = project(cam, p)
        if pr and (int(t * 12 + k) % 3):
            sparkle(img, pr[0], pr[1], 1 + (k % 2), (200, 255, 255))
    caption(img, ["TRICK 3"], 18, t, 0.2, color=YELLOW)
    caption(img, ["NON-STICK", "COATING"], 44, t, 0.5, scale=3, cps=30)
    pa = project(cam, tipL + MLEG_A.D * 1.9)
    pb = project(cam, tipR + MLEG_B.D * 1.9)
    if t > 0.9:
        for pr, txt, col in ((pa, "COATED", CYAN), (pb, "WASHED", ORANGE)):
            if pr:
                x = int(clamp(pr[0], 30, W - 30))
                panel(img, x - 24, 128, x + 23, 142, alpha=0.85, border=col)
                draw_text(img, txt, x, 132, 1, col, nchars=(t - 0.9) * 30)
    caption(img, ["IN A LAB TEST, LEGS", "WASHED WITH SOLVENT", "STUCK TO THE GLUE", "MORE STRONGLY."], 370, t, 3.4,
            colors=[WHITE, WHITE, ORANGE, ORANGE])
    return img


def scene_careful(t):
    ang = math.radians(-60 + 8 * t)
    tgt = np.array([0.0, 0.42, 0.0])
    cam = look_at(tgt + np.array([math.sin(ang) * 2.4, 0.2, math.cos(ang) * 2.4]), tgt, 46)
    # down, touch, straight lift, repeat
    cyc = t % 2.5
    gap = leg_gap(cyc, (0.0, 0.8), (1.2, 2.0), high=0.5, top=0.5)
    tip = MLEG.place(0.0, gap)
    sc = Scene()
    add_thread(sc)
    MLEG.add(sc, tip, hot_tips=contacts(MLEG, tip, 0.0) if 0.8 < cyc < 1.2 else None)
    img, _, _ = render(cam, sc, PAL, bokeh_bg(t, seed=12), (-0.4, 0.8, 0.6), FILL)
    # path diagrams
    c0 = project(cam, (0.0, DROP_R, 0.0))
    x0, y0 = c0[0], c0[1]
    if t > 0.5:
        ax = x0 + 52
        line(img, ax, y0 - 6, ax, y0 - 120, GREEN, dotted=3)
        for d in range(1, 6):
            line(img, ax - d, y0 - 120 + d, ax + d, y0 - 120 + d, GREEN)
        panel(img, int(ax) - 34, int(y0) - 150, int(ax) + 33, int(y0) - 136, alpha=0.85, border=GREEN)
        draw_text(img, "LIFT: YES", ax, y0 - 146, 1, GREEN)
    if t > 1.6:
        bx = x0 - 30
        line(img, bx, y0 - 30, bx - 80, y0 - 30, RED, dotted=3)
        for d in range(1, 6):
            line(img, bx - 80 + d, y0 - 30 - d, bx - 80 + d, y0 - 30 + d, RED)
        xm, ym = bx - 40, y0 - 30
        for d in range(-5, 6):
            for w in (0, 1):
                for (xx, yy) in ((xm + d + w, ym + d), (xm + d + w, ym - d)):
                    if 0 <= int(xx) < W and 0 <= int(yy) < H:
                        img[int(yy), int(xx)] = RED
        panel(img, int(bx) - 74, int(y0) - 60, int(bx) - 9, int(y0) - 46, alpha=0.85, border=RED)
        draw_text(img, "DRAG: NO", bx - 41, y0 - 56, 1, RED)
    caption(img, ["TRICK 4"], 18, t, 0.2, color=YELLOW)
    caption(img, ["CAREFUL STEPS"], 44, t, 0.5, scale=3, cps=30)
    caption(img, ["IT PLACES AND LIFTS", "EACH FOOT GENTLY,", "NEVER PULLING", "ON THE LINE."], 372, t, 1.0)
    return img


def scene_recap(t):
    ang = math.radians(-12 + 10 * smooth(t / 6))
    tgt = np.array([0.0, -0.1, 0.0])
    cam = look_at(tgt + np.array([math.sin(ang) * 3.9, 0.1, math.cos(ang) * 3.9]), tgt, 50)
    sc = Scene()
    WEB.add(sc)
    add_scenery(sc, t + 54)
    feet, _ = gait_feet(t, static_path((0, 0, 0), (0, -1, 0)), SP_S)
    add_spider(sc, np.zeros(3), np.array([0, -1.0, 0]), feet, SP_S, breathe=0.02 * math.sin(t * 3))
    fp, fh, _ = fly_state(t + 54)
    add_fly(sc, fp, fh, t + 54, flap=False)
    img, _, _ = render(cam, sc, PAL, dusk_bg(t + 54, pan=ang * 40), LIGHT, FILL)
    caption(img, ["HOW IT STAYS FREE:"], 18, t, 0.1, color=YELLOW)
    items = ["* DRY SPOKES", "* HAIRY FEET", "* NON-STICK COAT", "* CAREFUL STEPS"]
    y0 = 52
    xl = (W - text_width(items[2], 2)) // 2
    if t > 0.3:
        panel(img, xl - 10, y0 - 8, W - xl + 9, y0 + 4 * 17 + 2, alpha=0.8 * clamp((t - 0.3) * 6))
    for k, s in enumerate(items):
        tk = 0.4 + 0.45 * k
        if t > tk:
            draw_text(img, s, xl, y0 + 17 * k, 2, WHITE, align='left', nchars=(t - tk) * 40)
            # green check over the '*'
            if (t - tk) > 0.05:
                draw_text(img, "*", xl, y0 + 17 * k, 2, GREEN, align='left')
    caption(img, ["THE WEB TRAPS", "THE FLY,"], 340, t, 2.6, scale=3, cps=30)
    caption(img, ["NOT ITS MAKER."], 400, t, 3.6, scale=3, color=YELLOW, cps=30)
    return img


SCENES = [
    (0.0, 7.0, scene_hook),
    (7.0, 15.0, scene_spokes),
    (15.0, 25.0, scene_number),
    (25.0, 31.0, scene_touch),
    (31.0, 40.0, scene_hairs),
    (40.0, 49.0, scene_coat),
    (49.0, 54.0, scene_careful),
    (54.0, 60.0, scene_recap),
]
XF = 0.2  # half-length of dissolve transitions

BAYER8 = None


def _bayer8():
    b = np.array([[0, 2], [3, 1]])
    for _ in range(2):
        b = np.block([[4 * b, 4 * b + 2], [4 * b + 3, 4 * b + 1]])
    return (b + 0.5) / 64.0


B8 = np.tile(_bayer8(), (H // 8 + 1, W // 8 + 1))[:H, :W]


def frame_at(T):
    for k, (a, b, fn) in enumerate(SCENES):
        if a <= T < b or (k == len(SCENES) - 1 and T >= b):
            img = fn(T - a)
            # dissolve into the next scene
            if k + 1 < len(SCENES) and T > b - XF:
                a2, b2, fn2 = SCENES[k + 1]
                img2 = fn2(T - a2)
                alpha = (T - (b - XF)) / (2 * XF)
                m = B8 < alpha
                img[m] = img2[m]
            elif k > 0 and T < a + XF:
                a0, b0, fn0 = SCENES[k - 1]
                img0 = fn0(T - a0)
                alpha = (T - (a - XF)) / (2 * XF)
                m = B8 >= alpha
                img[m] = img0[m]
            # fade in / out at very start and end
            if T < 0.35:
                img *= smooth(T / 0.35)
            if T > DURATION - 0.5:
                img *= smooth((DURATION - T) / 0.5)
            return finalize(img).astype(np.uint8)
    raise ValueError(T)


def _render_one(i):
    return frame_at(i / FPS).tobytes()


def main():
    if len(sys.argv) > 1 and sys.argv[1] == 'preview':
        from PIL import Image
        outdir = os.path.join(HERE, '..', 'preview')
        os.makedirs(outdir, exist_ok=True)
        for s in sys.argv[2:]:
            T = float(s)
            img = frame_at(T)
            Image.fromarray(img).resize((W * 2, H * 2), Image.NEAREST).save(
                os.path.join(outdir, f"f_{T:06.2f}.png"))
            print("wrote", T)
        return
    if len(sys.argv) > 1 and sys.argv[1] == 'render':
        import multiprocessing as mp
        n = int(DURATION * FPS)
        out = sys.argv[2] if len(sys.argv) > 2 else OUT
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
               '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
               '-vf', f'scale={W * SCALE}:{H * SCALE}:flags=neighbor',
               '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-tune', 'animation',
               '-pix_fmt', 'yuv420p', '-r', str(FPS), '-movflags', '+faststart', out]
        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        with mp.get_context('spawn').Pool(max(1, os.cpu_count() - 1)) as pool:
            for i, buf in enumerate(pool.imap(_render_one, range(n), chunksize=6)):
                ff.stdin.write(buf)
                if i % 300 == 0:
                    print(f"frame {i}/{n}", flush=True)
        ff.stdin.close()
        ff.wait()
        print("done", out)


if __name__ == '__main__':
    main()
