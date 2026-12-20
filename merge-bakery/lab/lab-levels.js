// PROTOTYPE: builds 8 sample recipe levels (lab/levels2.js) and reports how much planning pays off.
const S = require("./solver2.js"), fs = require("fs"), path = require("path");
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SPECS = [
  { chains: ["bread"], fridge: ["egg"], w: 4, h: 4, orders: 3, lv: [2, 2], triple: false, wait: 0, note: "flour + egg = dough" },
  { chains: ["bread"], fridge: ["egg"], w: 4, h: 5, orders: 4, lv: [2, 3], triple: true, wait: 0, note: "3 for 2 with dough" },
  { chains: ["bread", "sweets"], fridge: ["egg", "butter"], w: 5, h: 5, orders: 5, lv: [2, 3], triple: true, wait: 0, note: "sugar + butter = cookie dough; the fridge alternates" },
  { chains: ["bread", "breakfast"], fridge: ["egg", "milk"], w: 5, h: 5, orders: 5, lv: [2, 3], triple: true, wait: 0, note: "flour is shared: dough or batter?" },
  { chains: ["bread", "sweets", "breakfast"], fridge: ["egg", "milk", "butter"], w: 5, h: 5, orders: 6, lv: [2, 3], triple: true, wait: 0, note: "three recipes" },
  { chains: ["bread", "sweets", "breakfast"], fridge: ["egg", "milk", "butter"], w: 5, h: 6, orders: 6, lv: [2, 4], triple: true, wait: 0.3, note: "customers in a hurry" },
  { chains: ["bread", "breakfast", "drinks"], fridge: ["egg", "milk"], w: 5, h: 6, orders: 6, lv: [2, 4], triple: true, wait: 0.25, note: "milk is shared: batter or coffee?" },
  { chains: ["bread", "sweets", "breakfast", "drinks"], fridge: ["egg", "milk", "butter"], w: 6, h: 6, orders: 7, lv: [2, 4], triple: true, wait: 0.3, note: "everything" }
];
const SRC = { flour: "sack", sugar: "jar", beans: "grinder" };
const PAR = [[8, 14], [12, 20], [16, 26], [16, 26], [20, 32], [22, 36], [24, 38], [26, 50]];   // par range per level
function make(sp, n, attempt) {
  const R = rng(n * 7919 + attempt * 104729 + 31), pick = a => a[Math.floor(R() * a.length)];
  const needIng = new Set();
  S.RECIPES.forEach(([a, b, ch]) => { if (sp.chains.includes(ch)) { needIng.add(a); needIng.add(b); } });
  const gens = [];
  for (const i of ["flour", "sugar", "beans"]) if (needIng.has(i)) gens.push({ k: SRC[i], seq: Array(80).fill(i) });
  // the fridge goes round a fixed rotation (every allowed item at least once), shown on its recipe card
  const cyc = sp.fridge.slice(); while (cyc.length < Math.min(5, sp.fridge.length + 2)) cyc.push(pick(sp.fridge));
  for (let i = cyc.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cyc[i], cyc[j]] = [cyc[j], cyc[i]]; }
  gens.push({ k: "fridge", seq: Array.from({ length: 80 }, (_, i) => cyc[i % cyc.length]), cycle: cyc });
  const orders = [];
  for (let k = 0; k < sp.orders; k++) {
    const lv = sp.lv[0] + Math.floor(R() * (sp.lv[1] - sp.lv[0] + 1));
    const wait = k > 0 && R() < sp.wait ? 5 + Math.floor(R() * 5) : null;
    orders.push(wait ? [pick(sp.chains), lv, wait] : [pick(sp.chains), lv]);
  }
  return { n, w: sp.w, h: sp.h, chains: sp.chains, triple: sp.triple, gens, orders, items: [], note: sp.note };
}
const out = [];
SPECS.forEach((sp, i) => {
  const n = i + 1; let best = null;
  for (let a = 0; a < 30; a++) {
    const L = make(sp, n, a), r = S.solve(L, { width: 600, maxUsed: PAR[i][1] });
    if (r.par == null || r.par < PAR[i][0]) continue;
    // a one-step thinker: the same search, but it keeps only its single best idea at each step
    const quick = S.solve(L, { width: 1, maxUsed: PAR[i][1] * 3 }).par, c = S.careless(L);
    const gap = quick == null ? 2 : (quick - r.par) / r.par;
    if (!best || gap > best.gap) best = { L, par: r.par, careless: c, quick, gap };
  }
  const wide = S.solve(best.L, { width: 2500, maxUsed: best.par, wantPath: true });
  const plan = wide.par != null && wide.par <= best.par ? wide : S.solve(best.L, { width: 600, maxUsed: 160, wantPath: true });
  const L = best.L; L.par = Math.min(best.par, plan.par); L.energy = Math.ceil(L.par * 1.4) + 3;
  // in the best plan: how are shared ingredients split between recipes, and how many triples
  const mixes = {}; let triples = 0, tosses = 0;
  plan.path.forEach(m => { if (m.k === "mix") { const out = S.nameOf(m.t)[0]; mixes[out] = (mixes[out] || 0) + 1; } if (m.k === "m3") triples++; if (m.k === "toss") tosses++; });
  out.push(L);
  console.log(`L${n} (${sp.note}): ${L.w}x${L.h}, orders ${L.orders.map(o => o[0].slice(0, 5) + o[1] + (o[2] ? "⏳" + o[2] : "")).join(" ")}`);
  console.log(`     fridge: ${L.gens[L.gens.length - 1].cycle.join(" ")}  | par ${L.par} | one-step thinker ${best.quick ?? "can't finish"} | careless ${best.careless ?? "can't finish"} | best plan: mixes ${JSON.stringify(mixes)}, ${triples} triple merges, ${tosses} tossed`);
});
fs.writeFileSync(path.join(__dirname, "levels2.js"), "// PROTOTYPE recipe levels (lab/lab-levels.js)\nconst LEVELS2 = [\n" + out.map(L => JSON.stringify(L)).join(",\n") + "\n];\n");
