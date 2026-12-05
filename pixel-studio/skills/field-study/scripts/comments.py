#!/usr/bin/env python3
"""Pull the viewers' own words out of the top comments: questions, confusions, corrections, requests, "aha" moments.
usage: python3 -I skills/field-study/scripts/comments.py <field dir | video dir> [--top 15] [--min-likes 2] [--kind confusion,question,correction,request,aha]
           [--replies] [--json out.json]
Input: <video-id>/comments.json from fetch.py (top-sorted, with like counts). Output: markdown on stdout, per video and per
kind, sorted by likes. This is the raw material for a misconceptions list: what people did not get after the video explained
it, what they asked next, what they said was wrong. Heuristic patterns (a comment can match several kinds); read the text,
the tag only finds candidates. The most-liked comments are mostly jokes and praise: for misconceptions fetch deeper
(fetch.py --comments 300) and use --min-likes 1; confusion lives in the middle of the list. Stdlib only. Quote at most a line in anything committed (references/research/tooling.md).
kinds:  confusion   "I don't get", "wait", "so does that mean", "confused", "makes no sense", "how is that possible"
        question    a '?' in the text
        correction  "actually", "that's wrong", "incorrect", "mistake", "not true", "misleading"
        request     "can you make", "please do", "next video", "would love to see", "do a video on"
        timestamp   cites a time like 14:38 (where viewers stumbled, laughed or checked; compare with the replay peaks)
        aha         "finally understand", "never understood", "clicked", "now I get it", "best explanation"
"""
import argparse, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fs_common as C

KINDS = {
    "confusion": r"\bi (?:still )?(?:don'?t|do not|didn'?t|can'?t|cannot) (?:get|understand|follow|see (?:how|why))|\bconfus(?:ed|ing)|\bwait[,.…]* (?:what|so|does|is|are|how|why|that|but)\b|so (?:does|is|are|do|doesn'?t) (?:that|this|it) mean|\bmakes? no sense|\bi'?m (?:totally |completely )?lost\b|\bwhat does .{3,40} (?:mean|do)\b|\bgoing over my head|\bwhere (?:did|does) .{3,30} come from|\bwhy (?:does|do|is|are|can'?t|doesn'?t) ",
    "correction": r"\bactually,? (?:it|that|this|the|they|he|she|there|you|a|an)\b|that'?s (?:wrong|incorrect|not (?:true|right|correct|how))|\bincorrect\b|\bmistake (?:at|in|on)\b|\bcorrect me\b|\bnot (?:quite )?(?:true|accurate|correct)\b|\bmisleading\b|\boversimplif|\bnitpick|\berror (?:at|in)\b|\bshould (?:say|have said|read)\b|\btypo\b",
    "request": r"\b(?:can|could|would|will) you (?:please )?(?:make|do|cover|explain|talk)|\bplease (?:make|do|cover|explain)|\bnext video\b|\bwould (?:love|like) to see\b|\bdo a video (?:on|about)\b|\bpart 2\b|\bmake a video\b|\bwhen(?:'s| is) the next",
    "timestamp": r"\b\d{1,2}:\d{2}(?::\d{2})?\b",
    "aha": r"\bfinally (?:understand|get|got|understood)|\bnever (?:understood|got|really understood)|\bnow i (?:get|understand|see)\b|\bthat clicked|\bit clicked|\bbest explanation|\bmade (?:it|this) (?:so )?(?:clear|click)|\bexplained (?:it )?better than",
}
RX = {k: re.compile(v, re.I) for k, v in KINDS.items()}


def kinds_of(text):
    ks = [k for k, rx in RX.items() if rx.search(text)]
    if "?" in text:
        ks.append("question")
    return ks


def clip(t, n=220):
    t = re.sub(r"\s+", " ", t).strip()
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0] + "..."


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("dir")
    ap.add_argument("--top", type=int, default=15, help="per kind and video")
    ap.add_argument("--min-likes", type=int, default=2)
    ap.add_argument("--kind", default=",".join(list(KINDS) + ["question"]))
    ap.add_argument("--replies", action="store_true", help="include fetched replies as well as top-level comments")
    ap.add_argument("--json")
    a = ap.parse_args()
    want = a.kind.split(",")
    d = os.path.abspath(a.dir)
    if not os.path.isdir(d):
        sys.exit(f"no such folder: {d} (run fetch.py first)")
    vdirs = [d] if os.path.exists(os.path.join(d, "comments.json")) else sorted(
        os.path.join(d, x) for x in os.listdir(d) if os.path.exists(os.path.join(d, x, "comments.json")))
    result, out = {}, []
    for v in vdirs:
        cm, meta = C.load(os.path.join(v, "comments.json")), C.load(os.path.join(v, "meta.json"), {})
        pool = []
        for c in cm["comments"]:
            pool.append(c)
            if a.replies:
                pool += [dict(r, reply=True) for r in c.get("replies", [])]
        by = {k: [] for k in want}
        for c in pool:
            if c["likes"] < a.min_likes:
                continue
            for k in kinds_of(c["text"]):
                if k in by:
                    by[k].append({"likes": c["likes"], "reply": bool(c.get("reply")), "text": c["text"]})
        for k in by:
            by[k].sort(key=lambda x: -x["likes"])
            by[k] = by[k][:a.top]
        result[os.path.basename(v)] = by
        out.append(f'## {os.path.basename(v)}: {meta.get("title", "")[:70]} ({len(cm["comments"])} top comments read, of {cm.get("total_on_video")})')
        for k in want:
            if by[k]:
                out.append(f"### {k}")
                out += [f'- {c["likes"]} likes{" (reply)" if c["reply"] else ""}: {clip(c["text"])}' for c in by[k]]
        out.append("")
    print("\n".join(out) if out else "no comments.json found")
    if a.json:
        C.save(a.json, result)


if __name__ == "__main__":
    main()
