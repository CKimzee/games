# Draws Creative Kitchen's 16x16 pixel icons from simple shapes, outlines them, and writes icons.js.
# Batches are added as functions below. Run: python3 creative-kitchen/tools/icon-art.py  (also makes /tmp/ck-icons.png)
import re, math, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PAL = {"k":"#3b2418","w":"#ffffff","h":"#d6d6de","e":"#c8c8d2","c":"#f3e3c3","b":"#7a482a","d":"#3e2416","l":"#c9955f","f":"#f6ead8","g":"#c8e6f5","i":"#e8f6fc",
 "p":"#f29bb5","P":"#d6688e","r":"#d8453c","R":"#a02828","y":"#f5d14a","o":"#d6a82e","t":"#6ebeaa","T":"#469687","m":"#deba8c","s":"#ffffff","n":"#e2a050","N":"#b26830",
 "u":"#f6e2ba","x":"#6e96e6","X":"#4669be","v":"#783ca0","V":"#be8cdc","G":"#78b45a",
 # new for the kitchen
 "q":"#4e8a3a","B":"#3f4c9e","j":"#e89a20","J":"#b86e10","z":"#9a9aa6","Z":"#5a5a66","a":"#8a5a32","Y":"#fff3a0","C":"#f8d98a","O":"#f08a3a","D":"#5c3a22","E":"#e05a5a"}
# reuse the bakery's ingredients so the two games match
bak = open(os.path.join(ROOT, "..", "merge-bakery", "icons.js")).read()
def bakery(key):
    m = re.search(r"\n    " + key + r": \[(.*?)\]", bak); return re.findall(r'"(.*?)"', m.group(1))

class G:
    def __init__(s): s.g = [["."] * 16 for _ in range(16)]
    def px(s, x, y, c):
        if 0 <= x < 16 and 0 <= y < 16: s.g[y][x] = c
    def rect(s, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.px(x, y, c)
    def ell(s, cx, cy, rx, ry, c):
        for y in range(16):
            for x in range(16):
                if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1: s.px(x, y, c)
    def poly(s, pts, c):
        for y in range(16):
            for x in range(16):
                X, Y = x + .5, y + .5; inside = False
                for i in range(len(pts)):
                    (x1, y1), (x2, y2) = pts[i], pts[i - 1]
                    if (y1 > Y) != (y2 > Y) and X < (x2 - x1) * (Y - y1) / (y2 - y1) + x1: inside = not inside
                if inside: s.px(x, y, c)
    def shade(s, c, to, side="right", n=1):
        # darken the right/bottom edge pixels of color c
        src = [r[:] for r in s.g]
        for y in range(16):
            for x in range(16):
                if src[y][x] != c: continue
                for k in range(1, n + 1):
                    nx, ny = (x + k, y) if side == "right" else (x, y + k)
                    if not (0 <= nx < 16 and 0 <= ny < 16) or src[ny][nx] not in (c,): s.g[y][x] = to; break
    def outline(s):
        src = [r[:] for r in s.g]
        for y in range(16):
            for x in range(16):
                if src[y][x] != ".": continue
                if any(0 <= x + dx < 16 and 0 <= y + dy < 16 and src[y + dy][x + dx] not in ".k" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): s.g[y][x] = "k"
        return s
    def rows(s): return ["".join(r) for r in s.g]

ART = {}
def icon(name):
    def deco(fn): ART[name] = fn(); return fn
    return deco

# ---------------- batch 1: ingredients ----------------
for k in ["flour", "sugar", "egg", "milk", "butter"]: ART[k] = bakery(k)

@icon("strawberry")
def _():
    g = G(); g.poly([(3, 6.5), (5, 5), (11, 5), (13, 6.5), (13.4, 8.5), (11.5, 12), (8, 15.2), (4.5, 12), (2.6, 8.5)], "r")
    g.shade("r", "R"); g.rect(5, 3, 10, 4, "G"); g.px(7, 1, "q"); g.px(7, 2, "q"); g.rect(4, 5, 5, 5, "G"); g.rect(10, 5, 11, 5, "G"); g.rect(7, 5, 8, 5, "G")
    for x, y in [(5, 7), (9, 7), (7, 9), (11, 8), (6, 11), (9, 11), (8, 13)]: g.px(x, y, "y")
    g.px(4, 6, "w"); g.px(4, 7, "w"); return g.outline().rows()

@icon("banana")
def _():
    g = G()
    for t in range(0, 60):
        a = math.radians(200 + t * 2.3); cx, cy = 13 + 10 * math.cos(a), 1 + 10 * math.sin(-a) * -1
    g.poly([(1, 9), (4, 13), (9, 13), (13, 10), (15, 4), (13, 2), (11, 6), (8, 9), (4, 9)], "y")
    g.shade("y", "o", "bottom"); g.rect(12, 1, 13, 2, "b"); g.px(1, 10, "D"); g.px(2, 10, "y"); g.px(6, 10, "Y"); g.px(9, 8, "Y")
    return g.outline().rows()

@icon("chocolate")
def _():
    g = G(); g.rect(3, 2, 12, 9, "b")
    for x in (6, 9): g.rect(x, 2, x, 9, "d")
    g.rect(3, 5, 12, 5, "d")
    for x in (3, 7, 10):
        g.px(x, 2, "N"); g.px(x, 6, "N")
    g.rect(3, 10, 12, 13, "r"); g.rect(3, 13, 12, 13, "R"); g.rect(4, 11, 5, 11, "w"); g.rect(3, 10, 12, 10, "E")
    return g.outline().rows()

@icon("ice")
def _():
    g = G(); g.poly([(8, 2), (14, 5), (8, 8), (2, 5)], "w"); g.poly([(2, 5), (8, 8), (8, 14), (2, 11)], "g"); g.poly([(8, 8), (14, 5), (14, 11), (8, 14)], "x")
    g.rect(8, 8, 8, 13, "i"); g.px(4, 7, "w"); g.px(4, 8, "w"); g.px(5, 4, "i"); g.px(10, 9, "g"); return g.outline().rows()

@icon("bread")
def _():
    g = G(); g.ell(5, 6, 3.6, 3.6, "n"); g.ell(11, 6, 3.6, 3.6, "n"); g.rect(2, 6, 13, 14, "n")
    g.ell(5, 6.5, 2.4, 2.4, "u"); g.ell(11, 6.5, 2.4, 2.4, "u"); g.rect(3, 7, 12, 13, "u")
    g.rect(3, 13, 12, 13, "c"); g.px(5, 8, "C"); g.px(9, 10, "C"); g.px(11, 7, "C"); g.px(4, 4, "C")
    return g.outline().rows()

@icon("oats")
def _():
    g = G(); g.rect(3, 5, 12, 14, "x"); g.rect(3, 5, 12, 6, "X"); g.rect(4, 8, 11, 12, "w"); g.ell(8, 10, 2.5, 1.8, "u"); g.px(8, 10, "n")
    g.ell(8, 4.2, 4.8, 1.6, "u")
    for x, y in [(5, 3), (8, 2), (10, 3), (7, 4), (11, 4)]: g.px(x, y, "n")
    g.rect(12, 7, 12, 14, "X"); return g.outline().rows()

@icon("peanutButter")
def _():
    g = G(); g.rect(4, 2, 11, 4, "r"); g.rect(4, 4, 11, 4, "R"); g.rect(3, 5, 12, 14, "N"); g.rect(4, 8, 11, 12, "u"); g.ell(8, 10, 2, 1.6, "n"); g.px(8, 10, "b")
    g.rect(12, 5, 12, 14, "a"); g.px(4, 6, "C"); g.px(4, 7, "C"); g.px(5, 2, "E"); return g.outline().rows()

@icon("apple")
def _():
    g = G(); g.ell(6, 9, 4.3, 5, "r"); g.ell(10, 9, 4.3, 5, "r"); g.rect(7, 12, 9, 14, "r"); g.shade("r", "R")
    g.px(8, 4, "d"); g.px(8, 3, "d"); g.px(9, 2, "d"); g.rect(10, 2, 12, 3, "G"); g.px(11, 4, "q")
    g.px(4, 7, "w"); g.px(4, 8, "w"); g.px(5, 6, "w"); g.px(8, 5, "R"); return g.outline().rows()

@icon("lemon")
def _():
    g = G(); g.ell(8, 8.5, 5.6, 4.3, "y"); g.px(2, 8, "y"); g.px(13, 8, "y")
    g.shade("y", "o", "bottom"); g.px(4, 6, "w"); g.px(5, 5, "w"); g.px(6, 5, "Y"); g.px(10, 4, "q"); g.px(11, 4, "G"); return g.outline().rows()

@icon("blueberry")
def _():
    g = G()
    for cx, cy in [(5, 5.5), (11, 5.5), (8, 11)]:       # each berry gets its own dark rim so they read as three
        g.ell(cx, cy, 4.2, 4.2, "k"); g.ell(cx, cy, 3.3, 3.3, "x")
        g.ell(cx + .8, cy + .8, 2.6, 2.6, "X"); g.ell(cx - .3, cy - .3, 2.4, 2.4, "x")
        g.px(int(cx) - 2, int(cy) - 1, "V"); g.px(int(cx), int(cy) - 2, "B"); g.px(int(cx) - 1, int(cy) - 3, "B"); g.px(int(cx) + 1, int(cy) - 3, "B")
    return g.outline().rows()

@icon("yogurt")
def _():
    g = G(); g.poly([(2, 4), (14, 4), (12, 15), (4, 15)], "w"); g.rect(1, 3, 14, 4, "h"); g.rect(2, 2, 13, 2, "e")
    g.rect(3, 8, 12, 11, "p"); g.rect(3, 11, 12, 11, "P"); g.ell(8, 9.5, 1.6, 1.3, "r"); g.px(8, 8, "G")
    g.shade("w", "h"); return g.outline().rows()

@icon("cheese")
def _():
    # seen from the front: a block of cheese with its sloped top running up to the back
    g = G(); g.poly([(1, 9), (14, 9), (14, 3)], "Y"); g.rect(1, 9, 14, 13, "y"); g.rect(1, 9, 14, 9, "C")
    g.rect(1, 13, 14, 13, "o"); g.rect(14, 4, 14, 13, "o")
    for x, y in [(3, 11), (8, 12), (11, 10), (6, 10)]: g.px(x, y, "o")
    g.rect(9, 10, 10, 11, "o"); g.px(11, 6, "C"); g.px(9, 7, "C"); return g.outline().rows()

@icon("cinnamon")
def _():
    g = G()
    for off in (0, 4):
        g.poly([(2 + off, 12 + 0), (10 + off, 2), (12 + off, 3), (4 + off, 13)], "N")
    g.shade("N", "b"); g.px(11, 2, "a"); g.px(3, 12, "a"); g.px(7, 12, "a"); g.px(15, 3, "a")
    for x, y in [(5, 9), (9, 9), (8, 5), (12, 5)]: g.px(x, y, "n")
    return g.outline().rows()

@icon("vanilla")
def _():
    g = G(); g.rect(6, 1, 9, 3, "d"); g.rect(7, 4, 8, 5, "c"); g.ell(8, 10.5, 4.6, 4.5, "J"); g.rect(5, 6, 10, 8, "J")
    g.rect(4, 9, 11, 12, "f"); g.ell(8, 10.5, 1.7, 1.4, "y"); g.px(8, 10, "o")
    g.px(5, 7, "j"); g.px(4, 13, "j"); return g.outline().rows()

@icon("sprinkles")
def _():
    g = G(); g.rect(5, 2, 11, 3, "h"); g.rect(6, 1, 10, 1, "h"); g.px(6, 2, "Z"); g.px(8, 2, "Z"); g.px(10, 2, "Z"); g.rect(5, 3, 11, 3, "e"); g.rect(4, 4, 12, 14, "i"); g.rect(4, 4, 12, 4, "e")
    cols = "rpyxGOVr"; pts = [(5, 6), (8, 6), (10, 7), (6, 8), (9, 9), (5, 11), (7, 12), (10, 12), (6, 10), (8, 13)]
    for i, (x, y) in enumerate(pts): g.px(x, y, cols[i % len(cols)])
    g.rect(12, 5, 12, 14, "g"); return g.outline().rows()

@icon("honey")
def _():
    g = G(); g.ell(8, 10, 6, 5, "j"); g.rect(4, 3, 11, 5, "j"); g.rect(3, 4, 12, 4, "J"); g.shade("j", "J")
    g.rect(3, 8, 12, 8, "J"); g.rect(4, 3, 11, 3, "o"); g.px(5, 6, "Y"); g.px(4, 9, "Y"); g.px(4, 10, "Y")
    g.px(10, 6, "j"); g.px(10, 7, "j"); g.px(13, 1, "y"); g.px(12, 2, "o"); g.rect(3, 13, 12, 14, "J")
    return g.outline().rows()

# ---------------- batch 1: tools ----------------
@icon("tool_bowl")
def _():
    g = G(); g.rect(11, 1, 12, 6, "n"); g.rect(10, 0, 13, 1, "C")
    g.ell(8, 8, 7, 6, "w"); g.rect(0, 2, 15, 7, "."); g.rect(1, 7, 14, 8, "w"); g.rect(1, 6, 14, 6, "h"); g.rect(2, 9, 13, 10, "x"); g.shade("w", "h")
    g.rect(5, 13, 10, 14, "h"); g.rect(11, 1, 12, 7, "n"); return g.outline().rows()
@icon("tool_pan")
def _():
    g = G(); g.ell(6.5, 9, 6, 4, "Z"); g.ell(6.5, 8.5, 4.6, 2.8, "z"); g.rect(12, 8, 15, 9, "a"); g.ell(6, 8.5, 2.2, 1.6, "w"); g.ell(6, 8.5, 1, 0.8, "y")
    return g.outline().rows()
@icon("tool_oven")
def _():
    g = G(); g.rect(1, 1, 14, 14, "h"); g.rect(1, 1, 14, 3, "w")
    for x in (3, 6, 9, 12): g.px(x, 2, "Z")
    g.rect(3, 5, 12, 12, "Z"); g.rect(4, 6, 11, 11, "O"); g.rect(4, 6, 7, 6, "y"); g.rect(3, 4, 12, 4, "z"); g.rect(14, 1, 14, 14, "z"); return g.outline().rows()
@icon("tool_blender")
def _():
    g = G(); g.rect(5, 0, 10, 1, "Z"); g.rect(4, 2, 11, 9, "g"); g.rect(4, 2, 5, 9, "w"); g.rect(10, 2, 11, 9, "x")
    g.rect(6, 5, 7, 5, "p"); g.rect(8, 7, 9, 7, "p"); g.rect(3, 10, 12, 14, "E"); g.rect(3, 10, 12, 10, "p"); g.ell(8, 12.5, 1.5, 1.5, "w"); return g.outline().rows()
@icon("tool_freezer")
def _():
    g = G(); g.rect(2, 1, 13, 14, "t"); g.rect(2, 1, 13, 1, "w"); g.rect(13, 1, 13, 14, "T")
    c = "w"; g.rect(4, 9, 10, 9, c); g.rect(7, 6, 7, 12, c)
    for i in (1, 2): g.px(7 - i, 9 - i, c); g.px(7 + i, 9 - i, c); g.px(7 - i, 9 + i, c); g.px(7 + i, 9 + i, c)
    return g.outline().rows()
@icon("tool_toaster")
def _():
    g = G(); g.ell(8, 10, 7, 5, "h"); g.rect(1, 7, 14, 14, "h"); g.rect(1, 6, 14, 7, "w"); g.rect(4, 5, 6, 6, "Z"); g.rect(9, 5, 11, 6, "Z")
    g.rect(4, 2, 6, 4, "n"); g.rect(9, 1, 11, 4, "n"); g.rect(2, 10, 13, 10, "E"); g.rect(14, 8, 15, 9, "E"); g.rect(1, 14, 14, 14, "z")
    return g.outline().rows()
@icon("tool_hand")
def _():
    g = G()
    for x, top in [(5, 3), (8, 1), (11, 2), (14, 5)]: g.rect(x, top, x + 1 if x < 14 else x, 8, "u")   # fingers with gaps, so each one gets its own outline
    g.rect(5, 8, 14, 14, "u"); g.poly([(1.6, 8), (3.4, 7.2), (5.5, 9.5), (5.5, 12.5), (4, 12)], "u")
    for x, y in [(14, 12), (14, 13), (14, 14), (13, 14)]: g.px(x, y, ".")     # the heel of the hand curves in toward the wrist
    g.shade("u", "m")
    return g.outline().rows()

# ---------------- write icons.js and a contact sheet ----------------
used = sorted(set("".join("".join(r) for r in ART.values())) - {"."})
pal = {k: PAL[k] for k in used}
for k, rows in ART.items():
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), k
out = ["// Creative Kitchen pixel icons: 16x16, drawn on the device (no files, nothing downloaded). Made by tools/icon-art.py.",
       "const ICONS = (() => {", "  const PAL = " + json.dumps(pal) + ";", "  const ART = {"]
out += [f"    {k}: {json.dumps(v)}," for k, v in ART.items()]
out += ["  };", "  const cache = {};",
"  function url(key) {",
"    if (cache[key]) return cache[key];",
"    const rows = ART[key], c = document.createElement(\"canvas\"); c.width = c.height = 16; const x = c.getContext(\"2d\");",
"    rows.forEach((r, y) => [...r].forEach((ch, i) => { if (ch !== \".\") { x.fillStyle = PAL[ch]; x.fillRect(i, y, 1, 1); } }));",
"    return (cache[key] = c.toDataURL());",
"  }",
"  const has = key => !!ART[key];",
"  return { url, has, ART, PAL };",
"})();", "if (typeof module !== \"undefined\") module.exports = ICONS;"]
open(os.path.join(ROOT, "icons.js"), "w").write("\n".join(out) + "\n")
# contact sheet with names
from PIL import Image, ImageDraw
names = {}
try:
    src = open(os.path.join(ROOT, "recipes.js")).read()
    for m in re.finditer(r'(\w+): \["[^"]*", "([^"]+)"', src): names[m.group(1)] = m.group(2)
except Exception: pass
keys = list(ART); S = 6; cols = 8; cw, ch = 16 * S + 24, 16 * S + 26
img = Image.new("RGB", (cols * cw, ((len(keys) + cols - 1) // cols) * ch), "#f6e3c4"); d = ImageDraw.Draw(img)
for i, k in enumerate(keys):
    ox, oy = (i % cols) * cw + 12, (i // cols) * ch + 6
    d.rectangle([ox - 4, oy - 4, ox + 16 * S + 3, oy + 16 * S + 3], fill="#fff7ea")
    for y, r in enumerate(ART[k]):
        for x, c in enumerate(r):
            if c != ".": d.rectangle([ox + x * S, oy + y * S, ox + x * S + S - 1, oy + y * S + S - 1], fill=PAL[c])
    d.text((ox - 4, oy + 16 * S + 6), names.get(k, k)[:18], fill="#4a2f1f")
img.save("/tmp/ck-icons.png"); print(len(ART), "icons")
