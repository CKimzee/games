// Picks Garage Getaway levels from puzzle pools made by tools/gg-search.c, by difficulty ramp and quality score.
// Usage: node tools/gg-assemble.js <pool dir>   (pool files are named t1a.jsonl, t2b.jsonl, ... by stage)
// Every pick is re-checked with the game's own solver. Writes garage-getaway/levels.js.
const fs = require("fs"), path = require("path");
const GG = require("../garage-getaway/engine.js"), Q = require("./gg-quality.js");
const { unusedGates } = require("./build-garage-levels.js");

// Stages: levels, pool prefix, fewest-moves ramp (from, to), and a breather every 10th level
const STAGES = [
  { first: 1,   last: 6,   pool: "t1", from: 2,  to: 7 },
  { first: 7,   last: 16,  pool: "t2", from: 5,  to: 12 },
  { first: 17,  last: 28,  pool: "t3", from: 7,  to: 16 },
  { first: 29,  last: 47,  pool: "t4", from: 8,  to: 20 },
  { first: 48,  last: 100, pool: "t5", from: 15, to: 26, breather: 3, firstNeeds: L => L.g.length === 3 },
  { first: 101, last: 200, pool: "t6", also: "t5", from: 20, to: 32, breather: 4 }
];

// Mirror images and turns of a layout, with colors swapped around: same puzzle difficulty, different look.
function transform(L, t, R) {
  const n = L.n; let v = L.v.map(x => x.slice()), g = L.g.slice();
  if (t & 1) { // turn sideways (swap rows and columns)
    v = v.map(([col, len, h, r, c]) => [col, len, h ? 0 : 1, c, r]);
    g = g.map(x => ({ L: "T", R: "B", T: "L", B: "R" })[x[0]] + x.slice(1));
  }
  if (t & 2) { // mirror left-right
    v = v.map(([col, len, h, r, c]) => [col, len, h, r, h ? n - len - c : n - 1 - c]);
    g = g.map(x => (x[0] === "L" ? "R" + x.slice(1) : x[0] === "R" ? "L" + x.slice(1) : x[0] + (n - 1 - +x.slice(1))));
  }
  if (t & 4) { // mirror top-bottom
    v = v.map(([col, len, h, r, c]) => [col, len, h, h ? n - 1 - r : n - len - r, c]);
    g = g.map(x => (x[0] === "T" ? "B" + x.slice(1) : x[0] === "B" ? "T" + x.slice(1) : x[0] + (n - 1 - +x.slice(1))));
  }
  const perm = [0, 1, 2, 3, 4, 5].sort(() => R() - 0.5);
  v = v.map(([col, ...rest]) => [col >= 0 ? perm[col] : col, ...rest]);
  const out = { ...L, g, v };
  if (L.q) out.q = L.q.map(c => perm[c]);
  out.v.sort((a, b) => (b[0] >= 0) - (a[0] >= 0) || a[3] - b[3] || a[4] - b[4]);
  return out;
}
let seedR = 12345; const R = () => { seedR = (seedR * 1103515245 + 12345) & 0x7fffffff; return seedR / 0x80000000; };
const dir = process.argv[2];
const files = fs.readdirSync(dir).filter(f => f.endsWith(".jsonl"));
const seen = new Set(), pools = {};
let checked = 0, rejected = 0;
for (const f of files) {
  const prefix = f.slice(0, 2), variant = f.slice(0, 3);
  for (const line of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) {
    if (!line.trim()) continue;
    const L = JSON.parse(line); delete L.states; const h = L.h; delete L.h;
    const k = JSON.stringify([L.g, L.v, L.q]); if (seen.has(k)) continue; seen.add(k);
    checked++;
    const a = Q.analyze(L, 300000);
    if (!a || a.moves !== h || a.hardestMoves !== h || !a.minimal || unusedGates(L).length || Q.lockedLine(L)) { rejected++; continue; }
    L.p = h;
    const base = checked;
    (pools[prefix] = pools[prefix] || []).push({ L, variant, moves: h, score: a.score, q: a, base, copy: 0 });
    // one mirrored/turned copy of each (two for the rare hard ones), used only if needed
    for (let c = 1; c <= (h >= 22 ? 2 : 1); c++) {
      const T = transform(L, 1 + Math.floor(R() * 7), R); T.p = h;
      pools[prefix].push({ L: T, variant, moves: h, score: a.score - 0.5, q: a, base, copy: c });
    }
  }
}
console.log(`checked ${checked}, rejected ${rejected}`);
for (const p in pools) {
  const byMoves = {}; pools[p].forEach(c => { byMoves[c.moves] = (byMoves[c.moves] || 0) + 1; });
  console.log(p, pools[p].length, JSON.stringify(byMoves));
}

const levels = [], report = [], baseUse = new Map(); let copies = 0;
for (const S of STAGES) {
  const pool = (pools[S.pool] || []).concat(S.also ? (pools[S.also] || []).filter(c => c.moves >= S.from) : []), used = new Set(), variants = [...new Set(pool.map(c => c.variant))].sort();
  const n = S.last - S.first + 1;
  for (let j = 0; j < n; j++) {
    const lvl = S.first + j;
    let target = Math.round(S.from + (S.to - S.from) * j / Math.max(1, n - 1));
    if (S.breather && j > 0 && lvl % 10 === 0) target -= S.breather;
    const want = variants.length ? variants[j % variants.length] : null;
    const ok = c => !used.has(c) && (j > 0 || !S.firstNeeds || S.firstNeeds(c.L)) &&
      (baseUse.get(c.base) || []).every(at => Math.abs(at - lvl) >= 20) && (baseUse.get(c.base) || []).length < 3;
    let pick = null;
    for (let d = 0; d <= 12 && !pick; d++) {
      for (const t of d ? [target - d, target + d] : [target]) {
        const cands = pool.filter(c => ok(c) && c.moves === t);
        if (!cands.length) continue;
        const pref = cands.filter(c => c.variant === want), list = pref.length ? pref : cands;
        pick = list.reduce((a, b) => (b.score > a.score ? b : a));
        break;
      }
    }
    if (!pick) throw new Error(`level ${lvl}: nothing near ${target} moves`);
    used.add(pick); baseUse.set(pick.base, (baseUse.get(pick.base) || []).concat(lvl)); if (pick.copy) copies++;
    if (GG.count(pick.L, 800000) !== pick.moves) throw new Error(`level ${lvl}: solver disagrees`);
    levels.push(pick.L);
    report.push({ level: lvl, target, moves: pick.moves, score: +pick.score.toFixed(1), variant: pick.variant, cars: pick.L.v.length, copy: pick.copy, ...pick.q });
  }
}
fs.writeFileSync(path.join(__dirname, "../garage-getaway/levels.js"),
  "// Garage Getaway levels, made by tools/gg-search.c + tools/gg-assemble.js. Every one is checked; p = fewest moves.\nconst LEVELS = [\n" + levels.map(l => JSON.stringify(l)).join(",\n") + "\n];\n");
fs.writeFileSync("/tmp/gg-report.json", JSON.stringify(report));
console.log("mirrored/turned copies used:", copies);
report.forEach(r => console.log(`L${r.level}: ${r.moves} moves (aim ${r.target}) score ${r.score} ${r.variant} cars ${r.cars}${r.copy ? " (copy)" : ""}`));
