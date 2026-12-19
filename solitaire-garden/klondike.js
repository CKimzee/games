// Solitaire Garden rules (Klondike) and a solver that checks deals can be won.
// Shared by the game page and the deal finder (tools/solitaire-deals.js).
//
// Cards are numbers 0-51: suit = Math.floor(id / 13) (0 ♠, 1 ♥, 2 ♦, 3 ♣), rank = id % 13 + 1 (1 = A ... 13 = K).
// Deals come from a numbered shuffle, so a deal number always gives the same cards.
const KLONDIKE = (() => {
  const suit = c => Math.floor(c / 13), rank = c => c % 13 + 1, red = c => suit(c) === 1 || suit(c) === 2;
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // A deal: 7 tableau piles (pile i has i face-down cards and 1 face-up), the rest in the stock.
  function deal(seed) {
    const R = rng(seed * 2654435761 >>> 0), d = [...Array(52).keys()];
    for (let i = 51; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    const t = [];
    let k = 0;
    for (let i = 0; i < 7; i++) { const down = d.slice(k, k + i); k += i; t.push({ down, up: [d[k++]] }); }
    return { t, stock: d.slice(k).reverse(), waste: [], f: [0, 0, 0, 0] };   // stock top = last item
  }
  const canStack = (c, onto) => rank(onto) === rank(c) + 1 && red(onto) !== red(c);
  const canFound = (c, f) => f[suit(c)] === rank(c) - 1;
  const clone = s => ({ t: s.t.map(p => ({ down: p.down.slice(), up: p.up.slice() })), stock: s.stock.slice(), waste: s.waste.slice(), f: s.f.slice() });
  // Moving a card up is "safe" when nothing could ever need it on the table: aces and twos, or when both
  // foundations of the other color are high enough.
  function safeUp(c, f) {
    const r = rank(c); if (!canFound(c, f)) return false;
    if (r <= 2) return true;
    const other = red(c) ? [f[0], f[3]] : [f[1], f[2]];
    return other[0] >= r - 1 && other[1] >= r - 1;
  }
  function flip(s) { for (const p of s.t) if (!p.up.length && p.down.length) p.up.push(p.down.pop()); }
  // Moves cards up when that's safe; returns the moves it made (so a winning line can be replayed).
  function autoSafe(s) {
    let moved = true; const done = [];
    while (moved) {
      moved = false;
      s.t.forEach((p, i) => { const c = p.up[p.up.length - 1]; if (c !== undefined && safeUp(c, s.f)) { p.up.pop(); s.f[suit(c)]++; flip(s); moved = true; done.push({ k: "tf", i }); } });
      const w = s.waste[s.waste.length - 1]; if (w !== undefined && safeUp(w, s.f)) { s.waste.pop(); s.f[suit(w)]++; moved = true; done.push({ k: "wf" }); }
    }
    return done;
  }
  const won = s => s.f.every(x => x === 13);
  const key = s => s.t.map(p => p.down.length + ":" + p.up.join(",")).sort().join("|") + "#" + s.stock.join(",") + "#" + s.waste.join(",") + "#" + s.f.join(",");
  // Moves worth trying, most promising first. draw = 1 or 3.
  function moves(s, draw) {
    const out = [];
    const tops = s.t.map(p => p.up[p.up.length - 1]);
    // to the foundation
    s.t.forEach((p, i) => { const c = tops[i]; if (c !== undefined && canFound(c, s.f)) out.push({ k: "tf", i }); });
    const w = s.waste[s.waste.length - 1];
    if (w !== undefined && canFound(w, s.f)) out.push({ k: "wf" });
    // table to table: move a run when it uncovers a face-down card, frees a card for the foundation, or brings a king to an empty pile
    s.t.forEach((p, i) => {
      for (let j = 0; j < p.up.length; j++) {
        const c = p.up[j];
        const reveals = j === 0 && p.down.length > 0;
        const frees = j > 0 && canFound(p.up[j - 1], s.f);
        if (!reveals && !frees) continue;
        s.t.forEach((q, d) => {
          if (d === i) return;
          const top = tops[d];
          if (top === undefined ? rank(c) === 13 : canStack(c, top)) out.push({ k: "tt", i, j, d });
        });
      }
    });
    // waste to table
    if (w !== undefined) s.t.forEach((q, d) => { const top = tops[d]; if (top === undefined ? rank(w) === 13 : canStack(w, top)) out.push({ k: "wt", d }); });
    // draw from the stock (or turn the waste back over)
    if (s.stock.length || s.waste.length) out.push({ k: "draw" });
    // foundation back down to the table (rarely needed)
    s.t.forEach((q, d) => { const top = tops[d]; if (top === undefined) return; for (let u = 0; u < 4; u++) { const r = s.f[u]; if (r >= 3) { const c = u * 13 + r - 1; if (canStack(c, top)) out.push({ k: "ft", u, d }); } } });
    return out;
  }
  function apply(s, m, draw) {
    const n = clone(s);
    if (m.k === "tf") { const c = n.t[m.i].up.pop(); n.f[suit(c)]++; }
    else if (m.k === "wf") { const c = n.waste.pop(); n.f[suit(c)]++; }
    else if (m.k === "tt") { const run = n.t[m.i].up.splice(m.j); n.t[m.d].up.push(...run); }
    else if (m.k === "wt") { n.t[m.d].up.push(n.waste.pop()); }
    else if (m.k === "ft") { const c = m.u * 13 + n.f[m.u] - 1; n.f[m.u]--; n.t[m.d].up.push(c); }
    else if (m.k === "draw") {
      if (!n.stock.length) { n.stock = n.waste.reverse(); n.waste = []; }
      for (let i = 0; i < draw && n.stock.length; i++) n.waste.push(n.stock.pop());
    }
    flip(n);
    return n;
  }
  // Depth-first search with memory of positions already seen. Returns true if it finds a win within the limit,
  // false if it proves there's none, or null if it ran out of room (deal skipped).
  // With wantPath, a win returns the list of moves instead of true.
  function solve(start, draw, limit = 200000, wantPath = false) {
    const seen = new Set();
    let nodes = 0, aborted = false;
    const s0 = clone(start); flip(s0);
    const stack = [{ s: s0, ms: autoSafe(s0), up: null }];
    while (stack.length) {
      const node = stack.pop(), s = node.s;
      if (won(s)) {
        if (!wantPath) return true;
        const path = []; for (let n = node; n; n = n.up) path.unshift(...n.ms); return path;
      }
      const k = key(s); if (seen.has(k)) continue; seen.add(k);
      if (++nodes > limit) { aborted = true; break; }
      const ms = moves(s, draw);
      for (let i = ms.length - 1; i >= 0; i--) { const n = apply(s, ms[i], draw); stack.push({ s: n, ms: [ms[i], ...autoSafe(n)], up: wantPath ? node : null }); }
    }
    return aborted ? null : false;
  }
  return { suit, rank, red, rng, deal, canStack, canFound, clone, safeUp, flip, autoSafe, won, key, moves, apply, solve };
})();
if (typeof module !== "undefined") module.exports = KLONDIKE;
