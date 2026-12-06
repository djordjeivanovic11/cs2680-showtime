"""'Why don't spiders stick to their own webs?' -- a 60 s pixel-art 3D explainer.

Everything is drawn in code: analytic 3D primitives -> banded/dithered pixel-art shading
at 270x480, then nearest-neighbour upscaled x4 to 1080x1920 @ 60 fps.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from render import (Scene, render, look_at, project, W, H, F_MINW, F_SKIPTINY, F_NOOUT, BAYER)
from font import draw_text, draw_text_centered, text_width

FPS = 60
DUR = 60.0
NFRAMES = int(DUR * FPS)
RNG = np.random.default_rng(7)

# ----------------------------------------------------------------------------- palettes
K = 6


def ramp(dark, mid, light):
    d, m, l = (np.array(c, float) for c in (dark, mid, light))
    out = []
    for i in range(K):
        x = i / (K - 1)
        if x < 0.5:
            c = d + (m - d) * (x / 0.5)
        else:
            c = m + (l - m) * ((x - 0.5) / 0.5)
        out.append(c)
    return np.clip(np.array(out), 0, 255)


M = dict(SPOKE=0, SPIRAL=1, GLUE=2, ABD=3, ABD2=4, BLACK=5, CEPH=6, LEG=7, LEG2=8, EYE=9,
         FLY=10, FLYEYE=11, WING=12, BRANCH=13, LEAF=14, DRY=15, STICKY=16, HAIR=17, CLAW=18,
         MLEG=19, OIL=20, WRAP=21, UI=22, UI2=23)
PAL = np.zeros((24, K, 3))
INFO = np.zeros((24, 4))  # spec, shininess, rim, special


def setm(name, dark, mid, light, spec=0.0, shin=20.0, rim=0.0, special=0.0):
    i = M[name]
    PAL[i] = ramp(dark, mid, light)
    INFO[i] = (spec, shin, rim, special)


setm('SPOKE', (50, 60, 95), (160, 170, 200), (235, 240, 255), rim=0.2)
setm('SPIRAL', (60, 60, 95), (175, 175, 205), (245, 245, 255), rim=0.2)
setm('GLUE', (110, 50, 10), (235, 165, 40), (255, 245, 180), spec=1.6, shin=40, rim=0.25)
setm('ABD', (90, 55, 0), (235, 185, 25), (255, 248, 160), spec=0.6, shin=30, rim=0.15, special=1.0)
setm('ABD2', (110, 100, 80), (230, 222, 190), (255, 255, 245), spec=0.6, shin=30, rim=0.15)
setm('BLACK', (8, 6, 14), (34, 30, 42), (105, 95, 120), spec=0.8, shin=30, rim=0.2)
setm('CEPH', (60, 60, 75), (180, 180, 192), (255, 255, 255), spec=0.4, shin=12, rim=0.2)
setm('LEG', (10, 8, 14), (48, 36, 40), (130, 105, 100), spec=0.5, shin=25, rim=0.15, special=2.0)
setm('LEG2', (80, 40, 12), (200, 125, 45), (255, 215, 130), spec=0.5, shin=25, rim=0.15)
setm('EYE', (4, 4, 10), (25, 25, 38), (90, 90, 120), spec=2.0, shin=60)
setm('FLY', (14, 18, 24), (60, 70, 80), (150, 175, 170), spec=0.9, shin=30, rim=0.2)
setm('FLYEYE', (60, 0, 0), (175, 30, 20), (255, 120, 80), spec=1.2, shin=40)
setm('WING', (110, 140, 165), (195, 222, 235), (250, 255, 255), spec=0.8, shin=20)
setm('BRANCH', (38, 24, 22), (110, 74, 50), (195, 150, 100), rim=0.1)
setm('LEAF', (14, 40, 32), (58, 128, 60), (185, 225, 110), spec=0.3, shin=15, rim=0.1)
setm('DRY', (20, 60, 95), (60, 190, 235), (210, 252, 255), rim=0.3)
setm('STICKY', (110, 40, 0), (250, 150, 30), (255, 240, 160), spec=0.8, shin=30, rim=0.3)
setm('HAIR', (22, 14, 12), (82, 58, 46), (175, 140, 115), rim=0.2)
setm('CLAW', (30, 14, 6), (130, 75, 30), (240, 195, 120), spec=1.2, shin=40, rim=0.2)
setm('MLEG', (22, 16, 20), (88, 60, 52), (190, 150, 120), spec=0.4, shin=20, rim=0.2)
setm('OIL', (30, 70, 110), (110, 200, 235), (235, 255, 255), spec=2.0, shin=50, rim=0.5)
setm('WRAP', (120, 120, 150), (220, 220, 235), (255, 255, 255), spec=0.3, shin=10, rim=0.2)
setm('UI', (120, 90, 20), (255, 210, 60), (255, 250, 200))
setm('UI2', (30, 80, 110), (90, 210, 245), (230, 255, 255))
PAL = PAL.astype(np.uint8)

LIGHT = np.array([-0.5, 0.75, 0.6])
LIGHT /= np.linalg.norm(LIGHT)

# text colours
C_TXT = (255, 244, 214)
C_YEL = (255, 206, 60)
C_CYAN = (110, 220, 250)
C_ORA = (255, 150, 40)
C_DIM = (180, 170, 200)
C_PANEL = (14, 12, 32)


# ----------------------------------------------------------------------------- helpers
def smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def lerp(a, b, x):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * x


def seg(t, t0, t1):
    return smooth((t - t0) / (t1 - t0))


def keyframes(t, keys):
    """keys: list of (time, value) ; eased piecewise interpolation."""
    if t <= keys[0][0]:
        return np.asarray(keys[0][1], float)
    for (t0, v0), (t1, v1) in zip(keys[:-1], keys[1:]):
        if t <= t1:
            return lerp(v0, v1, smooth((t - t0) / (t1 - t0)))
    return np.asarray(keys[-1][1], float)


def frame_basis(Fv, Nv):
    Fv = np.asarray(Fv, float); Fv = Fv / np.linalg.norm(Fv)
    Nv = np.asarray(Nv, float); Nv = Nv - Fv * (Nv @ Fv); Nv /= np.linalg.norm(Nv)
    Sv = np.cross(Fv, Nv)
    return Fv, Nv, Sv


def rot_cols(Sv, Fv, Nv):
    return np.stack([Sv, Fv, Nv], axis=1)


# ----------------------------------------------------------------------------- backgrounds
_YY = np.arange(H)[:, None] / (H - 1)
_XX = np.arange(W)[None, :] / (W - 1)
_BAY = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]


def gradient_bg(stops, steps=10):
    """stops: list of (pos, rgb). Banded + dithered vertical gradient."""
    pos = np.array([s[0] for s in stops]); cols = np.array([s[1] for s in stops], float)
    y = np.broadcast_to(_YY, (H, W))
    q = y * steps + (_BAY - 0.5)
    q = np.clip(np.floor(q + 0.5) / steps, 0, 1)
    out = np.zeros((H, W, 3))
    for c in range(3):
        out[..., c] = np.interp(q, pos, cols[:, c])
    return out


def disc(img, cx, cy, r, col, alpha=1.0):
    x0, x1 = int(max(0, cx - r - 1)), int(min(W, cx + r + 2))
    y0, y1 = int(max(0, cy - r - 1)), int(min(H, cy + r + 2))
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.sqrt((xx + 0.5 - cx) ** 2 + (yy + 0.5 - cy) ** 2)
    bay = _BAY[y0:y1, x0:x1]
    m_in = d < r - 1.5
    m_edge = (d < r) & ~m_in & (bay < 0.5)
    m = (m_in & (bay < alpha + 0.001 if alpha < 1 else m_in)) | m_edge & (bay < alpha * 0.5)
    sub = img[y0:y1, x0:x1]
    sub[m] = sub[m] * 0.35 + np.array(col, float) * 0.65


SKY_DAWN = [(0.0, (22, 18, 54)), (0.35, (52, 50, 112)), (0.62, (118, 92, 150)), (0.85, (232, 146, 118)), (1.0, (252, 196, 140))]
SKY_MACRO = [(0.0, (12, 26, 30)), (0.5, (30, 62, 58)), (1.0, (70, 98, 70))]
_BOKEH = [(RNG.uniform(-0.2, 1.2), RNG.uniform(0.0, 1.0), RNG.uniform(6, 26), RNG.uniform(0.3, 1.0),
           [(90, 130, 90), (150, 170, 100), (200, 170, 110), (110, 100, 160), (240, 200, 140)][RNG.integers(5)])
          for _ in range(26)]


def background(kind, cam_pos, t):
    if kind == 'macro':
        img = gradient_bg(SKY_MACRO, 8)
        cols = [(70, 120, 80), (120, 150, 90), (60, 100, 90), (160, 170, 110)]
        for i, (bx, by, r, dep, col) in enumerate(_BOKEH):
            cx = (bx + cam_pos[0] * 0.15 * dep) * W
            cy = (by - cam_pos[1] * 0.1 * dep) * H
            disc(img, cx, cy, r * 1.8, cols[i % 4], 0.5)
        return img
    img = gradient_bg(SKY_DAWN, 12)
    for bx, by, r, dep, col in _BOKEH:
        cx = ((bx - cam_pos[0] * 0.12 * dep) % 1.4 - 0.2) * W
        cy = (by * 0.9 + 0.08 + cam_pos[1] * 0.05 * dep) * H
        disc(img, cx, cy, r, col, 0.5)
    return img


# ----------------------------------------------------------------------------- the web
NSP = 30
FLY_ANG = math.atan2(0.30, 0.42)
SP_ANG = FLY_ANG + 2 * np.pi * np.arange(NSP) / NSP + np.r_[0, RNG.uniform(-0.04, 0.04, NSP - 1)]
SP_LEN = 1.0 + 0.06 * np.sin(np.arange(NSP) * 1.7) + RNG.uniform(-0.03, 0.03, NSP)
SP_LEN[0] = 1.0
SP_DIR = np.stack([np.cos(SP_ANG), np.sin(SP_ANG)], 1)
FLY_R = 0.52
FLY_P = np.array([math.cos(FLY_ANG), math.sin(FLY_ANG)]) * FLY_R
T_IMPACT = 6.2


def _spiral(r0, r1, spacing, scale_outer):
    pts, turn_idx = [], []
    j = 0
    while True:
        done = False
        for k in range(NSP):
            r = r0 + spacing * (j + k / NSP)
            if r > r1:
                done = True
                break
            rr = r * (1 + (SP_LEN[k] - 1) * (r / r1)) if scale_outer else r
            pts.append(SP_DIR[k] * rr)
            turn_idx.append(r)
        if done:
            break
        j += 1
    return np.array(pts), np.array(turn_idx)


HUB_PTS, _ = _spiral(0.025, 0.12, 0.016, False)
CAP_PTS, CAP_R = _spiral(0.20, 0.92, 0.031, True)
FRAME_PTS = SP_DIR * SP_LEN[:, None] * 1.0


def web_z(xy, t):
    """out-of-plane displacement of the web (z) at 2D points xy (n,2)."""
    xy = np.atleast_2d(xy)
    z = 0.012 * np.sin(t * 1.1 + xy[:, 0] * 1.5) * (1 - np.minimum(1, np.hypot(xy[:, 0], xy[:, 1])) ** 2)
    if t > T_IMPACT:
        dt = t - T_IMPACT
        d2 = ((xy - FLY_P) ** 2).sum(1)
        z += -0.16 * np.exp(-d2 / 0.06) * np.exp(-dt * 2.2) * np.cos(dt * 13.0)
        z += -0.03 * np.exp(-d2 / 0.03) * min(1.0, dt * 4)
        # struggling jiggle
        z += 0.008 * np.exp(-d2 / 0.02) * np.sin(t * 37.0) * (t < 52)
    return z


def to3(xy, t):
    xy = np.atleast_2d(xy)
    return np.column_stack([xy, web_z(xy, t)])


def add_caps(sc, A, B, rad, mat, flags=F_MINW | F_NOOUT, oid=None):
    if oid is None:
        oid = sc.new_id()
    for a, b, m in zip(A, B, np.broadcast_to(mat, (len(A),))):
        sc.capsule(a, b, rad, int(m), flags, oid)


def add_spheres(sc, C, rad, mat, flags=F_SKIPTINY | F_NOOUT, oid=None):
    if oid is None:
        oid = sc.new_id()
    for c in C:
        sc.sphere(c, rad, mat, flags, oid)


def build_web(sc, t, spoke_hl=0.0, spiral_hl=0.0, droplets=False, drop_spacing=0.022, view=None):
    """spoke_hl / spiral_hl: radius up to which spokes/spiral are highlighted (0 = none)."""
    # spokes, 5 segments each
    ts = np.linspace(0, 1, 6)
    for k in range(NSP):
        p = SP_DIR[k][None, :] * (ts[:, None] * SP_LEN[k])
        p3 = to3(p, t)
        rmid = 0.5 * (ts[:-1] + ts[1:]) * SP_LEN[k]
        mats = np.where(rmid < spoke_hl, M['DRY'], M['SPOKE'])
        add_caps(sc, p3[:-1], p3[1:], 0.0016, mats)
    # frame
    f3 = to3(FRAME_PTS, t)
    add_caps(sc, f3, np.roll(f3, -1, 0), 0.0022, M['SPOKE'])
    # hub spiral
    h3 = to3(HUB_PTS, t)
    add_caps(sc, h3[:-1], h3[1:], 0.0012, M['SPOKE'])
    # capture spiral
    c3 = to3(CAP_PTS, t)
    rmid = 0.5 * (CAP_R[:-1] + CAP_R[1:])
    mats = np.where(rmid < spiral_hl, M['STICKY'], M['SPIRAL'])
    A, B = c3[:-1], c3[1:]
    if view is not None:
        # cull to a box in xy (for close-ups)
        cxy, rad = view
        mid = 0.5 * (A[:, :2] + B[:, :2])
        keep = np.abs(mid - cxy).max(1) < rad
    else:
        keep = np.ones(len(A), bool)
    add_caps(sc, A[keep], B[keep], 0.0012, mats[keep])
    if droplets:
        Ak, Bk = A[keep], B[keep]
        L = np.linalg.norm(Bk - Ak, axis=1)
        n = np.maximum(1, (L / drop_spacing).astype(int))
        idx = np.repeat(np.arange(len(Ak)), n)
        frac = (np.concatenate([np.arange(m) for m in n]) + 0.5) / np.repeat(n, n)
        C = Ak[idx] + (Bk[idx] - Ak[idx]) * frac[:, None]
        oid = sc.new_id()
        for c in C:
            sc.sphere(c, 0.005, M['GLUE'], F_SKIPTINY | F_NOOUT, oid)
    # anchor lines to the plants
    anchors = [(FRAME_PTS[7], (0.15, 1.42)), (FRAME_PTS[11], (-1.0, 1.36)), (FRAME_PTS[2], (1.33, 0.75)),
               (FRAME_PTS[24], (1.24, -1.25)), (FRAME_PTS[17], (-1.45, -0.6))]
    for a, b in anchors:
        a3 = to3(a, t)[0]
        b3 = np.array([b[0], b[1], 0.0])
        add_caps(sc, [a3], [b3], 0.002, M['SPOKE'])


def build_plants(sc, t):
    oid = sc.new_id()
    # top twig (curved) from left to right
    pts = np.array([[-2.2, 1.55, -0.2], [-1.2, 1.38, -0.05], [-0.3, 1.43, 0.0], [0.5, 1.46, 0.05], [1.4, 1.28, 0.0], [2.2, 1.0, -0.1]])
    for a, b in zip(pts[:-1], pts[1:]):
        sc.capsule(a, b, 0.05, M['BRANCH'], 0, oid)
    # right stem
    st = np.array([[1.45, -2.6, 0.1], [1.3, -1.2, 0.0], [1.34, 0.2, 0.0], [1.4, 1.3, 0.0]])
    oid2 = sc.new_id()
    for a, b in zip(st[:-1], st[1:]):
        sc.capsule(a, b, 0.045, M['BRANCH'], 0, oid2)
    # left grass blade
    gl = np.array([[-1.75, -2.6, 0.2], [-1.6, -1.4, 0.1], [-1.45, -0.6, 0.0], [-1.2, 0.1, -0.05]])
    oid3 = sc.new_id()
    for a, b in zip(gl[:-1], gl[1:]):
        sc.capsule(a, b, 0.03, M['LEAF'], 0, oid3)
    # leaves
    sway = 0.06 * math.sin(t * 0.9)
    leaves = [((-1.15, 1.52, 0.1), 0.7 + sway, 0.4), ((0.55, 1.6, 0.12), -0.5 + sway, -0.3),
              ((1.6, 1.35, 0.05), -1.1, 0.5), ((1.42, -0.4, 0.15), -0.9 + sway, 0.4), ((1.2, 0.6, 0.1), 0.9, -0.4),
              ((-0.4, 1.58, -0.1), 0.2, 0.6)]
    for c, ang, tilt in leaves:
        Fv = np.array([math.cos(ang + np.pi / 2), math.sin(ang + np.pi / 2), 0.0])
        Nv = np.array([0.0, math.sin(tilt), math.cos(tilt)])
        Fv, Nv, Sv = frame_basis(Fv, Nv)
        sc.ellipsoid(np.array(c) + Fv * 0.18, (0.1, 0.22, 0.018), rot_cols(Sv, Fv, Nv), M['LEAF'])


# ----------------------------------------------------------------------------- spider
LEG_ROOT_ANG = np.radians([32, 62, 108, 148])
LEG_FOOT_ANG = np.radians([26, 62, 112, 158])
LEG_FOOT_DIST = np.array([1.45, 1.2, 0.82, 1.15])
LEG_PHASE = {(0, 1): 0.1, (1, -1): 0.1, (2, 1): 0.1, (3, -1): 0.1,
             (0, -1): 0.6, (1, 1): 0.6, (2, -1): 0.6, (3, 1): 0.6}


def leg_offsets():
    """2D offsets in spider frame (side, forward) for the 8 feet."""
    out = []
    for i in range(4):
        for side in (1, -1):
            a = LEG_FOOT_ANG[i]
            out.append((i, side, np.array([side * math.sin(a), math.cos(a)]) * LEG_FOOT_DIST[i]))
    return out


def build_spider(sc, P, Fv, Nv, k, feet, leg_noout=True):
    """P: body centre (3D). feet: dict (i,side)->3D foot position."""
    Fv, Nv, Sv = frame_basis(Fv, Nv)
    R = rot_cols(Sv, Fv, Nv)
    C = P + Fv * 0.24 * k + Nv * 0.03 * k
    # abdomen (raised, tilted)
    tilt = 0.25
    Fa = Fv * math.cos(tilt) + Nv * math.sin(tilt)
    Fa, Na, Sa = frame_basis(Fa, Nv)
    sc.ellipsoid(P - Fv * 0.36 * k + Nv * 0.12 * k, (0.27 * k, 0.40 * k, 0.21 * k), rot_cols(Sa, Fa, Na), M['ABD'])
    sc.sphere(P + Nv * 0.04 * k, 0.07 * k, M['BLACK'])
    sc.ellipsoid(C, (0.17 * k, 0.21 * k, 0.10 * k), R, M['CEPH'])
    # eyes
    eid = sc.new_id()
    for ex, ey in ((0.035, 0.0), (-0.035, 0.0), (0.07, -0.03), (-0.07, -0.03), (0.03, -0.05), (-0.03, -0.05), (0.09, 0.0), (-0.09, 0.0)):
        sc.sphere(C + Fv * (0.17 + ey) * k + Sv * ex * k + Nv * 0.065 * k, 0.022 * k, M['EYE'], 0, eid)
    # chelicerae & palps
    for s in (1, -1):
        a = C + Fv * 0.16 * k + Sv * s * 0.045 * k - Nv * 0.01 * k
        sc.capsule(a, a + Fv * 0.1 * k - Nv * 0.04 * k, 0.035 * k, M['BLACK'])
        p0 = C + Fv * 0.15 * k + Sv * s * 0.1 * k
        p1 = p0 + Fv * 0.12 * k + Sv * s * 0.07 * k + Nv * 0.05 * k
        p2 = p1 + Fv * 0.12 * k + Sv * s * 0.02 * k - Nv * 0.04 * k
        lid = sc.new_id()
        sc.capsule(p0, p1, 0.026 * k, M['LEG'], 0, lid)
        sc.capsule(p1, p2, 0.026 * k, M['LEG'], 0, lid)
    # legs
    for i in range(4):
        for side in (1, -1):
            a = LEG_ROOT_ANG[i]
            root = C + (Sv * side * math.sin(a) * 0.15 + Fv * math.cos(a) * 0.17) * k
            foot = feet[(i, side)]
            d = foot - root
            L = np.linalg.norm(d)
            out = d - Nv * (d @ Nv); out /= (np.linalg.norm(out) + 1e-9)
            knee = root + d * 0.32 + Nv * 0.42 * L + out * 0.04 * L
            ank = root + d * 0.78 + Nv * 0.16 * L
            tars = root + d * 0.93 + Nv * 0.05 * L
            lid = sc.new_id()
            fl = F_NOOUT if leg_noout else 0
            sc.capsule(root, knee, 0.042 * k, M['LEG'], fl, lid)
            sc.capsule(knee, ank, 0.034 * k, M['LEG'], fl, lid)
            sc.capsule(ank, tars, 0.026 * k, M['LEG'], fl, lid)
            sc.capsule(tars, foot, 0.02 * k, M['LEG'], fl, lid)
            sc.sphere(knee, 0.048 * k, M['BLACK'], fl, lid)


class Walk:
    """Stateless procedural gait for a spider moving along a 2D path in the web plane."""

    def __init__(self, keys_pos, keys_head, k, snap=True, step=0.42):
        self.kp, self.kh, self.k, self.snap = keys_pos, keys_head, k, snap
        self.t = np.linspace(keys_pos[0][0] - 1, keys_pos[-1][0] + 1, 4000)
        P = np.array([self.pos(x) for x in self.t])
        Hd = np.array([self.head(x) for x in self.t])
        ds = np.r_[0, np.linalg.norm(np.diff(P, axis=0), axis=1)]
        dh = np.r_[0, np.abs(np.diff(Hd))]
        self.g = np.cumsum(ds + dh * 0.35 * k)
        gend = self.g[-1]
        n = max(1, round(gend / (step * k)))
        self.L = gend / n if gend > 1e-6 else step * k
        self.offs = leg_offsets()

    def pos(self, t):
        return keyframes(t, self.kp)

    def head(self, t):
        return float(keyframes(t, self.kh))

    def t_of_g(self, g):
        return np.interp(g, self.g, self.t)

    def ideal(self, t, off):
        p = self.pos(t); h = self.head(t)
        Fv = np.array([math.cos(h), math.sin(h)]); Sv = np.array([Fv[1], -Fv[0]])
        return p + Sv * off[0] * self.k + Fv * off[1] * self.k

    def snapped(self, q):
        if not self.snap:
            return q
        ang = math.atan2(q[1], q[0])
        dif = np.angle(np.exp(1j * (SP_ANG - ang)))
        j = int(np.argmin(np.abs(dif)))
        r = max(0.02, q @ SP_DIR[j])
        return SP_DIR[j] * r

    def feet(self, t, tz):
        g = float(np.interp(t, self.t, self.g))
        out = {}
        for (i, side, off) in self.offs:
            ph = LEG_PHASE[(i, side)]
            u = g / self.L + ph
            kk = math.floor(u); f = u - kk
            p0 = self.snapped(self.ideal(self.t_of_g((kk + 0.375 - ph) * self.L), off))
            if f < 0.75:
                q = p0; lift = 0.0
            else:
                w = (f - 0.75) / 0.25
                p1 = self.snapped(self.ideal(self.t_of_g((kk + 1.375 - ph) * self.L), off))
                q = lerp(p0, p1, smooth(w)); lift = math.sin(math.pi * w) * 0.3 * self.k
            z = web_z(q[None], tz)[0] + 0.004 + lift
            out[(i, side)] = np.array([q[0], q[1], z])
        return out

    def body(self, t, tz):
        p = self.pos(t); h = self.head(t)
        z = web_z(p[None], tz)[0] + 0.15 * self.k
        g = float(np.interp(t, self.t, self.g))
        z += 0.015 * self.k * math.sin(g / self.L * 4 * math.pi)
        return np.array([p[0], p[1], z]), np.array([math.cos(h), math.sin(h), 0.0])


SPK = 0.19  # spider body-length scale in web units (A. aurantia ~20 mm on a 16 cm-radius web)
HD = -np.pi / 2
WALK_MAIN = Walk(
    keys_pos=[(0.0, (0.0, 0.0)), (9.2, (0.0, 0.0)), (12.6, tuple(FLY_P / FLY_R * 0.33)), (40.0, tuple(FLY_P / FLY_R * 0.33))],
    keys_head=[(0.0, HD), (8.4, HD), (9.4, FLY_ANG), (60.0, FLY_ANG)], k=SPK)
ANG3 = SP_ANG[8]
WALK_S3 = Walk(
    keys_pos=[(12.5, tuple(SP_DIR[8] * 0.16)), (14.6, tuple(SP_DIR[8] * 0.16)), (20.5, tuple(SP_DIR[8] * 0.60)), (25.0, tuple(SP_DIR[8] * 0.60))],
    keys_head=[(0.0, ANG3), (60.0, ANG3)], k=SPK)
WALK_END = Walk(keys_pos=[(50.0, (0.0, 0.0)), (61.0, (0.0, 0.0))], keys_head=[(0.0, HD), (61.0, HD)], k=SPK)


def place_spider(sc, walk, t, tz, leg_noout=True):
    P, Fv = walk.body(t, tz)
    build_spider(sc, P, Fv, np.array([0, 0, 1.0]), walk.k, walk.feet(t, tz), leg_noout)


# ----------------------------------------------------------------------------- fly
def build_fly(sc, P, Fv, Nv, k, wing_ang, wrapped=False):
    Fv, Nv, Sv = frame_basis(Fv, Nv)
    R = rot_cols(Sv, Fv, Nv)
    if wrapped:
        sc.ellipsoid(P, (0.28 * k, 0.55 * k, 0.26 * k), R, M['WRAP'])
        for j in range(5):
            y = -0.4 + 0.2 * j
            a = P + Fv * y * k + Sv * 0.3 * k + Nv * 0.1 * k
            b = P + Fv * (y + 0.12) * k - Sv * 0.3 * k + Nv * 0.12 * k
            sc.capsule(a, b, 0.015 * k, M['SPOKE'], F_NOOUT)
        return
    sc.ellipsoid(P, (0.2 * k, 0.24 * k, 0.18 * k), R, M['FLY'])                      # thorax
    sc.ellipsoid(P - Fv * 0.36 * k - Nv * 0.02 * k, (0.2 * k, 0.28 * k, 0.15 * k), R, M['FLY'])  # abdomen
    hp = P + Fv * 0.3 * k
    sc.sphere(hp, 0.15 * k, M['FLY'])
    for s in (1, -1):
        sc.sphere(hp + Sv * s * 0.1 * k + Fv * 0.03 * k + Nv * 0.03 * k, 0.1 * k, M['FLYEYE'])
    # wings
    for s in (1, -1):
        a = wing_ang * s
        wdir = Sv * s * math.cos(0.6) - Fv * math.sin(0.6)
        wdir = wdir * math.cos(wing_ang) + Nv * math.sin(wing_ang)
        wF, wN, wS = frame_basis(wdir, Nv * math.cos(wing_ang) - Sv * s * math.sin(wing_ang) * 0.5)
        sc.ellipsoid(P + Nv * 0.12 * k + wdir * 0.38 * k, (0.14 * k, 0.4 * k, 0.012 * k), rot_cols(wS, wF, wN), M['WING'])
    # legs
    lid = sc.new_id()
    for j, fy in enumerate((0.15, 0.0, -0.15)):
        for s in (1, -1):
            r0 = P + Fv * fy * k - Nv * 0.1 * k
            r1 = r0 + Sv * s * 0.25 * k + Nv * 0.05 * k + Fv * (fy * 0.8) * k
            r2 = r1 + Sv * s * 0.12 * k - Nv * 0.22 * k
            sc.capsule(r0, r1, 0.025 * k, M['FLY'], F_NOOUT, lid)
            sc.capsule(r1, r2, 0.02 * k, M['FLY'], F_NOOUT, lid)


def fly_state(t):
    """returns (P, Fv, Nv, wing_ang, visible)."""
    k = 0.12
    Nv = np.array([0, 0, 1.0])
    if t < 4.6:
        return None
    if t < T_IMPACT:
        x = (t - 4.6) / (T_IMPACT - 4.6)
        start = np.array([1.9, 1.6, 0.9]); end = np.array([FLY_P[0], FLY_P[1], 0.06])
        ctrl = np.array([0.9, -0.3, 1.2])
        P = (1 - x) ** 2 * start + 2 * x * (1 - x) * ctrl + x ** 2 * end
        P[1] += 0.04 * math.sin(t * 20)
        d = 2 * (1 - x) * (ctrl - start) + 2 * x * (end - ctrl)
        Fv = d / np.linalg.norm(d)
        Nv = np.array([0, 0.3, 1.0])
        wing = 0.9 if (int(t * FPS) % 2 == 0) else -0.5
        return P, Fv, Nv, wing, k
    dt = t - T_IMPACT
    z = web_z(FLY_P[None], t)[0] + 0.07
    jit = 0.012 * math.sin(t * 23) * math.exp(-max(0, dt - 5) * 0.2)
    P = np.array([FLY_P[0] + jit, FLY_P[1] + 0.5 * jit, z])
    Fv = np.array([-0.55, -0.85 + 0.1 * math.sin(t * 9), 0.15])
    struggle = (math.sin(t * 2.1) > -0.2)
    wing = (0.35 * math.sin(t * 50) + 0.25) if struggle else 0.1
    return P, Fv, Nv, wing, k


# ----------------------------------------------------------------------------- UI helpers
def panel(img, x0, y0, x1, y1, border=(90, 80, 150)):
    x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(W, x1), min(H, y1)
    sub = img[y0:y1, x0:x1].astype(float)
    sub = sub * 0.28 + np.array(C_PANEL, float) * 0.72
    img[y0:y1, x0:x1] = sub.astype(np.uint8)
    img[y0, x0 + 1:x1 - 1] = border; img[y1 - 1, x0 + 1:x1 - 1] = border
    img[y0 + 1:y1 - 1, x0] = border; img[y0 + 1:y1 - 1, x1 - 1] = border


def caption(img, lines, t, t0, t1, y, color=C_TXT, scale=2, cps=38, box=True, colors=None):
    """Typewriter caption visible in [t0, t1). lines: list of strings, centred."""
    if t < t0 or t >= t1:
        return
    n = (t - t0) * cps
    lh = 9 * scale + 2
    if box:
        wmax = max(text_width(s, scale) for s in lines)
        bw = wmax + 8 * scale + 4
        # pop-in box
        pop = smooth((t - t0) / 0.15)
        if pop < 1:
            bw = int(bw * pop)
        x0 = W // 2 - bw // 2
        panel(img, x0, y - 3 * scale - 2, x0 + bw, y + lh * len(lines) + scale + 2)
    used = 0
    for i, s in enumerate(lines):
        c = colors[i] if colors else color
        draw_text_centered(img, s, y + i * lh, c, scale, nchars=n - used)
        used += len(s)


def heading(img, s, t, t0, t1, color=C_YEL, y=26):
    if t < t0 or t >= t1:
        return
    a = smooth((t - t0) / 0.35)
    yy = int(y - (1 - a) * 40)
    draw_text_centered(img, s, yy, color, 2)


# ----------------------------------------------------------------------------- scenes
def scene_web(t):
    """Scenes 1-3 (0-21 s) and recap (52-60 s): the full web in the garden."""
    sc = Scene()
    tz = t
    build_plants(sc, t)
    if t < 13.0:
        # S1 + S2
        cam = keyframes(t, [(0.0, (0.35, -0.55, 3.6)), (5.0, (0.1, -0.35, 3.25)), (8.0, (0.25, -0.15, 2.7)),
                            (12.0, (0.45, 0.0, 1.75)), (13.0, (0.5, 0.05, 1.6))])
        tgt = keyframes(t, [(0.0, (0.0, 0.05, 0.0)), (5.0, (0.0, 0.1, 0.0)), (8.0, (0.15, 0.12, 0.0)),
                            (12.0, (0.3, 0.12, 0.0)), (13.0, (0.32, 0.12, 0.0))])
        build_web(sc, tz)
        place_spider(sc, WALK_MAIN, t, tz)
        fs = fly_state(t)
        if fs:
            P, Fv, Nv, wing, k = fs
            build_fly(sc, P, Fv, Nv, k, wing)
        fov = 40
    elif t < 21.0:
        lt = t - 13.0
        cxy = SP_DIR[8] * 0.42
        cam = keyframes(t, [(13.0, (cxy[0] + 0.25, cxy[1] - 0.3, 1.5)), (16.0, (cxy[0] + 0.12, cxy[1] - 0.25, 1.2)),
                            (21.0, (cxy[0] + 0.02, cxy[1] - 0.15, 1.0))])
        tgt = keyframes(t, [(13.0, (cxy[0], cxy[1] + 0.05, 0.0)), (21.0, (cxy[0] - 0.02, cxy[1] + 0.06, 0.0))])
        sh = 1.1 * seg(lt, 0.6, 2.2)
        sp = 1.1 * seg(lt, 2.8, 4.6)
        build_web(sc, tz, spoke_hl=sh, spiral_hl=sp, droplets=True, drop_spacing=0.03)
        place_spider(sc, WALK_S3, t, tz, leg_noout=False)
        fs = fly_state(t)
        if fs:
            P, Fv, Nv, wing, k = fs
            build_fly(sc, P, Fv, Nv, k, wing)
        fov = 40
    else:
        # recap
        lt = t - 52.0
        cam = keyframes(t, [(52.0, (-0.1, -0.2, 1.7)), (60.0, (0.3, -0.5, 3.7))])
        tgt = keyframes(t, [(52.0, (0.0, 0.05, 0.0)), (60.0, (0.0, 0.1, 0.0))])
        hl = 1.2 * seg(lt, 0.8, 2.0)
        sp = 1.2 * seg(lt, 0.8, 2.0)
        build_web(sc, tz, spoke_hl=hl if lt < 6.5 else 0, spiral_hl=0)
        place_spider(sc, WALK_END, t, tz)
        wp = np.array([0.05, 0.24, web_z(np.array([[0.05, 0.24]]), tz)[0] + 0.05])
        build_fly(sc, wp, np.array([0, -1.0, 0.2]), np.array([0, 0, 1.0]), 0.08, 0, wrapped=True)
        fov = 40
    camera = look_at(cam, tgt)
    bg = background('sky', camera[0], t)
    img, _, _ = render(sc.array(), camera, bg, PAL, INFO, LIGHT, fov, fogcol=(70, 64, 120), fog=(np.linalg.norm(cam) + 0.6, 7))
    return img, camera


def scene_droplets(t):
    """S4 (21-28 s): macro of one capture thread; 3.5 glue droplets per mm."""
    lt = t - 21.0
    sc = Scene()
    sp = 1.0 / 3.5  # mm between droplets
    xs = np.arange(-4.0, 4.0001, 0.02)
    sag = lambda x: -0.06 * np.cos(x * 0.35) + 0.01 * math.sin(t * 2.0) * np.cos(x * 0.6)
    pts = np.column_stack([xs, sag(xs), np.zeros_like(xs)])
    add_caps(sc, pts[:-1], pts[1:], 0.006, M['SPIRAL'])
    dx = np.arange(-4.0, 4.0001, sp) + sp * 0.5
    grow = seg(lt, 0.0, 0.8)
    oid = sc.new_id()
    for i, x in enumerate(dx):
        y = float(sag(np.array([x]))[0])
        sl = 0.012 * math.cos(x * 4 + 1.3) ** 2
        sc.ellipsoid((x, y, 0), ((0.042 + sl) * grow + 1e-4, (0.032) * grow + 1e-4, 0.032 * grow + 1e-4),
                     np.array([[0, 1, 0], [1, 0, 0], [0, 0, 1.0]]), M['GLUE'], F_NOOUT, oid)
        # tiny satellite droplet
        x2 = x + sp * 0.5
        sc.sphere((x2, float(sag(np.array([x2]))[0]), 0), 0.012 * grow + 1e-4, M['GLUE'], F_NOOUT | F_SKIPTINY, oid)
    # blurred background threads (other spiral turns)
    for j, (yy, zz) in enumerate(((0.75, -1.4), (-0.95, -1.0), (1.6, -2.6))):
        p = np.column_stack([xs, yy + 0 * xs, zz + 0 * xs])
        add_caps(sc, p[:-1:4], p[4::4], 0.012, M['SPIRAL'])
        for x in dx[::1]:
            sc.sphere((x + j * 0.1, yy, zz), 0.035, M['GLUE'], F_NOOUT)
    # 1 mm ruler under the thread
    rv = seg(lt, 1.4, 2.2)
    x0r = dx[13] - sp * 0.5
    y_r = -0.22
    if rv > 0:
        x1r = x0r + 1.0 * rv
        rid = sc.new_id()
        sc.capsule((x0r, y_r, 0.05), (x1r, y_r, 0.05), 0.01, M['UI'], 0, rid)
        sc.capsule((x0r, y_r - 0.04, 0.05), (x0r, y_r + 0.04, 0.05), 0.01, M['UI'], 0, rid)
        sc.capsule((x1r, y_r - 0.04, 0.05), (x1r, y_r + 0.04, 0.05), 0.01, M['UI'], 0, rid)
    camx = x0r + 0.5 + 0.06 * math.sin(lt * 0.5)
    cam = np.array([camx - 0.2, 0.3, 1.55 - 0.15 * seg(lt, 0, 7)])
    tgt = np.array([camx, -0.02, 0.0])
    camera = look_at(cam, tgt)
    bg = background('macro', camera[0], t)
    img, _, _ = render(sc.array(), camera, bg, PAL, INFO, LIGHT, 40, fogcol=(40, 70, 64), fog=(2.0, 5.0))
    # label for ruler
    if rv > 0.6:
        p, _ = project(np.array([x0r + 0.5, y_r - 0.06, 0.05]), camera, 40)
        draw_text_centered(img, '1 MM', int(p[1]) + 2, C_YEL, 1, cx=int(p[0]))
    return img, camera


def claw_curve(base, Fv, Dv, rc, phi_max, n=7):
    """points of an arc starting at base heading Fv, curving toward Dv."""
    ph = np.linspace(0, phi_max, n)
    return base[None] + rc * (np.sin(ph)[:, None] * Fv[None] + (1 - np.cos(ph))[:, None] * Dv[None])


def scene_claws(t):
    """S5 (28-38 s): leg tip with hooked middle claw gripping a dry thread."""
    lt = t - 28.0
    sc = Scene()
    # leg tip trajectory
    down = seg(lt, 0.3, 2.4)
    up = seg(lt, 7.4, 8.8)
    hook = seg(lt, 2.6, 3.6) * (1 - seg(lt, 6.9, 7.5))
    B = np.array([0.0 + 0.35 * up, 0.13 + 0.55 * (1 - down) + 0.5 * up, 0.0])
    # thread pulled up a little while hooked
    xs = np.linspace(-1.6, 1.6, 41)
    bump = 0.05 * hook * np.exp(-(xs - B[0]) ** 2 / 0.05)
    rel = max(0.0, lt - 7.2)
    wob = 0.02 * math.exp(-rel * 3) * math.sin(rel * 25) * (lt > 7.2)
    ys = bump + wob * np.exp(-(xs - B[0]) ** 2 / 0.3)
    pts = np.column_stack([xs, ys, np.zeros_like(xs)])
    add_caps(sc, pts[:-1], pts[1:], 0.028, M['SPOKE'], flags=F_NOOUT)
    # tarsus + metatarsus
    tdir = np.array([-0.55, 1.0, 0.25]); tdir /= np.linalg.norm(tdir)
    lid = sc.new_id()
    sc.capsule(B + tdir * 0.05, B + tdir * 0.6, 0.07, M['MLEG'], 0, lid)
    sc.capsule(B + tdir * 0.6, B + tdir * 1.5 + np.array([-0.2, 0, 0]), 0.085, M['MLEG'], 0, lid)
    sc.sphere(B + tdir * 0.6, 0.088, M['MLEG'], 0, lid)
    # setae on tarsus
    hid = sc.new_id()
    for j in range(16):
        s = 0.12 + 0.07 * (j // 2)
        side = 1 if j % 2 else -1
        a = B + tdir * s
        perp = np.cross(tdir, np.array([0, 0, 1.0])); perp /= np.linalg.norm(perp)
        d = perp * 0.8 * (1 if side > 0 else -1) + tdir * 0.6 + np.array([0, 0, 0.2 * side])
        d /= np.linalg.norm(d)
        sc.capsule(a, a + d * 0.13, 0.007, M['HAIR'], F_NOOUT, hid)
    # serrated accessory bristles under the claws
    Fx = np.array([1.0, 0, 0]); Dn = np.array([0, -1.0, 0])
    for z in (-0.045, 0.0, 0.045):
        b0 = B + np.array([0.05, -0.02, z])
        pts_b = claw_curve(b0, np.array([0.5, -0.86, 0.0]), np.array([0.86, 0.5, 0]), 0.15, 0.6, 5)
        add_caps(sc, pts_b[:-1], pts_b[1:], 0.007, M['HAIR'], flags=F_NOOUT)
        for q in pts_b[1:-1]:
            sc.capsule(q, q + np.array([0.035, 0.012, 0]), 0.004, M['HAIR'], F_NOOUT)
    # paired comb claws
    cid = sc.new_id()
    for z in (-0.06, 0.06):
        c0 = B + np.array([0.02, 0.01, z])
        pc = claw_curve(c0, Fx, Dn, 0.11, 2.0, 8)
        for j, (a, b) in enumerate(zip(pc[:-1], pc[1:])):
            sc.capsule(a, b, 0.018 * (1 - j / 8) + 0.004, M['CLAW'], 0, cid)
    # median hooked claw: rotates to hook under the thread
    ang = -0.9 + 1.05 * hook
    ca, sa = math.cos(ang), math.sin(ang)
    Fm = np.array([ca, sa, 0.0]); Dm = np.array([sa, -ca, 0.0])
    m0 = B + np.array([-0.02, -0.02, 0.0])
    pm = claw_curve(m0, Fm, Dm, 0.085, 3.4, 10)
    mid_ = sc.new_id()
    for j, (a, b) in enumerate(zip(pm[:-1], pm[1:])):
        sc.capsule(a, b, 0.017 * (1 - j / 11) + 0.004, M['CLAW'], 0, mid_)
    cam = np.array([0.32 - 0.1 * seg(lt, 0, 10), 0.3, 1.25 - 0.15 * seg(lt, 0, 6)])
    tgt = np.array([0.02, 0.08, 0.0])
    camera = look_at(cam, tgt)
    bg = background('macro', camera[0], t)
    img, _, _ = render(sc.array(), camera, bg, PAL, INFO, LIGHT, 40, fogcol=(40, 70, 64), fog=(2.5, 6.0))
    return img, camera


def branched_seta(sc, base, d, length, rad, mat, oid, branches=3, coat=False):
    tip = base + d * length
    sc.capsule(base, tip, rad, mat, F_NOOUT, oid)
    # side branches near the tip ("branched drip-tip setae")
    perp = np.cross(d, np.array([0, 0, 1.0]))
    if np.linalg.norm(perp) < 1e-3:
        perp = np.array([1.0, 0, 0])
    perp /= np.linalg.norm(perp)
    for b in range(branches):
        s = 0.55 + 0.15 * b
        p = base + d * length * s
        side = 1 if b % 2 == 0 else -1
        q = p + (d * 0.6 + perp * side * 0.8) * length * 0.22
        sc.capsule(p, q, rad * 0.7, mat, F_NOOUT, oid)


def build_hairy_leg(sc, a, b, rad, nset, seed, hair_mat, down_only=True, seta_len=0.16, z_spread=1.0):
    rng = np.random.default_rng(seed)
    sc.capsule(a, b, rad, M['MLEG'])
    ax = (b - a) / np.linalg.norm(b - a)
    tmp = np.array([0, 0, 1.0]) if abs(ax[2]) < 0.9 else np.array([1.0, 0, 0])
    u = np.cross(ax, tmp); u /= np.linalg.norm(u)
    v = np.cross(ax, u)
    hid = sc.new_id()
    for j in range(nset):
        s = (j + rng.uniform(0, 1)) / nset
        th = rng.uniform(-np.pi, np.pi) if not down_only else rng.uniform(-2.3, 2.3)
        nrm = u * math.cos(th) + v * math.sin(th)
        base = a + (b - a) * s + nrm * rad * 0.95
        d = nrm * 0.8 + ax * 0.6
        d /= np.linalg.norm(d)
        branched_seta(sc, base, d, seta_len * rng.uniform(0.8, 1.15), 0.009, hair_mat, hid)


def glue_strand(sc, a, b, r0):
    L = np.linalg.norm(b - a)
    r = max(0.004, r0 / (1 + 4 * L))
    sc.capsule(a, b, r, M['GLUE'], F_NOOUT)


def scene_hairs(t):
    """S6a (38-45 s): branched hairs touch glue only at their tips; oily coating."""
    lt = t - 38.0
    sc = Scene()
    xs = np.linspace(-2.0, 2.0, 41)
    press = seg(lt, 0.4, 2.0)
    yleg = 0.95 - 0.8 * press
    thread_y = -0.30
    pts = np.column_stack([xs, thread_y + 0.02 * np.cos(xs), np.zeros_like(xs)])
    add_caps(sc, pts[:-1], pts[1:], 0.012, M['SPIRAL'])
    coat = seg(lt, 3.6, 4.2) > 0.5
    hair_mat = M['OIL'] if (coat and int(lt * 6) % 2 == 0 and lt < 4.6) or (coat and lt >= 4.6) else M['HAIR']
    a = np.array([-1.6, yleg + 0.05, 0.0]); b = np.array([1.6, yleg - 0.05, 0.0])
    build_hairy_leg(sc, a, b, 0.16, 110, 3, hair_mat, down_only=False, seta_len=0.2)
    # droplets on the thread
    for x in np.arange(-1.8, 1.81, 0.36):
        y = thread_y + 0.02 * math.cos(x)
        sq = 1.0
        sc.ellipsoid((x, y, 0), (0.1, 0.085 * sq, 0.085), np.eye(3), M['GLUE'], F_NOOUT)
    cam = np.array([0.15 + 0.2 * seg(lt, 0, 7), 0.15, 1.85 - 0.25 * seg(lt, 0, 7)])
    tgt = np.array([0.0, 0.1, 0.0])
    camera = look_at(cam, tgt)
    bg = background('macro', camera[0], t)
    img, _, _ = render(sc.array(), camera, bg, PAL, INFO, LIGHT, 40, fogcol=(40, 70, 64), fog=(3.0, 7.0))
    return img, camera


def scene_experiment(t):
    """S6b (45-52 s): coated vs washed legs pulling off glue (Briceno & Eberhard 2012)."""
    lt = t - 45.0
    sc = Scene()
    thread_y = -0.45
    down = seg(lt, 0.6, 1.6)
    lift = seg(lt, 2.4, 4.6)
    tipy0 = -0.33
    yoff = 0.5 * (1 - down) + 0.75 * lift
    out = {}
    for side, xc, washed in ((-1, -0.42, False), (1, 0.42, True)):
        tip = np.array([xc, tipy0 + yoff, 0.0])
        top = tip + np.array([0.08 * side, 1.4, 0.0])
        build_hairy_leg(sc, top, tip, 0.075, 18, 11 + side, M['OIL'] if not washed else M['HAIR'], down_only=False, seta_len=0.11)
        out[side] = tip
    # thread: washed side is dragged upward by the glue
    stretch = lift * (1 - seg(lt, 5.2, 5.5))
    xs = np.linspace(-1.5, 1.5, 61)
    ys = thread_y + 0.28 * stretch * np.exp(-(xs - 0.42) ** 2 / 0.12)
    rel = max(0.0, lt - 5.5)
    ys = ys + 0.05 * math.exp(-rel * 3) * math.sin(rel * 20) * np.exp(-(xs - 0.42) ** 2 / 0.2) * (lt > 5.5)
    pts = np.column_stack([xs, ys, np.zeros_like(xs)])
    add_caps(sc, pts[:-1], pts[1:], 0.01, M['SPIRAL'])
    for x in (-0.42, 0.42):
        y = float(np.interp(x, xs, ys))
        sc.ellipsoid((x, y + 0.02, 0), (0.08, 0.075, 0.075), np.eye(3), M['GLUE'], F_NOOUT)
    # coated: tiny strand that breaks almost at once
    tl = out[-1]
    if 2.4 < lt < 2.75:
        glue_strand(sc, np.array([-0.42, thread_y + 0.08, 0]), tl - np.array([0, 0.09, 0]), 0.03)
    # washed: long sticky strand until it snaps
    tr = out[1]
    if 2.4 < lt < 5.3:
        y = float(np.interp(0.42, xs, ys))
        glue_strand(sc, np.array([0.42, y + 0.08, 0]), tr - np.array([0, 0.07, 0]), 0.07)
        sc.sphere(tr - np.array([0, 0.09, 0]), 0.05, M['GLUE'], F_NOOUT)
    cam = np.array([0.0, 0.05, 2.15])
    tgt = np.array([0.0, -0.05, 0.0])
    camera = look_at(cam, tgt)
    bg = background('macro', camera[0], t)
    img, _, _ = render(sc.array(), camera, bg, PAL, INFO, LIGHT, 40, fogcol=(40, 70, 64), fog=(3.0, 7.0))
    # labels
    for side, label, col in ((-1, 'COATED', C_CYAN), (1, 'WASHED', C_ORA)):
        p, _ = project(np.array([0.42 * side, -0.75, 0.0]), camera, 40)
        draw_text_centered(img, label, int(p[1]), col, 2, cx=int(p[0]))
    return img, camera


# ----------------------------------------------------------------------------- timeline
SCENES = [  # (start, end, fn)
    (0.0, 21.0, scene_web),
    (21.0, 28.0, scene_droplets),
    (28.0, 38.0, scene_claws),
    (38.0, 45.0, scene_hairs),
    (45.0, 52.0, scene_experiment),
    (52.0, 60.0, scene_web),
]
CUTS = [21.0, 28.0, 38.0, 45.0, 52.0]
TRANS = 0.3  # seconds of pixel-dissolve on each side of a cut


def overlay(img, t):
    # ---- S1 title
    if t < 5.0:
        a = t
        lines = ["WHY DON'T", "SPIDERS STICK", "TO THEIR", "OWN WEBS?"]
        y0 = 30
        used = 0
        n = max(0, (a - 0.4) * 22)
        for i, s in enumerate(lines):
            col = C_YEL if i in (1, 3) else C_TXT
            draw_text_centered(img, s, y0 + i * 26, col, 3, nchars=n - used)
            used += len(s)
    # ---- S2
    caption(img, ["A FLY HITS", "THE WEB..."], t, 5.3, 7.0, 395)
    caption(img, ["...AND IT'S", "STUCK FAST."], t, 7.0, 9.0, 395)
    caption(img, ["THE SPIDER", "WALKS RIGHT OVER."], t, 9.2, 11.3, 395)
    caption(img, ["SO WHY DOESN'T", "IT GET STUCK?"], t, 11.3, 13.0, 395, color=C_YEL)
    # ---- S3
    heading(img, "1. NOT ALL SILK", t, 13.2, 21.0, y=22)
    heading(img, "IS STICKY", t, 13.3, 21.0, y=42)
    caption(img, ["SPOKES:", "DRY SILK"], t, 13.8, 16.0, 395, colors=[C_TXT, C_CYAN])
    caption(img, ["SPIRAL:", "BEADED WITH GLUE"], t, 16.0, 18.4, 395, colors=[C_TXT, C_ORA])
    caption(img, ["SPIDERS WALK", "MOSTLY ON SPOKES"], t, 18.4, 21.0, 395)
    # ---- S4 number
    if 21.4 <= t < 28.0:
        a = smooth((t - 21.4) / 0.4)
        y = int(30 - (1 - a) * 50)
        draw_text_centered(img, "3.5", y, C_YEL, 7, shadow=(60, 30, 0))
        draw_text_centered(img, "GLUE DROPLETS", y + 62, C_TXT, 2)
        draw_text_centered(img, "PER MILLIMETER", y + 82, C_TXT, 2)
        draw_text_centered(img, "OF STICKY THREAD", y + 102, C_TXT, 2)
        draw_text_centered(img, "(ARGIOPE AURANTIA:", y + 124, C_DIM, 1)
        draw_text_centered(img, "OPELL & HENDRICKS 2009)", y + 134, C_DIM, 1)
    caption(img, ["THAT'S A LOT OF", "GLUE TO AVOID..."], t, 23.9, 25.6, 385, cps=50)
    caption(img, ["SPIDERS TOUCH IT", "HUNDREDS OF TIMES", "PER WEB THEY BUILD."], t, 25.6, 28.0, 375, cps=60)
    # ---- S5 claws
    heading(img, "2. TIPTOE GRIP", t, 28.2, 38.0, y=24)
    caption(img, ["ONLY LEG TIPS", "TOUCH THE SILK"], t, 28.8, 31.4, 385)
    caption(img, ["A HOOKED CLAW", "PINS THE THREAD", "ON SPINY HAIRS"], t, 31.4, 35.2, 375)
    caption(img, ["THEN LIFTS OFF", "WITH CARE"], t, 35.2, 38.0, 385)
    # ---- S6a hairs
    heading(img, "3. NON-STICK LEGS", t, 38.2, 52.0, y=24)
    caption(img, ["BRANCHED HAIRS:", "ONLY TIPS MEET", "THE GLUE"], t, 38.8, 41.6, 375)
    caption(img, ["PLUS AN OILY", "NON-STICK COATING"], t, 41.6, 45.0, 385, colors=[C_TXT, C_CYAN])
    # ---- S6b experiment
    caption(img, ["SCIENTISTS WASHED", "THE COATING OFF..."], t, 45.2, 47.8, 400)
    caption(img, ["...AND THOSE LEGS", "STUCK MORE!"], t, 47.8, 52.0, 400, colors=[C_TXT, C_ORA])
    if 45.2 <= t < 52.0:
        draw_text_centered(img, "BRICENO & EBERHARD 2012", 452, C_DIM, 1)
    # ---- S7 recap
    if 52.0 <= t < 60.0:
        lt = t - 52.0
        heading(img, "THREE TRICKS:", t, 52.2, 60.0, y=22, color=C_TXT)
        items = [("1 DRY SPOKES", C_CYAN, 0.8), ("2 TIPTOE GRIP", C_YEL, 1.8), ("3 NON-STICK LEGS", C_ORA, 2.8)]
        for i, (s, c, ts) in enumerate(items):
            if lt >= ts:
                a = smooth((lt - ts) / 0.3)
                x = int(W // 2 - text_width(s, 2) // 2 - (1 - a) * 200)
                draw_text(img, s, x, 380 + i * 24, c, 2)
    # global fade in/out
    return img


def dissolve(a, b, x):
    """Bayer pixel-dissolve from a (x=0) to b (x=1) in 2x2 blocks."""
    th = np.kron(BAYER, np.ones((2, 2)))
    th = np.tile(th, (H // 8 + 1, W // 8 + 1))[:H, :W]
    m = th < x
    out = a.copy()
    out[m] = b[m]
    return out


def scene_at(t):
    for s0, s1, fn in SCENES:
        if s0 <= t < s1:
            return fn(t)[0]
    return SCENES[-1][2](min(t, DUR - 1e-3))[0]


def frame(fi):
    t = fi / FPS
    img = scene_at(t)
    for c in CUTS:
        if c - TRANS <= t < c + TRANS:
            x = (t - (c - TRANS)) / (2 * TRANS)
            other = scene_at(c - 1e-3) if t >= c else scene_at(c)
            # blend the held frame of the other side
            if t < c:
                img = dissolve(img, scene_at(c + 1e-3), smooth(x))
            else:
                img = dissolve(scene_at(c - 1e-3), img, smooth(x))
            break
    img = overlay(img, t)
    # fade in / out (stepped, pixel-art style)
    f = min(1.0, t / 0.5, (DUR - t) / 0.8)
    if f < 1:
        q = math.floor(max(0, f) * 6) / 6
        img = (img.astype(float) * q).astype(np.uint8)
    return img


if __name__ == '__main__':
    from PIL import Image
    import multiprocessing as mp
    outdir = sys.argv[1]
    mode = sys.argv[2] if len(sys.argv) > 2 else 'all'
    os.makedirs(outdir, exist_ok=True)
    if mode == 'all':
        frames = list(range(NFRAMES))
    else:
        frames = [int(float(x) * FPS) for x in mode.split(',')]

    def work(fi):
        p = os.path.join(outdir, f'f{fi:05d}.png')
        if mode == 'all' and os.path.exists(p):
            return
        Image.fromarray(frame(fi)).save(p)

    if len(frames) <= 4:
        for fi in frames:
            work(fi)
    else:
        with mp.get_context('fork').Pool(int(os.environ.get('NPROC', 11))) as pool:
            for i, _ in enumerate(pool.imap_unordered(work, frames, chunksize=8)):
                if i % 300 == 0:
                    print(i, flush=True)
