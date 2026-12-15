// Builds levels.js for Color Pipes (run with: node tools/build-levels.js).
// For each level it searches for a puzzle with the planned number of "go around" moments (traps):
// it reshapes the hidden solution path and moves where the colors split, keeping changes that add traps.
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "puzzles.js"), "utf8");
const PUZZLES = new Function(src + "; return PUZZLES;")();
const { spec, traps, neighbors } = PUZZLES;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Planned traps per level.
function target(L) {
  if (L <= 5) return 0;
  if (L <= 9) return 1;
  if (L <= 15) return L % 2 === 0 ? 2 : 1;
  if (L <= 20) return 2;
  if (L <= 30) return L % 2 === 0 ? 3 : 2;
  return [2, 4, 3, 5, 3, 4, 2, 5][L % 8];
}

function serpentine(n) { const p = []; for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) p.push(y * n + (y % 2 ? n - 1 - i : i)); return p; }
function backbite(p, n, r) {
  if (r() < 0.5) p = p.slice().reverse();
  const end = p[p.length - 1], prev = p[p.length - 2];
  const opts = neighbors(end, n).filter(v => v !== prev);
  const v = opts[Math.floor(r() * opts.length)], i = p.indexOf(v);
  return p.slice(0, i + 1).concat(p.slice(i + 1).reverse());
}
const adj = (a, b, n) => neighbors(a, n).includes(b);
function cut(p, lens) { const out = []; let at = 0; for (const L of lens) { out.push(p.slice(at, at + L)); at += L; } return out; }
function score(n, pieces) {
  const dots = pieces.map(q => [q[0], q[q.length - 1]]);
  if (dots.some(([a, b]) => adj(a, b, n))) return -1;   // matching dots never start side by side
  return traps(n, dots);
}
function randomLens(n, colors, r) { const lens = Array(colors).fill(3); for (let left = n * n - 3 * colors; left > 0; left--) lens[Math.floor(r() * colors)]++; return lens; }

function search(L, budget) {
  const { n, colors } = spec(L), want = target(L), r = rng(L * 7919 + 101);
  let best = null, bestS = -2;
  for (let restart = 0; restart < 12 && bestS < want; restart++) {
    let p = serpentine(n); for (let i = 0; i < n * n * 40; i++) p = backbite(p, n, r);
    let lens = randomLens(n, colors, r), s = score(n, cut(p, lens));
    for (let it = 0; it < budget && s < want; it++) {
      let p2 = p, lens2 = lens.slice();
      const m = r();
      if (m < 0.45) { const k = 1 + Math.floor(r() * 4); for (let i = 0; i < k; i++) p2 = backbite(p2, n, r); }
      else if (m < 0.85) { const i = Math.floor(r() * colors), j = Math.floor(r() * colors), d = 1 + Math.floor(r() * 3); if (i !== j && lens2[i] - d >= 3) { lens2[i] -= d; lens2[j] += d; } }
      else lens2 = randomLens(n, colors, r);
      const s2 = score(n, cut(p2, lens2));
      if (s2 >= s) { p = p2; lens = lens2; s = s2; }          // keep changes that don't lose traps
      if (s > bestS) { bestS = s; best = cut(p, lens); }
    }
  }
  // shuffle which color goes with which piece
  const order = best.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { n, solution: order.map(i => best[i]), traps: bestS, want };
}

if (require.main === module) {
  const upto = +(process.argv[2] || 200), budget = +(process.argv[3] || 3000);
  const out = [], t0 = Date.now(), short = [];
  for (let L = 1; L <= upto; L++) {
    const z = search(L, budget);
    out.push([z.n, z.solution, z.traps]);
    if (z.traps < z.want) short.push(`${L}:${z.traps}/${z.want}`);
    if (L % 10 === 0) process.stderr.write(`built ${L} levels (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
  }
  const body = "// Levels 1-" + upto + ", built ahead of time by tools/build-levels.js so they load instantly.\n" +
    "// Each entry: [board size, solution pipes (one list of squares per color), go-around moments]\nconst LEVELS = " + JSON.stringify(out) + ";\n";
  fs.writeFileSync(path.join(__dirname, "..", "levels.js"), body);
  console.log(`wrote ${upto} levels in ${((Date.now() - t0) / 1000).toFixed(0)}s; below target: ${short.join(" ") || "none"}`);
}
module.exports = { search, target };
