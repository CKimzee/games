// Merge Bakery rules, shared by the game page and the level builder (tools/mb-levels.js).
// Board squares hold nothing (null), a machine {g: index}, or a treat {ch: chain, lv: 1-7, box: 1 if still gift-wrapped}.
// Machines follow a fixed pattern per level (seeded), so every try of a level plays out the same way.
const BAKERY = (() => {
  const W = 7, H = 8, MAX = 7;
  const CHAINS = {
    bread:     { name: "Bread",     items: ["🌾", "🫓", "🥨", "🥯", "🥐", "🥖", "🍞"], names: ["Wheat", "Flatbread", "Pretzel", "Bagel", "Croissant", "Baguette", "Fresh Loaf"] },
    sweets:    { name: "Sweets",    items: ["🍬", "🍪", "🍩", "🧁", "🥧", "🍰", "🎂"], names: ["Candy", "Cookie", "Donut", "Cupcake", "Pie", "Cake Slice", "Party Cake"] },
    breakfast: { name: "Breakfast", items: ["🥚", "🥛", "🧈", "🥞", "🧇", "🍮", "🍨"], names: ["Egg", "Milk", "Butter", "Pancakes", "Waffle", "Pudding", "Sundae"] },
    drinks:    { name: "Drinks",    items: ["🫘", "☕", "🍵", "🧃", "🥤", "🧋", "🍹"], names: ["Beans", "Coffee", "Tea", "Juice", "Smoothie", "Bubble Tea", "Fancy Punch"] }
  };
  const MACHINES = {
    oven:   { ch: "bread",     icon: "🔥", name: "Oven" },
    mixer:  { ch: "sweets",    icon: "🥣", name: "Mixing Bowl" },
    hen:    { ch: "breakfast", icon: "🐔", name: "Hen House" },
    kettle: { ch: "drinks",    icon: "🫖", name: "Kettle" }
  };
  const worth = lv => 1 << (lv - 1);       // how many level-1 treats it takes to make one
  function hash(a, b, c) {
    let h = (a * 1000003 ^ b * 7919 ^ c * 104729) >>> 0;
    h = Math.imul(h ^ h >>> 16, 0x45d9f3b) >>> 0; h = Math.imul(h ^ h >>> 16, 0x45d9f3b) >>> 0;
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  // What machine g makes on its n-th tap in level L: mostly its own chain, sometimes one of the level's other chains.
  function output(L, g, n) {
    const own = MACHINES[L.gens[g].k].ch, others = L.chains.filter(c => c !== own);
    const r = hash(L.seed, g + 1, n), r2 = hash(L.seed + 77, g + 1, n);
    const ch = !others.length || r < (L.own ?? 0.75) ? own : others[Math.floor((r - (L.own ?? 0.75)) / (1 - (L.own ?? 0.75)) * others.length) % others.length];
    const lv = r2 < (L.lucky ?? 0) ? 2 : 1;
    return { ch, lv };
  }
  function start(L) {
    const cells = Array(W * H).fill(null);
    L.gens.forEach((g, i) => { cells[g.r * W + g.c] = { g: i }; });
    (L.boxes || []).forEach(b => { cells[b.r * W + b.c] = { ch: b.ch, lv: b.lv, box: 1 }; });
    (L.items || []).forEach(b => { cells[b.r * W + b.c] = { ch: b.ch, lv: b.lv }; });
    return { cells, energy: L.energy, used: 0, queue: L.orders.map(o => o.slice()), taps: L.gens.map(() => 0) };
  }
  const clone = s => ({ cells: s.cells.map(c => c && { ...c }), energy: s.energy, used: s.used, queue: s.queue.map(o => o.slice()), taps: s.taps.slice() });
  const ACTIVE = 3;
  const active = s => s.queue.slice(0, ACTIVE);
  const isItem = c => c && c.ch !== undefined;
  // nearest empty square to a machine (steps along the grid), or -1 when the board is full
  function nearestEmpty(s, from) {
    const fr = Math.floor(from / W), fc = from % W;
    let best = -1, bd = 1e9;
    s.cells.forEach((c, i) => { if (c) return; const d = Math.abs(Math.floor(i / W) - fr) + Math.abs(i % W - fc); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  // ---- moves: each returns a new state, or null if not allowed ----
  function tap(s, L, i) {
    const m = s.cells[i]; if (!m || m.g === undefined || s.energy <= 0) return null;
    const to = nearestEmpty(s, i); if (to < 0) return null;
    const n = clone(s), out = output(L, m.g, n.taps[m.g]++);
    n.cells[to] = { ch: out.ch, lv: out.lv }; n.energy--; n.used++; n.spawned = to;
    return n;
  }
  const canMerge = (a, b) => isItem(a) && isItem(b) && !a.box && a.ch === b.ch && a.lv === b.lv && a.lv < MAX;
  function move(s, from, to) {
    if (from === to) return null;
    const a = s.cells[from], b = s.cells[to];
    if (!a || a.box) return null;
    const n = clone(s);
    if (canMerge(a, b)) { n.cells[to] = { ch: a.ch, lv: a.lv + 1 }; n.cells[from] = null; n.merged = to; return n; }
    if (!b) { n.cells[to] = n.cells[from]; n.cells[from] = null; return n; }
    if (b.box) return null;
    n.cells[to] = a; n.cells[from] = b; return n;     // swap places
  }
  // which square would be used to fill active order k (an unwrapped matching treat), or -1
  function serveFrom(s, k) {
    const o = s.queue[k]; if (!o || k >= ACTIVE) return -1;
    return s.cells.findIndex(c => isItem(c) && !c.box && c.ch === o[0] && c.lv === o[1]);
  }
  function serve(s, k, fromCell) {
    const i = fromCell ?? serveFrom(s, k); if (i < 0) return null;
    const c = s.cells[i], o = s.queue[k];
    if (!isItem(c) || c.box || c.ch !== o[0] || c.lv !== o[1] || k >= ACTIVE) return null;
    const n = clone(s); n.cells[i] = null; n.queue.splice(k, 1); return n;
  }
  function trash(s, i) { const c = s.cells[i]; if (!isItem(c) || c.box) return null; const n = clone(s); n.cells[i] = null; return n; }
  const won = s => s.queue.length === 0;
  function mergePairs(s) {
    const out = [];
    s.cells.forEach((a, i) => { if (!isItem(a) || a.box || a.lv >= MAX) return; s.cells.forEach((b, j) => { if (j !== i && canMerge(a, b)) out.push([i, j]); }); });
    return out;
  }
  // Out of energy with nothing left to do: no order can be filled and nothing can be merged.
  const stuck = s => !won(s) && s.energy <= 0 && !active(s).some((o, k) => serveFrom(s, k) >= 0) && !mergePairs(s).length;

  // ---- the computer player (sets each level's star targets) ----
  // It looks only at the orders on screen, like a person, and keeps tapping until it wins (energy is not limited).
  // One move of the computer player: what it would do next, or null if it's stuck.
  function botStep(s, L) {
    let k = active(s).findIndex((o, k) => serveFrom(s, k) >= 0);
    if (k >= 0) return { k: "serve", o: k };
    const need = {};
    active(s).forEach(([ch, lv]) => { (need[ch] ||= []).push(lv); });
    const maxNeed = ch => (need[ch] ? Math.max(...need[ch]) : 0);
    const keepCount = (ch, lv) => (need[ch] || []).filter(x => x === lv).length;
    const have = (ch, lv) => s.cells.filter(c => isItem(c) && c.ch === ch && c.lv === lv).length;
    // merge treats when the result isn't bigger than needed and it doesn't use up a treat an order wants
    const pairs = mergePairs(s).filter(([i, j]) => { const a = s.cells[i]; return a.lv + 1 <= maxNeed(a.ch) && have(a.ch, a.lv) > keepCount(a.ch, a.lv) + (s.cells[j].box ? 0 : 1) - 1; });
    if (pairs.length) {
      pairs.sort((p, q) => s.cells[p[0]].lv - s.cells[q[0]].lv || (s.cells[q[1]].box ? 1 : 0) - (s.cells[p[1]].box ? 1 : 0));
      return { k: "move", i: pairs[0][0], j: pairs[0][1] };
    }
    const useless = s.cells.map((c, i) => (isItem(c) && !c.box && c.lv > maxNeed(c.ch) ? i : -1)).filter(i => i >= 0);
    const empties = s.cells.filter(c => !c).length;
    if (empties <= 2 && useless.length) return { k: "trash", i: useless[0] };
    const deficit = {};
    for (const ch in need) {
      const want = need[ch].reduce((a, lv) => a + worth(lv), 0);
      const got = s.cells.reduce((a, c) => a + (isItem(c) && c.ch === ch && c.lv <= maxNeed(ch) ? worth(c.lv) : 0), 0);
      deficit[ch] = Math.max(0, want - got);
    }
    let bestG = -1, bv = -1;
    s.cells.forEach((c, i) => {
      if (!c || c.g === undefined) return;
      const own = MACHINES[L.gens[c.g].k].ch, others = L.chains.filter(x => x !== own), o = L.own ?? 0.75;
      let v = (others.length ? o : 1) * (deficit[own] || 0);
      others.forEach(x => { v += (1 - o) / others.length * (deficit[x] || 0); });
      if (v > bv) { bv = v; bestG = i; }
    });
    if (empties === 0) {
      const cand = s.cells.map((c, i) => (isItem(c) && !c.box ? i : -1)).filter(i => i >= 0);
      if (!cand.length) return null;
      cand.sort((a, b) => (s.cells[b].lv > maxNeed(s.cells[b].ch)) - (s.cells[a].lv > maxNeed(s.cells[a].ch)) || (deficit[s.cells[a].ch] || 0) - (deficit[s.cells[b].ch] || 0) || s.cells[a].lv - s.cells[b].lv);
      return { k: "trash", i: cand[0] };
    }
    if (bestG < 0 || bv <= 0) {
      const any = mergePairs(s).filter(([i]) => s.cells[i].lv + 1 <= maxNeed(s.cells[i].ch));
      return any.length ? { k: "move", i: any[0][0], j: any[0][1] } : null;
    }
    return { k: "tap", i: bestG };
  }
  function doStep(s, L, m) { return m.k === "serve" ? serve(s, m.o) : m.k === "move" ? move(s, m.i, m.j) : m.k === "trash" ? trash(s, m.i) : tap(s, L, m.i); }
  // The computer player sets each level's star targets. It looks only at the orders on screen, like a person,
  // and keeps going until it wins (energy is not limited).
  function bot(L, limit = 4000) {
    let s = start(L); s.energy = 1e9;
    for (let step = 0; step < limit && !won(s); step++) { const m = botStep(s, L); if (!m) return null; const n = doStep(s, L, m); if (!n) return null; s = n; }
    return won(s) ? s.used : null;
  }
  return { W, H, MAX, CHAINS, MACHINES, worth, output, start, clone, active, ACTIVE, isItem, nearestEmpty, tap, move, canMerge, serveFrom, serve, trash, won, mergePairs, stuck, bot, botStep, doStep };
})();
if (typeof module !== "undefined") module.exports = BAKERY;
