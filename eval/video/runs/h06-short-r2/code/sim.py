"""Ring-road traffic for the film: 22 cars on a 230 m ring (as in Sugiyama et al. 2008).

Kinematic model: every car reads its speed from a moving "slowdown wave" field
(a dip that starts at one braking car, deepens and widens, and drifts backward
against traffic), plus a hard following-distance constraint so cars never overlap.
Because all cars integrate the same 1-D flow field, they keep their order and
bunch up inside the slow zone - which is exactly what a jam is.

All times passed in/out are FILM seconds; physics runs in "sim seconds", with a
variable playback rate (slow motion during the brake-cascade close-up).
"""
import numpy as np

N = 22
C = 230.0
R = C / (2 * np.pi)
L = 4.4
FPS = 60
V0 = 8.33        # 30 km/h, the speed the Sugiyama drivers were asked to hold
VMIN = 0.15
CWAVE = 6.0      # backward drift of the jam (m/s, sim time) ~ 20 km/h
T_BRAKE = 13.0   # film time of the brake tap
T_CALM = 47.0    # film time the calm driver takes over
BRAKER = 11
TOTAL = 60.0


def smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def rate(t):
    """sim seconds per film second"""
    slow = smoothstep((t - 12.0) / 1.0) * (1 - smoothstep((t - 19.0) / 2.0))
    return 1.5 - 0.8 * slow


def simulate():
    n = int(TOTAL * FPS) + 1
    sub = 8
    x = np.arange(N) * (C / N) + 3.0
    v = np.full(N, V0)
    xs = np.zeros((n, N)); vs = np.zeros((n, N)); acc = np.zeros((n, N))
    simt = np.zeros(n)
    tau = 0.0
    tau_b = None
    xj0 = None
    calm = -1
    v_calm = V0
    meanv_hist = V0
    D_arr = np.zeros(n); xj_arr = np.zeros(n)
    for f in range(n):
        t = f / FPS
        dtf = 1.0 / FPS / sub
        for k in range(sub):
            tt = t + k * dtf
            dtau = rate(tt) * dtf
            if tau_b is None and tt >= T_BRAKE:
                tau_b = tau
                xj0 = x[BRAKER] + 2.0
            if tau_b is not None:
                age = tau - tau_b
                D = (0.32 + 0.68 * smoothstep(age / 20.0)) * smoothstep(age / 0.5)
                D *= 1 - smoothstep((tt - (T_CALM + 1.0)) / 5.5)
                sb = 3.0 + 11.0 * smoothstep(age / 20.0)
                sf = 1.9 * sb
                xj = xj0 - CWAVE * age
                xi = (x - xj + C / 2) % C - C / 2
                prof = np.where(xi < 0, np.exp(-np.abs(xi / sb) ** 2.4), np.exp(-np.abs(xi / sf) ** 2.4))
                vf = V0 - D * (V0 - VMIN) * prof
            else:
                D = 0.0; xj = 0.0
                vf = np.full(N, V0)
            gap = (np.roll(x, -1) - x) % C - L
            # calm driver: steady speed near the average flow, big gap ahead
            if tt >= T_CALM:
                if calm < 0:
                    d = (xj - x) % C          # distance from car forward to jam centre
                    calm = int(np.argmin(np.abs(d - 130.0)))
                    v_calm = v[calm]
                    meanv_hist = v.mean()
                target = meanv_hist * 0.72 if tt < T_CALM + 6.0 else V0
                v_calm += (target - v_calm) * min(1.0, dtau / 3.0)
                vf[calm] = v_calm
            if tt > T_CALM + 8.0:   # afterwards: gently even out the spacing
                vf = vf + np.clip(0.12 * (gap - gap.mean()), -0.8, 0.8)
            # never closer than a safe distance (1.6 m + 0.55 s time gap)
            vmax_safe = np.maximum(0.0, gap - 1.6) / 0.55
            vnew = np.minimum(vf, vmax_safe)
            vnew = np.minimum(vnew, v + 2.2 * dtau)   # physical acceleration limit
            a = (vnew - v) / dtau
            v = vnew
            x = x + v * dtau
            tau += dtau
        xs[f] = x % C; vs[f] = v; acc[f] = a; simt[f] = tau
        D_arr[f] = D; xj_arr[f] = xj % C
    return dict(x=xs, v=vs, a=acc, simt=simt, D=D_arr, xj=xj_arr, calm=calm)


if __name__ == "__main__":
    s = simulate()
    xs, vs = s["x"], s["v"]
    print("calm car", s["calm"])
    for sec in range(0, 61, 2):
        f = min(sec * FPS, len(xs) - 1)
        gap = (np.roll(xs[f], -1) - xs[f]) % C - L
        print(f"t={sec:2d}  vmin={vs[f].min()*3.6:5.1f} vmax={vs[f].max()*3.6:5.1f} mean={vs[f].mean()*3.6:5.1f} km/h "
              f"gapmin={gap.min():5.2f} gapmax={gap.max():5.1f} slow={np.sum(vs[f] < 2.0)} D={s['D'][f]:.2f}")
