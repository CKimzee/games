// Builds Merge Bakery's levels (levels.js). Run: node tools/mb-levels.js
// Each level is played by the computer player (bakery.js bot); its energy use sets the 3-star target,
// and the level's energy is a comfortable amount more. Same input, same levels.
const B = require("../bakery.js"), fs = require("fs"), path = require("path");
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const COUNT = 60;
const ORDER_CH = ["bread", "sweets", "breakfast", "drinks"], GEN_OF = { bread: "oven", sweets: "mixer", breakfast: "hen", drinks: "kettle" };
const GEN_SPOTS = [[7, 3], [7, 1], [7, 5], [6, 3]];   // where machines sit (row, col): along the bottom
function spec(n) {
  const chains = n <= 8 ? ["bread"] : n <= 20 ? ["bread", "sweets"] : n <= 35 ? ["bread", "sweets", "breakfast"] : ORDER_CH.slice();
  const t = (n - 1) / (COUNT - 1);
  return {
    chains,
    work: Math.round(6 + n * 1.5),                                  // total size of the orders, in level-1 treats
    maxLv: n <= 9 ? 3 : Math.min(7, 3 + Math.floor((n - 1) / 9)),   // biggest treat: 4 from level 10, 5 from 19, 6 from 28, 7 from 37
    boxes: n < 14 ? 0 : Math.min(8, 2 + Math.floor((n - 14) / 6)),
    clutter: n < 25 ? 0 : Math.min(6, 1 + Math.floor((n - 25) / 7)),
    lucky: n < 10 ? 0 : 0.06,
    own: chains.length === 2 ? 0.8 : 0.72,
    t
  };
}
function makeLevel(n, attempt) {
  const sp = spec(n), R = rng(n * 7919 + attempt * 104729);
  const pick = a => a[Math.floor(R() * a.length)];
  const L = { n, seed: n * 1000 + attempt, chains: sp.chains, own: sp.own, lucky: sp.lucky, gens: [], boxes: [], items: [], orders: [] };
  sp.chains.forEach((ch, i) => L.gens.push({ k: GEN_OF[ch], r: GEN_SPOTS[i][0], c: GEN_SPOTS[i][1] }));
  // orders: add treats until the level's work budget is used; the biggest order comes last
  const newest = sp.chains[sp.chains.length - 1], ords = [];
  let left = sp.work;
  while ((left > 0 || ords.length < 3) && ords.length < 8) {
    const ch = sp.chains.length > 1 && R() < 0.35 ? newest : pick(sp.chains);
    let lv = Math.max(2, sp.maxLv - 2) + Math.floor(R() * 3);
    lv = Math.min(lv, sp.maxLv);
    while (lv > 2 && B.worth(lv) > Math.max(left, 2)) lv--;
    ords.push([ch, lv]); left -= B.worth(lv);
  }
  const big = ords.reduce((m, o, i) => (o[1] > ords[m][1] ? i : m), 0);
  ords.push(ords.splice(big, 1)[0]);
  L.orders = ords;
  // gift boxes and loose treats on free squares away from the machines
  const free = []; for (let r = 0; r < 6; r++) for (let c = 0; c < B.W; c++) free.push([r, c]);
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
  for (let b = 0; b < sp.boxes; b++) { const [r, c] = free.pop(); L.boxes.push({ r, c, ch: pick(sp.chains), lv: 1 + Math.floor(R() * Math.min(4, sp.maxLv - 1)) }); }
  for (let b = 0; b < sp.clutter; b++) { const [r, c] = free.pop(); L.items.push({ r, c, ch: pick(sp.chains), lv: 1 + Math.floor(R() * 3) }); }
  return L;
}
const levels = [];
for (let n = 1; n <= COUNT; n++) {
  let L, par = null;
  for (let attempt = 0; par === null || par < 4; attempt++) { L = makeLevel(n, attempt); par = B.bot({ ...L, energy: 0 }); if (attempt > 40) throw new Error("level " + n); }
  L.par = par; L.par2 = Math.ceil(par * 1.25); L.energy = Math.ceil(par * 1.5) + 4;
  levels.push(L);
  console.log(`L${n}: ${L.chains.join("+")} orders ${L.orders.map(o => o[0].slice(0, 2) + o[1]).join(" ")} boxes ${L.boxes.length} | par ${par} energy ${L.energy}`);
}
fs.writeFileSync(path.join(__dirname, "..", "levels.js"),
  "// Merge Bakery levels, made by tools/mb-levels.js. par = energy the computer player used (3 stars), par2 = 2 stars.\n" +
  "const LEVELS = [\n" + levels.map(L => JSON.stringify(L)).join(",\n") + "\n];\n");
