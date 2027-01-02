# Draws Creative Kitchen's 16x16 pixel icons from simple shapes, outlines them, and writes icons.js.
# Batches are added as functions below. Run: python3 creative-kitchen/tools/icon-art.py  (also makes /tmp/ck-icons.png)
import re, math, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PAL = {"k":"#3b2418","w":"#ffffff","h":"#d6d6de","e":"#c8c8d2","c":"#f3e3c3","b":"#7a482a","d":"#3e2416","l":"#c9955f","f":"#f6ead8","g":"#c8e6f5","i":"#e8f6fc",
 "p":"#f29bb5","P":"#d6688e","r":"#d8453c","R":"#a02828","y":"#f5d14a","o":"#d6a82e","t":"#6ebeaa","T":"#469687","m":"#deba8c","s":"#ffffff","n":"#e2a050","N":"#b26830",
 "u":"#f6e2ba","x":"#6e96e6","X":"#4669be","v":"#783ca0","V":"#be8cdc","G":"#78b45a",
 # new for the kitchen
 "q":"#4e8a3a","B":"#3f4c9e","j":"#e89a20","J":"#b86e10","z":"#9a9aa6","Z":"#5a5a66","a":"#8a5a32","Y":"#fff3a0","C":"#f8d98a","O":"#f08a3a","D":"#5c3a22","E":"#e05a5a",
 # frozen fruit: the usual colors with a slight icy-blue tint
 "A":"#e5d886","F":"#c4c08a","H":"#eef4d6","I":"#c95668","K":"#9f5267"}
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
    g.rect(3, 8, 12, 11, "x"); g.rect(3, 11, 12, 11, "X"); g.rect(5, 9, 10, 9, "w"); g.rect(6, 10, 9, 10, "g")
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

# ---------------- batch 2: mixes, batters and doughs ----------------
# shared looks, so families of things read alike: bowls of mix, dough balls, syrup bottles, puree jars, piles on a plate
def bowl(fill, dark, top="dome", bits=(), spoon=False):
    # a small, quiet bowl at the bottom; the food heaped up big on top is the star
    g = G()
    if top == "dome": g.ell(8, 8.5, 6.6, 5.2, fill)
    elif top == "peak": g.ell(8, 9.5, 6.4, 3.6, fill); g.poly([(3.5, 9), (8, 1.5), (12.5, 9)], fill)
    elif top == "fluffy":
        # a swirl in tiers, like whipped cream from a can
        g.poly([(7, 3), (9.5, 0.5), (10, 3)], fill)
        for cy, rx in [(3.6, 3.2), (6, 4.8), (8.6, 6.4)]: g.ell(8, cy + .5, rx, 1.7, dark); g.ell(8, cy, rx - .2, 1.5, fill)
    elif top == "peaks":
        # stiff little peaks, like beaten egg whites
        for x0, h in [(2, 5), (6, 2), (10, 4)]: g.poly([(x0, 9.5), (x0 + 2, h), (x0 + 3, h + .5), (x0 + 4.5, 9.5)], fill)
        g.ell(8, 9.2, 6.4, 1.8, fill)
        for x0, h in [(2, 5), (6, 2), (10, 4)]: g.px(x0 + 3, int(h) + 2, dark); g.px(x0 + 3, int(h) + 3, dark)
    elif top == "chunky":
        g.ell(8, 8.6, 6.6, 2.6, fill); g.ell(8, 6, 4.5, 3, fill)    # fill in behind the lumps so no gaps show through
        for cx, cy in [(4, 8.5), (7.5, 7.5), (11.5, 8.5), (5.5, 5), (9.5, 4.8), (7.5, 2.8), (12.5, 6), (3, 6)]: g.ell(cx, cy, 2.3, 2.1, fill)
    if top not in ("fluffy", "peaks"): g.shade(fill, dark, "right")
    for x, y, c in bits: g.px(x, y, c)
    if spoon:   # a wooden spoon leaning in at an angle, its handle poking out of the mix
        for k in range(5): g.px(15 - k, 2 + k, "n"); g.px(14 - k, 2 + k, "N" if k else "n")
        g.px(15, 2, "C")
    g.rect(1, 10, 14, 10, "e"); g.rect(2, 11, 13, 11, "w"); g.rect(3, 12, 12, 12, "g"); g.rect(4, 13, 11, 13, "w"); g.rect(5, 14, 10, 14, "h")
    g.px(13, 11, "h"); g.px(12, 12, "x"); g.px(11, 13, "h")
    return g.outline().rows()
def mixbowl(fill, dark, top="dome", bits=(), spoon=False):
    # a big mixing bowl for things still being made: the mix sits inside it, a wooden spoon leaning in
    g = G()
    if spoon:
        for k in range(7): g.px(15 - k // 1 if k < 1 else 15 - k, k, "n"); g.px(14 - k, k, "N" if k else "n")
        g.rect(14, 0, 15, 0, "C")
    if top == "dome": g.ell(8, 7.4, 6.2, 2.8, fill)
    elif top == "peak": g.ell(8, 7.6, 6, 2.2, fill); g.poly([(4, 8), (8, 1.5), (12, 8)], fill)
    elif top == "fluffy":
        g.poly([(7.4, 2.4), (9.4, 0.3), (9.8, 2.4)], fill)
        for cy, rx in [(3.2, 2.8), (5.4, 4.2), (7.4, 5.8)]: g.ell(8, cy + .5, rx, 1.5, dark); g.ell(8, cy, rx - .2, 1.3, fill)
    elif top == "peaks":
        for x0, h in [(3, 4.5), (6.5, 2), (10, 3.8)]: g.poly([(x0, 8.5), (x0 + 1.6, h), (x0 + 2.6, h + .5), (x0 + 3.8, 8.5)], fill)
        g.ell(8, 7.8, 6, 1.6, fill)
        for x0, h in [(3, 4.5), (6.5, 2), (10, 3.8)]: g.px(int(x0 + 2.4), int(h) + 2, dark)
    elif top == "chunky":
        g.ell(8, 7.6, 6.2, 2, fill); g.ell(8, 6, 4, 2.4, fill)
        for cx, cy in [(4.2, 7), (7.5, 6.6), (11.5, 7), (5.8, 4.6), (9.6, 4.4), (7.6, 3), (3.2, 5.8), (12.6, 5.8)]: g.ell(cx, cy, 2, 1.8, fill)
    if top not in ("fluffy", "peaks"): g.shade(fill, dark, "right")
    for x, y, c in bits: g.px(x, y, c)
    if spoon:
        for k in range(5): g.px(15 - k, k, "n"); g.px(14 - k, k, "N" if k else "n")
        g.rect(14, 0, 15, 0, "C")
    # the bowl: a wide rim, deep sides with the kitchen bowl's blue stripe, a little foot
    g.rect(0, 8, 15, 8, "e"); g.rect(0, 9, 15, 9, "w"); g.rect(1, 10, 14, 10, "w"); g.rect(1, 11, 14, 11, "x"); g.rect(2, 12, 13, 12, "w"); g.rect(3, 13, 12, 13, "w"); g.rect(5, 14, 10, 14, "h")
    g.px(15, 9, "h"); g.px(14, 10, "h"); g.px(14, 11, "X"); g.px(13, 12, "h"); g.px(12, 13, "h"); g.px(1, 9, "i"); g.px(2, 10, "i")
    return g.outline().rows()
def dough(fill, dark, bits=()):
    g = G(); g.ell(8, 8, 5.6, 4.6, fill); g.ell(5, 6.5, 2.5, 2.2, fill); g.shade(fill, dark, "right"); g.shade(fill, dark, "bottom")
    g.px(5, 5, "w"); g.px(6, 5, "w")
    for x, y, c in bits: g.px(x, y, c)
    g.rect(1, 12, 14, 14, "n"); g.rect(1, 14, 14, 14, "N"); g.rect(2, 12, 13, 12, "C")
    return g.outline().rows()
def bottle(fill, dark, cap="w"):
    g = G(); g.rect(6, 1, 9, 2, cap); g.rect(7, 3, 8, 4, "i"); g.poly([(4, 7), (6, 4.5), (10, 4.5), (12, 7), (12, 15), (4, 15)], "i")
    g.rect(5, 7, 11, 14, fill); g.rect(5, 9, 11, 12, "w"); g.rect(7, 10, 8, 11, fill); g.px(8, 9, "G"); g.rect(11, 7, 11, 14, dark); g.px(5, 8, "i")
    return g.outline().rows()
def jar(fill, dark, bit=None):
    g = G(); g.rect(4, 2, 11, 3, "e"); g.rect(4, 3, 11, 3, "z"); g.rect(3, 4, 12, 14, "i"); g.rect(4, 6, 11, 14, fill); g.rect(11, 6, 11, 14, dark)
    g.rect(4, 6, 11, 6, dark if fill != "C" else "o"); g.px(4, 8, "w"); g.px(4, 9, "w")
    if bit: g.rect(6, 9, 9, 12, "w"); g.rect(7, 10, 8, 11, bit)
    return g.outline().rows()
def pitcher(fill, dark):
    g = G(); g.poly([(3, 3), (12, 3), (12, 14), (3, 14)], "i"); g.poly([(1, 3), (4, 3), (4, 6)], "i"); g.rect(13, 5, 14, 11, "i"); g.rect(13, 7, 13, 9, ".")
    g.rect(4, 6, 11, 13, fill); g.rect(11, 6, 11, 13, dark); g.rect(4, 6, 11, 6, dark); g.px(4, 8, "w"); g.px(4, 9, "w")
    return g.outline().rows()
def glass(fill, dark, bits=()):
    g = G(); g.rect(3, 2, 12, 14, "i"); g.rect(4, 6, 11, 13, fill); g.rect(11, 6, 11, 13, dark); g.rect(4, 14, 11, 14, "h")
    g.px(5, 4, "w"); g.px(5, 5, "w")
    for x, y, c in bits: g.px(x, y, c)
    return g.outline().rows()
def plate(fill, dark, style="pile"):
    g = G()
    if style == "pile": g.ell(8, 10, 5.5, 4, fill); g.rect(1, 10, 15, 15, "."); g.shade(fill, dark); g.px(6, 7, "w") if fill != "w" else g.px(10, 8, "h")
    elif style == "curls":
        for cx, cy in [(5, 8), (9, 7), (11, 9), (7, 9.5), (4, 10)]: g.ell(cx, cy, 1.8, 1.2, fill); g.px(int(cx), int(cy), dark)
    elif style == "crumbs":
        for x, y in [(4, 9), (6, 8), (8, 9), (10, 8), (11, 10), (5, 10), (7, 10), (9, 10), (12, 9), (7, 7), (9, 6)]: g.rect(x, y, x, y, fill)
        for x, y in [(6, 9), (9, 9), (10, 10)]: g.px(x, y, dark)
    g.rect(1, 11, 14, 11, "w"); g.rect(2, 12, 13, 12, "h"); g.rect(4, 13, 11, 13, "e")
    return g.outline().rows()

B2 = {
  "batter":        lambda: mixbowl("u", "m", spoon=True),
  "cakeBatter":    lambda: mixbowl("C", "o", spoon=True),
  "chocBatter":    lambda: mixbowl("b", "d", spoon=True),
  "lemonBatter":   lambda: mixbowl("Y", "y", spoon=True, bits=[(4, 7, "y"), (5, 7, "y"), (4, 8, "o"), (5, 6, "Y")]),
  "funfettiBatter":lambda: mixbowl("C", "o", spoon=True, bits=[(4, 7, "r"), (6, 5, "x"), (8, 7, "G"), (9, 4, "p"), (5, 9, "V"), (10, 8, "O"), (7, 3, "r"), (3, 9, "x")]),
  "custardMix":    lambda: bowl("y", "o"),
  "beatenEgg":     lambda: mixbowl("y", "o", bits=[(4, 6, "Y"), (5, 7, "Y"), (7, 5, "Y"), (8, 6, "Y"), (10, 7, "Y"), (6, 9, "Y"), (9, 9, "Y")], spoon=True),
  "oatMix":        lambda: bowl("f", "c", bits=[(4, 7, "n"), (6, 5, "n"), (8, 7, "n"), (10, 5, "n"), (11, 8, "n"), (7, 9, "n"), (8, 3, "n"), (4, 9, "n")]),
  "crumbleMix":    lambda: bowl("n", "N", top="chunky"),
  "fruitSalad":    lambda: bowl("G", "q", top="chunky", bits=[(4, 8, "r"), (7, 7, "y"), (11, 8, "r"), (5, 5, "y"), (12, 6, "x"), (9, 4, "x"), (7, 2, "r"), (3, 6, "y")]),
  "berryMix":      lambda: bowl("r", "R", top="chunky", bits=[(7, 7, "x"), (11, 8, "B"), (5, 5, "x"), (12, 6, "B"), (9, 4, "x"), (7, 2, "x"), (3, 8, "B")]),
  "sugaredBerries":lambda: bowl("r", "R", top="chunky", bits=[(4, 8, "w"), (7, 7, "w"), (11, 8, "w"), (9, 4, "w"), (12, 6, "w"), (5, 4, "G"), (7, 2, "w"), (3, 6, "w")]),
  "cinnamonApples":lambda: bowl("Y", "C", top="chunky", bits=[(4, 8, "N"), (7, 7, "N"), (11, 8, "N"), (12, 6, "r"), (5, 4, "r"), (9, 4, "N"), (7, 2, "N"), (3, 6, "r")]),
  "frosting":      lambda: bowl("w", "h", top="peak"),
  "pinkFrosting":  lambda: bowl("p", "P", top="peak"),
  "chocFrosting":  lambda: bowl("b", "d", top="peak"),
  "cream":         lambda: bowl("f", "c"),
  "whipped":       lambda: bowl("w", "h", top="fluffy"),
  "meringueMix":   lambda: bowl("w", "h", top="peaks"),
  "strawberryYogurt": lambda: bowl("p", "P", bits=[(7, 4, "r"), (8, 4, "r"), (7, 5, "r"), (8, 5, "R"), (8, 3, "G"), (7, 3, "G")]),
  "honeyYogurt":   lambda: bowl("w", "h", bits=[(4, 6, "j"), (5, 5, "j"), (6, 5, "j"), (7, 4, "j"), (8, 4, "j"), (9, 5, "j"), (10, 5, "j"), (11, 6, "j"), (7, 5, "J")]),
  "blueberryYogurt": lambda: bowl("V", "v", bits=[(7, 4, "x"), (8, 4, "x"), (8, 5, "B"), (7, 5, "x"), (4, 7, "x"), (10, 7, "x")]),
  "pastry":        lambda: dough("c", "u"),
  "cookieDough":   lambda: dough("C", "n", bits=[(6, 9, "w"), (9, 7, "w"), (10, 10, "w")]),
  "chipDough":     lambda: dough("C", "n", bits=[(6, 9, "d"), (9, 7, "d"), (10, 10, "d"), (4, 8, "d"), (8, 10, "d")]),
  "oatDough":      lambda: dough("C", "n", bits=[(6, 9, "N"), (9, 7, "N"), (10, 10, "N"), (4, 8, "u"), (8, 10, "u")]),
  "snickerDough":  lambda: dough("u", "C", bits=[(6, 9, "N"), (9, 7, "N"), (10, 10, "N"), (4, 8, "N"), (8, 10, "N"), (7, 7, "N")]),
  "pbDough":       lambda: dough("N", "a", bits=[(6, 9, "a"), (8, 9, "a"), (10, 9, "a"), (7, 8, "n")]),
  "crepeBatter":   lambda: pitcher("C", "o"),
  "strawberrySauce": lambda: bottle("r", "R"),
  "blueberrySyrup":  lambda: bottle("X", "B"),
  "sugarWater":    lambda: glass("g", "x", bits=[(6, 9, "w"), (9, 11, "w"), (7, 13, "w"), (10, 8, "w")]),
  "strawberryPuree": lambda: jar("r", "R", "p"),
  "blueberryPuree":  lambda: jar("x", "X", "V"),
  "applesauce":    lambda: jar("C", "o", "r"),
  "powderedSugar": lambda: plate("w", "h"),
  "cinnamonSugar": lambda: plate("n", "N"),
  "chocShavings":  lambda: plate("b", "d", "curls"),
  "cookieCrumbs":  lambda: plate("n", "N", "crumbs"),
}
for k, f in B2.items(): ART[k] = f()

# ---------------- batch 3: baked things ----------------
def recolor(rows, m): return ["".join(m.get(c, c) for c in r) for r in rows]
def from_rows(rows):
    g = G(); g.g = [list(r) for r in rows]; return g
PIE, COOKIE, CROISSANT, LOAF, CUSTARD = bakery("sweets5"), bakery("sweets1"), bakery("bread4"), bakery("bread6"), bakery("breakfast4")
def pie(fill, dark, alt=None):
    rows = recolor(PIE, {"r": fill})
    if alt:   # two fillings take turns between the lattice strips
        rows = [r[:8] + r[8:].replace(fill, alt) for r in rows]
    return rows
def shell(top, dark, bits=(), dollops=False):
    # the bakery pie's shape (curved tin bottom), with a brown pastry base and a smooth filling instead of a lattice
    g = from_rows(recolor(PIE, {"h": "n", "e": "N", "r": top}))
    g.ell(8, 5.7, 5.6, 2.3, top); g.rect(4, 7, 11, 7, top); g.rect(5, 8, 10, 8, dark if top != "u" else "C")
    for x, y, c in bits: g.px(x, y, c)
    if dollops:
        g.ell(8, 5.4, 3.6, 1.8, "w"); g.rect(6, 4, 9, 4, "w"); g.px(8, 3, "w"); g.rect(5, 6, 10, 6, "h"); g.px(7, 4, "h")   # a swirl of whipped cream in the middle
    return g.rows()
def crumble(fruit, dark):
    # a baking dish heaped with crumbly topping, the fruit bubbling up through the gaps; lumps mirror left and right
    dish, rim = ("x", "g") if fruit == "r" else ("r", "E")
    g = G(); g.rect(1, 9, 14, 12, dish); g.ell(8, 12, 7, 2, dish); g.rect(1, 9, 14, 9, rim)
    g.ell(8, 8, 6.6, 2.2, "n"); g.ell(8, 6.5, 5, 2.6, "n")
    for cx, cy in [(3, 7.6), (13, 7.6), (5.5, 6), (10.5, 6), (8, 4.6), (8, 7.4), (3.8, 5.6), (12.2, 5.6)]: g.ell(cx, cy, 2.1, 1.8, "n")
    for x, y in [(4, 7), (11, 7), (7, 6), (8, 6)]: g.px(x, y, fruit); g.px(x, y + 1, dark)
    for x, y in [(3, 6), (12, 6), (6, 4), (9, 4), (5, 8), (10, 8)]: g.px(x, y, "u")
    for x, y in [(2, 8), (13, 8), (6, 6), (9, 6), (8, 3)]: g.px(x, y, "N")
    return g.outline().rows()
def cake(top, body, bits=(), line="w"):
    g = G(); g.rect(1, 6, 14, 12, body); g.ell(8, 12, 7, 2, body); g.ell(8, 5.5, 7, 2.6, top)
    g.rect(1, 9, 14, 9, line); g.ell(8, 12.4, 7, 1.6, body); g.shade(body, {"C": "o", "n": "N", "u": "C", "Y": "y"}.get(body, "N"))
    for x, y, c in bits: g.px(x, y, c)
    g.rect(0, 14, 15, 14, "h"); g.rect(1, 15, 14, 15, ".")
    return g.outline().rows()
def muffin(top, dark, bits=()):
    g = G(); g.ell(8, 6, 6.6, 4.6, top); g.shade(top, dark); g.px(5, 3, "w") if top != "b" else g.px(5, 3, "N")
    for x, y, c in bits: g.px(x, y, c)
    g.poly([(2.5, 8.5), (13.5, 8.5), (12, 15), (4, 15)], "u")
    for x in (5, 7, 8, 10): g.rect(x, 9, x, 14, "m")      # pleats placed evenly on both sides of the middle
    g.rect(3, 8, 12, 8, "m")
    return g.outline().rows()
def slab(top, side, crack):
    g = G(); g.poly([(1, 6), (9, 3), (15, 6), (7, 9)], top); g.poly([(1, 6), (7, 9), (7, 13), (1, 10)], side); g.poly([(7, 9), (15, 6), (15, 10), (7, 13)], crack[0])
    for x, y in [(5, 6), (6, 6), (9, 5), (10, 6), (8, 7), (11, 5)]: g.px(x, y, crack[1])
    return g.outline().rows()

B3 = {
  "crust":          lambda: shell("u", "C"),
  "strawberryPie":  lambda: pie("r", "R"),
  "applePie":       lambda: (lambda r: [("".join("G" if c == "C" and (x * 5 + y * 3) % 7 == 0 else c for x, c in enumerate(row))) for y, row in enumerate(r)])(pie("C", "o")),
  "blueberryPie":   lambda: pie("x", "X"),
  "berryPie":       lambda: pie("r", "R", alt="x"),
  "chocPie":        lambda: shell("b", "d", dollops=True),
  "lemonTart":      lambda: shell("y", "o", bits=[(7, 6, "Y"), (8, 6, "Y"), (9, 7, "w"), (6, 7, "w")]),
  "crumble":        lambda: crumble("r", "R"),
  "appleCrumble":   lambda: crumble("C", "o"),
  "pizza":          lambda: (lambda g: (g.ell(8, 8.2, 7.6, 5.2, "N"), g.ell(8, 7.4, 7.6, 5, "n"), g.ell(8, 7.2, 6.2, 3.8, "y"),
                       [g.rect(x, y, x + 1, y + 1, "r") or g.px(x, y, "E") for x, y in [(4, 6), (9, 5), (6, 8), (11, 7), (7, 4)]],
                       g.px(5, 5, "Y"), g.px(10, 8, "Y"), g.px(9, 9, "Y"), g.px(3, 8, "o"), g.px(12, 5, "o"), g.outline())[-1].rows())(G()),
  "sponge":         lambda: cake("C", "C", line="Y"),
  "lemonCake":      lambda: cake("Y", "C", bits=[(5, 5, "y"), (6, 5, "y"), (10, 4, "y"), (11, 5, "y"), (8, 6, "w")]),
  "appleCake":      lambda: cake("C", "n", bits=[(4, 5, "r"), (5, 5, "Y"), (8, 4, "r"), (9, 4, "Y"), (11, 6, "r"), (12, 6, "Y")], line="C"),
  "funfettiCake":   lambda: cake("w", "C", bits=[(4, 5, "r"), (7, 4, "x"), (10, 5, "G"), (12, 6, "p"), (6, 6, "y"), (3, 11, "x"), (6, 11, "r"), (9, 10, "G"), (12, 11, "p")], line="w"),
  "muffin":         lambda: muffin("n", "N"),
  "chocMuffin":     lambda: muffin("b", "d", bits=[(5, 4, "N"), (9, 5, "D"), (7, 3, "D")]),
  "blueberryMuffin":lambda: muffin("n", "N", bits=[(5, 5, "x"), (9, 3, "X"), (10, 6, "x"), (7, 7, "X"), (4, 7, "x")]),
  "cookie":         lambda: recolor(COOKIE, {"n": "C", "N": "n", "d": "w"}),
  "chipCookie":     lambda: COOKIE,
  "oatCookie":      lambda: recolor(COOKIE, {"n": "n", "N": "N", "d": "u"}),
  "snickerdoodle":  lambda: recolor(COOKIE, {"n": "u", "N": "C", "d": "N"}),
  "pbCookie":       lambda: recolor(COOKIE, {"n": "N", "N": "a", "d": "n"}),
  "croissant":      lambda: CROISSANT,
  "bananaBread":    lambda: (lambda g: ([g.px(x, y, "y") for x, y in [(4, 6), (8, 7), (11, 6), (6, 8), (10, 9), (13, 8), (3, 9)]], g)[-1].rows())(from_rows(recolor(LOAF, {"n": "N", "N": "a", "u": "n"}))),
  "custard":        lambda: CUSTARD,
  "chocCustard":    lambda: recolor(CUSTARD, {"y": "b", "o": "d", "b": "D"}),
  "brownie":        lambda: slab("b", "d", ("D", "N")),
  "meringue":       lambda: (lambda g: ([g.ell(8, 12.5 - k * 2.4, 7 - k * 1.6, 2, "w" if k % 2 == 0 else "f") for k in range(4)], g.poly([(6.5, 5), (9, 0.5), (10.5, 5)], "w"),
                       g.px(5, 11, "C"), g.px(11, 9, "C"), g.outline())[-1].rows())(G()),
  "cheesyBread":    lambda: (lambda g: (g.ell(5, 6, 3.6, 3.6, "n"), g.ell(11, 6, 3.6, 3.6, "n"), g.rect(2, 6, 13, 14, "n"), g.ell(8, 6.5, 5.8, 3, "y"), g.rect(3, 6, 12, 8, "y"),
                       [g.rect(x, 9, x, 9 + h, "y") for x, h in [(4, 2), (7, 3), (10, 1), (12, 2)]], g.px(5, 6, "Y"), g.px(9, 5, "Y"), g.outline())[-1].rows())(G()),
  "bakedApple":     lambda: (lambda g: (g.ell(6, 10, 4.3, 4.5, "r"), g.ell(10, 10, 4.3, 4.5, "r"), g.shade("r", "R"), g.ell(8, 7, 3.4, 1.6, "C"), g.px(7, 7, "N"), g.px(9, 7, "N"),
                       g.px(4, 9, "w"), g.outline(), g.px(8, 3, "h"), g.px(7, 2, "h"), g.px(8, 1, "h"), g.px(11, 3, "h"), g.px(10, 2, "h"), g.px(11, 1, "h"))[-7].rows())(G()),
  "granola":        lambda: bowl("n", "N", top="chunky", bits=[(4, 8, "u"), (7, 7, "N"), (11, 8, "u"), (5, 4, "u"), (9, 4, "N"), (12, 6, "u"), (7, 2, "u"), (3, 6, "N"), (8, 5, "u")]),
  "cinnamonRoll":   lambda: (lambda g: (g.ell(8, 8, 6.6, 6, "n"), g.shade("n", "N", "bottom"),
                       [g.px(int(8 + r * math.cos(a)), int(8 + r * 0.9 * math.sin(a)), "N") for a, r in [(t / 6, 0.4 + t / 14) for t in range(0, 70)]], g.px(5, 5, "u"), g.px(6, 4, "u"), g.outline())[-1].rows())(G()),
}
for k, f in B3.items(): ART[k] = f()

# ---------------- batch 4: from the pan and the toaster ----------------
PANCAKES, WAFFLE, BREAD = bakery("breakfast2"), bakery("breakfast3"), ART["bread"]
def inpan(fill, dark, bits=()):
    # a frying pan seen from above with something cooking in it
    g = G(); g.ell(6.5, 8.5, 6.2, 5.2, "Z"); g.ell(6.5, 8.2, 5, 4, fill); g.rect(12, 7, 15, 9, "a"); g.rect(12, 8, 15, 8, "N")
    g.shade(fill, dark)
    for x, y, c in bits: g.px(x, y, c)
    return g.outline().rows()
def mug(fill, dark, bits=(), steam=True):
    # a mug seen a little from above, so the drink inside shows
    g = G(); g.rect(2, 6, 11, 14, "w"); g.ell(6.5, 6, 4.9, 1.9, "h"); g.ell(6.5, 6, 3.9, 1.2, fill); g.rect(12, 8, 14, 12, "w"); g.rect(12, 9, 13, 11, ".")
    g.rect(11, 6, 11, 14, "h"); g.rect(2, 14, 11, 14, "h"); g.rect(4, 9, 9, 11, "x"); g.rect(5, 10, 8, 10, "g")
    for x, y, c in bits: g.px(x, y, c)
    g = g.outline()
    if steam: [g.px(x, y, "h") for x, y in [(5, 3), (6, 2), (5, 1), (8, 3), (9, 2), (8, 1)]]
    return g.rows()
def dessert(fill, dark, top=None, bits=()):
    # a glass cup of pudding, its smooth top showing
    g = G(); g.rect(3, 4, 12, 14, "i"); g.rect(4, 6, 11, 13, fill); g.rect(11, 6, 11, 13, dark); g.rect(3, 14, 12, 14, "g"); g.rect(4, 6, 10, 6, {"Y": "Y", "b": "N"}.get(fill, fill))
    g.px(4, 4, "w"); g.px(4, 5, "w")
    for x, y, c in bits: g.px(x, y, c)
    return g.outline().rows()
def jamjar(fill, dark, lid="r"):
    g = G(); g.rect(4, 2, 11, 4, lid); g.rect(3, 3, 12, 3, lid); g.px(5, 2, "w"); g.rect(3, 5, 12, 14, fill); g.rect(12, 5, 12, 14, dark)
    g.rect(4, 8, 11, 11, "f"); g.rect(6, 9, 9, 10, fill); g.px(9, 6, "w"); g.px(10, 6, "w")   # a glint up top, away from the label
    return g.outline().rows()
def onplate(draw):
    g = G(); draw(g); g.rect(0, 12, 15, 12, "w"); g.rect(1, 13, 14, 13, "h"); g.rect(3, 14, 12, 14, "e"); return g.outline().rows()
def toastslice(crust, inside, bits=()):
    g = from_rows(recolor(BREAD, {"n": crust, "u": inside, "c": inside, "C": crust}))
    for x, y, c in bits: g.px(x, y, c)
    return g.rows()

B4 = {
  "pancake":        lambda: PANCAKES,
  "waffle":         lambda: WAFFLE,
  "friedEgg":       lambda: (lambda g: (g.ell(8, 8.5, 6.5, 5, "w"), g.ell(4, 7, 3, 3, "w"), g.ell(11.5, 10.5, 3, 2.6, "w"), g.ell(8, 8, 2.6, 2.4, "y"), g.px(7, 7, "Y"),
                       g.shade("y", "o"), g.shade("w", "h", "bottom"), g.outline())[-1].rows())(G()),
  "scrambled":      lambda: onplate(lambda g: ([g.ell(cx, cy, 2.4, 2, c) for cx, cy, c in [(4, 9.5, "y"), (8, 9, "Y"), (11.5, 9.5, "y"), (6, 6.8, "Y"), (10, 6.8, "y"), (8, 5, "y")]],
                       [g.px(x, y, "o") for x, y in [(5, 10, ), (9, 9), (12, 10), (7, 7), (10, 7)] for _ in [0]] if False else [g.px(x, y, "o") for x, y in [(5, 10), (9, 9), (12, 10), (7, 7), (10, 7)]])),
  "omelet":         lambda: onplate(lambda g: (g.ell(8, 10.5, 6.6, 4.2, "y"), g.rect(1, 11, 15, 12, "."), g.shade("y", "o", "bottom"), g.rect(5, 9, 6, 11, "Y"), g.rect(9, 9, 10, 10, "Y"), g.px(5, 11, "C"), g.px(9, 11, "C"),
                       [g.px(x, y, c) for x, y, c in [(4, 8, "r"), (7, 7, "G"), (11, 8, "r"), (8, 8, "G"), (12, 9, "G"), (6, 8, "r"), (10, 7, "r")]])),
  "eggInHole":      lambda: toastslice("N", "n", bits=[(x, y, "w") for x in range(5, 11) for y in range(7, 12) if (x - 7.5) ** 2 / 9 + (y - 9) ** 2 / 6 <= 1] + [(7, 8, "y"), (8, 8, "y"), (7, 9, "y"), (8, 9, "o")]),
  "frenchToast":    lambda: toastslice("o", "C", bits=[(5, 8, "n"), (9, 10, "n"), (11, 7, "n"), (7, 11, "n"), (6, 6, "w"), (10, 9, "w")]),
  "toast":          lambda: toastslice("N", "n", bits=[(5, 8, "C"), (9, 10, "C"), (11, 7, "C")]),
  "grilledCheese":  lambda: (lambda g: (g.rect(1, 4, 14, 7, "n"), g.rect(2, 5, 13, 6, "C"), g.rect(1, 7, 14, 7, "N"), g.rect(1, 9, 14, 12, "n"), g.rect(2, 10, 13, 11, "C"), g.rect(1, 12, 14, 12, "N"),
                       g.rect(1, 8, 14, 8, "y"), g.px(3, 9, "y"), g.px(7, 9, "y"), g.px(7, 10, "y"), g.px(11, 9, "y"), g.px(0, 8, "y"), g.px(15, 8, "y"), g.px(4, 5, "n"), g.px(10, 6, "n"), g.outline())[-1].rows())(G()),
  "crepe":          lambda: onplate(lambda g: (g.rect(5, 5, 14, 10, "C"), g.rect(5, 5, 14, 5, "u"), g.rect(5, 10, 14, 10, "n"), [g.px(x, y, "n") for x, y in [(8, 7), (11, 8), (13, 6), (9, 9)]],
                       g.ell(4.5, 8, 3.2, 3, "C"), g.ell(4.5, 8, 2.2, 2, "n"), g.ell(4.5, 8, 1.4, 1.2, "u"), g.px(4, 8, "n"), g.px(5, 8, "n"))),
  "caramel":        lambda: inpan("j", "J", bits=[(4, 7, "Y"), (5, 6, "Y")]),
  "meltedChoc":     lambda: inpan("b", "d", bits=[(4, 7, "N"), (5, 6, "N")]),
  "butteryApples":  lambda: inpan("Y", "C", bits=[(4, 7, "r"), (7, 6, "r"), (9, 9, "r"), (5, 10, "r"), (6, 8, "y"), (8, 7, "y")]),
  "caramelBanana":  lambda: onplate(lambda g: (g.ell(8, 9.2, 7, 3, "j"), g.shade("j", "J", "bottom"),
                       [(g.ell(cx, cy, 1.8, 1.25, "Y"), g.px(int(cx), int(cy), "C"), g.px(int(cx) - 1, int(cy) - 1, "w")) for cx, cy in [(3.8, 10), (8, 10.3), (12.2, 10), (5.9, 7.2), (10.1, 7.2)]])),
  "lemonCurd":      lambda: jamjar("y", "o", lid="Y"),
  "jam":            lambda: jamjar("r", "R", lid="w"),
  "blueberryJam":   lambda: jamjar("v", "B", lid="w"),
  "oatmeal":        lambda: (lambda r: r)(bowl("u", "m", bits=[(4, 7, "n"), (6, 5, "n"), (9, 6, "n"), (11, 8, "n"), (7, 8, "n"), (8, 3, "n")])),
  "vanillaPudding": lambda: dessert("Y", "C"),
  "chocPudding":    lambda: dessert("b", "d"),
  "bananaPudding":  lambda: dessert("Y", "C", bits=[(5, 8, "y"), (8, 9, "y"), (10, 7, "y"), (6, 10, "n"), (9, 10, "n")]),
  "hotChoc":        lambda: mug("b", "d", bits=[(4, 5, "w"), (7, 4, "w"), (8, 5, "w")]),
  "warmMilk":       lambda: mug("w", "h"),
  "donut":          lambda: (lambda g: (g.ell(8, 8, 7, 6.2, "n"), g.ell(8, 7.3, 6, 5, "C"), g.ell(8, 7.8, 2.2, 1.8, "."), g.shade("n", "N", "bottom"), g.px(4, 5, "u"), g.px(5, 4, "u"), g.outline())[-1].rows())(G()),
  "toastedBananaBread": lambda: toastslice("a", "N", bits=[(5, 8, "y"), (9, 10, "y"), (11, 7, "y"), (7, 11, "y"), (6, 6, "y")]),
  "toastedMuffin":  lambda: (lambda r: recolor(r, {"n": "N", "N": "a"}))(muffin("n", "N", bits=[(5, 5, "w"), (9, 4, "w"), (10, 6, "w")])),
}
for k, f in B4.items(): ART[k] = f()

# ---------------- batch 5: drinks and frozen things ----------------
def shake(fill, dark, bits=(), cherry=True):
    # a milkshake: flared glass, whipped cream, a cherry and a striped straw
    g = G(); g.rect(11, 0, 12, 5, "w"); g.px(11, 1, "E"); g.px(12, 3, "E"); g.px(11, 5, "E")
    g.poly([(2.5, 6), (13.5, 6), (11, 14), (5, 14)], fill); g.rect(5, 14, 10, 15, "i"); g.shade(fill, dark)
    g.ell(8, 5.5, 5.8, 1.9, "w"); g.ell(7.5, 4, 3.4, 1.6, "w"); g.rect(3, 6, 13, 6, "h")
    if cherry: g.rect(7, 1, 8, 2, "r"); g.px(8, 0, "q")
    g.px(4, 8, "w"); g.px(4, 9, "w")
    for x, y, c in bits: g.px(x, y, c)
    return g.outline().rows()
def tumbler(fill, dark, bits=(), straw=None, ice=False, rim=None):
    # a straight glass of something to drink
    g = G()
    if straw: g.rect(10, 0, 11, 6, straw)
    g.rect(3, 4, 12, 15, "i"); g.rect(4, 6, 11, 14, fill); g.rect(11, 6, 11, 14, dark); g.rect(4, 6, 10, 6, {"b": "N", "N": "n"}.get(fill, "w" if fill not in "wf" else "h"))
    if straw: g.rect(10, 0, 10, 6, straw); g.px(11, 0, straw)
    if ice: g.rect(5, 7, 6, 8, "i"); g.rect(8, 9, 9, 10, "i"); g.px(5, 7, "w"); g.px(8, 9, "w")
    if rim: g.ell(3.5, 4.5, 2.4, 2.4, rim[0]); g.ell(3.5, 4.5, 1.5, 1.5, rim[1]); g.px(3, 4, rim[0])
    g.px(4, 8, "w"); g.px(4, 9, "w")
    for x, y, c in bits: g.px(x, y, c)
    return g.outline().rows()
def slush(fill, dark, specks="w"):
    # a slushie cup with a dome lid and a straw, icy specks inside
    g = G(); g.rect(9, 0, 10, 3, "E"); g.ell(8, 4.6, 5.4, 2.2, "i"); g.poly([(3, 5), (13, 5), (11.5, 15), (4.5, 15)], fill); g.shade(fill, dark)
    g.rect(3, 5, 13, 5, "h")
    for x, y in [(5, 7), (8, 6), (11, 7), (6, 13), (9, 13), (7, 9), (10, 10), (5, 11), (8, 11), (11, 13)]: g.px(x, y, specks)
    return g.outline().rows()
def cup_scoops(colors, cup="x", bits=()):
    # round scoops of ice cream in a little paper cup, each scoop with its own outline
    g = G(); dark = {"f": "c", "p": "P", "b": "d", "r": "R", "V": "v"}[colors[0]]
    pts = [(5.2, 7.6), (10.8, 7.6), (8, 3.8)] if len(colors) > 1 else [(8, 6.2)]
    r = 3.1 if len(colors) > 1 else 4.4
    for (cx, cy), c in zip(pts, colors):
        g.ell(cx, cy, r + .9, r + .8, "k"); g.ell(cx, cy, r, r - .1, c); g.ell(cx + .9, cy + .9, r - 1.2, r - 1.3, c)
        g.px(int(cx + r * .5), int(cy + r * .5), dark); g.px(int(cx) - 1, int(cy) - 1, "w")
    for x, y, c in bits: g.px(x, y, c)
    g.poly([(2.5, 9.5), (13.5, 9.5), (11.5, 15), (4.5, 15)], cup); g.rect(3, 10, 12, 10, "w" if cup != "w" else "h"); g.shade(cup, {"x": "X", "p": "P", "t": "T", "y": "o", "w": "h"}[cup])
    return g.outline().rows()
def softserve(fill, dark, cup="p", bits=()):
    g = G(); g.poly([(7, 3), (9.5, 0.5), (10, 3)], fill)
    for cy, rx in [(3.6, 2.8), (6, 4.4), (8.4, 5.6)]: g.ell(8, cy + .5, rx, 1.6, dark); g.ell(8, cy, rx - .2, 1.4, fill)
    for x, y, c in bits: g.px(x, y, c)
    g.poly([(2.5, 9.5), (13.5, 9.5), (11.5, 15), (4.5, 15)], cup); g.rect(3, 10, 12, 10, "w"); g.shade(cup, {"p": "P", "x": "X", "t": "T"}[cup])
    return g.outline().rows()
def pop(fill, dark, stripes=None, bits=()):
    # an ice pop on a wooden stick
    g = G(); g.rect(7, 11, 8, 15, "n"); g.rect(8, 11, 8, 15, "N"); g.ell(7.5, 3.5, 4.5, 3, fill); g.rect(3, 4, 12, 11, fill); g.shade(fill, dark)
    if stripes:
        for i, c in enumerate(stripes): g.rect(3, 4 + i * 2 + 1, 12, 4 + i * 2 + 2, c)
        g.shade(stripes[-1], dark)
    g.px(5, 3, "w"); g.px(4, 4, "w"); g.px(4, 5, "w")
    for x, y, c in bits: g.px(x, y, c)
    return g.outline().rows()
def frosty(rows, n=7):
    g = from_rows(rows); spots = [(x, y) for y in range(16) for x in range(16) if rows[y][x] not in ".k"]
    for x, y in spots[3::max(1, len(spots) // n)][:n]: g.px(x, y, "w")
    return g.rows()

B5 = {
  "milkshake":      lambda: shake("f", "c"),
  "strawberryShake":lambda: shake("p", "P"),
  "chocShake":      lambda: shake("b", "d"),
  "cookieShake":    lambda: shake("w", "h", bits=[(5, 8, "d"), (8, 9, "d"), (10, 8, "d"), (7, 11, "d"), (9, 12, "d"), (6, 10, "d")]),
  "pbShake":        lambda: shake("n", "N"),
  "frappe":         lambda: shake("N", "b", cherry=False, bits=[(6, 3, "b"), (8, 4, "b"), (9, 3, "b")]),
  "bananaSmoothie": lambda: tumbler("Y", "y", straw="E", rim=("y", "Y")),
  "fruitSmoothie":  lambda: tumbler("O", "j", straw="G", rim=("r", "E")),
  "berryBanana":    lambda: tumbler("P", "v", straw="y", rim=("y", "Y")),
  "blueberrySmoothie": lambda: tumbler("V", "v", straw="x", rim=("x", "B")),
  "berryYogurtShake":  lambda: tumbler("p", "P", straw="w", rim=("r", "E")),
  "chocMilk":       lambda: tumbler("N", "b"),
  "vanillaMilk":    lambda: tumbler("f", "c", bits=[(7, 9, "y"), (8, 10, "o")]),
  "strawberryMilk": lambda: tumbler("p", "P"),
  "oatMilk":        lambda: tumbler("u", "m", bits=[(6, 10, "n"), (9, 12, "n")]),
  "frostyMilk":     lambda: tumbler("w", "h", ice=True),
  "icedChoc":       lambda: tumbler("b", "d", straw="w", ice=True),
  "eggnog":         lambda: tumbler("C", "o", bits=[(6, 6, "N"), (8, 6, "N"), (9, 7, "N")]),
  "lemonade":       lambda: tumbler("Y", "y", ice=True, rim=("y", "Y")),
  "pinkLemonade":   lambda: tumbler("p", "P", ice=True, rim=("y", "Y")),
  "appleJuice":     lambda: (lambda g: (g.rect(3, 4, 12, 15, "G"), g.rect(3, 4, 12, 5, "q"), g.rect(12, 4, 12, 15, "q"), g.rect(10, 0, 11, 3, "w"), g.px(11, 0, "w"),
                       g.rect(5, 8, 10, 13, "w"), g.ell(7.5, 10.6, 1.8, 1.8, "r"), g.px(7, 8, "q"), g.outline())[-1].rows())(G()),
  "slushie":        lambda: slush("r", "R"),
  "bananaSlushie":  lambda: slush("Y", "y"),
  "appleSlushie":   lambda: slush("G", "q"),
  "berrySlushie":   lambda: slush("v", "B"),
  "frozenLemonade": lambda: tumbler("Y", "y", straw="E", rim=("y", "Y"), bits=[(5, 7, "w"), (8, 8, "w"), (10, 7, "i"), (6, 10, "i"), (9, 11, "w"), (7, 13, "i"), (10, 13, "w"), (5, 12, "w")]),
  "iceCream":       lambda: cup_scoops(["f", "f", "f"], cup="x"),
  "strawberryIce":  lambda: cup_scoops(["p", "p", "p"], cup="t"),
  "chocIce":        lambda: cup_scoops(["b", "b", "b"], cup="p"),
  "sorbet":         lambda: cup_scoops(["r"], cup="w"),
  "blueberrySorbet":lambda: cup_scoops(["V"], cup="w"),
  "froyo":          lambda: softserve("w", "h", cup="p"),
  "honeyFroyo":     lambda: softserve("w", "h", cup="x", bits=[(5, 8, "j"), (6, 7, "j"), (8, 6, "j"), (10, 8, "j"), (9, 4, "j"), (7, 3, "j")]),
  "fruitPop":       lambda: pop("r", "R", stripes=["O", "y"]),
  "lemonPop":       lambda: pop("Y", "y"),
  "yogurtPop":      lambda: pop("p", "P", bits=[(6, 6, "w"), (9, 8, "w"), (10, 5, "w")]),
  "blueberryYogurtPop": lambda: pop("V", "v", bits=[(6, 6, "w"), (9, 8, "w"), (10, 5, "w")]),
  "puddingPop":     lambda: pop("b", "d"),
  "icePop":         lambda: pop("g", "x"),
  "frozenBanana":   lambda: frosty(recolor(ART["banana"], {"b": "Z", "y": "A", "o": "F", "Y": "H"}), 12),
  "frozenBerries":  lambda: frosty(recolor(ART["strawberry"], {"G": "t", "q": "T", "r": "I", "R": "K"}), 10),
  "snow":           lambda: (lambda g: (g.ell(8, 11, 7, 4.5, "w"), g.ell(5, 8, 3.5, 3, "w"), g.ell(10.5, 7, 3.6, 3.4, "w"), g.rect(0, 13, 15, 15, "."), g.shade("w", "i", "bottom"),
                       g.outline(), g.px(3, 2, "g"), g.px(8, 1, "g"), g.px(13, 3, "g"), g.px(1, 6, "g"))[-5].rows())(G()),
  "iceCreamCake":   lambda: cake("p", "b", line="w", bits=[(4, 5, "w"), (8, 4, "w"), (11, 5, "w")]),
}
for k, f in B5.items(): ART[k] = f()

# ---------------- batch 6a: desserts ----------------
PARTY, CUPCAKE, DONUT, SUNDAE, SPLIT = bakery("sweets7"), bakery("sweets4"), bakery("sweets2"), bakery("breakfast6"), bakery("breakfast7")
NOCANDLES = ["................"] * 3 + PARTY[4:] + ["................"]
def dots(rows, pts, cols="rxGyVp"):
    g = from_rows(rows)
    for i, (x, y) in enumerate(pts): g.px(x, y, cols[i % len(cols)])
    return g.rows()
def plaindonut(glaze, dark):
    return recolor(DONUT, {"p": glaze, "P": dark, "x": glaze, "y": glaze, "G": glaze})
def snowcone(fill, dark):
    g = G(); g.ell(8, 5.5, 5.6, 4.6, fill); g.shade(fill, dark); g.px(5, 3, "w"); g.px(6, 2, "w")
    g.poly([(2.5, 8), (13.5, 8), (8, 15.5)], "w"); g.rect(3, 8, 13, 8, "h")
    for y in range(9, 14): g.px(8 - (14 - y) // 2, y, "x"); g.px(8 + (14 - y) // 2, y, "x")
    return g.outline().rows()
def dipped(rows, dip, dark, frm, bits=()):
    # cover the bottom part (from row frm down) in a coating
    g = from_rows(rows)
    for y in range(frm, 16):
        for x in range(16):
            if g.g[y][x] not in ".k": g.g[y][x] = dark if (x + 1 < 16 and g.g[y][x + 1] == "k") else dip
    for x, y, c in bits: g.px(x, y, c)
    return g.rows()
def onstick(rows):
    g = from_rows(rows); g.rect(7, 0, 8, 3, "n"); g.rect(8, 0, 8, 3, "N"); return g.rows()

B6 = {
  # cakes
  "frostedCake":    lambda: recolor(NOCANDLES, {"p": "C", "P": "o"}),
  "strawberryCake": lambda: dots(NOCANDLES, [(3, 4), (6, 4), (9, 4), (12, 4), (4, 3), (10, 3)], cols="rrrrGG"),
  "chocCake":       lambda: recolor(NOCANDLES, {"p": "b", "P": "d"}),
  "birthdayCake":   lambda: dots(["".join("y" if (y == 0 and x in (3, 6, 9, 12)) else "o" if (y == 1 and x in (3, 6, 9, 12)) else c if (y > 1 and x in (3, 6, 9, 12)) else "." for x, c in enumerate(row)) if y < 4 else row
                       for y, row in enumerate(["................", "................", "...x..p..x..p...", "...x..p..x..p..."] + PARTY[4:])], [(3, 7), (6, 9), (9, 7), (12, 9), (4, 10), (10, 10), (7, 8)]),
  "lemonDrizzle":   lambda: cake("Y", "C", bits=[(4, 6, "w"), (4, 7, "w"), (7, 6, "w"), (7, 7, "w"), (7, 8, "w"), (11, 6, "w"), (11, 7, "w"), (9, 4, "y"), (6, 4, "y")]),
  "shortcake":      lambda: cake("w", "C", line="r", bits=[(4, 4, "r"), (5, 4, "r"), (8, 3, "r"), (9, 3, "r"), (11, 5, "r"), (12, 5, "r"), (8, 2, "G")]),
  "trifle":         lambda: (lambda g: ([g.rect(4, y0, 11, y1, c) for y0, y1, c in [(6, 7, "w"), (8, 9, "r"), (10, 11, "C"), (12, 13, "y")]], g)[-1].rows())(from_rows(dessert("C", "o"))),
  # cupcakes and donuts
  "cupcake":        lambda: recolor(CUPCAKE, {"p": "w", "P": "h"}),
  "pinkCupcake":    lambda: CUPCAKE,
  "fancyCupcake":   lambda: dots(CUPCAKE, [(5, 5), (8, 4), (10, 6), (6, 7), (11, 5)], cols="ddbdb"),
  "sprinkleCupcake":lambda: dots(recolor(CUPCAKE, {"p": "w", "P": "h"}), [(5, 5), (8, 4), (10, 6), (6, 7), (11, 5), (4, 6), (9, 7)]),
  "pinkDonut":      lambda: plaindonut("p", "P"),
  "sprinkleDonut":  lambda: DONUT,
  "chocDonut":      lambda: plaindonut("b", "d"),
  "powderedDonut":  lambda: dots(plaindonut("w", "h"), [(4, 4), (9, 3), (12, 6), (3, 8), (12, 9)], cols="hhhhh"),
  "cinnamonDonut":  lambda: dots(plaindonut("C", "n"), [(4, 4), (9, 3), (12, 6), (3, 8), (12, 9), (6, 10), (10, 11)], cols="NNNNNNN"),
  "jellyDonut":     lambda: (lambda g: (g.ell(8, 8.5, 6.8, 5.8, "n"), g.shade("n", "N", "bottom"), g.ell(8, 7.6, 5.6, 4.4, "C"),
                       [g.px(x, y, "w") for x, y in [(5, 5), (8, 4), (11, 6), (6, 8), (10, 9), (8, 7)]], g.rect(1, 8, 3, 10, "r"), g.px(2, 9, "E"), g.outline())[-1].rows())(G()),
  # sundaes and ice cream treats
  "sundae":         lambda: recolor(SUNDAE, {"p": "f", "P": "c"}),
  "strawberrySundae": lambda: recolor(SUNDAE, {"p": "f", "P": "c", "b": "r", "d": "R"}),
  "caramelSundae":  lambda: recolor(SUNDAE, {"p": "f", "P": "c", "b": "j", "d": "J"}),
  "blueberrySundae":lambda: recolor(SUNDAE, {"p": "f", "P": "c", "b": "V", "d": "v"}),
  "rainbowSundae":  lambda: dots(recolor(SUNDAE, {"b": "f", "d": "c", "p": "f", "P": "c"}), [(3, 6), (5, 5), (9, 6), (11, 7), (6, 7), (12, 5), (10, 5)]),
  "brownieSundae":  lambda: recolor(SUNDAE, {"p": "f", "P": "c", "g": "b"}),
  "bananaSplit":    lambda: SPLIT,
  "waffleSundae":   lambda: (lambda g: (g.ell(8, 4.6, 4.2, 3.4, "k"), g.ell(8, 4.6, 3.3, 2.6, "f"), g.px(7, 3, "w"), g.rect(7, 0, 8, 1, "r"), g.ell(9, 6.2, 2.4, 1.2, "c"), g)[-1].rows())(from_rows(WAFFLE)),
  "cookiesCream":   lambda: dots(cup_scoops(["w", "w", "w"] and ["f", "f", "f"], cup="x"), [(4, 7), (6, 8), (9, 7), (11, 8), (7, 3), (9, 4), (5, 6), (12, 7)], cols="d"),
  "iceCreamSandwich": lambda: (lambda g: (g.rect(1, 3, 14, 6, "b"), g.rect(1, 6, 14, 6, "d"), g.rect(1, 7, 14, 9, "f"), g.rect(1, 10, 14, 13, "b"), g.rect(1, 13, 14, 13, "d"),
                       [g.px(x, y, "d") for x, y in [(3, 4), (6, 5), (9, 4), (12, 5), (4, 11), (8, 12), (11, 11)]], g.rect(14, 7, 14, 9, "c"), g.outline())[-1].rows())(G()),
  "snowCone":       lambda: snowcone("r", "R"),
  "blueberrySnowCone": lambda: snowcone("V", "v"),
  # frozen yogurt toppings
  "sprinkleFroyo":  lambda: softserve("w", "h", cup="p", bits=[(6, 3, "r"), (9, 4, "x"), (5, 6, "G"), (10, 6, "y"), (7, 8, "V"), (11, 8, "r"), (4, 8, "x")]),
  "strawberryFroyo":lambda: softserve("p", "P", cup="t", bits=[(6, 4, "r"), (7, 4, "r"), (9, 6, "r"), (10, 6, "r"), (5, 8, "r"), (11, 8, "r")]),
  "blueberryFroyo": lambda: softserve("V", "v", cup="p", bits=[(6, 5, "x"), (9, 4, "x"), (5, 8, "x"), (10, 7, "x"), (8, 8, "B")]),
  "chipFroyo":      lambda: softserve("w", "h", cup="x", bits=[(6, 3, "d"), (9, 4, "d"), (5, 6, "d"), (10, 6, "d"), (7, 8, "d"), (11, 8, "d"), (4, 8, "d")]),
  "granolaFroyo":   lambda: softserve("w", "h", cup="t", bits=[(7, 2, "n"), (6, 4, "N"), (9, 4, "n"), (5, 6, "n"), (10, 6, "N"), (7, 7, "n"), (4, 8, "N"), (11, 8, "n")]),
  "cookieFroyo":    lambda: softserve("w", "h", cup="p", bits=[(6, 3, "d"), (9, 4, "b"), (5, 6, "d"), (10, 6, "b"), (7, 8, "d"), (11, 8, "b"), (4, 8, "d"), (8, 6, "d")]),
  # cookies
  "frostedCookie":  lambda: (lambda g: (g.ell(8, 7.5, 4.4, 3.8, "w"), g.px(6, 5, "i"), g)[-1].rows())(from_rows(ART["cookie"])),
  "sprinkleCookie": lambda: (lambda g: (g.ell(8, 7.5, 4.4, 3.8, "w"), [g.px(x, y, c) for x, y, c in [(6, 6, "r"), (9, 5, "x"), (10, 8, "G"), (7, 9, "y"), (5, 8, "V"), (8, 7, "p")]], g)[-1].rows())(from_rows(ART["cookie"])),
  "dippedCookie":   lambda: dipped(ART["chipCookie"], "b", "d", 8),
  "noBake":         lambda: (lambda g: ([g.ell(cx, cy, 2.6, 2.2, "b") for cx, cy in [(5, 7), (10, 6.5), (7.5, 10), (11, 10), (4.5, 10.5), (8, 5)]], g.shade("b", "d"),
                       [g.px(x, y, "u") for x, y in [(4, 6), (9, 5), (7, 9), (11, 9), (5, 11), (8, 4), (12, 7)]], g.outline())[-1].rows())(G()),
  "cookieStack":    lambda: (lambda g: ([(g.ell(8, cy, 6.2, 1.9, "n"), g.rect(2, int(cy), 13, int(cy) + 1, "N"), [g.px(x, int(cy) - 1, "d") for x in (5, 9, 11)]) for cy in (11.5, 8, 4.5)], g.outline())[-1].rows())(G()),
  "milkAndCookies": lambda: (lambda g: (g.rect(1, 2, 8, 14, "i"), g.rect(2, 4, 7, 13, "w"), g.rect(7, 4, 7, 13, "h"), g.ell(11.5, 11, 4, 3.6, "n"), g.shade("n", "N"),
                       [g.px(x, y, "d") for x, y in [(10, 10), (12, 9), (13, 12), (10, 13)]], g.outline())[-1].rows())(G()),
  # dipped and coated
  "pbCup":          lambda: (lambda g: (g.poly([(2, 5), (14, 5), (12, 13), (4, 13)], "b"), [g.rect(x, 7, x, 12, "d") for x in (5, 7, 9, 11)], g.ell(8, 5, 6, 2.4, "b"), g.ell(8, 4.8, 4, 1.4, "N"), g.px(6, 4, "n"), g.outline())[-1].rows())(G()),
  "chocStrawberry": lambda: dipped(ART["strawberry"], "b", "d", 9, bits=[(5, 9, "w"), (8, 11, "w"), (10, 9, "w")]),
  "chocApple":      lambda: onstick(dipped(ART["apple"], "b", "d", 10)),
  "caramelApple":   lambda: onstick(dipped(ART["apple"], "j", "J", 9, bits=[(5, 10, "Y")])),
  "chocoBananaPop": lambda: (lambda g: (g.rect(5, 1, 10, 11, "y"), g.ell(7.5, 1.6, 2.6, 1.8, "y"), g.rect(5, 6, 10, 11, "b"), g.rect(10, 6, 10, 11, "d"),
                       [g.px(x, y, c) for x, y, c in [(6, 7, "r"), (8, 8, "x"), (7, 10, "G"), (9, 9, "p")]], g.rect(7, 12, 8, 15, "n"), g.rect(8, 12, 8, 15, "N"), g.px(6, 2, "Y"), g.outline())[-1].rows())(G()),
  # fancy desserts
  "pavlova":        lambda: (lambda g: (g.ell(8, 11, 7, 3.2, "f"), g.ell(8, 10, 6.4, 2.6, "w"), g.ell(8, 7.6, 4.6, 2.2, "w"), g.rect(1, 11, 14, 12, "c"),
                       [g.rect(x, y, x + 1, y, "r") or g.px(x, y + 1, "R") for x, y in [(4, 6), (8, 5), (11, 7), (6, 8)]], g.px(8, 4, "G"), g.outline())[-1].rows())(G()),
  "lemonMeringue":  lambda: (lambda g: ([g.ell(cx, 4.6, 1.8, 1.7, "w") for cx in (4.5, 8, 11.5)], [g.px(int(cx), 2, "w") for cx in (4.5, 8, 11.5)], [g.px(int(cx), 5, "C") for cx in (4.5, 8, 11.5)], g.outline())[-1].rows())(from_rows([r.replace("k", ".") if i < 3 else r for i, r in enumerate(shell("y", "o"))])),
  "chocCoveredCustard": lambda: (lambda g: ([g.px(x, y, "b") for y in range(16) for x in range(16) if g.g[y][x] == "b" or (g.g[y][x] in "D" )], [g.rect(x, 7, x, 7 + h, "b") for x, h in [(5, 1), (8, 2), (11, 1)]], g)[-1].rows())(from_rows(recolor(CUSTARD, {"b": "b"}))),
  "jamTart":        lambda: shell("r", "R", bits=[(8, 4, "E"), (7, 5, "E"), (9, 5, "E"), (8, 6, "E"), (8, 5, "y")]),
  "dirtCup":        lambda: (lambda g: (g.rect(4, 6, 11, 8, "d"), [g.px(x, y, "D") for x, y in [(5, 6), (8, 7), (10, 6), (6, 8)]], g.rect(6, 4, 7, 5, "p"), g.px(8, 3, "p"), g.px(9, 3, "G"), g.px(10, 4, "G"), g.px(10, 5, "G"), g)[-1].rows())(from_rows(dessert("b", "d"))),
  "puddingCookie":  lambda: (lambda g: (g.ell(10, 4, 3.4, 2.8, "k"), g.ell(10, 4, 2.6, 2.1, "n"), g.px(9, 3, "d"), g.px(11, 5, "d"), g)[-1].rows())(from_rows(dessert("Y", "C"))),
  "bananaCream":    lambda: (lambda g: (g.ell(7.5, 4.4, 4.4, 1.9, "w"), g.rect(4, 4, 11, 5, "w"), [g.px(x, 4, "Y") for x in (5, 8, 10)], [g.px(x, y, "y") for x, y in [(6, 9), (9, 11), (7, 12)]], g.outline())[-1].rows())(from_rows([r for r in dessert("Y", "C")])),
  "frostedRoll":    lambda: (lambda g: ([g.px(x, y, "w") for x, y in [(4, 5), (5, 4), (6, 4), (7, 5), (8, 6), (9, 7), (10, 7), (11, 8), (6, 8), (7, 9), (8, 10), (5, 10), (10, 4), (11, 5)]], g)[-1].rows())(from_rows(ART["cinnamonRoll"])),
}
for k, f in B6.items(): ART[k] = f()

# ---------------- batch 6b: breakfast, toast, sandwiches and snacks ----------------
BARE_PANCAKES = ["................"] * 5 + PANCAKES[5:]
TALL_STACK = ["................"] * 3 + PANCAKES[5:8] + ["knnnnnnnnnnnnnnk", "kNNNNNNNNNNNNNNk"] + PANCAKES[8:15] + ["................"]
def topped(base, blobs=(), pix=()):
    # put round toppings (and loose pixels) on top of an icon, then re-outline
    g = from_rows(base)
    for cx, cy, rx, ry, c in blobs: g.ell(cx, cy, rx, ry, c)
    for x, y, c in pix: g.px(x, y, c)
    return g.outline().rows()
def pancakes_with(blobs=(), pix=()):
    # each topping gets its own dark rim so it reads as a separate berry or slice sitting on the stack
    g = from_rows(BARE_PANCAKES)
    for cx, cy, rx, ry, c in blobs: g.ell(cx, cy, rx + .8, ry + .8, "k")
    for cx, cy, rx, ry, c in blobs: g.ell(cx, cy, rx, ry, c)
    for x, y, c in pix: g.px(x, y, c)
    return g.outline().rows()
def toast_with(spread=None, pix=()):
    g = from_rows(ART["toast"])
    if spread:
        for y in range(5, 13):
            for x in range(3, 13):
                if g.g[y][x] in "nC" and not (y > 11): g.g[y][x] = spread
    for x, y, c in pix: g.px(x, y, c)
    return g.rows()
def sandwich(filling, extra=None):
    # two slices of soft bread with the filling showing in between (like the grilled cheese, but untoasted)
    g = G(); g.rect(1, 3, 14, 6, "C"); g.rect(1, 3, 14, 3, "n"); g.rect(1, 9, 14, 12, "C"); g.rect(1, 12, 14, 12, "n"); g.rect(1, 6, 14, 6, "u"); g.rect(14, 3, 14, 12, "n")
    g.rect(1, 7, 14, 8, filling)
    if extra:
        for x in (2, 5, 8, 11): g.px(x, 8, extra); g.px(x + 1, 8, extra)
        g.px(6, 9, extra)
    g.px(4, 4, "u"); g.px(10, 10, "u")
    return g.outline().rows()
def parfait(fruit=None):
    g = G(); g.rect(3, 2, 12, 15, "i")
    layers = [(3, 4, "n"), (5, 6, "w"), (7, 8, fruit or "n"), (9, 10, "w"), (11, 12, "n"), (13, 14, "w")]
    for y0, y1, c in layers: g.rect(4, y0, 11, y1, c)
    for x, y in [(5, 3), (8, 4), (10, 3), (6, 11), (9, 12)]: g.px(x, y, "N")
    if fruit: [g.px(x, y, {"r": "R", "x": "B"}[fruit]) for x, y in [(5, 8), (9, 7), (11, 8)]]
    g.rect(11, 3, 11, 14, "h") if False else None
    g.px(4, 5, "i"); return g.outline().rows()

def wedge(g, cx, cy):
    # half an apple, cut side up: red peel round the edge, creamy inside, two seeds in the middle
    g.ell(cx, cy, 3.9, 3.5, "k"); g.ell(cx, cy, 3.1, 2.8, "r"); g.ell(cx, cy, 2.3, 2, "Y"); g.px(int(cx) - 1, int(cy), "b"); g.px(int(cx), int(cy), "b"); g.px(int(cx), int(cy) - 3, "d")
def cube(g, x, y):
    g.rect(x - 1, y - 1, x + 3, y + 3, "k"); g.rect(x, y, x + 2, y + 2, "y"); g.rect(x, y, x + 2, y, "Y"); g.rect(x + 2, y + 1, x + 2, y + 2, "o")
B6B = {
  "pancakeStack":       lambda: TALL_STACK,
  "butterStack":        lambda: topped(TALL_STACK, [(8, 1.6, 2.4, 1.3, "y")], [(7, 1, "Y")]),
  "strawberryPancakes": lambda: pancakes_with([(5, 4, 1.3, 1.2, "r"), (11, 4, 1.3, 1.2, "r"), (8, 2.6, 1.3, 1.2, "r")], [(8, 1, "G"), (4, 3, "w")]),
  "bananaPancakes":     lambda: pancakes_with([(4.5, 4, 1.3, 1.1, "Y"), (8, 4, 1.3, 1.1, "Y"), (11.5, 4, 1.3, 1.1, "Y")], [(4, 4, "C"), (8, 4, "C"), (11, 4, "C")]),
  "blueberryPancakes":  lambda: pancakes_with([(4.5, 4.2, 0.9, 0.9, "x"), (7.5, 4.2, 0.9, 0.9, "x"), (10.5, 4.2, 0.9, 0.9, "x"), (6, 2, 0.9, 0.9, "x"), (9, 2, 0.9, 0.9, "x")]),
  "applePancakes":      lambda: pancakes_with([(5, 4, 1.4, 1.1, "C"), (11, 4, 1.4, 1.1, "C"), (8, 2.6, 1.4, 1.1, "Y")], [(4, 4, "r"), (11, 4, "G"), (8, 2, "N")]),
  "honeyPancakes":      lambda: topped(PANCAKES, (), [(x, 6, "j") for x in range(2, 14)] + [(3, 7, "j"), (3, 8, "j"), (9, 7, "j"), (12, 7, "j"), (12, 8, "j"), (12, 9, "j")]),
  "fancyPancakes":      lambda: topped(PANCAKES, (), [(x, 6, "w") for x in range(2, 14, 2)] + [(x, 7, "w") for x in range(3, 14, 3)] + [(5, 4, "w"), (10, 3, "w")]),
  "crepeStrawberry":    lambda: topped(ART["crepe"], [(9, 4, 1.7, 1.4, "r"), (12, 4.4, 1.7, 1.4, "r")], [(9, 3, "G"), (12, 3, "G"), (11, 9, "r")]),
  "breakfastPlate":     lambda: onplate(lambda g: (g.rect(9, 6, 15, 11, "k"), g.rect(10, 7, 14, 7, "b"), g.rect(10, 8, 14, 8, "n"), g.rect(10, 9, 14, 9, "N"), g.rect(10, 10, 14, 10, "n"),
                           g.ell(4.6, 8.8, 4.4, 2.8, "w"), g.ell(4.4, 8.4, 1.7, 1.4, "y"), g.px(4, 8, "Y"), g.px(12, 6, "y"), g.px(13, 6, "y"))),
  "butteredToast":      lambda: toast_with(None, [(x, y, "o") for x in range(5, 11) for y in (6, 10)] + [(x, y, "o") for x in (5, 10) for y in range(6, 11)] +
                           [(x, y, "y") for x in range(6, 10) for y in range(7, 10)] + [(6, 7, "Y"), (7, 7, "Y"), (9, 8, "o"), (9, 9, "o"), (8, 9, "o"), (6, 11, "y"), (11, 8, "y")]),
  "jamToast":           lambda: toast_with("r", [(5, 7, "E"), (9, 9, "E")]),
  "blueberryJamToast":  lambda: toast_with("v", [(5, 7, "V"), (9, 9, "V")]),
  "honeyToast":         lambda: toast_with(None, [(x, y, "j") for x in range(4, 12) for y in range(6, 10) if (x - 7.5) ** 2 / 14 + (y - 7.5) ** 2 / 3.5 <= 1] +
                           [(4, 10, "j"), (4, 11, "j"), (8, 10, "j"), (8, 11, "j"), (8, 12, "j"), (11, 10, "j"), (5, 7, "Y"), (6, 6, "Y"), (9, 9, "J"), (10, 8, "J")]),
  "pbToast":            lambda: toast_with(None, [(x, y, "a") for x in range(3, 13) for y in range(5, 13) if (x - 7.5) ** 2 / 10 + (y - 8.5) ** 2 / 7 <= 1] +
                           [(x, y, "a") for x, y in [(3, 6), (4, 6), (12, 7), (12, 8), (11, 12), (3, 11), (7, 4), (8, 4)]] + [(6, 7, "N"), (7, 6, "N"), (5, 7, "N"), (6, 6, "N"), (10, 11, "b"), (9, 12, "b"), (11, 10, "b"), (11, 9, "b")]),
  "pbBananaToast":      lambda: toast_with("N", [(x, y, c) for cx, cy in [(5, 7), (9, 7), (7, 10)] for x, y, c in [(cx, cy, "Y"), (cx + 1, cy, "Y"), (cx, cy + 1, "Y"), (cx + 1, cy + 1, "C")]]),
  "cinnamonToast":      lambda: toast_with("C", [(x, y, "N") for x, y in [(4, 6), (7, 7), (10, 6), (5, 9), (9, 10), (11, 9), (7, 11)]]),
  "eggsOnToast":        lambda: (lambda g: (g.ell(8, 8.4, 5.2, 4, "k"), g.ell(8, 8.4, 4.4, 3.2, "y"),
                           [g.px(x, y, c) for x, y, c in [(5, 7, "Y"), (6, 6, "Y"), (9, 6, "Y"), (10, 7, "Y"), (7, 9, "Y"), (11, 9, "Y"), (6, 10, "o"), (9, 8, "o"), (10, 10, "o"), (5, 9, "o"), (8, 6, "o"), (7, 7, "G"), (10, 8, "G")]], g)[-1].rows())(from_rows(ART["toast"])),
  "fancyFrenchToast":   lambda: topped(ART["frenchToast"], (), [(x, y, "w") for x, y in [(4, 5), (6, 6), (8, 5), (10, 6), (12, 5), (5, 8), (9, 8), (11, 9), (7, 10), (4, 11)]]),
  "berryFrenchToast":   lambda: (lambda g: ([(g.rect(x, y, x + 1, y + 1, "r"), g.px(x + 1, y + 1, "R"), g.px(x, y - 1, "G"), g.px(x + 1, y - 1, "G")) for x, y in [(4, 7), (9, 6), (6, 10), (11, 10), (8, 8)]], g)[-1].rows())(from_rows(ART["frenchToast"])),
  "strawberryWaffle":   lambda: topped(WAFFLE, [(6, 7, 1.8, 1.5, "r"), (10, 8, 1.8, 1.5, "r"), (8, 5, 1.8, 1.5, "r")], [(8, 4, "G"), (5, 7, "w")]),
  "blueberryWaffle":    lambda: topped(WAFFLE, [(6, 6, 1.3, 1.2, "x"), (10, 7, 1.3, 1.2, "x"), (7, 10, 1.3, 1.2, "x"), (10, 11, 1.3, 1.2, "x")]),
  "honeyWaffle":        lambda: topped(WAFFLE, (), [(x, y, "j") for x, y in [(4, 4), (5, 5), (6, 6), (7, 6), (8, 7), (9, 8), (10, 8), (11, 9), (5, 9), (6, 10), (7, 11)]]),
  "pbSandwich":         lambda: sandwich("N"),
  "pbj":                lambda: sandwich("N", "r"),
  "pbHoney":            lambda: sandwich("N", "j"),
  "applePlate":         lambda: onplate(lambda g: (wedge(g, 5, 7.5), cube(g, 12, 4), cube(g, 10, 9))),
  "appleALaMode":       lambda: (lambda g: (g.ell(6, 11, 4, 3.6, "r"), g.ell(10, 11, 4, 3.6, "r"), g.shade("r", "R"), g.ell(8, 6.2, 4.8, 3.8, "k"), g.ell(8, 6, 4, 3, "w"), g.rect(4, 8, 12, 8, "h"),
                           g.px(6, 4, "i"), g.px(7, 4, "i"), g.px(5, 9, "w"), g.px(11, 9, "w"), g.px(5, 10, "w"), g.px(10, 10, "w"), g.outline())[-1].rows())(G()),
  "applePB":            lambda: onplate(lambda g: (wedge(g, 5, 7.5), g.ell(12, 8.6, 3, 2.6, "k"), g.ell(12, 8.6, 2.3, 1.9, "w"), g.ell(12, 8.2, 1.6, 1.1, "N"), g.px(11, 8, "n"))),
  "cinnamonApplesauce": lambda: topped(ART["applesauce"], (), [(5, 7, "N"), (8, 7, "N"), (10, 8, "N"), (6, 13, "N"), (10, 13, "N")]),
  "parfait":            lambda: parfait(),
  "strawberryParfait":  lambda: parfait("r"),
  "blueberryParfait":   lambda: parfait("x"),
  "granolaBar":         lambda: (lambda g: (g.poly([(1, 10), (11, 3), (15, 7), (5, 14)], "n"), g.poly([(1, 10), (5, 14), (5, 15), (1, 11)], "N"), g.poly([(5, 14), (15, 7), (15, 8), (5, 15)], "N"),
                           [g.px(x, y, c) for x, y, c in [(4, 10, "u"), (7, 8, "N"), (9, 7, "u"), (11, 6, "N"), (6, 11, "N"), (10, 9, "u"), (12, 8, "u"), (8, 10, "u")]], g.outline())[-1].rows())(G()),
  "bananaOatmeal":      lambda: topped(ART["oatmeal"], [(5, 5.5, 1.7, 1.3, "Y"), (9, 4.5, 1.7, 1.3, "Y"), (11, 7, 1.7, 1.3, "Y")], [(5, 5, "C"), (9, 4, "C"), (11, 7, "C")]),
  "honeyOatmeal":       lambda: topped(ART["oatmeal"], (), [(x, y, "j") for x, y in [(3, 7), (4, 6), (5, 5), (6, 5), (7, 4), (8, 4), (9, 5), (10, 5), (11, 6), (12, 7), (7, 7), (8, 8)]]),
  "blueberryOatmeal":   lambda: topped(ART["oatmeal"], [(5, 6, 1.3, 1.2, "x"), (8.5, 4.5, 1.3, 1.2, "x"), (11, 7, 1.3, 1.2, "x"), (7, 8, 1.3, 1.2, "x")]),
  "appleOatmeal":       lambda: topped(ART["oatmeal"], [(5, 6, 1.6, 1.3, "Y"), (9, 4.6, 1.6, 1.3, "C"), (11, 7, 1.6, 1.3, "Y")], [(5, 6, "r"), (9, 4, "r"), (7, 7, "N"), (10, 8, "N"), (4, 8, "N")]),
  "cinnamonCocoa":      lambda: topped(ART["hotChoc"], (), [(11, 2, "N"), (11, 3, "N"), (11, 4, "N"), (10, 5, "N"), (12, 1, "b")]),
  "holidayNog":         lambda: topped(ART["eggnog"], (), [(11, 1, "G"), (12, 2, "G"), (10, 2, "G"), (11, 3, "r"), (12, 3, "r")]),
  "honeyMilk":          lambda: topped(ART["warmMilk"], (), [(4, 5, "j"), (5, 6, "j"), (7, 5, "j"), (8, 6, "j"), (12, 3, "j"), (13, 2, "j"), (13, 4, "J")]),
}
for k, f in B6B.items(): ART[k] = f()

# ---------------- batch 7: silly surprises ----------------
def puddle(fill, dark, bits=()):
    g = G(); g.ell(8, 10.5, 7, 3.2, fill); g.ell(4, 9.5, 2.6, 1.8, fill); g.ell(12, 11.5, 2.6, 1.6, fill); g.shade(fill, dark, "bottom")
    for x, y, c in bits: g.px(x, y, c)
    return g.outline().rows()
def smoke(rows, pts=((5, 1), (6, 0), (9, 2), (10, 1), (11, 0))):
    g = from_rows(rows)
    for x, y in pts: g.px(x, y, "z")
    return g.rows()
def splat(fill, dark, light):
    # a lopsided splat with drops flung out to the sides
    g = G(); g.ell(7.5, 9, 4.6, 3.4, fill); g.ell(10.5, 7.5, 2.6, 2.2, fill); g.ell(4.5, 11, 2.2, 1.6, fill); g.ell(11.5, 11.5, 1.8, 1.4, fill)
    for cx, cy, r in [(2, 5, 1.1), (13.5, 3.5, 1), (6, 3, 0.9), (14, 9, 0.8), (2, 14, 0.8)]: g.ell(cx, cy, r, r, fill)
    g.shade(fill, dark, "bottom"); g.px(6, 8, light); g.px(7, 7, light); g.px(10, 6, light)
    return g.outline().rows()
TOASTER = ART["tool_toaster"]
B7 = {
  "water":          lambda: puddle("x", "X", [(5, 9, "g"), (6, 9, "g"), (10, 10, "g"), (4, 10, "i")]),
  "burnt":          lambda: smoke(plate("d", "k", "crumbs")),
  "meltedIceCream": lambda: puddle("f", "c", [(5, 9, "w"), (9, 10, "w"), (10, 7, "r"), (11, 7, "r"), (10, 6, "q")] ),
  "sadCream":       lambda: puddle("w", "h", [(5, 9, "i"), (9, 10, "i"), (8, 8, "w")]),
  "iceCreamSoup":   lambda: (lambda g: (g.ell(8, 8.6, 6.4, 1.8, "f"), g.ell(8, 8.6, 6.4, 1.8, "f"), g.ell(9, 7.4, 2.6, 2.2, "p"), g.rect(6, 9, 12, 9, "f"), g.px(8, 6, "w"), g.px(4, 8, "c"), g.px(12, 9, "c"),
                         g.rect(1, 10, 14, 10, "e"), g.rect(2, 11, 13, 11, "w"), g.rect(3, 12, 12, 12, "g"), g.rect(4, 13, 11, 13, "w"), g.rect(5, 14, 10, 14, "h"), g.outline())[-1].rows())(G()),
  "eggshellShake":  lambda: tumbler("t", "T", straw="w", bits=[(5, 8, "w"), (6, 8, "f"), (9, 10, "w"), (10, 10, "f"), (6, 12, "w"), (8, 7, "f")]),
  "cheeseSmoothie": lambda: tumbler("y", "o", straw="E", bits=[(5, 9, "o"), (9, 11, "o"), (7, 13, "o")], rim=("y", "Y")),
  "sourWater":      lambda: tumbler("Y", "y", rim=("y", "Y"), bits=[(6, 9, "w"), (9, 11, "w"), (7, 13, "w")]),
  "curdled":        lambda: tumbler("w", "h", bits=[(5, 8, "C"), (6, 8, "C"), (9, 10, "C"), (10, 10, "u"), (6, 12, "C"), (7, 12, "u"), (9, 7, "u")]),
  "butterSplat":    lambda: splat("y", "o", "Y"),
  "gunk":           lambda: recolor(ART["tool_blender"], {"g": "a", "p": "b", "x": "N", "w": "n"}),
  "frozenEgg":      lambda: frosty(recolor(ART["friedEgg"], {"w": "i", "h": "g", "y": "A", "o": "F", "Y": "H"}), 8),
  "milkIce":        lambda: recolor(ART["ice"], {"g": "h", "x": "e", "i": "f"}),
  "blueEgg":        lambda: dots(recolor(ART["egg"], {"w": "t", "h": "T", "f": "t", "u": "t", "m": "T", "c": "t", "l": "T"}), [(6, 6), (9, 8), (7, 10), (10, 5)], cols="TTTT"),
  "playDough":      lambda: dough("G", "q", bits=[(7, 7, "q"), (8, 8, "q"), (9, 7, "q")]),
  "rainbowDough":   lambda: dough("G", "q", bits=[(5, 7, "r"), (8, 6, "x"), (10, 8, "y"), (6, 9, "p"), (9, 10, "V"), (11, 6, "O")]),
  "bananaMush":     lambda: bowl("Y", "y", bits=[(5, 6, "C"), (8, 5, "C"), (10, 7, "C"), (6, 8, "o"), (9, 8, "o")]),
  "rainbowEggs":    lambda: dots(ART["scrambled"], [(4, 9), (7, 8), (10, 9), (6, 6), (9, 6), (12, 9), (8, 4)]),
  "rainbowDust":    lambda: (lambda g: (g.ell(8, 10, 5.5, 3, "w"), g.rect(1, 10, 15, 15, "."), [g.px(x, y, c) for x, y, c in [(4, 9, "r"), (6, 8, "x"), (8, 7, "y"), (10, 8, "G"), (12, 9, "p"), (7, 9, "V"), (9, 9, "O")]],
                         g.rect(1, 11, 14, 11, "w"), g.rect(2, 12, 13, 12, "h"), g.rect(4, 13, 11, 13, "e"), g.outline(),
                         [g.px(x, y, c) for x, y, c in [(3, 3, "y"), (8, 1, "p"), (12, 4, "x"), (5, 5, "G"), (11, 2, "r"), (2, 6, "V")]])[-2].rows())(G()),
  "sneeze":         lambda: (lambda g: ([(g.ell(cx, cy, r + .7, r * .9 + .6, "k"), g.ell(cx, cy, r, r * .9, c)) for cx, cy, r, c in [(5, 9, 3, "C"), (10.5, 9, 3.2, "n"), (8, 5.4, 2.8, "C"), (13, 12.5, 1.4, "n"), (2.2, 13, 1.3, "C")]],
                         [g.px(x, y, c) for x, y, c in [(4, 8, "u"), (7, 5, "u"), (10, 8, "C"), (9, 11, "N"), (5, 11, "n")]], g)[-1].rows())(G()),
  "burntToast":     lambda: smoke(recolor(ART["toast"], {"n": "d", "N": "D", "C": "b"}), ((5, 1), (6, 0), (9, 1), (10, 0))),
  "jumpingEgg":     lambda: (lambda g: (g.rect(0, 0, 15, 4, "."), g.rect(0, 0, 15, 5, "."), [g.px(x, y, "k") for x, y in []], g)[-1].rows())(from_rows(
                         [r for r in (lambda e: ["................"] * 0 + e)(["................"] * 16)])) if False else
                         (lambda t, e: [("".join(e[y][x] if e[y][x] != "." else t[y][x] for x in range(16))) for y in range(16)])(
                         ["................"] * 6 + [r for r in TOASTER[6:]], [r[2:14].center(16, ".") if y < 9 else "................" for y, r in enumerate([row for row in [ "".join(c for c in rr) for rr in
                         (lambda g: (g.ell(8, 4, 2.6, 3.3, "f"), g.px(7, 2, "w"), g.outline())[-1].rows())(G())]])]),
  "cheeseDrip":     lambda: (lambda g: ([g.rect(x, 6, x, 6 + h, "y") for x, h in [(2, 3), (5, 6), (8, 2), (11, 5), (13, 3)]], g.rect(4, 4, 6, 5, "y"), g.rect(9, 4, 11, 5, "y"), g.outline())[-1].rows())(from_rows([r.replace("k", "k") for r in TOASTER])),
  "stuckBanana":    lambda: (lambda t, b: ["".join((b[y][x] if b[y][x] != "." else t[y][x]) if y < 8 else t[y][x] for x in range(16)) for y in range(16)])(
                         [r if y > 4 else "................" for y, r in enumerate(TOASTER)], ART["banana"][4:] + ["................"] * 4),
  "sprinklePizza":  lambda: dots(ART["pizza"], [(5, 5), (8, 5), (11, 6), (6, 8), (9, 9), (4, 7), (12, 8), (7, 7)]),
  "bananaPizza":    lambda: topped(ART["pizza"], [(5, 7, 1.4, 1.1, "Y"), (10, 6, 1.4, 1.1, "Y"), (8, 9, 1.4, 1.1, "Y")], [(5, 7, "C"), (10, 6, "C"), (8, 9, "C")]),
  "cheeseIceCream": lambda: (lambda g: (g.poly([(4, 6), (12, 6), (12, 1.5)], "k"), g.poly([(5, 5.6), (11.4, 5.6), (11.4, 2.6)], "y"), g.rect(5, 5, 11, 5, "o"), g.px(9, 4, "o"), g.px(11, 3, "Y"), g)[-1].rows())(from_rows(cup_scoops(["f"], cup="x"))),
  "coldCocoa":      lambda: (lambda g: (g.rect(7, 4, 9, 6, "i"), g.px(7, 4, "w"), g.outline(), [g.px(x, y, "g") for x, y in [(1, 4), (13, 3), (14, 6), (0, 9)]])[-2].rows())(from_rows(mug("b", "d", steam=False))),
}
for k, f in B7.items(): ART[k] = f()

# ---------------- the padlock shown on tools that haven't unlocked yet ----------------
@icon("lock")
def _():
    g = G(); g.rect(4, 2, 11, 3, "z"); g.rect(4, 2, 5, 7, "z"); g.rect(10, 2, 11, 7, "z"); g.rect(6, 4, 9, 7, "."); g.px(4, 2, "."); g.px(11, 2, "."); g.px(5, 2, "h"); g.px(4, 4, "h")
    g.rect(2, 7, 13, 14, "y"); g.rect(2, 7, 13, 7, "Y"); g.rect(13, 8, 13, 14, "o"); g.rect(2, 14, 13, 14, "o")
    g.rect(7, 9, 8, 11, "J"); g.rect(7, 12, 8, 12, "J"); g.px(7, 12, "o"); g.px(3, 8, "Y"); g.px(3, 9, "Y")
    return g.outline().rows()

# ---------------- plain and chocolate syrup ----------------
@icon("syrup")          # a round glass jug with a little handle, like pancake syrup comes in
def _():
    g = G(); g.rect(5, 1, 8, 2, "r"); g.px(8, 1, "R"); g.px(8, 2, "R"); g.rect(5, 3, 8, 5, "i")
    for x, y in [(10, 3), (11, 3), (12, 4), (12, 5), (11, 6), (10, 7), (9, 3)]: g.px(x, y, "i")
    g.ell(7, 10.3, 5.2, 4.6, "j"); g.shade("j", "J", "right", 2); g.rect(5, 5, 8, 6, "j"); g.px(8, 6, "J"); g.px(8, 5, "J")
    for y in (8, 9, 10): g.px(3, y, "Y")
    g.px(4, 7, "Y"); g.px(4, 12, "Y")
    return g.outline().rows()
@icon("chocSyrup")      # a squeeze bottle with a pointy tip and a drip of chocolate
def _():
    g = G(); g.rect(7, 1, 8, 2, "b"); g.rect(6, 3, 9, 3, "r"); g.rect(5, 4, 10, 4, "r"); g.px(10, 4, "R"); g.px(9, 3, "R")
    g.rect(4, 6, 11, 14, "b"); g.rect(5, 5, 10, 5, "b"); g.rect(10, 6, 11, 14, "D"); g.rect(4, 14, 11, 14, "D"); g.rect(4, 7, 4, 8, "n"); g.rect(4, 6, 5, 6, "N"); g.rect(4, 13, 4, 13, "N")
    g.rect(5, 9, 10, 12, "f"); g.px(7, 10, "b"); g.px(8, 10, "b"); g.px(7, 11, "b"); g.px(8, 11, "b"); g.rect(7, 9, 7, 9, "b"); g.px(8, 12, "D"); g.px(7, 12, "b"); g.px(6, 11, "b"); g.px(9, 11, "D")
    return g.outline().rows()
ART["syrupPancakes"] = topped(PANCAKES, (), [(x, 6, "j") for x in range(1, 15)] + [(x, 7, "J") for x in range(1, 15)] + [(x, y, c) for a, n in ((2, 11), (6, 9), (11, 12)) for y in range(7, n + 1) for x, c in ((a, "j"), (a + 1, "J"))] + [(4, 6, "Y"), (5, 6, "Y")])
ART["syrupWaffle"] = topped(WAFFLE, [(8, 7.5, 4.2, 2.9, "J")], [(5, 10, "J"), (5, 11, "J"), (10, 10, "J"), (10, 11, "J"), (10, 12, "J"), (6, 6, "j"), (7, 6, "j"), (5, 7, "j")] + [(x, y, c) for y in (7, 8) for x, c in ((8, "y"), (9, "y"))] + [(8, 7, "Y")])
ART["syrupFrenchToast"] = topped(ART["frenchToast"], [(8, 7, 4.6, 2.4, "J")], [(4, 9, "J"), (4, 10, "J"), (4, 11, "J"), (8, 10, "J"), (11, 9, "J"), (11, 10, "J"), (11, 11, "J"), (11, 12, "J"), (5, 6, "j"), (6, 6, "j"), (4, 7, "j"), (8, 9, "J")])
ART["chocSnowCone"] = snowcone("b", "D")

# ---------------- New Year batch ----------------
DOUBLE = ["......kkkk......", ".....kffffk.....", "....kfwffffk....", "....kffffffk....", "....kffffcck....", "...kkkffcckkk...", "...kppkkkkppk...", "...kpwppppPPk...", "...kppppppPPk...",
          "...kkppppPPkk...", "...knkkkkkknk...", "....kNnnNnnk....", "....knnNnnNk....", ".....kNnnNk.....", "......knNk......", ".......kk......."]
TRIPLE = ["......kkkk......", ".....kfwffk.....", ".....kffcck.....", "....kkkffkkk....", "....kppkkppk....", "....kpwppPPk....", "...kkkppPPkkk...", "...kbbkkkkbbk...", "...kbNbbbbDDk...",
          "...kbbbbbDDDk...", "...kkkkkkkkkk...", "....kNnnNnnk....", "....knnNnnNk....", ".....kNnnNk.....", "......knNk......", ".......kk......."]
def _fancycocoa():
    g = from_rows(mug("b", "d", steam=False)); g.ell(6.5, 5, 4.8, 2, "k"); g.ell(6.5, 3.4, 3.6, 2.2, "k"); g.ell(6.5, 5, 4, 1.4, "w"); g.ell(6.5, 3.4, 2.7, 1.6, "w"); g.rect(6, 1, 7, 2, "w"); g.px(8, 4, "h"); g.px(9, 5, "h"); g.px(4, 5, "h")
    for x, y in [(5, 3), (7, 2), (8, 3), (6, 5), (9, 4)]: g.px(x, y, "b")
    return g.outline().rows()
ART["fancyCocoa"] = _fancycocoa(); 
# one cone for every mix of flavors: v vanilla, s strawberry, c chocolate (main color, shine, shadow); ids match recipes.js
SCOOP = {"v": "fwc", "s": "pwP", "c": "bND"}
def cone(rows, starts, flavors):
    out = []
    for y, r in enumerate(rows):
        i = sum(y >= b for b in starts) - 1
        if y >= 10: out.append(r); continue
        out.append("".join(SCOOP[flavors[i]][0 if c in "fpb" else 1 if c in "wN" else 2] if c in "fpbwNcPD" else c for c in r))
    return out
MIX2 = [a + b for i, a in enumerate("vsc") for b in "vsc"[i:]]; MIX3 = [a + b for i, a in enumerate("vsc") for b in MIX2 if b[0] in "vsc"[i:]]
for m in MIX2: ART["cone_" + m] = cone(DOUBLE, [0, 6], m)
for m in MIX3: ART["cone_" + m] = cone(TRIPLE, [0, 4, 7], m)
ART["chipPancakes"] = topped(BARE_PANCAKES, (), [(x, y, "d") for x, y in [(3, 6), (6, 6), (9, 6), (12, 6), (2, 9), (5, 10), (8, 9), (11, 10), (4, 7), (10, 7)]] + [(5, 4, "b"), (6, 4, "d"), (9, 4, "b"), (10, 4, "d")])
ART["confettiPancakes"] = topped(BARE_PANCAKES, [(8, 4.4, 3.6, 1.2, "w")], [(x, y, c) for x, y, c in [(6, 4, "r"), (8, 4, "x"), (10, 4, "G"), (3, 6, "r"), (5, 6, "x"), (8, 6, "y"), (10, 6, "p"), (12, 6, "G"), (2, 9, "p"), (5, 9, "y"), (8, 10, "r"), (11, 9, "x"), (4, 7, "G"), (13, 10, "y")]])
def _alamode():
    g = from_rows(["................"] * 3 + ART["applePie"][2:-1]); g.ell(8, 4.4, 4.2, 3.6, "k"); g.ell(8, 4.4, 3.3, 2.8, "f"); g.px(6, 3, "w"); g.px(7, 3, "w"); g.px(10, 5, "c"); g.px(9, 6, "c"); g.rect(5, 7, 6, 7, "f"); g.px(9, 7, "f"); g.px(9, 8, "f"); g.px(5, 8, "f")
    return g.outline().rows()
ART["pieALaMode"] = _alamode()
ART["blueberryLemonade"] = topped(tumbler("V", "v", ice=True, rim=("y", "Y")), (), [(6, 12, "X"), (7, 12, "X"), (6, 13, "B"), (7, 13, "X"), (9, 12, "X"), (10, 12, "X"), (9, 13, "B"), (10, 13, "X")])
def _cloud():
    g = from_rows(WAFFLE)
    for cx, cy, rx, ry in [(5.6, 7.4, 2.6, 2), (10.4, 7.4, 2.6, 2), (8, 5.4, 2.8, 2.2)]: g.ell(cx, cy, rx + .9, ry + .9, "k")
    for cx, cy, rx, ry in [(5.6, 7.4, 2.6, 2), (10.4, 7.4, 2.6, 2), (8, 5.4, 2.8, 2.2), (8, 7.6, 3, 1.5)]: g.ell(cx, cy, rx, ry, "w")
    for x, y in [(10, 6), (12, 8), (7, 8), (4, 8), (9, 8)]: g.px(x, y, "h")
    return g.outline().rows()
ART["cloudWaffle"] = _cloud()
def _eggsicle():        # an egg frozen solid on a stick
    g = G(); g.ell(8, 6.2, 4.6, 5.6, "i"); g.shade("i", "g", "right", 2); g.rect(7, 12, 8, 15, "n"); g.rect(8, 12, 8, 15, "N")
    for x, y in [(6, 3), (5, 4), (5, 5), (7, 2)]: g.px(x, y, "w")
    for x, y in [(8, 5), (8, 6), (8, 7), (8, 8), (8, 9), (6, 7), (7, 7), (9, 7), (10, 7), (7, 6), (9, 6), (7, 8), (9, 8)]: g.px(x, y, "x")
    g.px(8, 7, "w"); return g.outline().rows()
ART["eggsicle"] = _eggsicle()
ART["chocToaster"] = (lambda g: ([g.rect(x, 6, x, 6 + h, "b") for x, h in [(2, 3), (3, 1), (5, 6), (6, 3), (8, 2), (9, 1), (11, 5), (13, 3)]], g.rect(4, 2, 6, 5, "b"), g.rect(9, 2, 11, 5, "b"), g.px(4, 2, "N"), g.px(9, 2, "N"), g.px(5, 8, "N"), g.px(11, 7, "N"), g.outline())[-1].rows())(from_rows(TOASTER))

# ---------------- midnight batch: marshmallows, cheesecake, churro, snowman, punch ----------------
def puff(g, x, y, w, h, top, side, dark):       # one marshmallow: a flat round top and soft sides
    g.rect(x - 1, y, x + w, y + h - 1, "k"); g.rect(x, y - 1, x + w - 1, y + h, "k"); g.rect(x, y, x + w - 1, y + h - 1, side); g.rect(x, y, x + w - 1, y, top); g.rect(x + w - 1, y + 1, x + w - 1, y + h - 1, dark)
def _marsh():
    g = G(); puff(g, 6, 2, 5, 5, "i", "w", "h"); puff(g, 2, 8, 5, 6, "i", "w", "h"); puff(g, 9, 8, 5, 6, "i", "w", "h"); return g.rows()
ART["marshmallow"] = _marsh()
def _toastedmarsh():
    g = G(); [g.px(1 + i, 14 - i, "N") for i in range(7)]; [g.px(2 + i, 14 - i, "n") for i in range(6)]; g = g.outline(); puff(g, 6, 3, 7, 7, "n", "u", "N")
    for x, y, c in [(6, 4, "n"), (7, 4, "N"), (10, 4, "n"), (11, 4, "N"), (6, 9, "N"), (7, 9, "n"), (9, 9, "N"), (10, 9, "N"), (11, 9, "N"), (6, 7, "n"), (11, 6, "n"), (11, 7, "n"), (8, 6, "w"), (8, 7, "w"), (9, 6, "f"), (9, 4, "n"), (8, 9, "n")]: g.px(x, y, c)
    return g.rows()
ART["toastedMarshmallow"] = _toastedmarsh()
ART["smore"] = (lambda g: (g.rect(1, 3, 14, 5, "n"), g.rect(1, 5, 14, 5, "N"), g.rect(1, 3, 14, 3, "C"), [g.px(x, 4, "N") for x in (3, 6, 9, 12)], g.rect(1, 6, 14, 8, "w"), g.rect(13, 6, 14, 8, "h"), g.px(3, 6, "n"), g.px(4, 6, "n"), g.px(10, 6, "n"), g.rect(1, 9, 14, 10, "b"), g.rect(3, 9, 4, 9, "N"),
    g.rect(3, 9, 5, 9, "w"), g.px(4, 10, "w"), g.rect(10, 9, 11, 9, "w"), g.rect(1, 11, 14, 13, "n"), g.rect(1, 13, 14, 13, "N"), [g.px(x, 12, "N") for x in (4, 7, 10, 13)], g.px(6, 11, "b"), g.px(12, 11, "b"), g.px(12, 12, "b"), g.outline())[-1].rows())(G())
def _marshcocoa():
    g = from_rows(mug("b", "d", steam=False)); g.rect(2, 4, 10, 6, "k"); g.rect(3, 5, 10, 6, "b")
    for x, y in [(2, 3), (6, 2), (8, 4), (4, 5)]: g.rect(x, y - 1, x + 2, y + 2, "k"); g.rect(x - 1, y, x + 3, y + 1, "k"); g.rect(x, y, x + 2, y + 1, "w"); g.px(x + 2, y + 1, "h")
    return g.outline().rows()
ART["marshmallowCocoa"] = _marshcocoa()
ART["cheesecakeMix"] = bowl("Y", "C", top="peak", bits=[(7, 5, "w"), (6, 7, "w"), (9, 8, "C"), (5, 8, "C")])
def slice3(top, hi, body, dark, extra=()):      # a wedge seen from the side: top, filling, crumb crust
    g = G(); g.poly([(1, 8), (12, 3), (15, 6.5), (15, 8)], top); g.rect(1, 8, 14, 12, body); g.rect(1, 11, 14, 13, "n"); [g.px(x, 12, "N") for x in range(2, 15, 3)]; [g.px(x, 11, "N") for x in range(4, 15, 4)]; g.rect(1, 13, 14, 13, "N"); g.rect(14, 8, 14, 10, dark); g.rect(1, 8, 13, 8, hi)
    for x, y, c in extra: g.px(x, y, c)
    return g.outline().rows()
ART["cheesecake"] = slice3("Y", "w", "u", "C", [(9, 6, "w"), (10, 5, "w"), (12, 5, "C"), (13, 6, "C")])
def _strawcake():
    g = from_rows(slice3("E", "r", "u", "C", [(2, 9, "r"), (5, 9, "r"), (5, 10, "r"), (9, 9, "r"), (12, 9, "r"), (12, 10, "r"), (13, 6, "R"), (12, 5, "R")])); g.ell(9.5, 3.8, 3, 2.8, "k"); g.ell(9.5, 3.9, 2.1, 2, "r"); g.rect(8, 1, 10, 1, "G"); g.px(9, 0, "q"); g.px(8, 3, "y"); g.px(10, 4, "y"); g.px(11, 3, "R"); return g.outline().rows()
ART["strawberryCheesecake"] = _strawcake()
def _churro():
    g = G()     # two fat sticks lying on a slant, ridged and dusted with sugar
    def stick(cx, cy, n):
        for i in range(n):
            x, y = cx + i, cy - i
            for d, c in enumerate("CnnN"): g.px(x + d, y + d // 2, c) if d % 2 == 0 else (g.px(x + d, y + d // 2, c), g.px(x + d - 1, y + d // 2 + 1, c))
            if i % 3 == 1: g.px(x + 1, y, "N"); g.px(x + 2, y + 1, "N")
            if i % 3 == 0: g.px(x + 1, y, "w")
            if i % 3 == 2: g.px(x + 2, y, "w")
    stick(1, 9, 8); stick(6, 12, 8); g.outline()
    for y in range(1, 15):      # close the little gaps between the sticks
        for x in range(1, 15):
            if g.g[y][x] == "." and sum(g.g[y + b][x + a] != "." for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3: g.px(x, y, "k")
    return g.rows()
ART["churro"] = _churro()
ART["snowman"] = (lambda g: (g.ell(8, 11.3, 5, 4, "w"), g.ell(8, 5.6, 3.4, 3.2, "w"), g.shade("w", "g"), g.rect(5, 1, 10, 2, "Z"), g.rect(4, 3, 11, 3, "Z"), g.rect(5, 2, 10, 2, "r"), g.px(6, 5, "k"), g.px(9, 5, "k"), g.rect(7, 6, 9, 6, "O"), g.rect(5, 8, 10, 8, "r"), g.px(10, 9, "r"), g.px(10, 10, "R"), g.px(8, 11, "k"), g.px(8, 13, "k"), g.outline(),
    [g.px(x, y, "b") for x, y in [(2, 9), (1, 8), (1, 7), (0, 8), (13, 9), (14, 8), (14, 7), (15, 8)]])[-2].rows())(G())
ART["partyPunch"] = (lambda g: (g.rect(1, 5, 14, 5, "i"), g.rect(1, 6, 14, 9, "p"), g.rect(2, 10, 13, 11, "p"), g.rect(4, 12, 11, 12, "p"), g.rect(1, 6, 14, 6, "w"), g.rect(13, 7, 14, 9, "P"), g.rect(12, 10, 13, 11, "P"), g.rect(4, 12, 11, 12, "P"), g.rect(6, 13, 9, 13, "i"), g.rect(4, 14, 11, 14, "g"),
    g.ell(4.5, 6, 2, 1.8, "y"), g.px(4, 5, "Y"), g.px(4, 6, "Y"), g.ell(9, 6, 1.7, 1.6, "r"), g.px(8, 5, "E"), g.rect(5, 9, 6, 10, "i"), g.rect(9, 9, 10, 10, "i"), g.px(5, 9, "w"), g.px(9, 9, "w"), g.px(2, 8, "w"), g.rect(12, 1, 12, 5, "z"), g.rect(12, 1, 13, 1, "z"), g.outline())[-1].rows())(G())

# ---------------- rice ----------------
ART["rice"] = ["................", ".....kkkkkk.....", "...kkwwwhwwkk...", "..kwwhwwwwhwwk..", "..kwwwwhwwwwhk..", "..kuuuuuuuuumk..", "...kmmmmmmmmk...", "..kuuuuuuuuumk..", ".kuuuuuuuuuuumk.", ".kuuurrrrrruumk.",
               ".kuuurwwwwruumk.", ".kuuurwwwwruumk.", ".kuuurrrrrruumk.", ".kuuuuuuuuuuumk.", "..kmmmmmmmmmmk..", "...kkkkkkkkkk..."]
def grains(fill, dark, hi, extra=()):       # a heap of rice: short grains lying this way and that
    b = [(x, y, hi) for x, y in [(6, 4), (7, 4), (4, 6), (4, 7), (9, 5), (10, 5), (7, 7), (8, 7), (11, 8), (3, 9), (5, 9), (6, 9)]] + [(x, y, dark) for x, y in [(8, 4), (5, 5), (6, 6), (7, 6), (10, 6), (10, 7), (3, 8), (5, 8), (6, 8), (9, 8), (9, 9), (12, 9), (12, 7)]]
    return bowl(fill, dark, bits=b + list(extra))
ART["cookedRice"] = grains("w", "h", "i")
ART["chocRice"] = grains("b", "D", "N", [(8, 3, "k"), (6, 5, "k"), (11, 7, "k"), (4, 8, "k"), (8, 9, "k")][:0])
ART["ricePudding"] = grains("f", "c", "w", [(7, 4, "n"), (8, 4, "N"), (6, 5, "N"), (9, 5, "n"), (8, 6, "n"), (10, 6, "N"), (5, 6, "n"), (7, 7, "N"), (9, 7, "n")])
ART["friedRice"] = grains("u", "m", "w", [(6, 5, "y"), (7, 5, "y"), (6, 6, "y"), (10, 7, "y"), (11, 7, "y"), (4, 8, "G"), (9, 4, "G"), (8, 8, "G"), (12, 8, "G"), (5, 7, "O"), (9, 6, "O"), (7, 9, "O"), (11, 9, "O")])
ART["puffedRice"] = bowl("Y", "C", top="chunky", bits=[(4, 8, "w"), (7, 7, "w"), (11, 8, "w"), (5, 4, "w"), (9, 4, "w"), (12, 6, "w"), (7, 2, "w"), (3, 6, "w"), (6, 6, "C"), (9, 6, "C"), (8, 9, "C"), (5, 9, "C")])
def _crispy():          # a square marshmallow bar, all bumps
    g = G(); g.poly([(1, 7), (5, 3), (15, 3), (12, 7)], "Y"); g.rect(1, 7, 11, 13, "C"); g.poly([(12, 7), (15, 3), (15, 9), (12, 13.5)], "n"); g.rect(1, 6, 11, 6, "Y")
    for x, y in [(2, 8), (5, 7), (8, 8), (10, 10), (3, 11), (6, 10), (8, 12), (5, 13), (10, 7)]: g.px(x, y, "Y"); g.px(x + 1, y, "Y"); g.px(x + 1, y + 1, "n") if y < 13 else None
    for x, y in [(5, 4), (8, 5), (11, 4), (4, 6), (9, 3), (12, 5), (4, 9), (9, 9), (2, 13), (7, 12)]: g.px(x, y, "w")
    for x, y in [(7, 4), (10, 5), (6, 6), (13, 4)]: g.px(x, y, "C")
    return g.outline().rows()
ART["crispyTreat"] = _crispy()

# ---------------- chocolate and strawberry oatmeal ----------------
ART["chocOatMix"] = bowl("u", "m", bits=[(x, y, "n") for x, y in [(6, 5), (9, 6), (4, 8), (11, 9), (8, 4)]] + [(x + a, y + b, c) for x, y in [(5, 6), (9, 4), (7, 8), (11, 7)] for a, b, c in [(0, 0, "b"), (1, 0, "b"), (0, 1, "b"), (1, 1, "D")]])
ART["chocOatmeal"] = bowl("b", "D", bits=[(x, y, c) for x, y, c in [(4, 7, "l"), (5, 7, "u"), (6, 5, "u"), (7, 5, "l"), (9, 6, "u"), (10, 6, "l"), (11, 8, "u"), (7, 8, "u"), (8, 8, "l"), (8, 3, "l"), (4, 9, "l"), (9, 4, "N"), (5, 6, "N"), (10, 9, "l"), (12, 7, "l")]])
ART["strawberryOatmeal"] = topped(ART["oatmeal"], [(5, 6.2, 1.6, 1.5, "r"), (8.5, 4.4, 1.6, 1.5, "r"), (11, 7.2, 1.6, 1.5, "r"), (7.6, 8.4, 1.5, 1.1, "r")], [(5, 6, "p"), (8, 4, "p"), (11, 7, "p"), (7, 8, "p")])

# ---------------- a pitcher of water for the fridge ----------------
ART["tapWater"] = ["................", "...kkkkkkkk.....", "..kiiiiiiiik....", "...kigiiiigkkk..", "...kiiiiiigkkik.", "...kwggggggk.kk.", "...kwxxxxxXk.kk.", "..kwxxxxxxxXkik.", "..kwxixxxxxXkk..", "..kwxixxxxxXk...",
                   "..kwxxxxxxxXk...", "..kwxxxxixxXk...", "..kwxxxxxxxXk...", "..kXXXXXXXXXk...", "...kkkkkkkkk....", "................"]

# ---------------- things to do with no-bake cookies ----------------
ART["pbNoBake"] = topped(ART["noBake"], [(7, 5.6, 3.4, 1.9, "n")], [(x, y, c) for x, y, c in [(4, 7, "n"), (4, 8, "n"), (7, 8, "n"), (7, 9, "n"), (10, 7, "n"), (10, 8, "n"), (10, 9, "N"), (6, 5, "C"), (7, 5, "C"), (9, 6, "N"), (8, 7, "N")]])
ART["sprinkleNoBake"] = topped(ART["noBake"], (), [(x, y, c) for x, y, c in [(6, 4, "p"), (7, 4, "p"), (5, 6, "y"), (8, 6, "x"), (8, 7, "x"), (10, 6, "G"), (4, 8, "G"), (4, 9, "G"), (6, 8, "w"), (7, 8, "w"), (10, 8, "y"), (11, 8, "y"), (3, 10, "x"), (6, 11, "p"), (8, 10, "r"), (8, 11, "r"), (11, 10, "p"), (5, 10, "y")]])
def _fudge():           # a frosty block of chocolate oat fudge with a corner piece cut off
    g = G(); g.poly([(1, 6), (5, 3), (12, 3), (9, 6)], "N"); g.rect(1, 6, 8, 11, "b"); g.poly([(9, 6), (12, 3), (12, 8), (9, 11.5)], "D")
    for x, y in [(3, 7), (6, 9), (2, 10), (7, 7), (6, 4), (9, 4), (4, 5)]: g.px(x, y, "u")
    for x, y in [(1, 6), (3, 6), (4, 6), (7, 6), (5, 3), (8, 3), (11, 3), (1, 7), (8, 11)]: g.px(x, y, "i")
    g.outline(); g.rect(9, 9, 15, 14, "k"); g.rect(10, 10, 13, 13, "b"); g.rect(14, 10, 14, 13, "D"); g.rect(10, 10, 13, 10, "N"); g.px(11, 12, "u"); g.px(13, 11, "u"); g.px(10, 10, "i"); g.px(12, 10, "i")
    return g.rows()
ART["oatFudge"] = _fudge()
def _oops():            # cookies melted flat all over a baking tray
    g = G(); g.poly([(3, 4), (13, 4), (15.5, 12), (.5, 12)], "e"); g.rect(1, 12, 14, 12, "z"); g.rect(3, 4, 12, 4, "w"); g.rect(6, 2, 9, 3, "z")
    for cx, cy, rx, ry in [(5.6, 6.6, 2.4, 1.4), (10.6, 6.4, 2, 1.2), (4.6, 9.8, 2.6, 1.5), (10.4, 9.6, 3.2, 1.7), (7.8, 8, 1.8, 1)]: g.ell(cx, cy, rx, ry, "b")
    for x, y in [(5, 6), (10, 6), (4, 9), (9, 9), (12, 10), (7, 8)]: g.px(x, y, "u")
    for x, y in [(6, 6), (11, 9), (5, 10)]: g.px(x, y, "N")
    for y in (12, 13): g.px(11, y, "b")
    g.px(4, 12, "b")
    return g.outline().rows()
ART["oopsNoBake"] = _oops()

# ---------------- silly things to do with water ----------------
ART["steam"] = ["..........kkk...", ".........kiiik..", ".........kiigk..", "....kkk...kkk...", "...kwiik........", "..kwiiigk.kkkk..", "..kiiiigkkwiiik.", "...kiigkkwiiiigk", "....kkk.kiiiiigk", "..kkkkk.kiiiiggk",
                ".kwwiiikkkiiggk.", "kwwiiiiigkkkkk..", "kwiiiiiigk......", "kiiiiiiggk......", ".kiiiggggk......", "..kkkkkkk......."]   # puffs getting smaller as they float up
def _cleanoven():       # an oven so clean it twinkles
    g = G(); g.rect(1, 3, 12, 14, "w"); g.rect(1, 3, 12, 5, "h"); [g.px(x, 4, "r") for x in (3, 6, 9)]; g.rect(2, 7, 11, 12, "k"); g.rect(3, 8, 10, 11, "g"); g.rect(1, 14, 12, 14, "h")
    for i in range(3): g.px(4 + i, 10 - i, "w"); g.px(7 + i, 11 - i, "w")
    g.outline()
    for cx, cy, n in [(13, 3, 2), (2, 12, 1), (9, 9, 1)]:
        for i in range(-n, n + 1): g.px(cx + i, cy, "y"); g.px(cx, cy + i, "y")
        g.px(cx, cy, "w")
    return g.rows()
ART["cleanOven"] = _cleanoven()
ART["blendedWater"] = ["..........krrk..", ".........krkk...", "....kkkkkrk.....", "...kwwiwwrwk....", "..kwiwwwwrwwk...", "..kkkkkkkkkkk...", "..kigggggrgXk...", "..kwxxxxxrxXk...", "..kwxixxxrxXk...",
                       "...kxxxxixXk....", "...kxixxxxXk....", "...kxxxxxxXk....", "...kxxxixxXk....", "....kxxxxXk.....", "....kXXXXXk.....", ".....kkkkk......"]   # foam on top and a straw, very fancy for water


# ---------------- tomato, pasta and potato ----------------
def _tomato():
    g = G(); g.ell(8, 9, 6.2, 5, "r"); g.shade("r", "R", "right", 2); g.rect(4, 7, 5, 8, "p"); g.px(4, 9, "E"); g.px(6, 6, "E"); g.rect(5, 4, 11, 4, "G"); g.rect(7, 3, 9, 5, "G"); g.px(4, 5, "G"); g.px(12, 5, "G"); g.px(8, 2, "q"); g.px(9, 5, "q"); g.px(6, 5, "q"); return g.outline().rows()
ART["tomato"] = _tomato()
def _pasta():           # a tall glass jar of dry spaghetti
    g = G(); g.rect(4, 1, 11, 2, "a"); g.rect(4, 2, 11, 2, "b"); g.rect(4, 3, 11, 14, "i"); g.rect(5, 4, 10, 14, "y")
    for x in (6, 8, 10): g.rect(x, 4, x, 14, "o")
    g.px(5, 4, "i"); g.px(8, 4, "i"); g.rect(4, 8, 11, 11, "w"); g.rect(5, 9, 9, 9, "r"); g.rect(5, 10, 8, 10, "h"); return g.outline().rows()
ART["pasta"] = _pasta()
def _potato(c="l", d="a", hi="m"):
    g = G(); g.ell(7.4, 8.6, 6, 4.6, c); g.ell(10.4, 7.4, 4, 4, c); g.shade(c, d, "bottom", 2)
    for x, y in [(4, 8), (9, 6), (11, 9), (7, 10), (13, 7)]: g.px(x, y, d)
    for x, y in [(5, 6), (6, 5), (4, 7), (10, 4), (11, 4)]: g.px(x, y, hi)
    return g.outline().rows()
ART["potato"] = _potato()
ART["tomatoSauce"] = jamjar("r", "R", lid="G")
ART["ketchup"] = (lambda g: (g.rect(7, 0, 8, 1, "w"), g.rect(6, 2, 9, 3, "w"), g.px(9, 3, "h"), g.rect(5, 4, 10, 5, "r"), g.rect(4, 6, 11, 14, "r"), g.rect(10, 5, 11, 14, "R"), g.rect(4, 14, 11, 14, "R"), g.rect(4, 6, 4, 9, "E"), g.rect(5, 8, 10, 11, "w"), g.ell(8, 10, 1.8, 1.5, "r"), g.px(8, 8, "G"), g.outline())[-1].rows())(G())
def soup(fill, dark, bits=(), back=None):       # a wide bowl, looking down at the soup
    g = G()
    if back: back(g)
    g.ell(8, 7.4, 8, 3.6, "k"); g.ell(8, 7.4, 7, 2.7, "w"); g.ell(8, 7.6, 5.9, 1.9, fill); g.rect(3, 9, 12, 9, dark) if False else None
    for y, x0 in [(9, 1), (10, 1), (11, 2), (12, 3), (13, 5)]:
        for x in range(x0, 16 - x0):
            if g.g[y][x] in ".k" or y > 9: g.px(x, y, "X" if x > 11 - (y - 9) // 2 else "x")
    for x in range(1, 15):      # no white along the near edge: the bowl's own front is there
        if g.g[9][x] == "w": g.px(x, 9, "x")
    g.px(3, 10, "i"); g.px(3, 11, "i"); g.px(4, 11, "i")
    for x, y in [(12, 8), (11, 8)]: g.px(x, y, dark)
    for x, y, c in bits:
        if y < 9: g.px(x, y, c)
    return g.outline().rows()
ART["tomatoSoup"] = soup("r", "R", [(5, 7, "f"), (6, 7, "f"), (7, 8, "f"), (8, 8, "f"), (9, 7, "f"), (4, 8, "E"), (8, 6, "E"), (10, 8, "G"), (7, 6, "G")])
ART["pizzaDough"] = recolor(ART["pizza"], {"y": "r", "Y": "E", "o": "R", "E": "r"})
ART["tomatoPizza"] = topped(ART["pizza"], [(5.4, 6.6, 1.9, 1.5, "r"), (10.4, 5.4, 1.8, 1.3, "r"), (11, 8.8, 1.9, 1.4, "r"), (6.4, 9.6, 1.9, 1.3, "r")], [(5, 6, "p"), (10, 5, "p"), (11, 8, "p"), (6, 9, "p"), (8, 7, "G"), (3, 8, "G"), (13, 6, "G"), (8, 4, "G")])
def _soupsand():        # a bowl of tomato soup, and half a grilled cheese lying in front: a wide, low triangle with the cheese showing
    g = from_rows(soup("r", "R", [(4, 7, "f"), (5, 7, "f"), (4, 8, "E"), (7, 7, "f"), (8, 7, "f"), (10, 6, "E")])[1:] + ["." * 16])   # the bowl sits a pixel higher, so more soup shows
    g.poly([(2.4, 11), (8.6, 6), (10.4, 6), (16.6, 11)], "k"); g.rect(3, 10, 15, 15, "k")
    g.poly([(4, 11.2), (8.8, 7.4), (10.2, 7.4), (15, 11.2)], "N"); g.poly([(6.4, 11.2), (9.2, 8.6), (9.8, 8.6), (12.6, 11.2)], "n"); g.px(9, 9, "C"); g.px(8, 10, "C"); g.px(11, 10, "C")
    g.rect(4, 11, 14, 11, "m"); g.rect(4, 12, 14, 12, "y"); g.rect(4, 13, 14, 13, "m"); g.rect(4, 14, 14, 14, "N"); g.px(6, 13, "y"); g.px(11, 13, "y"); g.px(11, 14, "y"); return g.rows()
ART["soupSandwich"] = _soupsand()
ART["tomatoToaster"] = recolor(ART["chocToaster"], {"b": "r", "N": "E"}) if "b" in "".join(ART["chocToaster"]) else ART["chocToaster"]
def noodles(extra=(), c="y", d="o", hi="Y"):    # a bowl of loopy noodles
    return bowl(c, d, bits=[(x, y, d) for x, y in [(6, 4), (7, 4), (5, 5), (8, 5), (9, 4), (10, 5), (4, 7), (5, 7), (6, 6), (7, 7), (8, 7), (9, 7), (10, 7), (11, 6), (3, 9), (4, 9), (6, 9), (7, 9), (9, 9), (10, 9), (12, 8)]] + [(x, y, hi) for x, y in [(6, 5), (7, 5), (9, 5), (5, 6), (4, 8), (5, 8), (8, 8), (9, 8), (11, 8)]] + list(extra))
ART["cookedPasta"] = noodles()
ART["butteredNoodles"] = topped(noodles(), [(8, 4.4, 2.4, 1.5, "Y")], [(7, 4, "w"), (8, 4, "w"), (9, 5, "y"), (6, 7, "G"), (10, 7, "G"), (4, 8, "G"), (8, 8, "G")])
ART["spaghetti"] = topped(noodles(), [(8, 4.6, 3.8, 2, "r")], [(4, 7, "r"), (8, 7, "r"), (11, 6, "r"), (7, 4, "E"), (6, 5, "E"), (9, 5, "R"), (10, 5, "R"), (8, 3, "G"), (5, 7, "R"), (8, 6, "r")])
ART["chocPasta"] = topped(noodles(), [(8, 4.6, 3.8, 2, "b")], [(4, 7, "b"), (8, 7, "b"), (11, 6, "b"), (7, 4, "N"), (6, 5, "N"), (9, 5, "D"), (10, 5, "D"), (5, 7, "b"), (8, 6, "b")])
def _mac():             # plump bent elbows in orange cheese, each with two dark cut ends
    g = from_rows(bowl("O", "O")); inside = lambda x, y: y < 10 and g.g[y][x] not in ".k"
    def elbow(x0, y0, up):
        A = ["_YYyy_", "YyyyyO", "yy__yy", "bb__bb"] if up else ["bb__bb", "Yy__yy", "Yyyyyy", "_yyyo_"]
        for dy, r in enumerate(A):
            for dx, c in enumerate(r):
                if c == "_": continue
                x, y = x0 + dx, y0 + dy
                if inside(min(15, x + 1), min(15, y + 1)) and g.g[min(15, y + 1)][min(15, x + 1)] == "O": g.px(x + 1, y + 1, "N")
        for dy, r in enumerate(A):
            for dx, c in enumerate(r):
                if c != "_" and inside(x0 + dx, y0 + dy): g.px(x0 + dx, y0 + dy, "o" if c == "O" else c)
    elbow(5, 2, True); elbow(1, 6, True); elbow(9, 6, True)
    return g.rows()
ART["macCheese"] = _mac()
ART["bakedPasta"] = (lambda g: (g.rect(1, 5, 14, 8, "y"), g.rect(2, 4, 13, 4, "y"), [g.px(x, y, "n") for x, y in [(3, 5), (4, 5), (7, 4), (8, 5), (11, 5), (12, 6), (5, 7), (9, 7), (2, 7), (13, 8)]], [g.px(x, y, "r") for x, y in [(5, 5), (6, 6), (10, 6), (3, 7), (8, 8), (12, 8), (9, 4)]], [g.px(x, y, "Y") for x, y in [(4, 4), (10, 4), (2, 5), (7, 6), (11, 7)]], g.px(7, 7, "G"), g.px(12, 5, "G"),
    g.rect(0, 9, 15, 10, "x"), g.rect(1, 11, 14, 13, "x"), g.rect(1, 13, 14, 13, "X"), g.rect(1, 9, 5, 9, "i"), g.outline())[-1].rows())(G())
ART["noodleSoup"] = soup("r", "R", [(x, y, "y") for x, y in [(4, 7), (5, 7), (6, 8), (7, 8), (8, 7), (9, 7), (10, 8), (11, 7), (5, 9), (6, 6), (7, 6), (9, 9), (10, 6)]] + [(8, 8, "G"), (4, 8, "G"), (11, 8, "G"), (5, 8, "Y"), (9, 8, "Y")])
def _baked(extra=()):   # split down the middle and fluffy
    g = from_rows(_potato("N", "a", "n")); g.ell(8, 6.6, 5, 2.6, "b"); g.ell(8, 6.4, 4.4, 2.2, "u"); g.px(5, 6, "w"); g.px(7, 5, "w"); g.px(10, 6, "w"); g.px(9, 7, "m"); g.px(6, 7, "m")
    for x, y, c in extra: g.px(x, y, c)
    return g.outline().rows()
ART["bakedPotato"] = _baked([(7, 5, "Y"), (8, 5, "Y"), (7, 6, "y"), (8, 6, "y"), (9, 6, "y")])
ART["loadedPotato"] = _baked([(x, y, c) for x, y, c in [(5, 6, "y"), (6, 5, "y"), (7, 5, "O"), (8, 5, "y"), (9, 5, "O"), (10, 6, "y"), (6, 6, "O"), (7, 6, "y"), (8, 6, "y"), (9, 6, "y"), (6, 7, "y"), (9, 7, "O"), (8, 7, "G"), (7, 7, "G"), (4, 8, "y"), (4, 9, "y"), (11, 8, "y"), (11, 7, "y"), (8, 4, "G"), (10, 5, "G")]])
ART["mashedPotato"] = bowl("u", "m", bits=[(7, 4, "y"), (8, 4, "y"), (9, 4, "y"), (7, 5, "o"), (8, 5, "y"), (9, 5, "o"), (8, 6, "y"), (5, 6, "w"), (4, 8, "w"), (6, 8, "w"), (10, 7, "w"), (11, 8, "G"), (6, 5, "G"), (8, 8, "G")])
def _fries(box="r", dark="R", extra=()):
    g = G()
    for x, t in [(3, 4), (5, 2), (7, 3), (9, 1), (11, 3)]: g.rect(x - 1, t - 1, x + 2, 9, "k"); g.rect(x, t, x + 1, 9, "y"); g.rect(x + 1, t, x + 1, 9, "o"); g.px(x, t, "Y")
    g.poly([(2, 7.5), (14, 7.5), (12.6, 15), (3.4, 15)], box); [g.px(x, 7, box) for x in (2, 3, 12, 13)]; g.rect(11, 8, 12, 14, dark); g.rect(7, 10, 8, 12, "w")
    for x, y, c in extra: g.px(x, y, c)
    return g.outline().rows()
ART["fries"] = _fries()
ART["cheeseFries"] = _fries("x", "X", [(x, y, "O") for x, y in [(3, 5), (4, 5), (5, 4), (6, 4), (7, 4), (8, 4), (9, 3), (10, 3), (5, 5), (6, 5), (7, 5), (8, 5), (9, 4), (10, 4), (11, 5), (12, 5), (9, 5), (10, 5), (4, 6), (7, 6), (8, 7), (10, 6), (12, 6), (5, 6)]] + [(5, 4, "Y"), (9, 3, "Y")])
ART["ketchupFries"] = _fries("w", "h", [(x, y, "r") for x, y in [(3, 4), (4, 4), (5, 3), (6, 3), (5, 4), (6, 4), (7, 4), (8, 4), (9, 3), (10, 3), (9, 2), (10, 2), (11, 4), (12, 4), (8, 5), (5, 5), (11, 5), (7, 10), (8, 10), (7, 11), (8, 11), (7, 12), (8, 12)]] + [(5, 3, "E"), (9, 2, "E")])
def _chips():           # a crinkly bag with a chip on the front, and a few chips spilled out beside it
    g = G(); g.rect(3, 1, 11, 13, "r"); g.rect(3, 1, 11, 1, "e"); [g.px(x, 1, "z") for x in (4, 6, 8, 10)]; g.rect(3, 2, 11, 2, "E"); g.rect(3, 12, 11, 12, "R"); g.rect(10, 3, 11, 12, "R"); g.rect(3, 13, 11, 13, "e"); g.px(3, 5, "E"); g.px(3, 6, "E"); g.px(4, 4, "E")
    g.ell(7, 7, 3.4, 2.7, "w"); g.ell(7, 7, 2.6, 1.9, "y"); g.px(6, 6, "Y"); g.px(7, 6, "Y"); g.px(8, 7, "o"); g.px(7, 8, "o"); g.outline()
    for cx, cy, rx, ry in [(12.4, 11, 2.7, 1.7), (9, 13.4, 3.1, 1.6)]: g.ell(cx, cy, rx + .9, ry + .9, "k"); g.ell(cx, cy, rx, ry, "y"); g.px(int(cx - 1), int(cy - 1), "Y"); g.px(int(cx), int(cy - 1), "Y"); g.px(int(cx + 1), int(cy), "n"); g.px(int(cx - 1), int(cy + .6), "o"); g.px(int(cx), int(cy + .6), "o")
    return g.rows()
ART["potatoChips"] = _chips()
ART["hashBrowns"] = (lambda g: ([(g.ell(cx, cy, 6.3, 3.6, "k"), g.ell(cx, cy, 5.5, 2.8, "N"), g.ell(cx, cy - .6, 5.3, 2.2, "n"), [g.px(int(cx + dx), int(cy + dy), c) for dx, dy, c in [(-3, -1, "y"), (-1, -2, "Y"), (1, -1, "y"), (3, -2, "y"), (-2, 0, "a"), (2, 0, "a"), (0, 0, "y"), (4, -1, "a"), (-4, 0, "Y")]]) for cx, cy in [(8, 11), (8, 6.4)]], g.outline())[-1].rows())(G())
ART["potatoSoup"] = soup("f", "c", [(5, 7, "y"), (6, 7, "O"), (9, 7, "y"), (7, 8, "G"), (10, 8, "G"), (8, 6, "G"), (4, 8, "u"), (5, 8, "u"), (11, 7, "O"), (8, 8, "y"), (6, 9, "u")])
def _shakefries():
    g = G()
    for x, t in [(5, 1), (8, 0), (11, 2)]: g.rect(x - 1, t, x + 2, 6, "k"); g.rect(x, t, x + 1, 6, "y"); g.rect(x + 1, t, x + 1, 6, "o"); g.px(x, t, "Y")
    g.ell(8, 6, 5, 2, "k"); g.ell(8, 6.3, 4.2, 1.6, "w"); [g.rect(x, 4, x + 1, 5, "y") for x in (5, 8)]; g.px(11, 5, "y")
    g.poly([(3, 7), (13, 7), (11.4, 14.6), (4.6, 14.6)], "p"); g.shade("p", "P", "right"); g.rect(3, 7, 12, 7, "i"); g.px(5, 9, "w"); g.px(5, 10, "w"); g.px(5, 11, "w"); return g.outline().rows()
ART["shakeFries"] = _shakefries()
ART["potatoPop"] = frosty(topped(_potato("l", "a", "m"), (), [(6, 7, "i"), (9, 8, "i"), (4, 9, "i"), (11, 6, "i")]), 9)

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
