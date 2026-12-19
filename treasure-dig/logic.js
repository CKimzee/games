// Treasure Dig board logic: making boards that can be solved by logic alone (no 50/50 guesses), and the
// careful-player reasoning used for that check and for the 💡 hint.
//
// The reasoning a careful player uses, from simplest up:
//   1. a number whose hidden neighbors must all be moles (or all be safe)
//   2. two numbers whose hidden neighbors overlap: the difference between them settles some squares
//   3. the mole counter: if the moles left equal the hidden squares left (or zero), they are all moles (or all safe)
// A board is kept only if, from the first tap, these rules alone reveal every safe square.
const DIG = (() => {
  function neighbors(W, H, c) {
    const x = c % W, y = (c / W) | 0, out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H) out.push(ny * W + nx);
    }
    return out;
  }
  function counts(W, H, mine) {
    const n = W * H, out = new Int8Array(n);
    for (let c = 0; c < n; c++) if (!mine[c]) out[c] = neighbors(W, H, c).filter(d => mine[d]).length;
    return out;
  }
  // reveal a square; zeros open their neighbors too. Returns the squares newly opened.
  function flood(W, H, num, mine, open, c) {
    const opened = [];
    if (open[c] || mine[c]) return opened;
    const stack = [c]; open[c] = 1;
    while (stack.length) {
      const u = stack.pop(); opened.push(u);
      if (num[u] === 0) for (const v of neighbors(W, H, u)) if (!open[v] && !mine[v]) { open[v] = 1; stack.push(v); }
    }
    return opened;
  }
  // One round of reasoning from what's open. known[c] = 1 for squares already known to be moles.
  // Returns { safe: [...], moles: [...] } (new findings only).
  function deduce(W, H, num, open, known, totalMoles) {
    const n = W * H, safe = new Set(), moles = new Set();
    const cons = [];
    for (let c = 0; c < n; c++) {
      if (!open[c] || num[c] === 0) continue;
      const hidden = [];
      let k = 0;
      for (const d of neighbors(W, H, c)) { if (known[d]) k++; else if (!open[d]) hidden.push(d); }
      if (!hidden.length) continue;
      const v = num[c] - k;
      if (v === 0) hidden.forEach(d => safe.add(d));
      else if (v === hidden.length) hidden.forEach(d => moles.add(d));
      else cons.push({ cells: hidden, set: new Set(hidden), v });
    }
    if (!safe.size && !moles.size) {
      // pairs of overlapping numbers
      const byCell = new Map();
      cons.forEach((k, i) => k.cells.forEach(c => { if (!byCell.has(c)) byCell.set(c, []); byCell.get(c).push(i); }));
      const seen = new Set();
      for (let i = 0; i < cons.length; i++) {
        const A = cons[i];
        const partners = new Set(); A.cells.forEach(c => byCell.get(c).forEach(j => { if (j !== i) partners.add(j); }));
        for (const j of partners) {
          const key = i < j ? i + "," + j : j + "," + i; if (seen.has(key)) continue; seen.add(key);
          const B = cons[j];
          for (const [P, Q] of [[A, B], [B, A]]) {
            const qOnly = Q.cells.filter(c => !P.set.has(c)), pOnly = P.cells.filter(c => !Q.set.has(c));
            // Q has at least (Q.v - P.v) moles outside P; if that equals all of Q's own squares, they're moles and P's own are safe
            if (Q.v - P.v === qOnly.length && qOnly.length) { qOnly.forEach(c => moles.add(c)); pOnly.forEach(c => safe.add(c)); }
            // P inside Q with the same count: Q's extra squares are safe
            if (!pOnly.length && P.v === Q.v && qOnly.length) qOnly.forEach(c => safe.add(c));
          }
        }
      }
    }
    if (!safe.size && !moles.size && totalMoles !== undefined) {
      let hidden = 0, k = 0;
      for (let c = 0; c < n; c++) { if (known[c]) k++; else if (!open[c]) hidden++; }
      const left = totalMoles - k;
      if (left === 0 || left === hidden) for (let c = 0; c < n; c++) if (!open[c] && !known[c]) (left === 0 ? safe : moles).add(c);
    }
    for (const c of safe) if (moles.has(c)) { safe.delete(c); moles.delete(c); } // never claim both (can't happen on a real board)
    return { safe: [...safe], moles: [...moles] };
  }
  // Can a careful player clear this board from the first tap without guessing?
  function solvable(W, H, mine, start, totalMoles) {
    const n = W * H, num = counts(W, H, mine), open = new Uint8Array(n), known = new Uint8Array(n);
    flood(W, H, num, mine, open, start);
    let safeLeft = 0; for (let c = 0; c < n; c++) if (!mine[c] && !open[c]) safeLeft++;
    let guard = 0;
    while (safeLeft > 0 && guard++ < n * 4) {
      const r = deduce(W, H, num, open, known, totalMoles);
      if (!r.safe.length && !r.moles.length) return false;
      r.moles.forEach(c => { known[c] = 1; });
      for (const c of r.safe) safeLeft -= flood(W, H, num, mine, open, c).length;
    }
    return safeLeft === 0;
  }
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Random boards, kept only if they can be solved without guessing. The first tap and its neighbors are never moles.
  // Gives up after maxTries (returns null) so the page can keep itself responsive and try again.
  function make(W, H, M, start, R = Math.random, maxTries = 200) {
    const n = W * H, keepClear = new Set([start, ...neighbors(W, H, start)]);
    const spots = []; for (let c = 0; c < n; c++) if (!keepClear.has(c)) spots.push(c);
    for (let t = 0; t < maxTries; t++) {
      for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
      const mine = new Uint8Array(n); for (let i = 0; i < M; i++) mine[spots[i]] = 1;
      if (solvable(W, H, mine, start, M)) return { mine, tries: t + 1 };
    }
    return null;
  }
  return { neighbors, counts, flood, deduce, solvable, make, rng };
})();
if (typeof module !== "undefined") module.exports = DIG;
