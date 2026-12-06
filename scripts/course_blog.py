#!/usr/bin/env python3
"""Turn blog/index.md into the course blog's format (https://blog.cs2680.com/publish/).

  python3 -I scripts/course_blog.py <course-blog-post-folder>

Writes <folder>/index.md. The figures are converted separately to WebP in the same folder (cwebp; see the
command in this repository's blog/README or the commit that added this script). Changes made:

- the course's front matter (title, date, authors, summary, tags, cover, toc, draft: false);
- Figure 1 (the film covers) becomes the cover, so later figures are renumbered down by one;
- images point at the WebP copies, with the caption as the image title (the course renders it as a figcaption);
- the three side-by-side videos (no video files allowed) become their poster images, linked to the MP4s in the
  public repository;
- repository paths become links to GitHub;
- every "$" outside code is wrapped in its own <span>, because the course site renders $...$ as maths.
"""
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GH = "https://github.com/djordjeivanovic11/cs2680-showtime"

FRONT = '''---
title: "Showtime: ask a question, get a minute-long animated explainer"
date: 2026-12-06
authors: ["Djordje Ivanovic"]
summary: "Showtime is a Claude Code plugin that turns a \\"why\\" question into a narrated, minute-long pixel-art film drawn entirely in code. I made 107 films with it, then compared it with Claude Code without the plugin and with three online video tools."
tags: ["agent-design", "agent-harness", "evaluation", "video-generation"]
cover: "fig03_covers.webp"
coverAlt: "Twelve film covers: owl, octopus, chameleon, zebra, giraffe, rubber ducks, Saturn, Neptune, move 37, Yugo, roller coaster, Pisa, each labelled with its length in seconds."
coverCaption: "Twelve of the 107 films Showtime made, each with its own world and hero (46.5 to 75.0 s)."
toc: true
draft: false
---

*CS2680 final project, product track. Code, data and every number's source:
[github.com/djordjeivanovic11/cs2680-showtime]({gh}).*

'''.format(gh=GH)


def renumber(text):
    text = re.sub(r"Figures (\d+) to (\d+)", lambda m: f"Figures {int(m[1]) - 1} to {int(m[2]) - 1}", text)
    return re.sub(r"Figure (\d+)", lambda m: f"Figure {int(m[1]) - 1}" if int(m[1]) > 1 else m[0], text)


def plain(caption):
    """Caption as an image title: no markdown, quotes escaped."""
    caption = re.sub(r"`([^`]*)`", r"\1", caption)
    caption = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", caption)
    caption = caption.replace("*", "").replace("\n", " ")
    caption = re.sub(r'"([^"]*)"', "\u201c\\1\u201d", caption)  # straight quotes break the image title
    return caption.replace('"', "\u201d")


def figures(text):
    # ![alt](figures/x.png)\n\n*Figure N. caption*  ->  ![alt](x.webp "Figure N. caption")
    def one(m):
        alt, path, cap = m[1], m[2], m[3]
        return f'![{alt}]({os.path.splitext(os.path.basename(path))[0]}.webp "{plain(cap)}")'
    return re.sub(r"!\[([^\]]*)\]\((figures/[^)]+)\)\n\n\*(Figure \d+\..*?)\*(?=\n\n)", one, text, flags=re.S)


def videos(text):
    names = {"boomerang": "Why does a boomerang come back?", "spider": "Why don't spiders stick to their own webs?",
             "traffic": "Why do traffic jams appear from nowhere?"}

    def one(m):
        q = m[1]
        return (f'[![The {q} films side by side, left to right plugin, long prompt, short prompt; click to play]'
                f'(picture_test_{q}.webp "{names[q]} Left to right: plugin, long prompt, short prompt. Click to play the video.")]'
                f'({GH}/blob/main/blog/media/picture_test_{q}.mp4)')
    return re.sub(r'<video src="media/picture_test_(\w+)\.mp4"[^>]*></video>', one, text)


def repo_links(text):
    def one(m):
        p = m[1]
        if p.startswith("blog/media/*_r2"):
            return f"[the second runs]({GH}/tree/main/blog/media)"
        kind = "tree" if p.endswith("/") else "blob"
        return f"[`{p}`]({GH}/{kind}/main/{p})"
    pat = r"(?<!\[)`((?:eval|blog|scripts|data|figures)/[^`*]*|blog/media/\*_r2\.mp4|REPO\.md)`"
    return re.sub(pat, one, text)


def dollars(text):
    out, code = [], False
    for line in text.split("\n"):
        if line.startswith("```"):
            code = not code
        if code or line.startswith("```"):
            out.append(line)
            continue
        parts = re.split(r"(`[^`]*`)", line)
        out.append("".join(p if p.startswith("`") else p.replace("$", "<span>$</span>") for p in parts))
    return "\n".join(out)


def main():
    dest = sys.argv[1]
    src = open(os.path.join(REPO, "blog", "index.md")).read()
    body = src.split("\n---\n", 1)[1].lstrip("\n")
    # Figure 1 becomes the cover
    body = re.sub(r"!\[Twelve film covers:.*?\]\(figures/fig03_covers\.png\)\n\n\*Figure 1\..*?\*\n\n", "", body, flags=re.S)
    body = body.replace(" Figure 1 shows twelve of the films.", "")
    body = renumber(body)
    body = figures(body)
    body = videos(body)
    body = body.replace("figures/fig00_shrimp_frame.png", "fig00_shrimp_frame.webp")
    body = body.replace("figures/qr-whyarcade.png", "qr-whyarcade.webp")
    body = body.replace("The same films in motion, side by side (left to right: plugin, long prompt, short prompt), as small silent copies:",
                        "The same films in motion, side by side (left to right: plugin, long prompt, short prompt), as small silent copies. Click a picture to play it:")
    body = repo_links(body)
    body = dollars(body)
    left = re.findall(r"\]\((?:figures|media)/|src=\"(?:figures|media)/|<video", body)
    if left:
        sys.exit(f"unconverted references left: {left}")
    os.makedirs(dest, exist_ok=True)
    open(os.path.join(dest, "index.md"), "w").write(FRONT + body)
    print("wrote", os.path.join(dest, "index.md"))


if __name__ == "__main__":
    main()
