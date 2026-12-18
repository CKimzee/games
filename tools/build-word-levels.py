"""Builds word-garden/levels.js.

Required words come only from tools/word-garden-words.txt (common words young readers know).
Bonus words (real words that aren't in the puzzle) come from the offline Hunspell English dictionary.
Rude or grown-up words are filtered out of both. They're stored as fingerprints, so no such list is in this repo.
Usage: python3 tools/build-word-levels.py [number of levels]
"""
import hashlib, json, random, re, sys, os
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
BLOCK = set("000e1534df1bda73,00d5797a0a19a56c,0232484f194435a3,041d373554ab13a0,04cc1f543647aded,058546be20608f62,07cf49a563608dee,08ea9c70556259b6,0986acd5e0c99e81,0b5d7f12a951b5cf,0c3be08d85376152,0d26da0d298c9cf8,0f0c5c13f2ff1ab2,10c4303ef01b9c9e,1153ef6d0ddeb857,12ddb32d0f3e219d,13d492d78e5147b8,150a5d982851a533,16c52b12e4e85979,173a3d2f03c8836b,1855264d27cff4c0,188449778b3a076c,18bb8f675d0d5d77,1ace552b9b533322,1ad2de258f41bdc9,1bdac4823f5bb885,1dabdcbcc61d6c53,1ed05eb88f82d117,21d08e145cb79a8b,229772342e517dcf,29da316d9c55d3fe,29f12b6e4c434bf2,2a414e84e51253c1,2a56f0b08f11c9fb,2d0454b6c42b9cdf,3048bdd4b7bb0aa9,30c9931d595c4db9,31b8ae0cc1691bc9,330ebb631e98461e,3532902b3b2a3a4e,3560f39558c8ea4b,387ee28acdc62871,39224a9773fc7afa,399c6eec39803901,3c0ed1f6bb85ddf8,3d49842b46bb7352,3e47d9f96ab26764,41420843811e7cb4,4214c1e2a901e19d,42d0a33ee87f8766,447688db3b269b68,4821a6dd9b04e3ea,49803ebb16b52a3c,4983752ba87c6f05,49b15658abbc6a1f,49d20d68339ba29e,4a5179830c0cac08,4b27a62a030d226a,4d177cfac89b4b72,4d6888a4a4a01b0a,4ec718c59d8f9995,4f6d79ff4b26dd80,4fe7d10dc7900bf9,5163bbea2d3cf846,5190ef31b14ff50b,520e020e79632e91,56157e7e6edabb50,561834d130241bda,57f8df9c01eb7d13,5877db86482cac36,59e7fdde71a6bad2,5cceb1b20b4053c8,5d958c3bfae81bac,60504abd1d9a40fc,6229d8244545ebdd,63c89dcd4080c955,6983ebab7d0b18c2,6e6f609c30428dae,6fa4c1d97c7fb656,701d559e24d015cb,7174f01442d524ca,718470bb0c9ab1bc,725354bcdff81db3,7296e5e04a8026c3,73cbfff081fbdbf5,73fcdf822a709e40,75d5ddd03fce8f86,764f863262f9d9aa,7bc7d20ce476d77d,7beb53a5e7a05973,7ca7cec3bad40b75,7e4b2b81e44f491b,7ea7a7f9e5a3d5cc,843d581fe8178165,84a5cab15b558305,862b1d58f3ef2b5c,86d14c9f26dfba39,8d513985fce063e7,91f3f4f259efd031,9763730b71b84f4a,9836f8e3bea2622e,9b8dd2454f897f61,9ce838d3ebb583c5,a0050993b9257d9f,a0eb143df4a5b464,a256c4d53860065e,a41ac1260479e459,aa265104aec6138f,ab8335a9d5be8e6f,ac47d8372647fa4f,aca731fa6cfbe068,ad18597fdb03e8fd,ad7688cfc966b68b,b013e65b7a22fca4,b0e7a19532039c8b,b130f91756742c0e,b4b6e4da0c2e6286,b6e038a12b7a1010,b6f55247877bd4fc,b703d27e499a4db1,bc46d8f935fd9465,be66b924b0e2bd2a,be68bdb8df7c3af3,c0d5848705c63627,c1f3b06196df4865,c491048f86b3a8c7,cab88a521aac2fae,cff3eecc1b07afd1,d682b98780695b1a,d69f28349c5d6a9d,d6e51a6fb6d03775,d810a5203ba172a5,d87b05ca83fa729b,d8ed4a71f9cd1bf1,dde54de6a3ed024d,e139d37f02cb8db0,e220845f6a3f9c17,e2829d33e962328b,e29ec7ea54417604,e86c5333c7236600,ee16b031d60b899f,f82c522526c6590a,f8a04cb11ad89d0c,fa32df819e50db25,fa86bcbb3fe6e269,fe4c7e8b675161c7,fec1333bd1969cdb,0286f9c97283a974,14cbf07091655024,17f44caea5ec9c1d,20c8689a0261b28d,332079a6682e9f99,3357a334f23368d2,3e7262db9236317b,46d2a570a114aca0,4dec78be5db868e2,639e8043a3dadb49,670693a05e6651b3,71385cf35af10a52,735657a9e57d6895,83b2b89489fff490,94dd55c296596f3a,a68526d35e4f4d98,a9414665cab8995a,af5601aec99dc3aa,c44d614b63c32dc1,cf935babd477332e,d420f7930c5cffda,dae014d71d46e55f,f81123df37759a5f".split(","))
blocked = lambda w: hashlib.sha256(("wg:" + w).encode()).hexdigest()[:16] in BLOCK

HEADER = "// Word Garden levels, made by tools/build-word-levels.py.\n// l: letters, w: [word, row, col, h/v], b: bonus words (real words not in the puzzle), k: how many of them are on the kid word list.\nconst LEVELS = [\n"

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

# ---- levels: letters grow from 4 to 7, more words to find ----
def spec(n):
    if n <= 6:  return 4, 3
    if n <= 15: return 5, 4
    if n <= 30: return 5 if n % 2 else 6, 5
    if n <= 45: return 6, 6
    return 7, 7

def bonus_for(letters, req):
    return sorted(w for w in DICT if len(w) >= 3 and fits(w, letters) and w not in req and (w in KIDS or not junk(w)))

def build(count):
    rng = random.Random(2026)
    used = set(); levels = []
    for n in range(1, count + 1):
        L, want = spec(n)
        roots = sorted(w for w in BASE if len(w) == L and "".join(sorted(w)) not in used)
        rng.shuffle(roots)
        best = None
        for root in roots[:400]:
            subs = sorted({w for w in KIDS if len(w) >= 3 and fits(w, root)}, key=lambda w: (-len(w), w))
            if len(subs) < want: continue
            # the root word plus a mix of shorter words, shortest ones favored for young readers
            others = [w for w in subs if w != root]
            rng.shuffle(others); others.sort(key=lambda w: len(w))
            pick = [root] + others[: want + 3]
            lay, rows, cols = place_words(sorted(pick, key=len, reverse=True), rng)
            lay = lay[: want + (1 if n > 30 else 0)]
            if len(lay) < want: continue
            # re-place just the chosen words so the grid stays tidy
            lay, rows, cols = place_words([w for w, *_ in lay], rng)
            if len(lay) < want: continue
            score = len(lay) * 3 - abs(rows - cols) - max(rows, cols) * 0.2 + rng.random()
            if not best or score > best[0]: best = (score, root, lay, rows, cols)
            if len(lay) >= want and rows <= 9 and cols <= 9 and score > want * 3 - 4: break
        _, root, lay, rows, cols = best
        used.add("".join(sorted(root)))
        req = {w for w, *_ in lay}
        bonus = bonus_for(root, req)
        letters = list(root)
        while "".join(letters) == root: rng.shuffle(letters)
        levels.append({"l": "".join(letters), "w": [[w, r, c, d] for w, r, c, d in lay], "rows": rows, "cols": cols, "b": bonus, "k": sum(w in KIDS for w in bonus)})
        print(f"L{n}: {root.upper():8} {rows}x{cols} words: {', '.join(w for w,*_ in lay)}  (+{len(bonus)} bonus)")
    return levels

def refresh(path):
    src = open(path).read(); i0 = src.index("const LEVELS = [") + len("const LEVELS = ")
    lv = json.loads(src[i0:src.rindex("]") + 1])
    for L in lv:
        req = {w for w, *_ in L["w"]}
        L["b"] = bonus_for(L["l"], req); L["k"] = sum(w in KIDS for w in L["b"])
    return lv

if __name__ == "__main__" and len(sys.argv) > 1 and sys.argv[1] == "refresh":
    out = os.path.join(HERE, "../word-garden/levels.js")
    lv = refresh(out)
    open(out, "w").write(HEADER + ",\n".join(json.dumps(l, separators=(",", ":")) for l in lv) + "\n];\n")
    print("refreshed bonus words for", len(lv), "levels")
    sys.exit(0)

if __name__ == "__main__":
    lv = build(int(sys.argv[1]) if len(sys.argv) > 1 else 60)
    out = os.path.join(HERE, "../word-garden/levels.js")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w").write(HEADER + ",\n".join(json.dumps(l, separators=(",", ":")) for l in lv) + "\n];\n")
    print("kid words:", len(KIDS), "| dictionary words:", len(DICT))
