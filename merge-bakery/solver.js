// Merge Bakery puzzle solver. Used by the level builder (tools/mb-levels.js) and by the game's 💡 hint. Finds the fewest machine taps (⚡) that serve every customer.
// Positions on the board don't matter to the answer (treats can be moved and swapped for free), so a position
// is just: how many of each treat, how many gift boxes, how far each machine's recipe list has gone, who is
// at the counter, and who's next in line.
//   Rules: tap a machine → its next treat (fixed list); 2 matching → 1 of the next; 3 matching → 2 of the next;
//   a treat onto a matching gift box → 1 of the next (unwrapped); serve a customer their treat; toss a treat.
//   The board holds `cap` things (treats + boxes). A customer with `wait` must be served within that many taps
//   after they reach the counter.
const SOLVER = (() => {
const CH = ["bread", "sweets", "breakfast", "drinks"], MAX = 7, SLOTS = 3;
const OWN = { oven: "bread", mixer: "sweets", fridge: "breakfast", espresso: "drinks" };
const id = (ch, lv) => CH.indexOf(ch) * MAX + (lv - 1);

function prepare(L) {
  const P = {
    cap: L.w * L.h,
    seq: L.gens.map(g => g.seq.map(([ch, lv]) => id(ch, lv))),
    orders: L.orders.map(o => ({ t: id(o[0], o[1]), wait: o[2] ?? null })),
    inv0: new Array(CH.length * MAX).fill(0), box0: new Array(CH.length * MAX).fill(0),
    triple: L.triple !== false
  };
  (L.items || []).forEach(b => P.inv0[id(b.ch, b.lv)]++);
  (L.boxes || []).forEach(b => P.box0[id(b.ch, b.lv)]++);
  return P;
}
const lvOf = t => t % MAX, chOf = t => Math.floor(t / MAX);

// state: { inv[], box[], idx[], used, next (next order index waiting in line), seats: [orderIndex|-1], dl: [deadline|Infinity] }
function startState(P) {
  const s = { inv: P.inv0.slice(), box: P.box0.slice(), idx: P.seq.map(() => 0), used: 0, next: 0, seats: [], dl: [] };
  for (let k = 0; k < SLOTS; k++) seat(P, s, k);
  return s;
}
function seat(P, s, k) {
  if (s.next < P.orders.length) { const o = P.orders[s.next]; s.seats[k] = s.next++; s.dl[k] = o.wait == null ? Infinity : s.used + o.wait; }
  else { s.seats[k] = -1; s.dl[k] = Infinity; }
}
const count = s => s.inv.reduce((a, x) => a + x, 0) + s.box.reduce((a, x) => a + x, 0);
const done = s => s.seats.every(x => x < 0);
const clone = s => ({ inv: s.inv.slice(), box: s.box.slice(), idx: s.idx.slice(), used: s.used, next: s.next, seats: s.seats.slice(), dl: s.dl.slice() });
// seats are interchangeable for the answer, so sort them in the key
const key = s => s.inv.join(",") + "|" + s.box.join(",") + "|" + s.idx.join(",") + "|" + s.next + "|" + s.seats.map((o, k) => o + ":" + (s.dl[k] === Infinity ? "-" : s.dl[k] - s.used)).sort().join(",");

// the highest level of each chain anything still needs (orders waiting or seated)
function needs(P, s) {
  const need = new Array(CH.length).fill(0);
  const add = oi => { if (oi >= 0) { const t = P.orders[oi].t; need[chOf(t)] = Math.max(need[chOf(t)], lvOf(t) + 1); } };
  s.seats.forEach(add); for (let i = s.next; i < P.orders.length; i++) add(i);
  return need;
}

// free moves (no energy): returns list of next states
function freeMoves(P, s) {
  const out = [], need = needs(P, s), full = count(s) >= P.cap;
  // serve
  s.seats.forEach((oi, k) => { if (oi < 0) return; const t = P.orders[oi].t; if (s.inv[t] > 0) { const n = clone(s); n.inv[t]--; n.how = { k: "serve", t, wait: s.dl[k] === Infinity ? null : s.dl[k] - s.used }; seat(P, n, k); out.push(n); } });
  for (let t = 0; t < s.inv.length; t++) {
    if (!s.inv[t]) continue;
    const lv = lvOf(t) + 1, ch = chOf(t);
    if (lv < MAX && lv + 1 <= need[ch]) {
      if (s.inv[t] >= 2) { const n = clone(s); n.inv[t] -= 2; n.inv[t + 1] += 1; n.how = { k: "m2", t }; out.push(n); }
      if (P.triple && s.inv[t] >= 3) { const n = clone(s); n.inv[t] -= 3; n.inv[t + 1] += 2; n.how = { k: "m3", t }; out.push(n); }
      if (s.box[t] > 0) { const n = clone(s); n.inv[t] -= 1; n.box[t] -= 1; n.inv[t + 1] += 1; n.how = { k: "unbox", t }; out.push(n); }
    }
    if (full) { const n = clone(s); n.inv[t]--; n.how = { k: "toss", t }; out.push(n); }
  }
  return out;
}
function tapMove(P, s, g) {
  if (s.idx[g] >= P.seq[g].length || count(s) >= P.cap) return null;
  if (s.dl.some(d => d < s.used + 1)) return null;          // someone would give up
  const n = clone(s); n.inv[P.seq[g][n.idx[g]++]]++; n.used++; n.how = { k: "tap", g };
  return n;
}

// How promising a position is (for the beam search): treats count by what they cost to make with
// "3 for 2" merges (a level-v treat ≈ 1.5^(v-1) taps), but only up to what orders still need; served orders
// count most; clutter (treats nobody needs) counts against; a gift box that can be opened soon is a small plus.
function score(P, s) {
  const need = needs(P, s);
  let v = s.next * 40 - s.seats.filter(x => x >= 0).length * 0;   // customers already reached the counter
  for (let i = 0; i < s.next; i++) if (!s.seats.includes(i)) v += 30 * Math.pow(1.5, lvOf(P.orders[i].t));
  // what the seated customers want, matched against what we hold
  const want = new Array(s.inv.length).fill(0);
  s.seats.forEach(oi => { if (oi >= 0) want[P.orders[oi].t]++; });
  for (let t = 0; t < s.inv.length; t++) {
    if (!s.inv[t]) continue;
    const lv = lvOf(t) + 1;
    if (lv > need[chOf(t)]) v -= 6 * s.inv[t];                 // clutter
    else v += s.inv[t] * Math.pow(1.5, lv - 1) * (want[t] ? 3 : 1);
  }
  for (let t = 0; t < s.box.length; t++) if (s.box[t] && lvOf(t) + 1 < need[chOf(t)]) v += 0.5 * s.box[t];
  const free = P.cap - count(s);
  if (free <= 1) v -= 4;                                         // a nearly full board is risky
  // impatient customers close to leaving
  s.dl.forEach(d => { if (d !== Infinity) v -= Math.max(0, 6 - (d - s.used)) * 2; });
  return v - s.used * 0.01;
}

// Beam search: step through taps; at each step keep the `width` most promising positions (after all free
// moves). Returns the fewest taps found (par), or null. With wantPath, also the moves.
function solve(L, { width = 1500, wantPath = false, maxUsed = 300, start = null } = {}) {
  const P = prepare(L);
  let layer = [start || startState(P)], visited = 0;
  for (let used = layer[0].used; used <= maxUsed; used++) {
    // all free moves from this layer's positions
    const seen = new Set(), all = [];
    const push = s => { const k = key(s); if (seen.has(k)) return false; seen.add(k); all.push(s); return true; };
    layer.forEach(push);
    for (let i = 0; i < all.length && all.length < width * 10; i++) {
      const s = all[i];
      if (done(s)) return { par: used, visited, path: wantPath ? pathTo(s) : null };
      for (const n of freeMoves(P, s)) { if (wantPath) n.prev = s; if (push(n)) visited++; }
    }
    const fin = all.find(done); if (fin) return { par: used, visited, path: wantPath ? pathTo(fin) : null };
    // taps → next step; keep the best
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

// A careless player: serves when it can, merges pairs as soon as it can (never holds for 3), taps the machine
// whose chain is most behind, tosses the least useful treat when the board is full. Returns taps used, or null.
function careless(L) {
  const P = prepare(L);
  let s = startState(P);
  for (let step = 0; step < 3000; step++) {
    if (done(s)) return s.used;
    const need = needs(P, s);
    // serve
    const k = s.seats.findIndex(oi => oi >= 0 && s.inv[P.orders[oi].t] > 0);
    if (k >= 0) { const t = P.orders[s.seats[k]].t; s.inv[t]--; seat(P, s, k); continue; }
    // merge the lowest useful pair (or unbox)
    let did = false;
    for (let t = 0; t < s.inv.length && !did; t++) {
      const lv = lvOf(t) + 1; if (lv >= MAX || lv + 1 > need[chOf(t)] || !s.inv[t]) continue;
      const wanted = s.seats.filter(oi => oi >= 0 && P.orders[oi].t === t).length;
      if (s.box[t] && s.inv[t] > wanted) { s.inv[t]--; s.box[t]--; s.inv[t + 1]++; did = true; }
      else if (P.triple && s.inv[t] - wanted >= 3) { s.inv[t] -= 3; s.inv[t + 1] += 2; did = true; }
      else if (s.inv[t] - wanted >= 2) { s.inv[t] -= 2; s.inv[t + 1]++; did = true; }
    }
    if (did) continue;
    if (count(s) >= P.cap) {
      // toss: something above what's needed, else the lowest level of the least-needed chain
      let best = -1, bv = 1e9;
      for (let t = 0; t < s.inv.length; t++) if (s.inv[t]) { const v = (lvOf(t) + 1 > need[chOf(t)] ? -100 : 0) + need[chOf(t)] * 10 + lvOf(t); if (v < bv) { bv = v; best = t; } }
      if (best < 0) return null; s.inv[best]--; continue;
    }
    // tap the machine whose next treat is most wanted (looks only at the next treat, like a hurried player)
    let bestG = -1, gv = -1;
    // value: the next treat is useful, and this machine makes the chain the customers want
    P.seq.forEach((q, g) => { if (s.idx[g] >= q.length) return; const t = q[s.idx[g]], own = L.gens[g].seq.length ? CH.indexOf(OWN[L.gens[g].k]) : -1;
      const v = (lvOf(t) + 1 <= need[chOf(t)] ? 10 : 0) + (own >= 0 && need[own] ? 5 + need[own] : 0); if (v > gv) { gv = v; bestG = g; } });
    if (bestG < 0) return null;
    if (s.dl.some(d => d < s.used + 1)) return null;
    s.inv[P.seq[bestG][s.idx[bestG]++]]++; s.used++;
  }
  return null;
}
// The game's position (with board squares) as a solver position, so the hint can look ahead from there.
function fromGame(L, g) {
  const P = prepare(L), s = { inv: new Array(CH.length * MAX).fill(0), box: new Array(CH.length * MAX).fill(0), idx: g.taps.slice(), used: g.used, next: g.queue.length ? g.queue[0][2] : L.orders.length, seats: [], dl: [] };
  g.cells.forEach(c => { if (c && c.ch) (c.box ? s.box : s.inv)[id(c.ch, c.lv)]++; });
  g.seats.forEach((o, k) => { s.seats[k] = o ? o[2] : -1; s.dl[k] = o && o[3] != null ? o[3] : Infinity; });
  return s;
}
const nameOf = t => [CH[chOf(t)], lvOf(t) + 1];
return { solve, careless, prepare, fromGame, nameOf, CH, MAX };
})();
if (typeof module !== "undefined") module.exports = SOLVER;
