// Builds garage-getaway/levels.js: every level is checked by the solver, and its fewest-moves count is stored.
// Usage: node tools/build-garage-levels.js [first] [last] [out.json]   (default: all 200 levels -> garage-getaway/levels.js)
// Same level number always gives the same puzzle (seeded), so it can be re-run safely.
const GG = require("../garage-getaway/engine.js");
const fs = require("fs"), path = require("path");

const N = 6;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// The game in stages. Each stage makes a pool of extra puzzles (each pushed as hard as the builder can),
// then they are sorted easiest to hardest and spread across that stage's levels.
const TIERS = [
  { first: 1,   last: 6,   pool: 8,   ms: 800,  spread: true, feat: i => ({ gates: 1, colors: 1, order: 0, spots: 0, target: 3 + Math.round(i * 5 / 7) }) },
  { first: 7,   last: 16,  pool: 11,  ms: 1000, spread: true, feat: i => ({ gates: 1, colors: 2, order: 0, spots: 0, target: 7 + Math.round(i * 6 / 10) }) },
  { first: 17,  last: 28,  pool: 15,  ms: 1800, spread: true, feat: i => ({ gates: 2, colors: i % 2 ? 3 : 2, order: 0, spots: 0, target: 9 + Math.round(i * 7 / 14) }) },
  { first: 29,  last: 47,  pool: 28,  ms: 2800, spread: true, feat: i => ({ gates: 2, colors: 3, order: 1, spots: 2, target: 9 + Math.round(i * 7 / 27) }) },
  { first: 48,  last: 100, merge: 5, pool: 142, ms: 4500, feat: i => ({ gates: i % 3 ? 2 : 3, colors: i % 2 ? 4 : 3, order: 1, spots: i % 4 === 0 ? 1 : 2, target: 18 }) },
  { first: 101, last: 200, pool: 235, ms: 4500, feat: i => ({ gates: i % 4 === 0 ? 2 : 3, colors: i % 3 === 0 ? 5 : 4, order: 1, spots: i % 3 === 1 ? 1 : 2, target: 22 }) }
];

function fits(occ, len, h, r, c) {
  for (let j = 0; j < len; j++) { const rr = h ? r : r + j, cc = h ? c + j : c; if (rr >= N || cc >= N || occ[rr * N + cc]) return false; }
  return true;
}
function mark(occ, v, val) { for (let j = 0; j < v[1]; j++) { const rr = v[2] ? v[3] : v[3] + j, cc = v[2] ? v[4] + j : v[4]; occ[rr * N + cc] = val; } }
function occFor(vs) { const occ = new Array(N * N).fill(0); vs.forEach(v => mark(occ, v, 1)); return occ; }

function randomLevel(sp, R) {
  // gates on different lines
  const gates = [], used = new Set();
  while (gates.length < sp.gates) {
    const side = "LRTB"[Math.floor(R() * 4)], idx = Math.floor(R() * N), line = ("LR".includes(side) ? "r" : "c") + idx;
    if (used.has(line)) continue; used.add(line); gates.push(side + idx);
  }
  const palette = [0, 1, 2, 3, 4, 5].sort(() => R() - 0.5).slice(0, sp.colors);
  const vs = [];
  // each colored vehicle sits on a gate's line, pointing the right way (so it can leave through that gate)
  for (const col of palette) {
    for (let tries = 0; tries < 50; tries++) {
      const gt = gates[Math.floor(R() * gates.length)], h = "LR".includes(gt[0]) ? 1 : 0, idx = +gt.slice(1);
      const len = R() < 0.25 ? 3 : 2, along = Math.floor(R() * (N - len + 1));
      const r = h ? idx : along, c = h ? along : idx;
      if (fits(occFor(vs), len, h, r, c)) { vs.push([col, len, h, r, c]); break; }
    }
  }
  if (vs.length < sp.colors) return null;
  if (unusedGates({ g: gates, v: vs }).length) return null; // every gate needs a vehicle that leaves through it (sliding and removing parked cars keep this true)
  // gray parked cars until the garage is fairly full
  const want = 6 + Math.floor(R() * 5);
  for (let tries = 0; tries < 200 && vs.length < sp.colors + want; tries++) addGray(vs, R);
  const L = { n: N, g: gates, v: vs, o: sp.order };
  if (sp.order) { L.q = palette.slice().sort(() => R() - 0.5); L.s = sp.spots; }
  return L;
}
// gates that no colored vehicle can ever leave through (its line doesn't match)
function unusedGates(L) {
  return L.g.filter(gt => { const s = gt[0], idx = +gt.slice(1);
    return !L.v.some(v => v[0] >= 0 && ("LR".includes(s) ? (v[2] && v[3] === idx) : (!v[2] && v[4] === idx))); });
}
function addGray(vs, R) {
  const occ = occFor(vs), len = R() < 0.3 ? 3 : 2, h = R() < 0.5 ? 1 : 0;
  const r = Math.floor(R() * (h ? N : N - len + 1)), c = Math.floor(R() * (h ? N - len + 1 : N));
  if (fits(occ, len, h, r, c)) { vs.push([-1, len, h, r, c]); return true; }
  return false;
}
// a parked car standing across a colored vehicle's route to one of its gates
function addBlocker(L, vs, R) {
  const cols = vs.map((v, i) => i).filter(i => vs[i][0] >= 0); if (!cols.length) return false;
  const v = vs[cols[Math.floor(R() * cols.length)]];
  // cells on its line (any of them may be on the way out)
  const along = Math.floor(R() * N), r = v[2] ? v[3] : along, c = v[2] ? along : v[4];
  const len = R() < 0.4 ? 3 : 2, h = v[2] ? 0 : 1; // crosswise
  const off = Math.floor(R() * len);
  const r0 = h ? r : r - off, c0 = h ? c - off : c;
  if (r0 < 0 || c0 < 0) return false;
  const occ = occFor(vs);
  if (fits(occ, len, h, r0, c0)) { vs.push([-1, len, h, r0, c0]); return true; }
  return false;
}
// small change to a level (used to climb toward harder puzzles)
function mutate(L, R) {
  const vs = L.v.map(v => v.slice()), grays = vs.map((v, i) => i).filter(i => vs[i][0] < 0), roll = R();
  if (roll < 0.3) { if (!addBlocker(L, vs, R)) addGray(vs, R); }
  else if (roll < 0.45 || !grays.length) addGray(vs, R);
  else if (roll < 0.6) vs.splice(grays[Math.floor(R() * grays.length)], 1);
  else { // slide a parked car along its track, or a colored vehicle along its line
    const i = R() < 0.75 && grays.length ? grays[Math.floor(R() * grays.length)] : Math.floor(R() * vs.length);
    const v = vs[i]; vs.splice(i, 1);
    const occ = occFor(vs), shift = Math.floor(R() * N);
    const nv = v[2] ? [v[0], v[1], 1, v[3], shift] : [v[0], v[1], 0, shift, v[4]];
    if (fits(occ, nv[1], nv[2], nv[3], nv[4])) vs.push(nv); else vs.push(v);
  }
  return { ...L, v: vs };
}

function build(sp, seed, budget) {
  const R = rng(seed);
  let best = null, bestMoves = -1;
  const t0 = Date.now();
  while (Date.now() - t0 < budget && bestMoves < sp.target) {
    let cur = randomLevel(sp, R); if (!cur) continue;
    let sol = GG.count(cur, 200000); if (sol === null) continue;
    // climb: keep changes that make it take more moves (never past the target); start over when stuck
    for (let stuck = 0; stuck < 200 && bestMoves < sp.target && Date.now() - t0 < budget; stuck++) {
      const cand = mutate(cur, R), c2 = GG.count(cand, 200000);
      if (c2 === null || c2 > sp.target) continue;
      if (c2 >= sol || (c2 === sol - 1 && R() < 0.15)) { cur = cand; sol = c2; }
      if (sol > bestMoves) { best = cur; bestMoves = sol; stuck = 0; }
    }
  }
  best.v.sort((a, b) => (b[0] >= 0) - (a[0] >= 0) || a[3] - b[3] || a[4] - b[4]);
  best.p = GG.solve(best, 400000).moves;
  return best;
}

// node tools/build-garage-levels.js pool <tier 0-5> <from> <to> <out.json>   makes pool puzzles [from, to) of a stage
// (Dec 2026: early stages combine the original gentle pool files with the harder ones, spread easiest to hardest.)
// node tools/build-garage-levels.js fixgates                              rebuilds only levels with a gate no vehicle uses (same gates count, colors, rules and fewest moves)
// node tools/build-garage-levels.js combine <pool files...>                 sorts each stage and writes garage-getaway/levels.js
module.exports = { rng, randomLevel, mutate, addGray, unusedGates, TIERS, N };
const [mode, ...args] = require.main === module ? process.argv.slice(2) : [];
if (mode === "pool") {
  const t = +args[0], T = TIERS[t], from = +args[1], to = Math.min(+args[2], T.pool), out = [];
  for (let i = from; i < to; i++) {
    const sp = T.feat(i), lv = build(sp, t * 100000 + i * 7919 + 17, T.ms);
    lv.tier = t; out.push(lv);
    console.log(`stage ${t + 1} #${i}: ${lv.p} moves (aim ${sp.target}) gates ${lv.g.join(" ")} colored ${sp.colors} ${lv.o ? "line, spots " + lv.s : "any order"}`);
  }
  fs.writeFileSync(args[3], JSON.stringify(out));
} else if (mode === "fixgates") { // fixgates [part] [parts]: rebuilds every parts-th affected level, then writes a patch file; "fixgates apply" puts the patches into levels.js
  const file = path.join(__dirname, "../garage-getaway/levels.js");
  const LEVELS = eval(fs.readFileSync(file, "utf8").replace("const LEVELS = ", "(").replace(/;\s*$/, ")"));
  if (args[0] === "apply") {
    for (const f of args.slice(1)) for (const [n, lv] of JSON.parse(fs.readFileSync(f))) LEVELS[n] = lv;
    if (LEVELS.some(l => unusedGates(l).length)) throw new Error("still a level with an unused gate");
    fs.writeFileSync(file, "// Garage Getaway levels, made by tools/build-garage-levels.js. Every one is checked; p = fewest moves.\nconst LEVELS = [\n" + LEVELS.map(l => JSON.stringify(l)).join(",\n") + "\n];\n");
  } else {
    const part = +(args[0] || 0), parts = +(args[1] || 1), out = [];
    const seen = new Set(LEVELS.map(l => JSON.stringify([l.g, l.v, l.q])));
    LEVELS.map((L, n) => n).filter(n => unusedGates(LEVELS[n]).length).filter((n, j) => j % parts === part).forEach(n => {
      const L = LEVELS[n], sp = { gates: L.g.length, colors: L.v.filter(v => v[0] >= 0).length, order: L.o, spots: L.s || 0, target: L.p };
      for (let tryN = 0; ; tryN++) {
        const lv = build(sp, 900000 + n * 7919 + tryN * 104729, 5000 + 1000 * Math.max(0, L.p - 10));
        const k = JSON.stringify([lv.g, lv.v, lv.q]);
        if (lv.p === L.p && !unusedGates(lv).length && !seen.has(k)) { seen.add(k); out.push([n, lv]); console.log(`L${n + 1}: rebuilt, ${lv.p} moves, gates ${lv.g.join(" ")}`); break; }
        console.log(`L${n + 1}: try ${tryN} got ${lv.p}, want ${L.p}`);
      }
      fs.writeFileSync(`/tmp/ggfix-${part}.json`, JSON.stringify(out));
    });
  }
} else if (mode === "combine") {
  const seenL = new Set();
  const all = args.flatMap(f => JSON.parse(fs.readFileSync(f))).filter(l => { const k = JSON.stringify([l.g, l.v, l.q]); if (seenL.has(k)) return false; seenL.add(k); return true; }); // no repeats
  const levels = [];
  TIERS.forEach((T, t) => {
    if (TIERS.some(o => o.merge === t)) return; // merged into an earlier stage
    const last = T.merge !== undefined ? TIERS[T.merge].last : T.last;
    const pool = all.filter(l => l.tier === t || (T.merge !== undefined && l.tier === T.merge)).sort((a, b) => a.p - b.p || a.v.length - b.v.length);
    const need = last - T.first + 1;
    if (pool.length < need) throw new Error(`stage ${t + 1}: only ${pool.length} puzzles for ${need} levels`);
    const pick = T.spread ? Array.from({ length: need }, (_, j) => pool[Math.round(j * (pool.length - 1) / Math.max(1, need - 1))])
                          : pool.slice(pool.length - need); // the hardest ones, easiest first
    pick.forEach(lv => { if (unusedGates(lv).length) throw new Error("a level has a gate no vehicle uses"); delete lv.tier; levels.push(lv); });
  });
  levels.forEach((l, i) => console.log(`L${i + 1}: ${l.p} moves, gates ${l.g.length}, colored ${l.v.filter(v => v[0] >= 0).length}, ${l.o ? "line" : "any order"}`));
  fs.writeFileSync(path.join(__dirname, "../garage-getaway/levels.js"),
    "// Garage Getaway levels, made by tools/build-garage-levels.js. Every one is checked; p = fewest moves.\nconst LEVELS = [\n" + levels.map(l => JSON.stringify(l)).join(",\n") + "\n];\n");
}
