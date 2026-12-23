// Merge Bakery solver (recipes). Used by the level builder (tools/mb-levels.js) and the game's 💡 hint. Pantry sources give ingredients; two different ingredients combine
// into the first treat of a chain; from there it's merging as usual (2 → 1, 3 side by side → 2).
//   Sources: flour sack (flour), sugar jar (sugar), coffee grinder (beans), and the fridge's shelves (eggs, milk,
//   butter), each its own source.
//   Recipes: flour + egg → dough (bread)   · sugar + butter → cookie dough (sweets)
//            flour + milk → batter (breakfast) · milk + beans → coffee (drinks)
// Like solver.js, positions don't matter: a position is how many of each thing, how far each source has gone,
// who is at the counter and who's next.
const SOLVER = (() => {
const CH = ["bread", "sweets", "breakfast", "drinks"], MAX = 7, SLOTS = 3;
const ING = ["flour", "sugar", "egg", "milk", "butter", "beans"], NI = CH.length * MAX;   // ingredients come after the treats
const RECIPES = [["flour", "egg", "bread"], ["sugar", "butter", "sweets"], ["flour", "milk", "breakfast"], ["milk", "beans", "drinks"]];
const id = (ch, lv) => CH.indexOf(ch) * MAX + (lv - 1), ing = name => NI + ING.indexOf(name);
const lvOf = t => t % MAX, chOf = t => Math.floor(t / MAX), isIng = t => t >= NI;
const SIZE = NI + ING.length;

function prepare(L) {
  const P = {
    cap: L.w * L.h, triple: L.triple !== false,
    seq: L.gens.map(g => g.seq.map(x => ing(x))),
    orders: L.orders.map(o => ({ t: id(o[0], o[1]), wait: o[2] ?? null })),
    recipes: RECIPES.filter(r => L.chains.includes(r[2])).map(([a, b, ch]) => ({ a: ing(a), b: ing(b), out: id(ch, 1), ch: CH.indexOf(ch) })),
    inv0: new Array(SIZE).fill(0)
  };
  (L.items || []).forEach(b => P.inv0[b.ing ? ing(b.ing) : id(b.ch, b.lv)]++);
  return P;
}
function startState(P) {
  const s = { inv: P.inv0.slice(), idx: P.seq.map(() => 0), used: 0, next: 0, seats: [], dl: [] };
  for (let k = 0; k < SLOTS; k++) seat(P, s, k);
  return s;
}
function seat(P, s, k) {
  if (s.next < P.orders.length) { const o = P.orders[s.next]; s.seats[k] = s.next++; s.dl[k] = o.wait == null ? Infinity : s.used + o.wait; }
  else { s.seats[k] = -1; s.dl[k] = Infinity; }
}
const count = s => s.inv.reduce((a, x) => a + x, 0);
const done = s => s.seats.every(x => x < 0);
const clone = s => ({ inv: s.inv.slice(), idx: s.idx.slice(), used: s.used, next: s.next, seats: s.seats.slice(), dl: s.dl.slice() });
const key = s => s.inv.join(",") + "|" + s.idx.join(",") + "|" + s.next + "|" + s.seats.map((o, k) => o + ":" + (s.dl[k] === Infinity ? "-" : s.dl[k] - s.used)).sort().join(",");
function needs(P, s) {
  const need = new Array(CH.length).fill(0);
  const add = oi => { if (oi >= 0) { const t = P.orders[oi].t; need[chOf(t)] = Math.max(need[chOf(t)], lvOf(t) + 1); } };
  s.seats.forEach(add); for (let i = s.next; i < P.orders.length; i++) add(i);
  return need;
}
function freeMoves(P, s) {
  const out = [], need = needs(P, s), full = count(s) >= P.cap;
  s.seats.forEach((oi, k) => { if (oi < 0) return; const t = P.orders[oi].t; if (s.inv[t] > 0) { const n = clone(s); n.inv[t]--; n.how = { k: "serve", t, wait: s.dl[k] === Infinity ? null : s.dl[k] - s.used }; seat(P, n, k); out.push(n); } });
  for (const r of P.recipes) if (need[r.ch] && s.inv[r.a] && s.inv[r.b]) { const n = clone(s); n.inv[r.a]--; n.inv[r.b]--; n.inv[r.out]++; n.how = { k: "mix", a: r.a, b: r.b, t: r.out }; out.push(n); }
  for (let t = 0; t < SIZE; t++) {
    if (!s.inv[t]) continue;
    if (!isIng(t)) {
      const lv = lvOf(t) + 1;
      if (lv < MAX && lv + 1 <= need[chOf(t)]) {
        if (s.inv[t] >= 2) { const n = clone(s); n.inv[t] -= 2; n.inv[t + 1] += 1; n.how = { k: "m2", t }; out.push(n); }
        if (P.triple && s.inv[t] >= 3) { const n = clone(s); n.inv[t] -= 3; n.inv[t + 1] += 2; n.how = { k: "m3", t }; out.push(n); }
      }
    }
    if (full) { const n = clone(s); n.inv[t]--; n.how = { k: "toss", t }; out.push(n); }
  }
  return out;
}
function tapMove(P, s, g) {
  if (s.idx[g] >= P.seq[g].length || count(s) >= P.cap) return null;
  if (s.dl.some(d => d < s.used + 1)) return null;
  const n = clone(s); n.inv[P.seq[g][n.idx[g]++]]++; n.used++; n.how = { k: "tap", g };
  return n;
}
// how promising a position is: treats by what they cost to make, ingredients that a needed recipe can use
function score(P, s) {
  const need = needs(P, s);
  let v = 0;
  for (let i = 0; i < s.next; i++) if (!s.seats.includes(i)) v += 30 * Math.pow(1.5, lvOf(P.orders[i].t));
  const want = new Array(SIZE).fill(0); s.seats.forEach(oi => { if (oi >= 0) want[P.orders[oi].t]++; });
  for (let t = 0; t < NI; t++) { if (!s.inv[t]) continue; const lv = lvOf(t) + 1; if (lv > need[chOf(t)]) v -= 6 * s.inv[t]; else v += s.inv[t] * 2 * Math.pow(P.grow, lv - 1) * (want[t] ? 3 : 1); }
  // ingredients: a pair that can be mixed is worth something; one spare waiting for its partner is worth a
  // little; piles beyond that are clutter (otherwise the search happily hoards flour)
  const left = s.inv.slice();
  for (const r of P.recipes) if (need[r.ch]) { const pairs = Math.min(left[r.a], left[r.b]); v += pairs * 1.2; left[r.a] -= pairs; left[r.b] -= pairs; }
  for (let t = NI; t < SIZE; t++) if (left[t]) { const useful = P.recipes.some(r => need[r.ch] && (r.a === t || r.b === t)); v += useful ? 0.5 - 3 * (left[t] - 1) : -5 * left[t]; }
  if (P.cap - count(s) <= 1) v -= 4;
  s.dl.forEach(d => { if (d !== Infinity) v -= Math.max(0, 6 - (d - s.used)) * 2; });
  return v - s.used * 0.01;
}
function solve(L, { width = 1500, wantPath = false, maxUsed = 300, start = null, grow = null } = {}) {
  const P = prepare(L); P.grow = grow ?? L.grow ?? 1.5;   // how much more each step up is worth (big showpiece orders search better with more)
  let layer = [start || startState(P)], visited = 0;
  for (let used = layer[0].used; used <= maxUsed; used++) {
    const seen = new Set(), all = [];
    const push = s => { const k = key(s); if (seen.has(k)) return false; seen.add(k); all.push(s); return true; };
    layer.forEach(push);
    for (let i = 0; i < all.length && all.length < width * 10; i++) {
      const s = all[i];
      if (done(s)) return { par: used, visited, path: wantPath ? pathTo(s) : null };
      for (const n of freeMoves(P, s)) { if (wantPath) n.prev = s; if (push(n)) visited++; }
    }
    const fin = all.find(done); if (fin) return { par: used, visited, path: wantPath ? pathTo(fin) : null };
    const next = [], nseen = new Set();
    for (const s of all) for (let g = 0; g < P.seq.length; g++) {
      const n = tapMove(P, s, g); if (!n) continue;
      const k = key(n); if (nseen.has(k)) continue; nseen.add(k);
      if (wantPath) n.prev = s; n.sc = score(P, n); next.push(n);
    }
    if (!next.length) return { par: null, visited };
    next.sort((a, b) => b.sc - a.sc);
    layer = next.slice(0, width);
  }
  return { par: null, visited };
  function pathTo(s) { const p = []; for (let x = s; x && x.how; x = x.prev) p.unshift(x.how); return p; }
}
// A careless player: serves when it can, mixes any recipe it can as soon as it can, merges as soon as it can
// (takes a triple only if it happens to have one), taps whichever source helps the most-needed chain right now.
function careless(L) {
  const P = prepare(L);
  let s = startState(P);
  for (let step = 0; step < 4000; step++) {
    if (done(s)) return s.used;
    const need = needs(P, s);
    const k = s.seats.findIndex(oi => oi >= 0 && s.inv[P.orders[oi].t] > 0);
    if (k >= 0) { const t = P.orders[s.seats[k]].t; s.inv[t]--; seat(P, s, k); continue; }
    const r = P.recipes.find(r => need[r.ch] && s.inv[r.a] && s.inv[r.b]);
    if (r) { s.inv[r.a]--; s.inv[r.b]--; s.inv[r.out]++; continue; }
    let did = false;
    for (let t = 0; t < NI && !did; t++) {
      const lv = lvOf(t) + 1; if (lv >= MAX || lv + 1 > need[chOf(t)] || !s.inv[t]) continue;
      const wanted = s.seats.filter(oi => oi >= 0 && P.orders[oi].t === t).length;
      if (P.triple && s.inv[t] - wanted >= 3) { s.inv[t] -= 3; s.inv[t + 1] += 2; did = true; }
      else if (s.inv[t] - wanted >= 2) { s.inv[t] -= 2; s.inv[t + 1]++; did = true; }
    }
    if (did) continue;
    if (count(s) >= P.cap) {
      let best = -1, bv = 1e9;
      for (let t = 0; t < SIZE; t++) if (s.inv[t]) {
        const v = isIng(t) ? (P.recipes.some(r => need[r.ch] && (r.a === t || r.b === t)) ? 5 : -100) : (lvOf(t) + 1 > need[chOf(t)] ? -100 : 0) + need[chOf(t)] * 10 + lvOf(t);
        if (v < bv) { bv = v; best = t; }
      }
      if (best < 0) return null; s.inv[best]--; continue;
    }
    // the chain the customers at the counter want most; get a missing ingredient for it
    const seatedCh = s.seats.filter(oi => oi >= 0).map(oi => chOf(P.orders[oi].t));
    let bestG = -1, gv = -1;
    P.seq.forEach((q, g) => {
      if (s.idx[g] >= q.length) return; const t = q[s.idx[g]];
      let v = 0;
      for (const r of P.recipes) if (r.a === t || r.b === t) { const other = r.a === t ? r.b : r.a; v = Math.max(v, (seatedCh.includes(r.ch) ? 10 : need[r.ch] ? 3 : 0) + (s.inv[other] && !s.inv[t] ? 5 : 0)); }
      if (v > gv) { gv = v; bestG = g; }
    });
    if (bestG < 0 || gv <= 0) return null;
    if (s.dl.some(d => d < s.used + 1)) return null;
    s.inv[P.seq[bestG][s.idx[bestG]++]]++; s.used++;
  }
  return null;
}
const nameOf = t => (isIng(t) ? ["ing", ING[t - NI]] : [CH[chOf(t)], lvOf(t) + 1]);
// the game's position (board squares) as a solver position, so the hint can look ahead from there
function fromGame(L, g) {
  const s = { inv: new Array(SIZE).fill(0), idx: g.taps.slice(), used: g.used, next: g.queue.length ? g.queue[0][2] : L.orders.length, seats: [], dl: [] };
  // a secret 8th treat is never needed; it only takes up a square, so count it as an ingredient this level never uses
  const spare = ING.find(i => !RECIPES.some(r => L.chains.includes(r[2]) && (r[0] === i || r[1] === i)));
  g.cells.forEach(c => { if (!c) return; if (c.lv > MAX) { s.inv[spare ? ing(spare) : id(c.ch, MAX)]++; return; } s.inv[c.ing ? ing(c.ing) : id(c.ch, c.lv)]++; });
  g.seats.forEach((o, k) => { s.seats[k] = o ? o[2] : -1; s.dl[k] = o && o[3] != null ? o[3] : Infinity; });
  return s;
}
return { solve, careless, prepare, nameOf, fromGame, CH, ING, RECIPES, MAX, NI };
})();
if (typeof module !== "undefined") module.exports = SOLVER;
