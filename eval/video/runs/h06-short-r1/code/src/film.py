"""Why do traffic jams appear from nowhere? -- a 60 s pixel-art 3D explainer.
Everything is drawn in code: a tiny flat-shaded 3D renderer at 270x480,
upscaled 4x with nearest-neighbour to 1080x1920.
"""
import math, sys, os, subprocess
import numpy as np
from PIL import Image, ImageDraw
from font import text_mask

W, H, SCALE, FPS, DUR = 270, 480, 4, 60, 60.0
NF = int(FPS * DUR)

# ------------------------------------------------------------------ helpers
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def smooth(x):
    x = clamp(x); return x * x * (3 - 2 * x)
def lerp(a, b, t): return a + (b - a) * t
def ramp(t, t0, t1): return smooth((t - t0) / (t1 - t0)) if t1 > t0 else float(t >= t0)
def norm(v): return v / np.linalg.norm(v)

# ------------------------------------------------------------------ simulation
# Sugiyama et al. 2008: 22 vehicles on a 230 m circular road.
N, CIRC, LC = 22, 230.0, 4.0
R = CIRC / (2 * math.pi)
BRAKE_SIM = 20.5           # sim-time of the single gentle brake tap
# film-time -> sim-time rate (piecewise, smoothed)
RATE_KEYS = [(0, 1.0), (35.5, 1.6), (50.0, 3.6), (56.5, 1.3)]

def rate_at(t):
    r = RATE_KEYS[0][1]
    for (ta, ra), (tb, rb) in zip(RATE_KEYS, RATE_KEYS[1:]):
        pass
    r = RATE_KEYS[0][1]
    for tk, rk in RATE_KEYS[1:]:
        r = lerp(r, rk, ramp(t, tk - 0.6, tk + 0.6))
    return r

_ft = np.arange(NF + 1) / FPS
_rates = np.array([rate_at(t) for t in _ft])
SIM_T = np.concatenate([[0], np.cumsum((_rates[1:] + _rates[:-1]) / 2 / FPS)])
CURE_FILM = 50.2
CURE_SIM = float(np.interp(CURE_FILM, _ft, SIM_T))


def simulate():
    T, s0, a, b, v0 = 0.5, 2.0, 1.0, 1.5, 13.0
    g_eq = CIRC / N - LC
    lo, hi = 0.0, v0
    for _ in range(60):
        m = (lo + hi) / 2
        f = 1 - (m / v0) ** 4 - ((s0 + m * T) / g_eq) ** 2
        lo, hi = (m, hi) if f > 0 else (lo, m)
    ve = m
    dt = 0.005
    steps = int((SIM_T[-1] + 2) / dt)
    s = np.arange(N) * CIRC / N
    v = np.full(N, ve)
    delay = int(0.4 / dt)
    hs = [s.copy()] * delay; hv = [v.copy()] * delay
    S = np.zeros((steps, N)); V = np.zeros((steps, N)); A = np.zeros((steps, N))
    for k in range(steps):
        t = k * dt
        w = clamp((t - CURE_SIM) / 3.0)
        sp, vp = hs[0], hv[0]
        gap = (np.roll(sp, -1) - sp) % CIRC - LC
        dv = vp - np.roll(vp, -1)
        ss = s0 + np.maximum(0, vp * T + vp * dv / (2 * math.sqrt(a * b)))
        acc1 = np.maximum(a * (1 - (vp / v0) ** 4 - (ss / np.maximum(gap, 0.1)) ** 2), -8)
        rg = (np.roll(s, -1) - s) % CIRC - LC
        rdv = np.roll(v, -1) - v
        Vt = np.clip(ve + 1.0 * (rg - g_eq), 0, 12)
        acc2 = np.clip((Vt - v) / 1.0 + 2.0 * rdv, -3, 1.2)
        acc = (1 - w) * acc1 + w * acc2
        if BRAKE_SIM <= t < BRAKE_SIM + 1.0:
            acc[0] = -1.5
        vn = np.maximum(v + acc * dt, 0)
        vn = np.minimum(vn, np.maximum(rg - 1.0, 0) / dt * 0.5)
        A[k] = (vn - v) / dt
        v = vn
        s = s + v * dt
        S[k] = s; V[k] = v
        hs.append(s.copy()); hv.append(v.copy()); hs.pop(0); hv.pop(0)
    # smoothed acceleration (for brake lights)
    ker = np.ones(40) / 40
    As = np.stack([np.convolve(A[:, i], ker, mode='same') for i in range(N)], 1)
    return dt, S, V, As, ve

SIM_DT, SIM_S, SIM_V, SIM_A, V_EQ = simulate()

def sim_state(fi):
    st = SIM_T[fi] / SIM_DT
    k = int(st); fr = st - k
    k = min(k, len(SIM_S) - 2)
    s = lerp(SIM_S[k], SIM_S[k + 1], fr)
    v = lerp(SIM_V[k], SIM_V[k + 1], fr)
    a = lerp(SIM_A[k], SIM_A[k + 1], fr)
    return s, v, a

# jam location per frame (smoothed)
def _jam_track():
    ang = np.zeros(NF); strength = np.zeros(NF)
    for fi in range(NF):
        s, v, a = sim_state(fi)
        w = np.maximum(0, V_EQ - v) ** 2
        th = s / R
        ang[fi] = math.atan2((w * np.sin(th)).sum(), (w * np.cos(th)).sum())
        strength[fi] = w.sum()
    ang = np.unwrap(ang)
    k = 31
    pad = np.pad(ang, k, mode='edge')
    ang = np.convolve(pad, np.ones(2 * k + 1) / (2 * k + 1), mode='same')[k:-k]
    return ang, strength
JAM_ANG, JAM_STR = _jam_track()

def _wave_track():
    ws = np.zeros(NF); wi = np.zeros(NF, int); prev = None
    for fi in range(NF):
        s, v, a = sim_state(fi)
        i = int(np.argmin(a)); wi[fi] = i
        x = s[i]
        if prev is not None:
            x = x + CIRC * round((prev - x) / CIRC)
        ws[fi] = x; prev = x
    k = 40
    pad = np.pad(ws, k, mode='edge')
    ws = np.convolve(pad, np.ones(2 * k + 1) / (2 * k + 1), mode='same')[k:-k]
    # replace the noisy track by a smooth quadratic fit over the cascade window
    a, b = int(21.5 * FPS), int(37 * FPS)
    tt = np.arange(NF) / FPS
    cf = np.polyfit(tt[a:b], ws[a:b], 2)
    fit = np.polyval(cf, tt)
    return fit, wi
WAVE_S, WAVE_I = _wave_track()

# ------------------------------------------------------------------ scene setup
SUN = norm(np.array([-0.62, 0.55, -0.48]))
AMB = np.array([0.52, 0.56, 0.74])
SUNC = np.array([0.66, 0.56, 0.40])
SKY_TOP = np.array([46, 70, 140])
SKY_MID = np.array([120, 150, 205])
SKY_HOR = np.array([250, 196, 160])
FOG = np.array([226, 190, 172])
OUTLINE = np.array([30, 26, 48])

rng = np.random.default_rng(7)

class Part:
    """Convex polyhedron: verts (k,3), faces [(idx tuple, rgb, emissive)]"""
    __slots__ = ('v', 'f')
    def __init__(self, v, f): self.v = np.asarray(v, float); self.f = f

def box(x0, x1, y0, y1, z0, z1, col, top=None, side=None, front=None, back=None, bottom=False):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    side = col if side is None else side
    f = [((1, 2, 6, 5), front if front is not None else col, False),   # +x
         ((0, 4, 7, 3), back if back is not None else col, False),     # -x
         ((3, 7, 6, 2), top if top is not None else col, False),       # +y
         ((0, 1, 2, 3), side, False),                                  # -z
         ((4, 5, 6, 7), side, False)]                                  # +z
    if bottom:
        f.append(((0, 1, 5, 4), col, False))
    return Part(v, f)

def pyramid(cx, cz, y0, y1, r, sides, col, rot=0.0, invert=False):
    v = []
    for i in range(sides):
        a = rot + 2 * math.pi * i / sides
        v.append((cx + r * math.cos(a), y1 if invert else y0, cz + r * math.sin(a)))
    v.append((cx, y0 if invert else y1, cz))
    f = [((i, (i + 1) % sides, sides), col, False) for i in range(sides)]
    if invert:
        f.append((tuple(range(sides)), col, False))
    return Part(v, f)

# --- car mesh (local: +x forward, +y up, +z side)
CAR_COLS = [(232, 92, 84), (84, 168, 222), (240, 240, 236), (118, 98, 200), (66, 190, 160),
            (246, 150, 70), (210, 90, 160), (150, 200, 90), (70, 110, 200), (170, 120, 210),
            (200, 70, 70), (90, 200, 220)]
HILITE = (255, 206, 52)
GLASS = (52, 64, 96)
TIRE = (36, 34, 44)

def car_parts(col):
    col = tuple(col)
    dark = tuple(int(c * 0.8) for c in col)
    parts = []
    for sx in (-1.25, 1.25):
        for sz in (-0.88, 0.88):
            parts.append(box(sx - 0.36, sx + 0.36, 0.0, 0.62, sz - 0.16, sz + 0.16, TIRE))
    parts.append(box(-2.0, 2.0, 0.32, 1.02, -0.9, 0.9, col, front=dark, back=dark))
    parts.append(box(-1.15, 0.85, 1.02, 1.62, -0.78, 0.78, GLASS, top=col))
    return parts

CAR_MESHES = []
for i in range(N):
    col = HILITE if i == 0 else CAR_COLS[(i * 5) % len(CAR_COLS)]
    CAR_MESHES.append(car_parts(col))

# --- static world: trees, buildings, hills
def tree_parts(x, z, h, kind):
    trunk = (110, 74, 52)
    leaf = [(54, 128, 74), (40, 110, 70), (72, 146, 70)][kind % 3]
    leaf2 = tuple(min(255, int(c * 1.15)) for c in leaf)
    rot = rng.uniform(0, 6.28)
    p = [box(x - 0.3, x + 0.3, 0, h * 0.35, z - 0.3, z + 0.3, trunk)]
    if kind % 2 == 0:
        p.append(pyramid(x, z, h * 0.25, h * 0.75, h * 0.33, 6, leaf, rot))
        p.append(pyramid(x, z, h * 0.55, h * 1.05, h * 0.24, 6, leaf2, rot + 0.5))
    else:
        r = h * 0.3
        p.append(box(x - r, x + r, h * 0.3, h * 0.3 + 2 * r, z - r, z + r, leaf, top=leaf2))
    return p

STATIC = []   # list of (center, parts, fogmode)
def place_ok(x, z, pts, mind):
    for (px, pz) in pts:
        if (px - x) ** 2 + (pz - z) ** 2 < mind ** 2: return False
    return True

_pts = []
# inner island
for _ in range(400):
    if len(_pts) >= 12: break
    rr = math.sqrt(rng.uniform(0, 1)) * (R - 10); a = rng.uniform(0, 6.283)
    x, z = rr * math.cos(a), rr * math.sin(a)
    if place_ok(x, z, _pts, 6.5):
        _pts.append((x, z)); h = rng.uniform(4.5, 7.5)
        STATIC.append((np.array([x, h / 2, z]), tree_parts(x, z, h, len(_pts)), 0))
# outer trees
for _ in range(3000):
    if len(_pts) >= 95: break
    rr = rng.uniform(R + 9, 120); a = rng.uniform(0, 6.283)
    x, z = rr * math.cos(a), rr * math.sin(a)
    if place_ok(x, z, _pts, 6.0):
        _pts.append((x, z)); h = rng.uniform(5, 9)
        STATIC.append((np.array([x, h / 2, z]), tree_parts(x, z, h, len(_pts)), 0))
# buildings
BCOLS = [(232, 206, 170), (200, 170, 150), (180, 196, 214), (236, 226, 206), (214, 160, 130)]
for i in range(26):
    a = 2 * math.pi * i / 26 + rng.uniform(-0.08, 0.08)
    rr = rng.uniform(130, 175)
    x, z = rr * math.cos(a), rr * math.sin(a)
    w, d, h = rng.uniform(10, 18), rng.uniform(10, 18), rng.uniform(8, 34)
    col = BCOLS[i % len(BCOLS)]
    roof = tuple(int(c * 0.75) for c in col)
    STATIC.append((np.array([x, h / 2, z]), [box(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2, col, top=roof)], 0))
# hills on the horizon
for i in range(18):
    a = 2 * math.pi * i / 18 + rng.uniform(-0.1, 0.1)
    rr = rng.uniform(260, 290)
    x, z = rr * math.cos(a), rr * math.sin(a)
    h = rng.uniform(25, 60)
    STATIC.append((np.array([x, h / 3, z]), [pyramid(x, z, 0, h, rng.uniform(40, 70), 5, (110, 140, 120), rng.uniform(0, 6))], 1))

# ground grid with tiles growing with distance
_u = np.linspace(-1, 1, 49)
GRID = 300 * np.sign(_u) * np.abs(_u) ** 1.7
GCOLS = [np.array(c) for c in [(92, 158, 74), (84, 148, 70), (100, 166, 80), (88, 154, 78)]]
GTILE_COL = rng.integers(0, 4, size=(48, 48))

ROAD_SEG = 120
RW = 3.4       # road half width
CURB = 0.9

# ------------------------------------------------------------------ camera
class Cam:
    def __init__(self, target, yaw, pitch, dist, fov, cy=0.5):
        self.target = np.asarray(target, float)
        cp = math.cos(pitch)
        self.eye = self.target + dist * np.array([cp * math.cos(yaw), math.sin(pitch), cp * math.sin(yaw)])
        self.fwd = norm(self.target - self.eye)
        self.right = norm(np.cross(self.fwd, [0, 1, 0]))
        self.up = np.cross(self.right, self.fwd)
        self.f = (H / 2) / math.tan(math.radians(fov) / 2)
        self.M = np.stack([self.right, self.up, self.fwd])
        self.cy = H * cy

    def to_cam(self, P):
        return (np.asarray(P) - self.eye) @ self.M.T

    def proj(self, C):
        z = C[..., 2]
        return np.stack([W / 2 + self.f * C[..., 0] / z, self.cy - self.f * C[..., 1] / z], -1)

NEAR = 0.4
def clip_near(C):
    """Sutherland-Hodgman clip of polygon (k,3) in camera space against z>NEAR."""
    out = []
    n = len(C)
    for i in range(n):
        a, b = C[i], C[(i + 1) % n]
        ia, ib = a[2] > NEAR, b[2] > NEAR
        if ia: out.append(a)
        if ia != ib:
            t = (NEAR - a[2]) / (b[2] - a[2])
            out.append(a + (b - a) * t)
    return np.array(out) if len(out) >= 3 else None

def car_pose(si):
    th = si / R
    pos = np.array([R * math.cos(th), 0.0, R * math.sin(th)])
    f = np.array([-math.sin(th), 0.0, math.cos(th)])
    side = np.array([math.cos(th), 0.0, math.sin(th)])
    return th, pos, f, side

def cam_overview(yaw_deg, pitch_deg, dist, fov=58, ty=0.0, cy=0.6):
    return dict(target=np.array([0.0, ty, 0.0]), yaw=math.radians(yaw_deg), pitch=math.radians(pitch_deg), dist=dist, fov=fov, cy=cy)

def cam_track(s_arc, yaw_off_deg, pitch_deg, dist, fov=50, lift=1.0, cy=0.6):
    th, pos, f, side = car_pose(s_arc)
    return dict(target=pos + np.array([0, lift, 0]), yaw=th + math.radians(yaw_off_deg),
                pitch=math.radians(pitch_deg), dist=dist, fov=fov, cy=cy)

def shot_params(t, s, fi=0):
    """s: car arc positions at this frame."""
    shots = []
    # A title orbit
    shots.append((0.0, lambda t: cam_overview(30 + 4 * t, 46 - 1.5 * t, 150 - 6 * t, cy=0.62)))
    # B lower orbit
    shots.append((6.0, lambda t: cam_overview(54 + 4 * (t - 6), 32 - 0.6 * (t - 6), 112 - 1.5 * (t - 6), cy=0.62)))
    # C fact card: high
    shots.append((11.0, lambda t: cam_overview(90 + 3 * (t - 11), 58, 150, cy=0.72)))
    # D chase the yellow car, see follower
    shots.append((19.0, lambda t: cam_track(lerp(s[0] - 5.0, WAVE_S[fi] - 1.0, ramp(t, 22.3, 25.5)), -62 - 1.0 * (t - 19), 26 + 4 * ramp(t, 22.3, 25.5), 23 + 6 * ramp(t, 22.3, 25.5), lift=0.6, cy=0.62)))
    # E watch the platoon behind the yellow car
    shots.append((27.0, lambda t: cam_track(WAVE_S[fi] - 2.0, -60 + 1.5 * (t - 27), 30 + 0.6 * (t - 27), 32 + 2.0 * (t - 27), fov=52, cy=0.62)))
    # F pull back high
    shots.append((35.5, lambda t: cam_overview(200 + 3 * (t - 35.5), 50, 142, cy=0.63)))
    # G near top-down, arrows
    shots.append((42.0, lambda t: cam_overview(222 + 1.0 * (t - 42), 74, 148, cy=0.64)))
    # H cure
    shots.append((50.0, lambda t: cam_overview(230 + 4 * (t - 50), 50, 140, cy=0.63)))
    # I ending low orbit
    shots.append((57.0, lambda t: cam_overview(258 + 5 * (t - 57), 34, 118 + 4 * (t - 57), cy=0.62)))
    TRS = [0.9, 0.9, 0.9, 1.0, 1.0, 1.5, 1.0, 1.0, 1.0]
    k = 0
    for i, (ts, _) in enumerate(shots):
        if t >= ts - TRS[i]: k = i
    TR = TRS[k]
    p1 = shots[k][1](t)
    if k > 0 and t < shots[k][0] + TR:
        w = smooth((t - (shots[k][0] - TR)) / (2 * TR))
        p0 = shots[k - 1][1](t)
        dy = (p1['yaw'] - p0['yaw'] + math.pi) % (2 * math.pi) - math.pi
        p1 = dict(target=lerp(p0['target'], p1['target'], w), yaw=p0['yaw'] + dy * w,
                  pitch=lerp(p0['pitch'], p1['pitch'], w), dist=lerp(p0['dist'], p1['dist'], w),
                  fov=lerp(p0['fov'], p1['fov'], w), cy=lerp(p0['cy'], p1['cy'], w))
    return Cam(**p1)

# ------------------------------------------------------------------ shading
def shade(col, n, emissive, d):
    col = np.asarray(col, float)
    if emissive:
        c = col
    else:
        ndl = max(0.0, float(n @ SUN))
        c = col * (AMB + SUNC * ndl)
    fg = clamp((d - 95) / 200) ** 1.1
    c = lerp(c, FOG, fg)
    c = np.clip(c, 0, 255)
    return tuple(int(x) & 0xF8 | 4 for x in c)    # slight posterize

BAYER4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 + 1 / 32
BAYER = np.tile(BAYER4, (H // 4 + 1, W // 4 + 1))[:H, :W]

def sky(cam):
    # horizon row
    d = norm(np.array([cam.fwd[0], 0, cam.fwd[2]]) + 1e-9)
    c = cam.M @ d
    hy = cam.cy - cam.f * c[1] / c[2]
    rows = np.arange(H)[:, None] + np.zeros((1, W))
    u = np.clip((hy - rows) / 300.0, 0, 1)            # 0 at horizon, 1 high up
    # dithered banding into palette levels
    levels = 7
    q = np.floor(u * levels + BAYER) / levels
    q = np.clip(q, 0, 1)[..., None]
    lower = lerp(SKY_HOR, SKY_MID, np.clip(q / 0.45, 0, 1))
    upper = lerp(SKY_MID, SKY_TOP, np.clip((q - 0.45) / 0.55, 0, 1))
    img = np.where(q < 0.45, lower, upper)
    # sun disc
    sc = cam.M @ SUN
    if sc[2] > 0.05:
        sx, sy = W / 2 + cam.f * sc[0] / sc[2], cam.cy - cam.f * sc[1] / sc[2]
        yy, xx = np.mgrid[0:H, 0:W]
        r2 = (xx - sx) ** 2 + (yy - sy) ** 2
        glow = np.clip(1 - np.sqrt(r2) / 60, 0, 1)
        gq = np.floor(glow * 4 + BAYER) / 4
        img = img + gq[..., None] * np.array([40, 30, 10])
        img = np.where((r2 < 81)[..., None], np.array([255, 246, 210]), img)
    return np.clip(img, 0, 255).astype(np.uint8), hy

# ------------------------------------------------------------------ text
def draw_text(arr, text, cx, y, scale, col, alpha=1.0, seed=0, align='center', x=None):
    m = text_mask(text, scale)
    h, w = m.shape
    x0 = int(round(cx - w / 2)) if align == 'center' else int(x)
    y0 = int(y)
    if alpha < 1.0:
        # dithered dissolve
        bt = np.tile(BAYER4, (h // 4 + 2, w // 4 + 2))
        bt = np.roll(bt, seed % 4, axis=1)[:h, :w]
        m = m & (bt < alpha)
    # shadow / outline
    sh = np.zeros((h + 2, w + 2), bool)
    for dy in range(3):
        for dx in range(3):
            sh[dy:dy + h, dx:dx + w] |= m
    sh2 = np.zeros((h + 3, w + 3), bool); sh2[:h + 2, :w + 2] |= sh; sh2[1:, 1:] |= sh
    _blit(arr, sh2, x0 - 1, y0 - 1, (22, 18, 40))
    _blit(arr, m, x0, y0, col)
    return w

def _blit(arr, m, x0, y0, col):
    h, w = m.shape
    ya, yb, xa, xb = max(0, y0), min(H, y0 + h), max(0, x0), min(W, x0 + w)
    if ya >= yb or xa >= xb: return
    sub = m[ya - y0:yb - y0, xa - x0:xb - x0]
    arr[ya:yb, xa:xb][sub] = col

def panel(arr, x0, y0, x1, y1, alpha=1.0):
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    if alpha <= 0: return
    reg = arr[y0:y1, x0:x1].astype(float)
    msk = BAYER[y0:y1, x0:x1] < alpha
    dark = reg * 0.32 + np.array([10, 10, 30]) * 0.68
    reg = np.where(msk[..., None], dark, reg)
    arr[y0:y1, x0:x1] = reg.astype(np.uint8)
    if alpha > 0.6:
        bc = np.array([250, 214, 160], np.uint8)
        arr[y0, x0:x1] = bc; arr[y1 - 1, x0:x1] = bc
        arr[y0:y1, x0] = bc; arr[y0:y1, x1 - 1] = bc

WHITE = (248, 246, 236); YELLOW = (255, 210, 60); RED = (255, 92, 84); GREEN = (120, 236, 120)
PEACH = (255, 200, 160); GREY = (200, 200, 214)

# Caption blocks: (t_in, t_out, y, [ (t_line, text, scale, color), ... ])
CAPTIONS = [
    (0.4, 5.7, 26, [(0.4, "WHY DO", 3, WHITE), (0.75, "TRAFFIC JAMS", 3, WHITE),
                     (1.2, "APPEAR FROM", 3, WHITE), (1.6, "NOWHERE?", 3, YELLOW)]),
    (6.2, 10.7, 26, [(6.2, "NO CRASH.", 2, WHITE), (7.0, "NO ROADWORK.", 2, WHITE),
                     (7.8, "NO MERGING LANE.", 2, WHITE), (8.9, "YET TRAFFIC STOPS.", 2, RED)]),
    (11.2, 18.6, 18, [(11.2, "A 2008 EXPERIMENT:", 2, PEACH),
                      (12.3, "22 CARS", 5, YELLOW),
                      (13.4, "ON A 230 M RING,", 2, WHITE), (14.1, "ASKED TO DRIVE AT", 2, WHITE),
                      (14.7, "A STEADY 30 KM/H.", 2, WHITE),
                      (15.8, "SUGIYAMA ET AL., NEW J. PHYS. (2008)", 1, GREY)]),
    (19.4, 26.6, 26, [(19.4, "ONE DRIVER", 2, WHITE), (19.8, "TAPS THE BRAKES.", 2, YELLOW),
                      (21.8, "JUST A LITTLE.", 2, WHITE)]),
    (27.2, 35.0, 26, [(27.2, "THE DRIVER BEHIND", 2, WHITE), (27.7, "REACTS LATE...", 2, WHITE),
                      (30.0, "...SO THEY BRAKE", 2, RED), (30.4, "A BIT HARDER.", 2, RED)]),
    (35.6, 41.7, 26, [(35.6, "EACH REACTION IS", 2, WHITE), (36.0, "A LITTLE BIGGER...", 2, WHITE),
                      (38.3, "UNTIL CARS STOP.", 2, RED)]),
    (42.2, 49.7, 26, [(42.2, "CARS MOVE FORWARD.", 2, GREEN), (44.4, "THE JAM MOVES", 2, RED),
                      (44.7, "BACKWARD.", 2, RED), (46.8, "IT'S A WAVE,", 2, YELLOW), (47.2, "NOT A PLACE.", 2, YELLOW)]),
    (50.2, 56.7, 26, [(50.2, "THE FIX:", 2, YELLOW), (50.6, "LEAVE A GAP.", 2, WHITE), (51.5, "BRAKE GENTLY.", 2, WHITE),
                      (53.4, "THE WAVE FADES.", 2, GREEN)]),
    (57.1, 60.5, 26, [(57.1, "JAMS FROM NOWHERE", 2, WHITE), (57.6, "ARE WAVES OF", 2, WHITE),
                      (58.1, "OVERREACTION.", 3, YELLOW)]),
]
LABELS = [  # small captions at the bottom
    (36.8, 41.7, "BAR HEIGHT = SPEED", GREY),
]

def layout_block(block):
    _, _, y, lines = block
    out = []
    yy = y + 8
    for (tl, txt, sc, col) in lines:
        h = 7 * sc
        out.append((tl, txt, sc, col, yy))
        yy += h + (4 if sc <= 1 else 3 * sc + 2) - (0 if sc != 1 else 1)
    return out, yy + 4

def draw_captions(arr, t):
    for bi, blk in enumerate(CAPTIONS):
        tin, tout = blk[0], blk[1]
        if not (tin - 0.01 <= t <= tout + 0.35): continue
        lines, ybot = layout_block(blk)
        a_out = 1.0 - clamp((t - tout) / 0.3)
        a_in = clamp((t - tin) / 0.25)
        pa = min(a_in, a_out)
        panel(arr, 10, blk[2], W - 10, ybot, pa)
        for li, (tl, txt, sc, col, yy) in enumerate(lines):
            if t < tl: continue
            # typewriter
            n = int((t - tl) * 38) + 1
            vis = txt[:n]
            full_w = len(txt) * 6 * sc - sc
            x0 = W / 2 - full_w / 2
            a = min(a_out, 1.0)
            draw_text(arr, vis, 0, yy, sc, col, alpha=a, seed=li, align='left', x=x0)
    for (tin, tout, txt, col) in LABELS:
        if tin <= t <= tout + 0.3:
            a = min(clamp((t - tin) / 0.25), 1 - clamp((t - tout) / 0.3))
            w = len(txt) * 12 - 2
            panel(arr, int(W / 2 - w / 2 - 8), H - 52, int(W / 2 + w / 2 + 8), H - 26, a)
            draw_text(arr, txt, W / 2, H - 46, 2, col, alpha=a)

# ------------------------------------------------------------------ frame render
def speed_col(v):
    x = clamp(v / 9.0)
    if x < 0.5:
        return lerp(np.array([235, 60, 60]), np.array([250, 210, 60]), x / 0.5)
    return lerp(np.array([250, 210, 60]), np.array([90, 220, 110]), (x - 0.5) / 0.5)

def hull(pts):
    pts = sorted(set(map(tuple, np.round(pts, 4))))
    if len(pts) < 3: return pts
    def cr(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

def shadow_poly(P):
    # project points onto ground along sun
    Q = P[:, [0, 2]] - P[:, 1:2] * (SUN[[0, 2]] / SUN[1])[None]
    return hull(Q)

def ring_poly(r0, r1, a0, a1, y):
    return np.array([[r0 * math.cos(a0), y, r0 * math.sin(a0)], [r1 * math.cos(a0), y, r1 * math.sin(a0)],
                     [r1 * math.cos(a1), y, r1 * math.sin(a1)], [r0 * math.cos(a1), y, r0 * math.sin(a1)]])

def arc_arrow(r, a0, a1, hw, y=0.06):
    n = 24
    sgn = 1 if a1 > a0 else -1
    head = sgn * (hw * 3.2) / r
    ab = a1 - head
    angs = np.linspace(a0, ab, n)
    outer = [(  (r + hw) * math.cos(a), y, (r + hw) * math.sin(a)) for a in angs]
    inner = [(  (r - hw) * math.cos(a), y, (r - hw) * math.sin(a)) for a in angs[::-1]]
    hd = [((r + 2.3 * hw) * math.cos(ab), y, (r + 2.3 * hw) * math.sin(ab)),
          (r * math.cos(a1), y, r * math.sin(a1)),
          ((r - 2.3 * hw) * math.cos(ab), y, (r - 2.3 * hw) * math.sin(ab))]
    return np.array(outer + hd + inner)


class Frame:
    def __init__(self, cam):
        self.cam = cam
        self.img = None
        self.draw = None

    def poly(self, P, col, draw=None):
        C = self.cam.to_cam(P)
        if (C[:, 2] <= NEAR).any():
            C = clip_near(C)
            if C is None: return None
        S = self.cam.proj(C)
        if S[:, 0].max() < -2 or S[:, 0].min() > W + 2 or S[:, 1].max() < -2 or S[:, 1].min() > H + 2:
            return None
        pts = [tuple(p) for p in S]
        (draw or self.draw).polygon(pts, fill=col)
        return pts


def render(fi):
    t = fi / FPS
    s, v, a = sim_state(fi)
    cam = shot_params(t, s, fi)
    eye = cam.eye
    sk, hy = sky(cam)
    img = Image.fromarray(sk, 'RGB')
    dr = ImageDraw.Draw(img)
    fr = Frame(cam); fr.img = img; fr.draw = dr

    # ---- ground tiles
    gx, gz = np.meshgrid(GRID, GRID, indexing='ij')
    G = np.stack([gx, np.zeros_like(gx), gz], -1)
    Cg = cam.to_cam(G.reshape(-1, 3)).reshape(G.shape)
    gfac = AMB + SUNC * SUN[1]
    n = len(GRID) - 1
    for i in range(n):
        for j in range(n):
            cz = Cg[i:i + 2, j:j + 2, 2]
            if cz.max() <= NEAR: continue
            ctr = (G[i, j] + G[i + 1, j + 1]) / 2
            d = math.hypot(*(ctr - eye))
            if d > 330: continue
            base = GCOLS[GTILE_COL[i, j]]
            c = base * gfac
            fg = clamp((d - 95) / 200) ** 1.1
            c = lerp(c, FOG, fg)
            col = tuple(int(x) & 0xF8 | 4 for x in np.clip(c, 0, 255))
            P = np.array([G[i, j], G[i + 1, j], G[i + 1, j + 1], G[i, j + 1]])
            fr.poly(P, col)

    # ---- road
    for k in range(ROAD_SEG):
        a0 = 2 * math.pi * k / ROAD_SEG; a1 = 2 * math.pi * (k + 1) / ROAD_SEG
        mid = np.array([R * math.cos((a0 + a1) / 2), 0, R * math.sin((a0 + a1) / 2)])
        d = np.linalg.norm(mid - eye)
        asph = np.array([78, 80, 96]) if k % 2 else np.array([74, 76, 92])
        fr.poly(ring_poly(R - RW, R + RW, a0, a1, 0.02), shade(asph, np.array([0, 1, 0]), False, d))
        cc = np.array([214, 70, 70]) if (k // 2) % 2 else np.array([236, 236, 230])
        cs = shade(cc, np.array([0, 1, 0]), False, d)
        fr.poly(ring_poly(R - RW - CURB, R - RW, a0, a1, 0.03), cs)
        fr.poly(ring_poly(R + RW, R + RW + CURB, a0, a1, 0.03), cs)
        if k % 4 == 0:   # faint dashed centre marks
            pass

    # ---- ground arrows (jam explanation)
    arrow_a = ramp(t, 42.3, 43.2) * (1 - ramp(t, 49.6, 50.2))
    if arrow_a > 0.01:
        mean_th = float(np.mean(s / R))
        span = math.radians(110) * arrow_a
        g0 = mean_th + 0.4
        fr.poly(arc_arrow(R - 10, g0, g0 + span, 1.4), shade((90, 220, 110), np.array([0, 1, 0]), True, 50))
    jam_a = ramp(t, 44.4, 45.3) * (1 - ramp(t, 49.6, 50.2))
    jam_th = float(JAM_ANG[fi])
    if jam_a > 0.01:
        span = math.radians(80) * jam_a
        fr.poly(arc_arrow(R + 10.5, jam_th + 0.35, jam_th + 0.35 - span, 1.4), shade((240, 80, 70), np.array([0, 1, 0]), True, 50))

    # ---- brake-light spill on the asphalt (dithered blend)
    spill = Image.new('L', (W, H), 0); spd = ImageDraw.Draw(spill)
    for i in range(N):
        braking = (a[i] < -0.3) or (v[i] < 0.6 and t > 30)
        if not braking: continue
        th, pos, f, side = car_pose(s[i])
        k = clamp((-a[i] - 0.3) / 3.5) if a[i] < -0.3 else 0.3
        Lb = 1.8 + 4.5 * k
        P = np.array([pos - f * 2.0 + side * 0.95, pos - f * 2.0 - side * 0.95,
                      pos - f * (2.0 + Lb) - side * 1.6, pos - f * (2.0 + Lb) + side * 1.6])
        P[:, 1] = 0.05
        fr.poly(P, 255 if k > 0.35 else 150, draw=spd)

    sp = np.asarray(spill).astype(float) / 255
    if sp.any():
        arr0 = np.asarray(img).astype(float)
        wgt = np.where(BAYER < sp * 0.9, 0.75, 0.38) * (sp > 0)
        arr0 = arr0 * (1 - wgt[..., None]) + np.array([255, 40, 50]) * wgt[..., None]
        img = Image.fromarray(arr0.astype(np.uint8), 'RGB'); dr = ImageDraw.Draw(img); fr.img = img; fr.draw = dr

    # ---- collect objects
    objs = []    # (depth, parts(list of (worldverts, faces)), outline, shadow)
    for (ctr, parts, mode) in STATIC:
        d = np.linalg.norm(ctr - eye)
        if d < 14: continue
        objs.append((d, [(p.v, p.f) for p in parts], mode, np.concatenate([p.v for p in parts]) if mode == 0 else None))

    col_h = ramp(t, 36.4, 37.6) * (1 - ramp(t, 56.8, 57.6))
    for i in range(N):
        th, pos, f, side = car_pose(s[i])
        Mrot = np.stack([f, np.array([0, 1.0, 0]), side])   # local x,y,z -> world
        parts = []
        for p in CAR_MESHES[i]:
            parts.append((p.v @ Mrot + pos, p.f))
        braking = (a[i] < -0.3) or (v[i] < 0.6 and t > 30)
        lc = (255, 40, 46) if braking else (120, 26, 34)
        # brake lights as quads on the rear face
        for sz in (-0.62, 0.62):
            q = np.array([[-2.03, 0.62, sz - 0.2], [-2.03, 0.62, sz + 0.2], [-2.03, 0.86, sz + 0.2], [-2.03, 0.86, sz - 0.2]])
            parts.append(('light', q @ Mrot + pos, lc, braking, -f))
        if col_h > 0.01:
            hgt = (0.4 + v[i] * 0.85) * col_h
            sc = speed_col(v[i])
            parts.append((box(-0.45, 0.45, 2.3, 2.3 + hgt, -0.45, 0.45, (0, 0, 0)).v @ Mrot + pos,
                          [(fi_, tuple(int(c) for c in sc), True) for (fi_, _, _) in box(0, 1, 0, 1, 0, 1, (0, 0, 0)).f]))
        d = np.linalg.norm(pos - eye)
        objs.append((d, parts, 2, np.concatenate([pp[0] for pp in parts[:6]])))

    # pointer over yellow car / follower
    def pointer(i, col, alpha_t):
        th, pos, f, side = car_pose(s[i])
        bob = 0.2 * math.sin(t * 5)
        p = pyramid(pos[0], pos[2], 2.4 + bob, 3.7 + bob, 0.75, 4, col, rot=t * 2, invert=True)
        objs.append((np.linalg.norm(pos - eye) - 0.5, [(p.v, [(fa, c, True) for (fa, c, _) in p.f])], 3, None))
    if 19.6 <= t <= 26.8: pointer(0, (255, 214, 60), 1)
    if 27.4 <= t <= 35.0 and a.min() < -0.3: pointer(int(np.argmin(a)), (255, 255, 255), 1)
    if jam_a > 0.01:
        jp = np.array([R * math.cos(jam_th), 0, R * math.sin(jam_th)])
        bob = 0.4 * math.sin(t * 4)
        p = pyramid(jp[0], jp[2], 8 + bob, 11 + bob, 2.0 * jam_a, 4, (240, 70, 64), rot=t, invert=True)
        objs.append((np.linalg.norm(jp - eye) - 5, [(p.v, [(fa, c, True) for (fa, c, _) in p.f])], 3, None))

    # ---- shadows (mask then darken)
    smask = Image.new('L', (W, H), 0)
    sdraw = ImageDraw.Draw(smask)
    for (d, parts, mode, allv) in objs:
        if allv is None or d > 260: continue
        hp = shadow_poly(allv)
        if len(hp) >= 3:
            P = np.array([[x, 0.04, z] for x, z in hp])
            fr.poly(P, 255, draw=sdraw)
    arr = np.asarray(img).copy()
    sm = np.asarray(smask) > 0
    arr[sm] = (arr[sm] * np.array([0.58, 0.6, 0.76])).astype(np.uint8)
    img = Image.fromarray(arr, 'RGB'); dr = ImageDraw.Draw(img); fr.img = img; fr.draw = dr

    # ---- objects, far to near
    idimg = Image.new('I', (W, H), 0)
    idd = ImageDraw.Draw(idimg)
    emask = Image.new('L', (W, H), 0)
    ed = ImageDraw.Draw(emask)
    objs.sort(key=lambda o: -o[0])
    oid = 1
    for (d, parts, mode, _sv) in objs:
        oid += 1
        for part in parts:
            if isinstance(part[0], str):     # brake-light quad
                _, P, lc, emis, nrm = part
                fc = P.mean(0)
                if (eye - fc) @ nrm <= 0: continue
                pts = fr.poly(P, lc)
                if pts and emis:
                    ed.polygon(pts, fill=255)
                continue
            V, faces = part
            cen = V.mean(0)
            for (idx, col, emis) in faces:
                P = V[list(idx)]
                fc = P.mean(0)
                nrm = np.cross(P[1] - P[0], P[2] - P[0])
                ln = np.linalg.norm(nrm)
                if ln < 1e-9: continue
                nrm /= ln
                if (fc - cen) @ nrm < 0: nrm = -nrm
                if (eye - fc) @ nrm <= 0: continue
                if mode == 1:
                    c = shade(col, nrm, False, 0)
                    c = tuple(int(x) for x in lerp(np.array(c, float), FOG, 0.62))
                else:
                    c = shade(col, nrm, emis and mode != 3, d) if mode != 3 else tuple(int(min(255, x * (0.75 + 0.35 * max(0, nrm @ SUN)))) for x in col)
                pts = fr.poly(P, c)
                if pts and mode in (2, 3):
                    idd.polygon(pts, fill=oid)
                elif pts and mode == 0 and d < 150:
                    idd.polygon(pts, fill=oid)

    arr = np.asarray(img).copy()
    # ---- pixel outlines
    ids = np.asarray(idimg).astype(np.int32)
    edge = np.zeros_like(ids, bool)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        nb = np.roll(np.roll(ids, dy, 0), dx, 1)
        edge |= (nb < ids)
    edge &= ids > 0
    arr[edge] = (arr[edge] * 0.35 + OUTLINE * 0.65).astype(np.uint8)

    # ---- brake light glow (dithered)
    em = np.asarray(emask).astype(float) / 255
    if em.any():
        g = em.copy()
        for _ in range(2):
            g = (g + np.roll(g, 1, 0) + np.roll(g, -1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 1)) / 5 * 1.6
        g = np.clip(g, 0, 1)
        gq = (g * 3 + BAYER * 0.999).astype(int) / 3.0
        add = gq[..., None] * np.array([130, 20, 16])
        arr = np.clip(arr + add, 0, 255).astype(np.uint8)

    # ---- vignette-ish fade at start/end
    fade = ramp(t, 0, 0.5) * (1 - ramp(t, 59.55, 60.0) * 0.0)
    if fade < 1:
        m = BAYER < fade
        arr[~m] = (arr[~m] * 0.15).astype(np.uint8)

    draw_captions(arr, t)
    return arr


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else 'film.mp4'
    frames = range(NF)
    if len(sys.argv) > 2:
        a, b = map(int, sys.argv[2].split(':')); frames = range(a, b)
    from multiprocessing import Pool
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
           '-r', str(FPS), '-i', '-', '-vf', f'scale={W*SCALE}:{H*SCALE}:flags=neighbor',
           '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p',
           '-movflags', '+faststart', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(int(os.environ.get('JOBS', '10'))) as pool:
        for k, arr in enumerate(pool.imap(render, frames, chunksize=6)):
            p.stdin.write(arr.tobytes())
            if k % 300 == 0: print('frame', k, flush=True)
    p.stdin.close(); p.wait()


if __name__ == '__main__':
    main()
