// Picks Garage Getaway levels from puzzle pools made by tools/gg-search.c, by difficulty ramp and quality score.
// Usage: node tools/gg-assemble.js <pool dir> [<more pool dirs>...]   (pool files: t4a.jsonl, t5b.jsonl, z6a.jsonl, ...)
// Levels 1-28 are kept as they are. Every pick is re-checked with the game's own solver. Writes garage-getaway/levels.js.
//
// Line order is the heart of the later levels:
//   gap       = how many extra moves the line forces (fewest moves with the line minus without it); levels need gap >= 1 from 31 on
//   trapExits = tempting exits at the start that are wrong turns (rewarded)
//   freeParks = forced waiting-spot parks of a car that was free from the start (no puzzle to them; penalized after level 33)
//   no-spot levels (exact line order) are scheduled at NO_SPOT_LEVELS
//   decoys    = from level 60, some levels get one parked car that doesn't matter, placed where it's tempting to move
const fs = require("fs"), path = require("path");
const GG = require("../garage-getaway/engine.js"), Q = require("./gg-quality.js");
const { unusedGates } = require("./build-garage-levels.js");

const KEEP = 28;
const NO_SPOT_LEVELS = [125, 135, 145, 155, 165, 175, 185, 195];
const STAGES = [
  { first: 29,  last: 47,  pool: ["t4"], from: 8,  to: 20 },
  { first: 48,  last: 100, pool: ["t5"], from: 15, to: 26, breather: 3, firstNeeds: L => L.g.length === 3 },
  { first: 101, last: 200, pool: ["t6"], also: ["t5"], from: 20, to: 30, breather: 4 }
];

const dirs = process.argv.slice(2);
const levelsFile = path.join(__dirname, "../garage-getaway/levels.js");
const CURRENT = eval(fs.readFileSync(levelsFile, "utf8").replace("const LEVELS = ", "(").replace(/;\s*$/, ")"));

// Mirror images and turns of a layout, with colors swapped around: same difficulty, different look.
function transform(L, t, R) {
  const n = L.n; let v = L.v.map(x => x.slice()), g = L.g.slice();
  if (t & 1) { v = v.map(([col, len, h, r, c]) => [col, len, h ? 0 : 1, c, r]); g = g.map(x => ({ L: "T", R: "B", T: "L", B: "R" })[x[0]] + x.slice(1)); }
  if (t & 2) { v = v.map(([col, len, h, r, c]) => [col, len, h, r, h ? n - len - c : n - 1 - c]); g = g.map(x => (x[0] === "L" ? "R" + x.slice(1) : x[0] === "R" ? "L" + x.slice(1) : x[0] + (n - 1 - +x.slice(1)))); }
  if (t & 4) { v = v.map(([col, len, h, r, c]) => [col, len, h, h ? n - 1 - r : n - len - r, c]); g = g.map(x => (x[0] === "T" ? "B" + x.slice(1) : x[0] === "B" ? "T" + x.slice(1) : x[0] + (n - 1 - +x.slice(1)))); }
  const perm = [0, 1, 2, 3, 4, 5].sort(() => R() - 0.5);
  v = v.map(([col, ...rest]) => [col >= 0 ? perm[col] : col, ...rest]);
  const out = { ...L, g, v };
  if (L.q) out.q = L.q.map(c => perm[c]);
  out.v.sort((a, b) => (b[0] >= 0) - (a[0] >= 0) || a[3] - b[3] || a[4] - b[4]);
  return out;
}
let seedR = 12345; const R = () => { seedR = (seedR * 1103515245 + 12345) & 0x7fffffff; return seedR / 0x80000000; };
const gapOf = L => (L.o ? L.p - GG.count({ ...L, o: 0 }, 800000) : 0);

// ---------- read and check the pools ----------
const seen = new Set(), pools = {};
let checked = 0, rejected = 0;
for (const dir of dirs) for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".jsonl"))) {
  const prefix = f.slice(0, 2), variant = dir + "/" + f.slice(0, 3);
  if (!["t4", "t5", "t6", "z6"].includes(prefix)) continue;
  for (const line of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) {
    if (!line.trim()) continue;
    const L = JSON.parse(line); delete L.states; delete L.gap; const h = L.h; delete L.h;
    if (!L.o) continue;
    const k = JSON.stringify([L.g, L.v, L.q, L.s]); if (seen.has(k)) continue; seen.add(k);
    checked++;
    const a = Q.analyze(L, 300000);
    if (!a || a.moves !== h || a.hardestMoves !== h || !a.minimal || unusedGates(L).length || Q.lockedLine(L)) { rejected++; continue; }
    L.p = h;
    const gap = gapOf(L), base = checked;
    const c = { L, variant, moves: h, gap, q: a, base, copy: 0 };
    (pools[prefix] = pools[prefix] || []).push(c);
    for (let n = 1; n <= (h >= 22 || prefix === "z6" ? 2 : 1); n++) {
      const T = transform(L, 1 + Math.floor(R() * 7), R); T.p = h;
      pools[prefix].push({ ...c, L: T, copy: n });
    }
  }
}
console.log(`checked ${checked}, rejected ${rejected}`);
for (const p in pools) {
  const byMoves = {}; pools[p].filter(c => !c.copy).forEach(c => { byMoves[c.moves] = (byMoves[c.moves] || 0) + 1; });
  console.log(p, pools[p].filter(c => !c.copy).length, "with gap>=1:", pools[p].filter(c => !c.copy && c.gap >= 1).length, JSON.stringify(byMoves));
}

function scoreFor(c, lvl) {
  const q = c.q;
  let s = Q.score(q) + 1.2 * Math.min(c.gap, 6) + 1.5 * Math.min(q.trapExits, 2);
  if (lvl > 33) s -= 7 * q.freeParks;
  if (c.copy) s -= 0.5;
  return s;
}

// ---------- decoys: a parked car that doesn't change the puzzle, placed where it's tempting to move ----------
function addDecoy(L) {
  const n = L.n, occ = new Set();
  L.v.forEach(v => { for (let j = 0; j < v[1]; j++) occ.add(v[2] ? v[3] * n + v[4] + j : (v[3] + j) * n + v[4]); });
  const gap0 = gapOf(L), spots = [];
  for (const len of [2, 3]) for (const h of [0, 1]) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const cells = []; for (let j = 0; j < len; j++) cells.push(h ? [r, c + j] : [r + j, c]);
    if (cells.some(([rr, cc]) => rr >= n || cc >= n || occ.has(rr * n + cc))) continue;
    // next to a colored car
    const near = L.v.some(v => v[0] >= 0 && cells.some(([rr, cc]) => { for (let j = 0; j < v[1]; j++) { const vr = v[2] ? v[3] : v[3] + j, vc = v[2] ? v[4] + j : v[4]; if (Math.abs(vr - rr) + Math.abs(vc - cc) === 1) return true; } return false; }));
    if (near) spots.push([-1, len, h, r, c]);
  }
  spots.sort(() => R() - 0.5);
  for (const d of spots.slice(0, 120)) {
    const T = { ...L, v: L.v.concat([d]) };
    if (Q.lockedLine(T) || GG.count(T, 800000) !== L.p) continue;
    const a = Q.analyze(T, 300000); if (!a || a.hardestMoves !== L.p) continue;
    if (gapOf(T) !== gap0) continue;
    const r = GG.range(T, GG.start(T), T.v.length - 1); if (r.max === r.min) continue; // it has to look movable
    return T;
  }
  return null;
}

// ---------- pick the levels ----------
const levels = CURRENT.slice(0, KEEP), report = [], baseUse = new Map();
let copies = 0, decoys = 0;
for (const S of STAGES) {
  const pool = [].concat(...S.pool.map(p => pools[p] || []), ...(S.also || []).map(p => (pools[p] || []).filter(c => c.moves >= S.from)));
  const used = new Set(), variants = [...new Set(pool.map(c => c.variant))].sort(), n = S.last - S.first + 1;
  for (let j = 0; j < n; j++) {
    const lvl = S.first + j, noSpot = NO_SPOT_LEVELS.includes(lvl);
    let target = Math.round(S.from + (S.to - S.from) * j / Math.max(1, n - 1));
    if (S.breather && j > 0 && lvl % 10 === 0) target -= S.breather;
    const list0 = noSpot ? (pools.z6 || []) : pool;
    const want = variants.length ? variants[j % variants.length] : null;
    const needGap = lvl >= 31 ? (lvl >= 120 ? 2 : 1) : 0;
    const ok = c => !used.has(c) && (j > 0 || !S.firstNeeds || S.firstNeeds(c.L)) &&
      (baseUse.get(c.base) || []).every(at => Math.abs(at - lvl) >= 20) && (baseUse.get(c.base) || []).length < 3;
    let pick = null;
    for (const gapNeed of [needGap, Math.min(needGap, 1), 0]) {
      for (let d = 0; d <= 12 && !pick; d++) {
        for (const t of d ? [target - d, target + d] : [target]) {
          const cands = list0.filter(c => ok(c) && c.moves === t && c.gap >= gapNeed);
          if (!cands.length) continue;
          const pref = noSpot ? cands : cands.filter(c => c.variant === want), list = pref.length ? pref : cands;
          pick = list.reduce((a, b) => (scoreFor(b, lvl) > scoreFor(a, lvl) ? b : a));
          break;
        }
      }
      if (pick) break;
    }
    if (!pick) throw new Error(`level ${lvl}: nothing near ${target} moves`);
    used.add(pick); baseUse.set(pick.base, (baseUse.get(pick.base) || []).concat(lvl)); if (pick.copy) copies++;
    let L = pick.L;
    if (lvl >= 60 && lvl % 2 === 1) { const D = addDecoy(L); if (D) { L = D; decoys++; } }
    if (GG.count(L, 800000) !== pick.moves) throw new Error(`level ${lvl}: solver disagrees`);
    levels.push(L);
    report.push({ level: lvl, target, moves: pick.moves, gap: pick.gap, score: +scoreFor(pick, lvl).toFixed(1), spots: L.s, colors: L.q.length, cars: L.v.length, copy: pick.copy, decoy: L !== pick.L, ...pick.q });
  }
}
if (levels.length !== 200) throw new Error("expected 200 levels, got " + levels.length);
fs.writeFileSync(levelsFile,
  "// Garage Getaway levels, made by tools/build-garage-levels.js (1-28) and tools/gg-search.c + tools/gg-assemble.js (29-200).\n// Every one is checked; p = fewest moves.\nconst LEVELS = [\n" + levels.map(l => JSON.stringify(l)).join(",\n") + "\n];\n");
fs.writeFileSync("/tmp/gg-report2.json", JSON.stringify(report));
console.log("mirrored/turned copies used:", copies, "decoys added:", decoys);
report.forEach(r => console.log(`L${r.level}: ${r.moves} moves (aim ${r.target}) line adds ${r.gap} | spots ${r.spots} colors ${r.colors} | traps ${r.trapExits} freeParks ${r.freeParks} | score ${r.score}${r.copy ? " (copy)" : ""}${r.decoy ? " +decoy" : ""}`));
