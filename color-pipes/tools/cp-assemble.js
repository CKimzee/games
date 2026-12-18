// Picks Color Pipes levels from puzzle pools made by tools/cp-search.c.
// Usage: node tools/cp-assemble.js <pool dir>     (pool files: <size>-<colors>.jsonl)
// Every level has exactly one solution that fills the board (re-checked here with cp-search check).
// Difficulty = how much guessing a careful solver needs (Zucker-style rules: forced moves, dead ends, stranded regions).
// Within each board size, levels climb from easier to harder, with an easier "breather" every 10th level.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");

const STAGES = [
  { first: 1,   last: 5,   n: 4,  colors: [3, 4],      from: 0.0,  to: 0.3 },
  { first: 6,   last: 15,  n: 5,  colors: [4, 5],      from: 0.05, to: 0.6 },
  { first: 16,  last: 30,  n: 6,  colors: [5, 6],      from: 0.1,  to: 0.8 },
  { first: 31,  last: 55,  n: 7,  colors: [6, 7],      from: 0.1,  to: 0.9 },
  { first: 56,  last: 100, n: 8,  colors: [7, 8, 9],   from: 0.1,  to: 0.95 },
  { first: 101, last: 160, n: 9,  colors: [9, 10, 11], from: 0.1,  to: 0.95 },
  { first: 161, last: 200, n: 10, colors: [11, 12, 13], from: 0.1, to: 0.95 }
];

const dir = process.argv[2], SOLVER = process.argv[3] || "/tmp/cp-search";
let seed = 4242; const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };

// Mirror images and turns: same puzzle, different look
function transform(n, paths, t) {
  const map = c => { let x = c % n, y = (c / n) | 0; if (t & 1) [x, y] = [y, x]; if (t & 2) x = n - 1 - x; if (t & 4) y = n - 1 - y; return y * n + x; };
  return paths.map(p => p.map(map));
}
const pools = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".jsonl"))) {
  for (const line of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) {
    if (!line.trim()) continue;
    const P = JSON.parse(line), k = P.n + "-" + P.paths.length;
    (pools[P.n] = pools[P.n] || []).push({ n: P.n, paths: P.paths, colors: P.paths.length, guesses: P.guesses, maxTurns: P.maxTurns, key: k });
  }
}
// dedupe (same dots)
for (const n in pools) {
  const seen = new Set();
  pools[n] = pools[n].filter(c => { const k = JSON.stringify(c.paths.map(p => [p[0], p[p.length - 1]].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0])); if (seen.has(k)) return false; seen.add(k); return true; });
  console.log(`${n}x${n}: ${pools[n].length} puzzles, colors ${JSON.stringify(pools[n].reduce((a, c) => (a[c.colors] = (a[c.colors] || 0) + 1, a), {}))}`);
}

const levels = [], report = [];
for (const S of STAGES) {
  const pool = (pools[S.n] || []).filter(c => S.colors.includes(c.colors)).sort((a, b) => a.guesses - b.guesses);
  const K = S.last - S.first + 1;
  if (pool.length < K) throw new Error(`${S.n}x${S.n}: only ${pool.length} puzzles for ${K} levels`);
  const used = new Set();
  for (let j = 0; j < K; j++) {
    const lvl = S.first + j;
    let qt = S.from + (S.to - S.from) * j / Math.max(1, K - 1);
    if (lvl % 10 === 0 && j > 0) qt = Math.max(0, qt - 0.25); // breather
    let idx = Math.round(qt * (pool.length - 1));
    // nearest unused, preferring a mix of pipe lengths
    let pick = -1;
    for (let d = 0; d < pool.length && pick < 0; d++) for (const i of [idx + d, idx - d]) if (i >= 0 && i < pool.length && !used.has(i)) { pick = i; break; }
    used.add(pick);
    const c = pool[pick];
    let paths = transform(c.n, c.paths, Math.floor(R() * 8));
    paths = paths.map(p => (R() < 0.5 ? p.slice().reverse() : p));
    for (let i = paths.length - 1; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [paths[i], paths[k]] = [paths[k], paths[i]]; }
    levels.push([c.n, paths, c.guesses]);
    report.push({ level: lvl, n: c.n, colors: c.colors, guesses: c.guesses, maxTurns: c.maxTurns });
  }
}
// re-check every level: exactly one solution
const input = levels.map(([n, paths]) => [n, ...paths.flatMap(p => [p[0], p[p.length - 1]])].join(" ")).join("\n") + "\n";
const out = execFileSync(SOLVER, ["check"], { input }).toString().trim().split("\n");
const bad = out.map((l, i) => [i + 1, +l.split(" ")[0]]).filter(([, s]) => s !== 1);
if (bad.length) throw new Error("not single-solution: " + JSON.stringify(bad));
// and every path really covers the board
levels.forEach(([n, paths], i) => { const cells = paths.flat(); if (cells.length !== n * n || new Set(cells).size !== n * n) throw new Error("level " + (i + 1) + " does not fill the board"); });

fs.writeFileSync(path.join(__dirname, "../levels.js"),
  "// Levels 1-200, built ahead of time by tools/cp-search.c + tools/cp-assemble.js so they load instantly.\n" +
  "// Every level has exactly one solution that fills the board.\n" +
  "// Each entry: [board size, solution pipes (one list of squares per color), solver guesses (difficulty)]\n" +
  "const LEVELS = [" + levels.map(l => JSON.stringify(l)).join(",") + "];\n");
fs.writeFileSync("/tmp/cp-report.json", JSON.stringify(report));
console.log("all", levels.length, "levels single-solution and filling the board");
report.forEach(r => console.log(`L${r.level}: ${r.n}x${r.n} ${r.colors} colors, guesses ${r.guesses}, max turns ${r.maxTurns}`));
