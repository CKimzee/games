"""Builds word-garden/levels.js.

Required words come only from tools/word-garden-words.txt (common words young readers know).
Bonus words (real words that aren't in the puzzle) come from the offline Hunspell English dictionary.
Rude or grown-up words are filtered out of both. They're stored as fingerprints, so no such list is in this repo.
Usage: python3 tools/build-word-levels.py [number of levels]
"""
import hashlib, json, random, re, sys, os
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
BLOCK = set("000e1534df1bda73,00d5797a0a19a56c,0232484f194435a3,041d373554ab13a0,04cc1f543647aded,058546be20608f62,07cf49a563608dee,08ea9c70556259b6,0986acd5e0c99e81,0b5d7f12a951b5cf,0c3be08d85376152,0d26da0d298c9cf8,0f0c5c13f2ff1ab2,10c4303ef01b9c9e,1153ef6d0ddeb857,12ddb32d0f3e219d,13d492d78e5147b8,150a5d982851a533,16c52b12e4e85979,173a3d2f03c8836b,1855264d27cff4c0,188449778b3a076c,18bb8f675d0d5d77,1ace552b9b533322,1ad2de258f41bdc9,1bdac4823f5bb885,1dabdcbcc61d6c53,1ed05eb88f82d117,21d08e145cb79a8b,229772342e517dcf,29da316d9c55d3fe,29f12b6e4c434bf2,2a414e84e51253c1,2a56f0b08f11c9fb,2d0454b6c42b9cdf,3048bdd4b7bb0aa9,30c9931d595c4db9,31b8ae0cc1691bc9,330ebb631e98461e,3532902b3b2a3a4e,3560f39558c8ea4b,387ee28acdc62871,39224a9773fc7afa,399c6eec39803901,3c0ed1f6bb85ddf8,3d49842b46bb7352,3e47d9f96ab26764,41420843811e7cb4,4214c1e2a901e19d,42d0a33ee87f8766,447688db3b269b68,4821a6dd9b04e3ea,49803ebb16b52a3c,4983752ba87c6f05,49b15658abbc6a1f,49d20d68339ba29e,4a5179830c0cac08,4b27a62a030d226a,4d177cfac89b4b72,4d6888a4a4a01b0a,4ec718c59d8f9995,4f6d79ff4b26dd80,4fe7d10dc7900bf9,5163bbea2d3cf846,5190ef31b14ff50b,520e020e79632e91,56157e7e6edabb50,561834d130241bda,57f8df9c01eb7d13,5877db86482cac36,59e7fdde71a6bad2,5cceb1b20b4053c8,5d958c3bfae81bac,60504abd1d9a40fc,6229d8244545ebdd,63c89dcd4080c955,6983ebab7d0b18c2,6e6f609c30428dae,6fa4c1d97c7fb656,701d559e24d015cb,7174f01442d524ca,718470bb0c9ab1bc,725354bcdff81db3,7296e5e04a8026c3,73cbfff081fbdbf5,73fcdf822a709e40,75d5ddd03fce8f86,764f863262f9d9aa,7bc7d20ce476d77d,7beb53a5e7a05973,7ca7cec3bad40b75,7e4b2b81e44f491b,7ea7a7f9e5a3d5cc,843d581fe8178165,84a5cab15b558305,862b1d58f3ef2b5c,86d14c9f26dfba39,8d513985fce063e7,91f3f4f259efd031,9763730b71b84f4a,9836f8e3bea2622e,9b8dd2454f897f61,9ce838d3ebb583c5,a0050993b9257d9f,a0eb143df4a5b464,a256c4d53860065e,a41ac1260479e459,aa265104aec6138f,ab8335a9d5be8e6f,ac47d8372647fa4f,aca731fa6cfbe068,ad18597fdb03e8fd,ad7688cfc966b68b,b013e65b7a22fca4,b0e7a19532039c8b,b130f91756742c0e,b4b6e4da0c2e6286,b6e038a12b7a1010,b6f55247877bd4fc,b703d27e499a4db1,bc46d8f935fd9465,be66b924b0e2bd2a,be68bdb8df7c3af3,c0d5848705c63627,c1f3b06196df4865,c491048f86b3a8c7,cab88a521aac2fae,cff3eecc1b07afd1,d682b98780695b1a,d69f28349c5d6a9d,d6e51a6fb6d03775,d810a5203ba172a5,d87b05ca83fa729b,d8ed4a71f9cd1bf1,dde54de6a3ed024d,e139d37f02cb8db0,e220845f6a3f9c17,e2829d33e962328b,e29ec7ea54417604,e86c5333c7236600,ee16b031d60b899f,f82c522526c6590a,f8a04cb11ad89d0c,fa32df819e50db25,fa86bcbb3fe6e269,fe4c7e8b675161c7,fec1333bd1969cdb,0286f9c97283a974,14cbf07091655024,17f44caea5ec9c1d,20c8689a0261b28d,332079a6682e9f99,3357a334f23368d2,3e7262db9236317b,46d2a570a114aca0,4dec78be5db868e2,639e8043a3dadb49,670693a05e6651b3,71385cf35af10a52,735657a9e57d6895,83b2b89489fff490,94dd55c296596f3a,a68526d35e4f4d98,a9414665cab8995a,af5601aec99dc3aa,c44d614b63c32dc1,cf935babd477332e,d420f7930c5cffda,dae014d71d46e55f,f81123df37759a5f,21d117cb863e25f9,3b575a0a9b7b8d67,435246c6daf77a47,e8947dfa44b57018,fe3f745c4b0325d6,0448bd2567c0fd66,07ca86accd9465e7,1e18918bcb386563,1e1d5fcf7eb9bef0,229772342e517dcf,27ee1fc283e0d79f,29a3204ec4d8b37f,4dc957d6ba5f06fc,5562bdec6c5d00b4,579763a802470da2,5f2ac3015e2def9f,6573d4b9a3b3b7f7,65f1302a0d548530,6b2c615062d32961,6b8794f22c816065,83724f1fa42a734c,8caae2c475996556,8cf616f946d2f836,90cbccc441ae8e71,922bdd5675374f5b,939731ac608aa7c1,9700fc9c79b214f0,98616f7fa81ac231,b7fc4fd283428ef5,ce86832df584a884,d40b74e383289b91,f11dfd74489176f4,f3fef00acf56c9de,f53ca3942e1786b0,f63bf5cff657942f,f7779bb20a6b8ec7,f7bcf1cc403b813f".split(","))
blocked = lambda w: hashlib.sha256(("wg:" + w).encode()).hexdigest()[:16] in BLOCK


def plural(w):
    if re.search(r"[^aeiou]y$", w): return w[:-1] + "ies"
    if re.search(r"(s|x|z|ch|sh)$", w): return w + "es"
    return w + "s"

# ---- dictionary (for bonus words) ----
DICT = set()
for line in open("/usr/share/hunspell/en_US.dic", encoding="utf-8", errors="ignore").read().split("\n")[1:]:
    w, _, flags = line.partition("/")
    if not re.fullmatch(r"[a-z]{3,7}", w): continue   # lowercase only: no names, places or abbreviations
    DICT.add(w)
    if "S" in flags:
        p = plural(w)
        if len(p) <= 7: DICT.add(p)
# Real words the dictionary is missing (the family reports these). They count as bonus words.
EXTRA_WORDS = ["gamer", "gamers"]
DICT.update(w for w in EXTRA_WORDS if 3 <= len(w) <= 7)
DICT = {w for w in DICT if not blocked(w) and not blocked(w.rstrip("s"))}

# Drop abbreviations and other non-words the dictionary lists in lowercase (amt, atm, avg, stdio ...).
# Real words carry grammar flags (plural, -ed, -ing, possessive ...); entries without any are mostly abbreviations.
FLAGS = {}
for line in open("/usr/share/hunspell/en_US.dic", encoding="utf-8", errors="ignore").read().split("\n")[1:]:
    w, _, f = line.partition("/"); FLAGS.setdefault(w, set()).update(f)
REAL_FLAGS = set("MSDGYRTP")
REAL_ANYWAY = set("sped sown lent via ugh psst fab oft ohs rah sans fro loo ere yon".split())   # real words with no flags
ABBREV = set("stdio geog geol ecol econ engin deriv fac inc naut".split())
def stem_flags(w):
    f = set(FLAGS.get(w, set()))
    for stem in (w[:-1] if w.endswith("s") else None, w[:-2] if w.endswith("es") else None, w[:-3] + "y" if w.endswith("ies") else None):
        if stem and "S" in FLAGS.get(stem, set()): f.add("S")
    return f
def junk(w):
    if w in ABBREV: return True
    if w in REAL_ANYWAY or stem_flags(w) & REAL_FLAGS: return False
    return len(w) == 3 or sum(ch in "aeiouy" for ch in w) <= 1

# ---- kid words (the only words a level can require) ----
raw = [w for line in open(os.path.join(HERE, "word-garden-words.txt")) if not line.startswith("#") for w in line.split()]
KIDS = set()
for w in raw:
    if w in DICT: KIDS.add(w)
BASE = set(KIDS)   # the hand-picked words themselves (each level's main word comes from these)
NO_PLURAL = set("""she he his her him you who the was has its our yes yet any all and are but for not how why now too off
out few new old big bad sad mad hot red wet dry odd shy sly ill icy raw low far fat dim lit got had did saw ran won sat met
fed dug hid put let cut hit bit may can tiny busy cozy cute easy lazy dull dark deep fast slow huge mild neat rare ripe rude
safe sure tame vast wild wise much many each also even ever else only once than that them then they this what when were
your into upon very over just been done gone""".split())
for w in list(KIDS):
    p = plural(w)
    if len(w) <= 4 and w not in NO_PLURAL and p in DICT: KIDS.add(p)
KIDS = {w for w in KIDS if not blocked(w)}

def fits(word, letters):
    need, have = Counter(word), Counter(letters)
    return all(have[c] >= n for c, n in need.items())

# ---- crossword layout ----
def place_words(words, rng, max_size=10):
    grid = {}   # (r, c) -> letter
    placed = []
    def can(word, r, c, d):
        dr, dc = (0, 1) if d == "h" else (1, 0)
        cross = 0
        if (r - dr, c - dc) in grid or (r + dr * len(word), c + dc * len(word)) in grid: return -1
        for i, ch in enumerate(word):
            rr, cc = r + dr * i, c + dc * i
            if (rr, cc) in grid:
                if grid[(rr, cc)] != ch: return -1
                cross += 1
            else:   # no side-by-side neighbors (keeps it a proper crossword)
                if (rr + dc, cc + dr) in grid or (rr - dc, cc - dr) in grid: return -1
        return cross
    def bbox(extra=()):
        cells = list(grid) + list(extra)
        rs = [p[0] for p in cells]; cs = [p[1] for p in cells]
        return min(rs), max(rs), min(cs), max(cs)
    first = words[0]
    for i, ch in enumerate(first): grid[(0, i)] = ch
    placed.append((first, 0, 0, "h"))
    for word in words[1:]:
        best = None
        for (pr, pc), gch in list(grid.items()):
            for i, ch in enumerate(word):
                if ch != gch: continue
                for d in "hv":
                    r, c = (pr, pc - i) if d == "h" else (pr - i, pc)
                    x = can(word, r, c, d)
                    if x < 1: continue
                    cells = [(r + (0 if d == "h" else k), c + (k if d == "h" else 0)) for k in range(len(word))]
                    r0, r1, c0, c1 = bbox(cells)
                    if r1 - r0 + 1 > max_size or c1 - c0 + 1 > max_size: continue
                    score = x * 10 - (r1 - r0 + 1) * (c1 - c0 + 1) * 0.3 - abs((r1 - r0) - (c1 - c0)) + rng.random()
                    if not best or score > best[0]: best = (score, r, c, d)
        if best:
            _, r, c, d = best
            for k, ch in enumerate(word): grid[(r + (0 if d == "h" else k), c + (k if d == "h" else 0))] = ch
            placed.append((word, r, c, d))
    r0, r1, c0, c1 = bbox()
    return [(w, r - r0, c - c0, d) for (w, r, c, d) in placed], r1 - r0 + 1, c1 - c0 + 1

# ---- everyday grown-up words (for the 5-, 6- and 7-letter wheels) ----
# Ranked by how common they are, from the "google-10000-english" no-swears list (Josh Kaufman, derived from the Google
# Web Trillion Word Corpus; personal/educational use). The list is not copied into this repo: download it and pass its
# path, e.g. git clone https://github.com/first20hours/google-10000-english
COMMON_PATH = os.environ.get("WG_COMMON", "/home/claude/first20hours/google-10000-english/google-10000-english-no-swears.txt")
RANK = {}
if os.path.exists(COMMON_PATH):
    for i, line in enumerate(open(COMMON_PATH)):
        w = line.strip()
        if w and w not in RANK: RANK[w] = i
# never REQUIRED (still fine as bonus words): abbreviations, names and slang from the web list, plus grown-up topics
# kept out of the puzzle grids (stored as fingerprints, like the blocklist above)
NOT_REQUIRED = set("alt cam docs exec lite mag mil mod para pic pics poly rec ref rev sec spec tel charlie carl peter troy ted ala lat".split())
NOREQ_FP = set("012e43cb61be973c,0227570dbead808e,161b8280b2f74e5b,219938f5d768cd27,2f86e73e13a6f039,350ddecf1d3f6b9c,4883f0ae41d2f844,55efecee629f072c,6cb4b9bed9555217,77a9ee8d80126ae2,85739773171ab130,8a9b2c139d8fdb1e,b0e8cec3cb98ff79,bcff847a7ff60cec,c09303f635281e4e,d1a9d31484e2d284,de23f94e8361797e,e3a5d4ee46f38af5,e7e8309192ab2bf9,f1b5807c82f0681b,fd32d4f2307e82c2".split(","))
not_required = lambda w: w in NOT_REQUIRED or hashlib.sha256(("wg:" + w).encode()).hexdigest()[:16] in NOREQ_FP
COMMON = {w for w in RANK if 3 <= len(w) <= 7 and w in DICT and not junk(w) and not blocked(w) and not not_required(w)}
ADULT = COMMON | KIDS
# 2-letter words count on the 3-letter wheel only
TWO = set("am an as at be by do go he hi if in is it me my no of oh ok on or so to up us we ax ox ha".split())
rank = lambda w: RANK.get(w, 3000 if w in KIDS else 9000)

# ---- wheels: 50 levels for each size, from 3 to 7 letters ----
# 3 and 4 letters use the kid word list; 5-7 use everyday grown-up words. Within a wheel the levels climb:
# more words, longer words, and (for grown-up wheels) less common words later on.
WANT = {3: (2, 3), 4: (3, 5), 5: (4, 6), 6: (5, 7), 7: (6, 9)}
def wheel_levels(L, count, rng):
    pool = (KIDS | TWO) if L == 3 else KIDS if L <= 4 else ADULT
    minlen = 2 if L == 3 else 3
    roots = {}
    for w in (KIDS if L <= 4 else ADULT):
        if len(w) == L: roots.setdefault("".join(sorted(w)), []).append(w)
    cands = []
    for key, ws in roots.items():
        root = min(ws, key=rank)
        subs = sorted({w for w in pool if minlen <= len(w) <= L and fits(w, key)}, key=rank)
        if len(subs) < WANT[L][0]: continue
        cands.append((key, root, subs))
    # order by how hard: easy roots have common words, lots of them
    def hard(c): key, root, subs = c; return sum(rank(w) for w in subs[:WANT[L][1]]) / min(len(subs), WANT[L][1]) + rank(root) * 0.5
    cands.sort(key=hard)
    levels, used_words = [], {}
    n = len(cands)
    for j in range(count):
        lo, hi = WANT[L]
        want = lo + round((hi - lo) * j / max(1, count - 1))
        # walk a window of candidates that moves from easy to hard
        center = int((j / max(1, count - 1)) * (n - 1) * 0.85)
        window = cands[max(0, center - 40): center + 40]
        rng.shuffle(window)
        rest = [c for c in cands if c not in window]
        best = None
        for key, root, subs in window + rest:
            if best and (key, root, subs) in rest and best[0] > -6: break
            if any(l.get("key") == key for l in levels): continue
            others = [w for w in subs if w != root and used_words.get(w, 0) < 2]
            if len(others) + 1 < want: continue
            # common words first; later levels reach further down the list and favor longer words
            reach = 4 + int(j / count * 8)
            pickfrom = others[: want + reach]
            rng.shuffle(pickfrom)
            pickfrom.sort(key=lambda w: (-len(w) if j > count * 0.4 else len(w)))
            pick = [root] + pickfrom[: want + 2]
            lay, rows, cols = place_words(sorted(pick, key=len, reverse=True), rng)
            lay = lay[:want]
            if len(lay) < want: continue
            lay, rows, cols = place_words([w for w, *_ in lay], rng)
            if len(lay) < want or rows > 10 or cols > 10: continue
            score = -abs(rows - cols) - max(rows, cols) * 0.3 + rng.random()
            if not best or score > best[0]: best = (score, key, root, lay, rows, cols)
            if score > -3: break
        if not best and want > lo:
            WANT_TRY = want - 1   # not enough letter sets with that many words: one fewer
            for key, root, subs in cands:
                if any(l.get("key") == key for l in levels): continue
                ws = [root] + [w for w in subs if w != root and used_words.get(w, 0) < 2]
                if len(ws) < WANT_TRY: continue
                lay, rows, cols = place_words(sorted(ws[:WANT_TRY + 2], key=len, reverse=True), rng)
                lay = lay[:WANT_TRY]
                if len(lay) < WANT_TRY: continue
                lay, rows, cols = place_words([w for w, *_ in lay], rng)
                if len(lay) == WANT_TRY and rows <= 10 and cols <= 10: best = (0, key, root, lay, rows, cols); break
        if not best: raise SystemExit(f"{L}-letter wheel: ran out of puzzles at level {j + 1}")
        _, key, root, lay, rows, cols = best
        req = {w for w, *_ in lay}
        for w in req: used_words[w] = used_words.get(w, 0) + 1
        bonus = bonus_for(key, req, two=(L == 3))
        every = (KIDS | TWO) if L <= 4 else ADULT
        letters = list(root)
        while "".join(letters) == root or (L == 3 and "".join(letters) in req): rng.shuffle(letters)
        levels.append({"key": key, "l": "".join(letters), "w": [[w, r, c, d] for w, r, c, d in lay], "rows": rows, "cols": cols, "b": bonus, "k": sum(w in every for w in bonus)})
        print(f"{L}-letter L{j + 1}: {root.upper():8} {rows}x{cols} words: {', '.join(w for w, *_ in lay)}  (+{len(bonus)} bonus, {levels[-1]['k']} everyday)")
    for l in levels: del l["key"]
    return levels

def bonus_for(letters, req, two=False):
    out = {w for w in DICT if len(w) >= 3 and fits(w, letters) and w not in req and (w in KIDS or not junk(w))}
    if two: out |= {w for w in TWO if fits(w, letters) and w not in req}
    return sorted(out)

HEADER = ("// Word Garden levels, made by tools/build-word-levels.py: 50 levels for each wheel size (3 to 7 letters).\n"
          "// l: letters, w: [word, row, col, h/v], b: bonus words (real words not in the puzzle), k: how many bonus words are everyday words.\n"
          "const LEVELS = ")

if __name__ == "__main__":
    if not RANK: raise SystemExit("everyday-word list not found: set WG_COMMON to google-10000-english-no-swears.txt")
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 50
    rng = random.Random(2027)
    out = {str(L): wheel_levels(L, count, rng) for L in range(3, 8)}
    path = os.path.join(HERE, "../word-garden/levels.js")
    body = "{\n" + ",\n".join(f'"{L}": [\n' + ",\n".join(json.dumps(l, separators=(",", ":")) for l in lv) + "\n]" for L, lv in out.items()) + "\n};\n"
    open(path, "w").write(HEADER + body)
    print("wrote", sum(len(v) for v in out.values()), "levels")
