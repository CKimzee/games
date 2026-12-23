// Merge Bakery rules (recipes): the game page uses these; the solver (solver.js) works out the same rules without positions.
// Board squares hold nothing, an ingredient {ing: "flour"}, or a treat {ch, lv}.
// Drag an ingredient onto a different one that makes a recipe → the first treat of that chain.
// Treats merge as before: 2 matching → the next one; 3 side by side → 2 of the next.
const BAKERY = (() => {
  const MAX = 7;
  const CHAINS = {
    bread:     { name: "Bread",     items: ["🫓", "🥨", "🥯", "🥐", "🥖", "🍞", "🧺"], names: ["Dough", "Pretzel", "Bagel", "Croissant", "Baguette", "Fresh Loaf", "Bread Basket"] },
    sweets:    { name: "Sweets",    items: ["🍪", "🍩", "🍫", "🧁", "🥧", "🍰", "🎂"], names: ["Cookie", "Donut", "Fancy Chocolates", "Cupcake", "Pie", "Cake Slice", "Party Cake"] },
    breakfast: { name: "Breakfast", items: ["🥣", "🥞", "🧇", "🍮", "🍦", "🍨", "🍌"], names: ["Batter", "Pancakes", "Waffle", "Custard", "Soft Serve", "Sundae", "Banana Split"] },
    drinks:    { name: "Drinks",    items: ["☕", "🍵", "🧊", "🧋", "🫗", "🥤", "🫖"], names: ["Coffee", "Latte", "Cold Brew", "Bubble Tea", "Espresso", "Milkshake", "Tea Party"] }
  };
  // Secret 8th treats: never asked for, never shown in the book until made. Merging two 7s makes one.
  const SECRET = { bread: ["👑", "Royal Crown Loaf"], sweets: ["🏰", "Castle Cake"], breakfast: ["🌈", "Rainbow Parfait"], drinks: ["🫖", "Golden Teapot"] };
  const ING = {
    flour:  { e: "🌾", name: "Flour" },
    sugar:  { e: "🍬", name: "Sugar" },
    egg:    { e: "🥚", name: "Egg" },
    milk:   { e: "🥛", name: "Milk" },
    butter: { e: "🧈", name: "Butter" },
    beans:  { e: "🫘", name: "Coffee Beans" }
  };
  const RECIPES = [["flour", "egg", "bread"], ["sugar", "butter", "sweets"], ["flour", "milk", "breakfast"], ["milk", "beans", "drinks"]];
  // pantry sources and where they sit along the counter (0 = left, 1 = right)
  const SOURCES = {
    sack:    { name: "Flour Sack",     at: 0.08 },
    jar:     { name: "Sugar Jar",      at: 0.36 },
    fridge:  { name: "Fridge",         at: 0.62 },
    grinder: { name: "Coffee Grinder", at: 0.9 }
  };
  const SPOT = { sack: 0, jar: 1, fridge: 2, grinder: 3 };
  const recipeFor = (a, b, L) => { const r = RECIPES.find(([x, y, ch]) => L.chains.includes(ch) && ((a === x && b === y) || (a === y && b === x))); return r ? r[2] : null; };
  const emoji = c => (c.ing ? ING[c.ing].e : c.lv > MAX ? SECRET[c.ch][0] : CHAINS[c.ch].items[c.lv - 1]);
  const name = c => (c.ing ? ING[c.ing].name : c.lv > MAX ? SECRET[c.ch][1] : CHAINS[c.ch].names[c.lv - 1]);
  const preview = (s, L, g, k = 3) => L.gens[g].seq.slice(s.taps[g], s.taps[g] + k).map(i => ({ ing: i }));
  function start(L) {
    const cells = Array(L.w * L.h).fill(null);
    (L.items || []).forEach(b => { cells[b.r * L.w + b.c] = b.ing ? { ing: b.ing } : { ch: b.ch, lv: b.lv }; });
    const q = L.orders.map((o, i) => [o[0], o[1], i, o[2] ?? null]);
    const s = { w: L.w, h: L.h, cells, energy: L.energy, used: 0, seats: [null, null, null], queue: q, taps: L.gens.map(() => 0) };
    for (let k = 0; k < 3; k++) seatNext(s, k);
    return s;
  }
  function seatNext(s, k) { const o = s.queue.shift(); s.seats[k] = o ? [o[0], o[1], o[2], o[3] == null ? null : s.used + o[3]] : null; }
  const clone = s => ({ w: s.w, h: s.h, energy: s.energy, used: s.used, cells: s.cells.map(c => c && { ...c }), seats: s.seats.map(o => o && o.slice()), queue: s.queue.map(o => o.slice()), taps: s.taps.slice() });
  const orders = s => s.seats.map((o, k) => o && { k, o }).filter(Boolean);
  const isTreat = c => c && c.ch !== undefined;
  const waitLeft = (s, k) => (s.seats[k] && s.seats[k][3] != null ? s.seats[k][3] - s.used : null);
  function landing(s, at) {
    const col = at * (s.w - 1);
    let best = -1, bd = 1e9;
    s.cells.forEach((c, i) => { if (c) return; const d = Math.floor(i / s.w) * 1.01 + Math.abs(i % s.w - col); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const neighbors = (s, i) => { const r = Math.floor(i / s.w), c = i % s.w, out = []; if (r > 0) out.push(i - s.w); if (r < s.h - 1) out.push(i + s.w); if (c > 0) out.push(i - 1); if (c < s.w - 1) out.push(i + 1); return out; };
  function tap(s, L, g) {
    const m = L.gens[g]; if (!m || s.energy <= 0) return null;
    const item = m.seq[s.taps[g]]; if (!item) return null;
    const to = landing(s, SOURCES[m.k].at); if (to < 0) return null;
    const n = clone(s); n.taps[g]++;
    n.cells[to] = { ing: item }; n.energy--; n.used++; n.spawned = to;
    n.seats.forEach((o, k) => { if (o && o[3] != null && n.used > o[3]) n.gaveUp = k; });
    return n;
  }
  const canMerge = (a, b) => isTreat(a) && isTreat(b) && a.ch === b.ch && a.lv === b.lv && a.lv <= MAX;   // two 7s make the secret 8th
  const canMix = (a, b, L) => a && b && a.ing && b.ing && a.ing !== b.ing && !!recipeFor(a.ing, b.ing, L);
  // the third treat for "3 for 2": a matching treat that, with the moved treat and the target, makes one
  // group of three touching side by side (a row, a column or an L) before the merge
  function thirdFor(s, L, from, to) {
    if (L.triple === false) return -1;
    const a = s.cells[from], b = s.cells[to];
    if (!canMerge(a, b) || b.box) return -1;
    const touch = (x, y) => neighbors(s, x).includes(y);
    return [...neighbors(s, to), ...neighbors(s, from)].find(j => j !== from && j !== to && canMerge(a, s.cells[j])
      && (touch(from, to) + touch(from, j) + touch(to, j)) >= 2) ?? -1;   // three squares are one group when at least two pairs touch
  }

  function move(s, L, from, to) {
    if (from === to) return null;
    const a = s.cells[from], b = s.cells[to];
    if (!a) return null;
    const n = clone(s);
    if (canMix(a, b, L)) { n.cells[to] = { ch: recipeFor(a.ing, b.ing, L), lv: 1 }; n.cells[from] = null; n.mixed = to; return n; }
    if (canMerge(a, b)) {
      const c = thirdFor(s, L, from, to);
      n.cells[to] = { ch: a.ch, lv: a.lv + 1 }; n.cells[from] = null;
      if (c >= 0) { n.cells[c] = { ch: a.ch, lv: a.lv + 1 }; n.merged = [to, c]; n.triple = true; } else n.merged = [to];
      return n;
    }
    if (!b) { n.cells[to] = a; n.cells[from] = null; return n; }
    n.cells[to] = a; n.cells[from] = b; return n;   // swap
  }
  function serveFrom(s, k) { const o = s.seats[k]; if (!o) return -1; return s.cells.findIndex(c => isTreat(c) && c.ch === o[0] && c.lv === o[1]); }
  function serve(s, k, fromCell) {
    const i = fromCell ?? serveFrom(s, k); if (i < 0) return null;
    const c = s.cells[i], o = s.seats[k];
    if (!o || !isTreat(c) || c.ch !== o[0] || c.lv !== o[1]) return null;
    const n = clone(s); n.cells[i] = null; seatNext(n, k); n.servedAt = k; return n;
  }
  function trash(s, i) { if (!s.cells[i]) return null; const n = clone(s); n.cells[i] = null; return n; }
  const won = s => s.queue.length === 0 && s.seats.every(o => !o);
  function anyMove(s, L) { return s.cells.some((a, i) => a && s.cells.some((b, j) => j !== i && (canMerge(a, b) || canMix(a, b, L)))); }
  const stuck = (s, L) => !won(s) && (s.gaveUp !== undefined || (s.energy <= 0 && !orders(s).some(({ k }) => serveFrom(s, k) >= 0) && !anyMove(s, L)));
  return { MAX, SECRET, CHAINS, ING, RECIPES, SOURCES, SPOT, recipeFor, emoji, name, preview, start, clone, orders, isTreat, isItem: c => !!c, waitLeft, landing, neighbors, tap, canMerge, canMix, thirdFor, move, serveFrom, serve, trash, won, stuck };
})();
if (typeof module !== "undefined") module.exports = BAKERY;
