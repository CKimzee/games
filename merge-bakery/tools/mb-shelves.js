// One-time change (Dec 2026): the fridge stops handing out a fixed rotation and gets a shelf per ingredient
// (eggs, milk, butter), each its own source. Re-solves par for every level and scales the ⚡ allowance the same way
// the level builder does. Run: node tools/mb-shelves.js [from] [to] > part.json   then merge with --write a.json b.json
const S = require("../solver.js"), fs = require("fs"), path = require("path");
const FRIDGE_FOR = { bread: "egg", sweets: "butter", breakfast: "milk", drinks: "milk" };
const file = path.join(__dirname, "..", "levels.js");
const levels = eval(fs.readFileSync(file, "utf8").replace("const LEVELS =", "(").replace(/;\s*$/, ")"));
function shelves(L) {
  const items = [...new Set(L.chains.map(ch => FRIDGE_FOR[ch]))].sort((a, b) => ["egg", "milk", "butter"].indexOf(a) - ["egg", "milk", "butter"].indexOf(b));
  return { ...L, gens: [...L.gens.filter(g => g.k !== "fridge"), ...items.map(i => ({ k: "fridge", shelf: i, seq: Array(400).fill(i) }))] };
}
function best3(L, width, maxUsed) {
  let out = { par: null, grow: 1.5 };
  for (const grow of L.orders.some(o => o[1] >= 6) ? [1.5, 1.8, 2.0, 2.2] : [1.5]) {
    const r = S.solve(L, { width, maxUsed: out.par != null ? out.par - 1 : maxUsed, grow });
    if (r.par != null) out = { par: r.par, grow };
  }
  return out;
}
if (process.argv[2] === "--write") {
  const parts = Object.assign({}, ...process.argv.slice(3).map(f => JSON.parse(fs.readFileSync(f, "utf8"))));
  const out = levels.map(L => parts[L.n] || L);
  fs.writeFileSync(file, "// Merge Bakery recipe levels, made by tools/mb-levels.js (fridge shelves: tools/mb-shelves.js). par = fewest ⚡ the solver found.\nconst LEVELS = [\n" + out.map(L => JSON.stringify(L)).join(",\n") + "\n];\n");
  console.log("wrote", Object.keys(parts).length, "levels");
} else {
  const from = +(process.argv[2] || 1), to = +(process.argv[3] || 60), out = {};
  for (const L0 of levels.filter(L => L.n >= from && L.n <= to)) {
    const L = shelves(L0); delete L.par; delete L.energy;
    let r = best3(L, 1500, L0.par + 10);
    if (r.par == null) r = best3(L, 4000, L0.par + 20);
    const n = L.n, par = Math.min(r.par ?? L0.par, L0.par);
    L.par = par; if (r.grow !== 1.5) L.grow = r.grow; else delete L.grow;
    L.energy = Math.ceil(par * (n < 10 ? 1.7 : n < 30 ? 1.5 : 1.4)) + 3;
    out[n] = L;
    console.error(`L${n}: par ${L0.par} -> ${par}${r.par == null ? " (kept: solver found nothing)" : ""}, energy ${L0.energy} -> ${L.energy}`);
  }
  console.log(JSON.stringify(out));
}
