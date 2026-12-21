// Builds Merge Bakery's 60 recipe levels (levels.js). Run: node tools/mb-levels.js   (takes several minutes)
//
// Each level: a board size, pantry sources (flour sack, sugar jar, coffee grinder, and a fridge that goes round a
// fixed rotation of eggs, milk and butter), a line of customers (some in a hurry) and, later, leftovers on the
// board. solver.js finds par (fewest ⚡). A "one-step thinker" (the same solver keeping only its single best idea
// each step) is the yardstick: of several candidates, the one where looking ahead pays off most is kept.
//
// The ramp follows lessons from other games: a new recipe about every 6 levels, and when something new arrives the
// level eases off (roomier board, smaller orders, nobody in a hurry) before the pressure climbs again (Overcooked).
// Energy is generous enough that a sensible plan finishes; stars reward the clever plan (Opus Magnum).
const S = require("../solver.js"), fs = require("fs"), path = require("path");
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const COUNT = 60, TRIES = +(process.env.TRIES || 10);
const INTRO = { bread: 1, sweets: 5, breakfast: 11, drinks: 23 }, HURRY = 17, LEFTOVERS = 31;
const FRIDGE_FOR = { bread: "egg", sweets: "butter", breakfast: "milk", drinks: "milk" };
const SRC = { flour: "sack", sugar: "jar", beans: "grinder" };
function spec(n) {
  const chains = Object.keys(INTRO).filter(ch => n >= INTRO[ch]);
  const newest = chains[chains.length - 1];
  const fresh = [5, 6, 11, 12, 17, 18, 23, 24, 31].includes(n);          // something new arrived: ease off
  let [w, h] = n <= 2 ? [4, 4] : n <= 4 ? [4, 5] : n <= 16 ? [5, 5] : n <= 30 ? [5, 6] : [6, 6];
  if (fresh && h < 6) h++;
  const hi = (n < 21 ? 3 : n < 45 ? 4 : 5) - (fresh ? 1 : 0);   // biggest treat asked for
  // showpieces: one big step-6 or step-7 treat (later, two) in place of a few smaller orders
  const show = fresh || n < 25 ? [] : n < 37 ? [6] : [52, 56, 60].includes(n) ? [7, 6] : [7];
  const extra = show.reduce((a, lv) => [a[0] + (lv === 7 ? 28 : 14), a[1] + (lv === 7 ? 60 : 38)], [0, 0]);
  return {
    n, chains, newest, w, h, fresh,
    triple: n >= 3,
    orders: Math.max(2, (n <= 2 ? 3 : Math.min(7, 3 + Math.floor(n / 10))) - 2 * show.length), show,
    // levels 2, 4 and 6 reach one step further than the level before, so no two levels play the same
    lv: [2, n === 2 ? 3 : n === 4 ? 4 : n === 6 ? 3 : Math.max(2, n <= 2 ? 2 : hi)],
    hurry: n < HURRY || (fresh && n !== HURRY) ? 0 : Math.min(0.4, 0.2 + (n - HURRY) * 0.006),
    leftovers: n < LEFTOVERS ? 0 : Math.min(4, 1 + Math.floor((n - LEFTOVERS) / 7)),
    par: [Math.round(8 + n * 0.5) + extra[0], Math.round(18 + n * 0.8) + extra[1]]
  };
}
function make(sp, attempt) {
  const R = rng(sp.n * 7919 + attempt * 104729 + 31), pick = a => a[Math.floor(R() * a.length)];
  const ings = new Set(); S.RECIPES.forEach(([a, b, ch]) => { if (sp.chains.includes(ch)) { ings.add(a); ings.add(b); } });
  const gens = [];
  for (const i of ["flour", "sugar", "beans"]) if (ings.has(i)) gens.push({ k: SRC[i], seq: Array(400).fill(i) });
  const fridgeItems = [...new Set(sp.chains.map(ch => FRIDGE_FOR[ch]))];
  let cyc = fridgeItems.slice(); while (cyc.length < Math.min(5, fridgeItems.length + 2)) cyc.push(pick(fridgeItems));
  for (let i = cyc.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cyc[i], cyc[j]] = [cyc[j], cyc[i]]; }
  gens.push({ k: "fridge", seq: Array.from({ length: 400 }, (_, i) => cyc[i % cyc.length]), cycle: cyc });
  const orders = [];
  for (let k = 0; k < sp.orders; k++) {
    const ch = (sp.fresh && k === 0 && INTRO[sp.newest] === sp.n) || (sp.chains.length > 1 && R() < (sp.fresh ? 0.45 : 0.3)) ? sp.newest : pick(sp.chains);
    const lv = sp.lv[0] + Math.floor(R() * (sp.lv[1] - sp.lv[0] + 1));
    // the first customer is always patient; on the level that introduces hurrying, the second one is in a hurry
    const wait = (k > (sp.show.length ? 2 : 0) && R() < sp.hurry) || (sp.n === HURRY && k === 1) ? 5 + Math.floor(R() * 5) : null;
    orders.push(wait ? [ch, lv, wait] : [ch, lv]);
  }
  // the showpiece customers come somewhere after the first, never in a hurry
  for (const lv of sp.show) orders.splice(1 + Math.floor(R() * orders.length), 0, [pick(sp.chains), lv]);
  if (sp.show.length) {
    // a showpiece needs lots of one ingredient: the fridge's rotation leans toward what the orders need
    const want = {}; fridgeItems.forEach(i => (want[i] = 0.3));
    orders.forEach(o => { want[FRIDGE_FOR[o[0]]] += Math.pow(1.5, o[1] - 1); });
    const total = Object.values(want).reduce((a, x) => a + x, 0), LEN = 6;
    cyc = fridgeItems.map(i => [i, Math.max(1, Math.round(LEN * want[i] / total))]).flatMap(([i, k]) => Array(k).fill(i));
    for (let i = cyc.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cyc[i], cyc[j]] = [cyc[j], cyc[i]]; }
    const f = gens[gens.length - 1]; f.cycle = cyc; f.seq = Array.from({ length: 400 }, (_, i) => cyc[i % cyc.length]);
  }
  const items = [];
  if (sp.leftovers) {
    const spots = []; for (let r = 1; r < sp.h; r++) for (let c = 0; c < sp.w; c++) spots.push([r, c]);
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    for (let b = 0; b < sp.leftovers; b++) {
      const [r, c] = spots.pop();
      items.push(R() < 0.5 ? { r, c, ing: pick([...ings]) } : { r, c, ch: pick(sp.chains), lv: 1 + Math.floor(R() * 2) });
    }
  }
  return { n: sp.n, w: sp.w, h: sp.h, chains: sp.chains, triple: sp.triple, gens, orders, items };
}
// small orders search best with the original value curve, big showpieces with steeper ones: try each, keep the shortest
function best3(L, width, maxUsed) {
  let out = { par: null, grow: 1.5 };
  for (const grow of L.orders.some(o => o[1] >= 6) ? [1.5, 1.8, 2.0, 2.2] : [1.5]) {
    const r = S.solve(L, { width, maxUsed: out.par != null ? out.par - 1 : maxUsed, grow });
    if (r.par != null) out = { par: r.par, grow };
  }
  return out;
}
// REDO=48,56 rebuilds just those levels (with new candidates) and keeps the rest of levels.js
const REDO = (process.env.REDO || "").split(",").filter(Boolean).map(Number);
const old = REDO.length ? eval(fs.readFileSync(path.join(__dirname, "..", "levels.js"), "utf8").replace("const LEVELS =", "(").replace(/;\s*$/, ")")) : null;
const SEED_SHIFT = REDO.length ? +(process.env.SHIFT || 5000) : 0;
const levels = [], t0 = Date.now();
for (let n = 1; n <= COUNT; n++) {
  if (old && !REDO.includes(n)) { levels.push(old[n - 1]); continue; }
  let sp = spec(n), best = null, fallback = null;
  // never a level that plays the same as another: same board, same machines, same set of orders
  const feel = x => JSON.stringify({ w: x.w, h: x.h, orders: x.orders.map(o => o[0] + o[1] + (o[2] ? "h" : "")).sort(), gens: x.gens.map(m => m.k).sort(), items: (x.items || []).map(i => JSON.stringify(i)).sort() });
  const taken = new Set([...levels, ...(old ? old.filter((_, i) => i !== n - 1 && !REDO.includes(i + 1)) : [])].map(feel));
  for (let a = 0; a < TRIES * 8 && (!best || a < TRIES); a++) {
    // nothing winnable yet? ease off a step: fewer customers in a hurry, then one order fewer
    if (!fallback && a > 0 && a % (TRIES * 2) === 0) { sp = { ...sp, hurry: sp.hurry / 2, orders: Math.max(3, sp.orders - (a >= TRIES * 4 ? 1 : 0)) }; console.log(`  (level ${n}: easing off)`); }
    const L = make(sp, a + SEED_SHIFT); if (taken.has(feel(L))) continue;
    const r = best3(L, 500, Math.round(sp.par[1] * 1.6));
    if (r.par == null) continue;
    if (!fallback || Math.abs(r.par - sp.par[0]) < Math.abs(fallback.par - sp.par[0])) fallback = { L, par: r.par, grow: r.grow };
    if (r.par < sp.par[0] || r.par > sp.par[1]) continue;
    const quick = S.solve(L, { width: 1, maxUsed: r.par * 3 }).par;
    const gap = quick == null ? 2 : (quick - r.par) / r.par;   // how much looking ahead pays off
    const score = gap - Math.abs(r.par - (sp.par[0] + sp.par[1]) / 2) / 200;
    if (!best || score > best.score) best = { L, par: r.par, grow: r.grow, quick, score };
  }
  if (!best && fallback) { best = { L: fallback.L, par: fallback.par, grow: fallback.grow, quick: S.solve(fallback.L, { width: 1, maxUsed: fallback.par * 3 }).par }; console.log(`  (level ${n}: nothing in the target range, using the closest)`); }
  if (!best) throw new Error("no level " + n);
  const L = best.L;
  const wide = best3(L, 2500, best.par);   // a wider beam sometimes finds a shorter way
  if (wide.par != null && wide.par < best.par) { best.par = wide.par; best.grow = wide.grow; }
  L.par = best.par; if (best.grow !== 1.5) L.grow = best.grow; else delete L.grow;
  L.energy = Math.ceil(L.par * (n < 10 ? 1.7 : n < 30 ? 1.5 : 1.4)) + 3;
  levels.push(L);
  console.log(`L${n}: grow ${L.grow || 1.5} ${L.w}x${L.h} ${L.chains.join("+")}${sp.fresh ? " (eased)" : ""} | orders ${L.orders.map(o => o[0].slice(0, 5) + o[1] + (o[2] ? "⏳" + o[2] : "")).join(" ")} | fridge ${L.gens[L.gens.length - 1].cycle.join(",")} | par ${L.par} one-step ${best.quick ?? "can't finish"} energy ${L.energy} (${Math.round((Date.now() - t0) / 1000)}s)`);
}
fs.writeFileSync(process.env.OUT || path.join(__dirname, "..", "levels.js"),
  "// Merge Bakery recipe levels, made by tools/mb-levels.js. par = fewest ⚡ the solver found.\n" +
  "const LEVELS = [\n" + levels.map(L => JSON.stringify(L)).join(",\n") + "\n];\n");
