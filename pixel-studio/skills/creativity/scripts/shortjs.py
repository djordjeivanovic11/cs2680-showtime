"""Read a Why Arcade beat sheet (films/<channel>/<slug>/short.js) without running a render.

Shared by creative_check.py (skills/creativity) and character_check.py (skills/character).

    beats(path)    -> [{"id", "say", "plate", "flags": set(), "callback": bool}]  (BEATS only, not OPENINGS)
    export(path, name) -> the raw text of an exported object literal, e.g. CHOICES or CHARACTER, or None
    films(channel_dir) -> every film's short.js under films/<channel>/

Regex, not node: a beat sheet imports measured audio files that may not exist yet, and a scan must
never fail on a half-written film. Good enough for the house format (one object per beat).
"""

import os
import re

FLAGS = ("reveal", "turn", "answer", "follow", "loop", "callback")
STR = r"\"((?:[^\"\\]|\\.)*)\"|'((?:[^'\\]|\\.)*)'|`([^`]*)`"


def _block(raw, name):
    """Text of `export const NAME = [ ... ];` or `{ ... };` by bracket matching."""
    m = re.search(r"export\s+const\s+" + name + r"\s*=\s*([\[{])", raw)
    if not m:
        return None
    open_ch = m.group(1)
    close_ch = "]" if open_ch == "[" else "}"
    i, depth, quote = m.end() - 1, 0, None
    while i < len(raw):
        c = raw[i]
        if quote:
            if c == "\\":
                i += 2
                continue
            if c == quote:
                quote = None
        elif c in "\"'`":
            quote = c
        elif c == open_ch:
            depth += 1
        elif c == close_ch:
            depth -= 1
            if depth == 0:
                return raw[m.end() - 1 : i + 1]
        i += 1
    return None


def _objects(block):
    """Top-level `{ ... }` objects inside an array literal."""
    out, depth, start, quote, i = [], 0, None, None, 0
    while i < len(block):
        c = block[i]
        if quote:
            if c == "\\":
                i += 2
                continue
            if c == quote:
                quote = None
        elif c in "\"'`":
            quote = c
        elif c == "{":
            if depth == 0:
                start = i
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0 and start is not None:
                out.append(block[start : i + 1])
        i += 1
    return out


def _str(obj, key):
    m = re.search(r"\b" + key + r"\s*:\s*(?:" + STR + ")", obj, re.S)
    if not m:
        return ""
    return next(g for g in m.groups() if g is not None)


def clean(text):
    return re.sub(r"\s+", " ", text.replace("*", "").replace("\\'", "'")).strip()


def _read(path):
    with open(path, encoding="utf8") as f:
        return f.read()


def beats(path):
    raw = _read(path)
    block = _block(raw, "BEATS")
    if block is None:
        return []
    out = []
    for obj in _objects(block):
        plate = ""
        pm = re.search(r"\bplate\s*:\s*\[(.*?)\]", obj, re.S)
        if pm:
            plate = " ".join(a or b or c for a, b, c in re.findall(STR, pm.group(1)))
        flags = {f for f in FLAGS if re.search(r"\b" + f + r"\s*:\s*true", obj)}
        out.append({
            "id": _str(obj, "id"),
            "say": clean(_str(obj, "say")),
            "plate": clean(plate),
            "flags": flags,
            "callback": "callback" in flags,
            "number": bool(re.search(r"\bsrc\s*:", obj)),
        })
    return out


def export(path, name):
    raw = _read(path)
    return _block(raw, name)


def export_fields(path, name):
    """{key: text} for a flat exported object such as CHOICES or CHARACTER (string values only)."""
    block = export(path, name)
    if not block:
        return {}
    out = {}
    for m in re.finditer(r"\b(\w+)\s*:\s*(?:" + STR + ")", block, re.S):
        out[m.group(1)] = clean(next(g for g in m.groups()[1:] if g is not None))
    return out


def films(channel_dir):
    out = []
    for slug in sorted(os.listdir(channel_dir)):
        p = os.path.join(channel_dir, slug, "short.js")
        if os.path.isfile(p):
            out.append(p)
    return out


def norm_line(text):
    return re.sub(r"[^a-z0-9 ]", "", clean(text).lower()).strip()
