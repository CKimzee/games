// Builds Merge Bakery's puzzle levels (levels.js). Run: node tools/mb-levels.js  (takes a few minutes)
// Each level: a board size, machines with fixed recipe lists, a line of customers (some impatient),
// gift boxes and leftovers. solver.js finds par (fewest ⚡); a careless player (merges as soon as it
// can, never plans) is the yardstick. Of several candidates, the one where planning pays off most is kept.
const S = require("../solver.js"), fs = require("fs"), path = require("path");
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const COUNT = 60, TRIES = +(process.env.TRIES || 10);
const CHAINS = ["bread", "sweets", "breakfast", "drinks"], GEN = { bread: "oven", sweets: "mixer", breakfast: "fridge", drinks: "espresso" };
// what each level asks for
function spec(n) {
  const machines = n < 11 ? 1 : n < 26 ? 2 : n < 40 ? 3 : 4;
  const [w, h] = n < 5 ? [4, 4] : n < 11 ? [4, 5] : n < 20 ? [5, 5] : n < 33 ? [5, 6] : [6, 6];
  return {
    chains: CHAINS.slice(0, machines), w, h,
    triple: n >= 5,
    orders: n <= 2 ? 3 : n <= 4 ? 4 : Math.min(8, 3 + Math.floor(n / 7)),
    maxLv: n === 1 ? 2 : n < 5 ? 3 : Math.min(6, 3 + Math.floor((n - 5) / 11)),
    boxes: n < 15 ? 0 : Math.min(5, 1 + Math.floor((n - 15) / 8)),
    leftovers: n < 33 ? 0 : Math.min(4, 1 + Math.floor((n - 33) / 8)),
    impatient: n < 20 ? 0 : Math.min(0.45, 0.2 + (n - 20) * 0.006),
    own: machines === 1 ? 1 : 0.78,
    lucky: n < 8 ? 0 : 0.06,
    // target par range (fewest ⚡) so levels grow steadily
    parLo: Math.max(4, Math.round(4 + n * 0.4)), parHi: Math.round(12 + n * 0.8)
  };
}
function make(n, attempt) {
  const sp = spec(n), R = rng(n * 7919 + attempt * 104729 + 17), pick = a => a[Math.floor(R() * a.length)];
  const L = { n, w: sp.w, h: sp.h, chains: sp.chains, triple: sp.triple, gens: [], orders: [], boxes: [], items: [] };
  sp.chains.forEach(ch => L.gens.push({ k: GEN[ch], seq: Array.from({ length: 80 }, () => [R() < sp.own ? ch : pick(sp.chains), R() < sp.lucky ? 2 : 1]) }));
  const newest = sp.chains[sp.chains.length - 1];
  for (let k = 0; k < sp.orders; k++) {
    const ch = sp.chains.length > 1 && R() < 0.35 ? newest : pick(sp.chains);
    let lv = Math.max(2, sp.maxLv - 2 + Math.floor(R() * 3)); lv = Math.min(lv, sp.maxLv);
    const wait = k > 0 && R() < sp.impatient ? 4 + Math.floor(R() * 5) : null;   // the first customer is always patient
    L.orders.push(wait ? [ch, lv, wait] : [ch, lv]);
  }
  // places on the board for boxes and leftovers (the top row stays clear for new treats)
  const spots = []; for (let r = 1; r < sp.h; r++) for (let c = 0; c < sp.w; c++) spots.push([r, c]);
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  for (let b = 0; b < sp.boxes; b++) { const [r, c] = spots.pop(); L.boxes.push({ r, c, ch: pick(sp.chains), lv: 1 + Math.floor(R() * Math.min(3, sp.maxLv - 1)) }); }
  for (let b = 0; b < sp.leftovers; b++) { const [r, c] = spots.pop(); L.items.push({ r, c, ch: pick(sp.chains), lv: 1 + Math.floor(R() * 2) }); }
  return L;
}
const levels = [], t0 = Date.now();
for (let n = 1; n <= COUNT; n++) {
  const sp = spec(n); let best = null;
  let fallback = null;
  for (let a = 0; a < TRIES * 3 && (!best || a < TRIES); a++) {
    const L = make(n, a), r = S.solve(L, { width: 400, maxUsed: Math.round(sp.parHi * 1.3) });   // quick look; the kept level gets a wider search below
    if (r.par == null) continue;
    if (!fallback || Math.abs(r.par - sp.parLo) < Math.abs(fallback.par - sp.parLo)) fallback = { L, par: r.par };
    if (r.par < sp.parLo || r.par > sp.parHi) continue;
    const c = S.careless(L);
    // early levels must be finishable by a careless player within the energy given (they're for learning)
    const energy = Math.ceil(r.par * (n < 10 ? 1.8 : n < 25 ? 1.5 : 1.35)) + 2;
    if (n < 10 && (c == null || c > energy)) continue;
    const gap = c == null ? 2 : (c - r.par) / r.par;           // how much planning pays off
    const score = gap - Math.abs(r.par - (sp.parLo + sp.parHi) / 2) / 100;
    if (!best || score > best.score) best = { L, par: r.par, careless: c, energy, score };
  }
  if (!best && fallback) { const c = S.careless(fallback.L); best = { L: fallback.L, par: fallback.par, careless: c, energy: Math.ceil(fallback.par * 1.6) + 2 }; console.log("  (level " + n + ": nothing in the target range, using the closest)"); }
  if (!best) throw new Error("no level " + n);
  const wide = S.solve(best.L, { width: 2500, maxUsed: best.par });   // a wider search can only find a shorter way
  if (wide.par != null && wide.par < best.par) { best.par = wide.par; best.energy = Math.ceil(wide.par * (n < 10 ? 1.8 : n < 25 ? 1.5 : 1.35)) + 2; }
  const L = best.L; L.par = best.par; L.energy = best.energy; L.careless = best.careless;
  levels.push(L);
  console.log(`L${n}: ${L.w}x${L.h} ${L.chains.length} machine(s) orders ${L.orders.map(o => o[0].slice(0, 2) + o[1] + (o[2] ? "⏳" + o[2] : "")).join(" ")} boxes ${L.boxes.length} | par ${L.par} careless ${L.careless ?? "can't finish"} energy ${L.energy}  (${Math.round((Date.now() - t0) / 1000)}s)`);
}
fs.writeFileSync(path.join(__dirname, "..", "levels.js"),
  "// Merge Bakery levels, made by tools/mb-levels.js. par = fewest ⚡ the solver found; careless = a player who never plans.\n" +
  "const LEVELS = [\n" + levels.map(L => JSON.stringify(L)).join(",\n") + "\n];\n");
