// Picks Potion Pour levels 1-200 from graded random deals (made by tools/pp-deals.js, graded by tools/pp-solve.c).
// Usage: node tools/pp-assemble.js <pool dir>   (files d-<colors>-<spare>.txt with deals, r-<colors>-<spare>.txt with grades)
// Every level is solvable, and its par is the exact fewest pours (A* in pp-solve.c).
// "traps" = share of dead-end pours offered along a best solution (pours after which the level can't be solved).
// Levels climb by colors, then by traps; "tight squeeze" levels have only one spare vial.
const fs = require("fs"), path = require("path");
const dir = process.argv[2];

const pools = {};
for (const f of fs.readdirSync(dir).filter(f => f.startsWith("d-"))) {
  const key = f.slice(2, -4), deals = fs.readFileSync(path.join(dir, f), "utf8").trim().split("\n");
  const grades = fs.readFileSync(path.join(dir, "r-" + key + ".txt"), "utf8").trim().split("\n").map(l => l.split(" ").map(Number));
  const seen = new Set();
  pools[key] = deals.map((d, i) => ({ d, opt: grades[i][0], dead: grades[i][2], trapFirst: grades[i][3], traps: grades[i][5] }))
    .filter(c => c.opt > 0 && c.traps >= 0 && !seen.has(c.d) && seen.add(c.d))
    .sort((a, b) => a.traps - b.traps || a.dead - b.dead);
  console.log(key, "usable:", pools[key].length);
}

const SQUEEZE = new Set([105, 115, 125, 135, 145, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200]);
function plan(lvl) {
  if (SQUEEZE.has(lvl)) return { key: lvl < 150 ? (lvl < 130 ? "6-1" : "7-1") : (lvl < 180 ? "7-1" : "8-1"), q: Math.min(0.95, 0.3 + (lvl - 105) / 140) };
  const stages = [[1, 3, "3-2", 0, 0.2], [4, 8, "4-2", 0.1, 0.5], [9, 15, "5-2", 0.2, 0.6], [16, 25, "6-2", 0.3, 0.7], [26, 40, "7-2", 0.35, 0.8], [41, 60, "8-2", 0.4, 0.85], [61, 100, "9-2", 0.5, 0.95], [101, 200, "10-2", 0.6, 0.995]];
  for (const [a, b, key, q0, q1] of stages) if (lvl >= a && lvl <= b) {
    let q = q0 + (q1 - q0) * (lvl - a) / Math.max(1, b - a);
    if (lvl % 10 === 0 && lvl > 10) q = Math.max(0, q - 0.3); // breather
    return { key, q };
  }
}
const used = {}, levels = [], report = [];
for (let lvl = 1; lvl <= 200; lvl++) {
  const { key, q } = plan(lvl), pool = pools[key];
  if (!pool || !pool.length) throw new Error("no pool " + key);
  used[key] = used[key] || new Set();
  let i = Math.round(q * (pool.length - 1)), pick = -1;
  for (let d = 0; d < pool.length && pick < 0; d++) for (const j of [i + d, i - d]) if (j >= 0 && j < pool.length && !used[key].has(j)) { pick = j; break; }
  if (pick < 0) throw new Error("ran out of " + key);
  used[key].add(pick);
  const c = pool[pick];
  const state = c.d.split("|").map(v => [...v].map(ch => parseInt(ch, 36)));
  // shuffle which colors are which and the vial order, so neighbors don't look alike
  const perm = [...Array(10).keys()].sort(() => Math.random() - 0.5);
  const vials = state.map(v => v.map(x => perm[x]));
  const full = vials.filter(v => v.length), empty = vials.filter(v => !v.length);
  full.sort(() => Math.random() - 0.5);
  levels.push([full.concat(empty), c.opt]);
  report.push({ lvl, key, opt: c.opt, traps: +(100 * c.traps).toFixed(1), dead: +(100 * c.dead).toFixed(1) });
}
fs.writeFileSync(path.join(__dirname, "../levels.js"),
  "// Potion Pour levels 1-200, built ahead of time by tools/pp-deals.js + tools/pp-solve.c + tools/pp-assemble.js.\n" +
  "// Each entry: [vials (bottom to top), exact fewest pours]. Levels past 200 are made on the device.\n" +
  "const LEVELS = [" + levels.map(l => JSON.stringify(l)).join(",") + "];\n");
fs.writeFileSync("/tmp/pp-report.json", JSON.stringify(report));
report.forEach(r => console.log(`L${r.lvl}: ${r.key} fewest ${r.opt} traps ${r.traps}% dead ${r.dead}%`));
