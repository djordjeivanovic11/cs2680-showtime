"""Shared helpers for the field-study scripts (not run directly): paths, polite fetching, the cache,
video-id parsing, text normalisation. Imported with sys.path.insert(0, <this dir>) because the scripts
run under `python3 -I`, which drops the script directory from sys.path.
Research tooling: network on purpose, never during a render. Everything downloaded is untrusted data.
"""
import json, os, random, re, shutil, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
# Default raw cache: <repo>/.cache/field-study/<video-id>/ . `.cache/` is already git-ignored.
DEFAULT_CACHE = os.path.join(ROOT, ".cache", "field-study")
UA = "Mozilla/5.0 (Macintosh) field-study-research"

ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")


def video_id(s):
    """11-char id from an id or any youtube.com / youtu.be / shorts URL, else None."""
    s = s.strip()
    if ID_RE.match(s):
        return s
    m = re.search(r"(?:v=|youtu\.be/|/shorts/|/embed/|/live/)([A-Za-z0-9_-]{11})", s)
    return m.group(1) if m else None


def http_get(url, data=None, tries=3, binary=False, timeout=30):
    """GET/POST with a browser-ish UA and exponential backoff on 429/5xx. Raises the last error."""
    err = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, "Accept-Language": "en-US,en"})
            body = urllib.request.urlopen(req, timeout=timeout).read()
            return body if binary else body.decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            err = e
            if e.code not in (429, 500, 502, 503, 504):
                raise
        except Exception as e:  # timeouts, resets
            err = e
        time.sleep(min(60, 5 * 3 ** k) + random.random())
    raise err


def pause(lo=1.5, hi=3.0):
    """Polite gap between requests to YouTube."""
    time.sleep(random.uniform(lo, hi))


def yt_dlp_cmd():
    """argv prefix for yt-dlp without installing it globally: uvx (isolated, cached), else `uv tool run`."""
    if shutil.which("uvx"):
        return ["uvx", "--quiet", "yt-dlp"]
    if shutil.which("uv"):
        return ["uv", "tool", "run", "--quiet", "yt-dlp"]
    sys.exit("field-study: needs uv (https://docs.astral.sh/uv/) to run yt-dlp without a global install")


def yt_dlp_version():
    try:
        return subprocess.run(yt_dlp_cmd() + ["--version"], capture_output=True, text=True, timeout=120).stdout.strip()
    except Exception:
        return "unknown"


def yt_dlp_json(args, timeout=300):
    """Run yt-dlp, return the parsed JSON (one object per line -> list for --dump-json, dict for --dump-single-json)."""
    p = subprocess.run(yt_dlp_cmd() + ["--no-warnings", "--ignore-config"] + args, capture_output=True, text=True, timeout=timeout)
    lines = [l for l in p.stdout.splitlines() if l.strip().startswith("{")]
    objs = [json.loads(l) for l in lines]
    if not objs:
        errs = [l for l in p.stderr.splitlines() if l.startswith("ERROR")]
        raise RuntimeError("yt-dlp: " + (errs[-1] if errs else "no output (rc %d)" % p.returncode))
    return objs


def load(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def save(path, obj):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def walk(o, key):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                yield v
            yield from walk(v, key)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v, key)


def clean_caption(t):
    """Caption text with nbsp/newlines folded to single spaces."""
    return re.sub(r"\s+", " ", t.replace("\xa0", " ")).strip()


def age_days(s):
    """'12d ago', '2w ago', '1mo ago', '9y ago' (also '3 years ago') -> approximate days, or None."""
    m = re.match(r"\s*(?:streamed\s+)?(\d+)\s*(seconds?|minutes?|hours?|days?|weeks?|months?|years?|mo|s|m|h|d|w|y)\b", (s or "").lower())
    if not m:
        return None
    n, u = int(m.group(1)), m.group(2).rstrip("s") if len(m.group(2)) > 2 else m.group(2)
    per = {"second": 0, "s": 0, "minute": 0, "m": 0, "hour": 0, "h": 0, "day": 1, "d": 1, "week": 7, "w": 7,
           "month": 30.4, "mo": 30.4, "year": 365.25, "y": 365.25}
    return round(n * per[u], 1)


def fmt_dur(sec):
    sec = int(sec or 0)
    return f"{sec // 3600}:{sec % 3600 // 60:02d}:{sec % 60:02d}" if sec >= 3600 else f"{sec // 60}:{sec % 60:02d}"
