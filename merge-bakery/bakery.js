// Merge Bakery rules for the game page (the solver in solver.js works out the same rules without positions).
// Board squares hold nothing (null) or a treat {ch: chain, lv: 1-7, box: 1 if still gift-wrapped}.
// Each level has its own board size (L.w × L.h). The machines sit on the café counter above the board and
// make a fixed list of treats (L.gens[g].seq), so a level always plays out the same way and you can see
// what's coming. Customers stand at three spots; some will only wait a few machine taps (their "wait").
const BAKERY = (() => {
  const MAX = 7;
  const CHAINS = {
    bread:     { name: "Bread",     items: ["🌾", "🫓", "🥨", "🥯", "🥐", "🥖", "🍞"], names: ["Wheat", "Flatbread", "Pretzel", "Bagel", "Croissant", "Baguette", "Fresh Loaf"] },
    sweets:    { name: "Sweets",    items: ["🍬", "🍪", "🍩", "🧁", "🥧", "🍰", "🎂"], names: ["Candy", "Cookie", "Donut", "Cupcake", "Pie", "Cake Slice", "Party Cake"] },
    breakfast: { name: "Breakfast", items: ["🥚", "🥛", "🧈", "🥞", "🧇", "🍮", "🍨"], names: ["Egg", "Milk", "Butter", "Pancakes", "Waffle", "Pudding", "Sundae"] },
    drinks:    { name: "Drinks",    items: ["🫘", "☕", "🍵", "🧃", "🥤", "🧋", "🍹"], names: ["Beans", "Coffee", "Tea", "Juice", "Smoothie", "Bubble Tea", "Fancy Punch"] }
  };
  // at: where along the counter a machine sits (0 = left, 1 = right); its treats land nearest that part of the board
  const MACHINES = {
    oven:     { ch: "bread",     name: "Oven",             at: 0.08 },
    mixer:    { ch: "sweets",    name: "Mixer",            at: 0.36 },
    fridge:   { ch: "breakfast", name: "Fridge",           at: 0.62 },
    espresso: { ch: "drinks",    name: "Espresso Machine", at: 0.9 }
  };
  const output = (L, g, n) => { const x = L.gens[g].seq[n]; return x ? { ch: x[0], lv: x[1] } : null; };
  const preview = (s, L, g, k = 3) => L.gens[g].seq.slice(s.taps[g], s.taps[g] + k).map(([ch, lv]) => ({ ch, lv }));
  function start(L) {
    const cells = Array(L.w * L.h).fill(null);
    (L.boxes || []).forEach(b => { cells[b.r * L.w + b.c] = { ch: b.ch, lv: b.lv, box: 1 }; });
    (L.items || []).forEach(b => { cells[b.r * L.w + b.c] = { ch: b.ch, lv: b.lv }; });
    // three spots at the counter: [chain, level, customer number, last tap they'll wait for (or null)]
    const q = L.orders.map((o, i) => [o[0], o[1], i, o[2] ?? null]);
    const s = { w: L.w, h: L.h, cells, energy: L.energy, used: 0, seats: [null, null, null], queue: q, taps: L.gens.map(() => 0) };
    for (let k = 0; k < 3; k++) seatNext(s, k);
    return s;
  }
  function seatNext(s, k) {
    const o = s.queue.shift();
    s.seats[k] = o ? [o[0], o[1], o[2], o[3] == null ? null : s.used + o[3]] : null;
  }
  const clone = s => ({ w: s.w, h: s.h, energy: s.energy, used: s.used, cells: s.cells.map(c => c && { ...c }), seats: s.seats.map(o => o && o.slice()), queue: s.queue.map(o => o.slice()), taps: s.taps.slice() });
  const orders = s => s.seats.map((o, k) => o && { k, o }).filter(Boolean);
  const isItem = c => c && c.ch !== undefined;
  const waitLeft = (s, k) => (s.seats[k] && s.seats[k][3] != null ? s.seats[k][3] - s.used : null);
  // where a new treat lands: the empty square nearest the top under the machine, or -1 when the board is full
  function landing(s, at) {
    const col = at * (s.w - 1);
    let best = -1, bd = 1e9;
    s.cells.forEach((c, i) => { if (c) return; const d = Math.floor(i / s.w) * 1.01 + Math.abs(i % s.w - col); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const neighbors = (s, i) => { const r = Math.floor(i / s.w), c = i % s.w, out = []; if (r > 0) out.push(i - s.w); if (r < s.h - 1) out.push(i + s.w); if (c > 0) out.push(i - 1); if (c < s.w - 1) out.push(i + 1); return out; };
  // ---- moves: each returns a new state, or null if not allowed ----
  function tap(s, L, g) {
    const m = L.gens[g]; if (!m || s.energy <= 0) return null;
    const out = output(L, g, s.taps[g]); if (!out) return null;
    const to = landing(s, MACHINES[m.k].at); if (to < 0) return null;
    const n = clone(s); n.taps[g]++;
    n.cells[to] = { ch: out.ch, lv: out.lv }; n.energy--; n.used++; n.spawned = to;
    // anyone who has run out of patience leaves (the level is lost; Undo brings them back)
    n.seats.forEach((o, k) => { if (o && o[3] != null && n.used > o[3]) n.gaveUp = k; });
    return n;
  }
  const canMerge = (a, b) => isItem(a) && isItem(b) && !a.box && a.ch === b.ch && a.lv === b.lv && a.lv < MAX;
  // the third treat for "3 for 2": a matching treat that, with the moved treat and the target, makes one
  // group of three touching side by side (a row, a column or an L) before the merge
  function thirdFor(s, L, from, to) {
    if (L.triple === false) return -1;
    const a = s.cells[from], b = s.cells[to];
    if (!canMerge(a, b) || b.box) return -1;
    const touch = (x, y) => neighbors(s, x).includes(y);
    return [...neighbors(s, to), ...neighbors(s, from)].find(j => j !== from && j !== to && canMerge(a, s.cells[j]) && !s.cells[j].box
      && (touch(from, to) + touch(from, j) + touch(to, j)) >= 2) ?? -1;   // three squares are one group when at least two pairs touch
  }

  function move(s, L, from, to) {
    if (from === to) return null;
    const a = s.cells[from], b = s.cells[to];
    if (!isItem(a) || a.box) return null;
    const n = clone(s);
    if (canMerge(a, b)) {
      const c = thirdFor(s, L, from, to);
      n.cells[to] = { ch: a.ch, lv: a.lv + 1 }; n.cells[from] = null;
      if (c >= 0) { n.cells[c] = { ch: a.ch, lv: a.lv + 1 }; n.merged = [to, c]; n.triple = true; }   // 3 for 2!
      else n.merged = [to];
      if (b.box) n.unboxed = true;
      return n;
    }
    if (!b) { n.cells[to] = n.cells[from]; n.cells[from] = null; return n; }
    if (b.box) return null;
    n.cells[to] = a; n.cells[from] = b; return n;     // swap places
  }
  function serveFrom(s, k) {
    const o = s.seats[k]; if (!o) return -1;
    return s.cells.findIndex(c => isItem(c) && !c.box && c.ch === o[0] && c.lv === o[1]);
  }
  function serve(s, k, fromCell) {
    const i = fromCell ?? serveFrom(s, k); if (i < 0) return null;
    const c = s.cells[i], o = s.seats[k];
    if (!o || !isItem(c) || c.box || c.ch !== o[0] || c.lv !== o[1]) return null;
    const n = clone(s); n.cells[i] = null; seatNext(n, k); n.servedAt = k; return n;
  }
  function trash(s, i) { const c = s.cells[i]; if (!isItem(c) || c.box) return null; const n = clone(s); n.cells[i] = null; return n; }
  const won = s => s.queue.length === 0 && s.seats.every(o => !o);
  function mergePairs(s) {
    const out = [];
    s.cells.forEach((a, i) => { if (!isItem(a) || a.box || a.lv >= MAX) return; s.cells.forEach((b, j) => { if (j !== i && canMerge(a, b)) out.push([i, j]); }); });
    return out;
  }
  // nothing more can happen: someone gave up, or out of ⚡ (or recipes) with nothing to merge or serve
  const stuck = (s, L) => !won(s) && (s.gaveUp !== undefined || ((s.energy <= 0 || L.gens.every((g, k) => s.taps[k] >= g.seq.length)) && !orders(s).some(({ k }) => serveFrom(s, k) >= 0) && !mergePairs(s).length));
  return { MAX, CHAINS, MACHINES, output, preview, start, clone, orders, isItem, waitLeft, landing, neighbors, tap, canMerge, thirdFor, move, serveFrom, serve, trash, won, mergePairs, stuck };
})();
if (typeof module !== "undefined") module.exports = BAKERY;
