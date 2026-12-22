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
  // ---------- Expert: exact reasoning ----------
  // Looks at every way the moles could sit under the squares next to numbers (one connected group at a time),
  // together with the mole counter, and keeps whatever is true in all of them. This finds everything a perfect
  // player could work out: long chains, boxes, donuts, contradictions, counting. Returns null if a group is too big.
  function exact(W, H, num, open, known, totalMoles, cap = 60000) {
    const n = W * H, cons = [], idx = new Map(), cells = [];
    for (let c = 0; c < n; c++) {
      if (!open[c] || num[c] === 0) continue;
      const hid = []; let k = 0;
      for (const d of neighbors(W, H, c)) { if (known[d]) k++; else if (!open[d]) hid.push(d); }
      if (!hid.length) continue;
      hid.forEach(d => { if (!idx.has(d)) { idx.set(d, cells.length); cells.push(d); } });
      cons.push({ vars: hid.map(d => idx.get(d)), need: num[c] - k });
    }
    let inner = 0, flagged = 0; for (let c = 0; c < n; c++) { if (known[c]) flagged++; else if (!open[c] && !idx.has(c)) inner++; }
    const left = totalMoles - flagged;
    // split into connected groups
    const parent = cells.map((_, i) => i), find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
    cons.forEach(k => k.vars.forEach(v => { parent[find(v)] = find(k.vars[0]); }));
    const groups = new Map(); cells.forEach((_, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    const comps = [];
    for (const vars of groups.values()) {
      const local = new Map(vars.map((v, i) => [v, i])), kc = cons.filter(k => local.has(k.vars[0])).map(k => ({ vars: k.vars.map(v => local.get(v)), need: k.need }));
      const m = vars.length, byVar = vars.map(() => []); kc.forEach((k, i) => k.vars.forEach(v => byVar[v].push(i)));
      const order = [...Array(m).keys()].sort((a, b) => byVar[b].length - byVar[a].length);
      const sum = new Int16Array(kc.length), unk = Int16Array.from(kc.map(k => k.vars.length)), val = new Int8Array(m);
      const byM = new Map(); let steps = 0, over = false;
      (function go(i, mm) {
        if (over) return; if (++steps > cap) { over = true; return; }
        if (i === m) { let e = byM.get(mm); if (!e) { e = { ways: 0, ones: new Float64Array(m) }; byM.set(mm, e); } e.ways++; for (let v = 0; v < m; v++) if (val[v]) e.ones[v]++; return; }
        const v = order[i];
        for (const b of [0, 1]) {
          let ok = true;
          for (const k of byVar[v]) { const s = sum[k] + b, u = unk[k] - 1; if (s > kc[k].need || s + u < kc[k].need) { ok = false; break; } }
          if (!ok) continue;
          val[v] = b; for (const k of byVar[v]) { sum[k] += b; unk[k]--; }
          go(i + 1, mm + b);
          for (const k of byVar[v]) { sum[k] -= b; unk[k]++; } val[v] = 0;
        }
      })(0, 0);
      if (over) return null;
      comps.push({ vars, byM });
    }
    // which mole counts can each group have, given the others and the counter?
    const sumsOf = list => { let s = new Set([0]); for (const c of list) { const t = new Set(); for (const a of s) for (const m of c.byM.keys()) t.add(a + m); s = t; } return s; };
    const safe = [], moles = [];
    const fits = total => total <= left && left - total <= inner;
    comps.forEach((c, ci) => {
      const others = sumsOf(comps.filter((_, j) => j !== ci));
      const okM = [...c.byM.keys()].filter(m => [...others].some(o => fits(m + o)));
      c.vars.forEach((v, i) => {
        let any1 = false, any0 = false;
        for (const m of okM) { const e = c.byM.get(m); if (e.ones[i] > 0) any1 = true; if (e.ones[i] < e.ways) any0 = true; }
        if (okM.length && !any1) safe.push(cells[v]); else if (okM.length && !any0) moles.push(cells[v]);
      });
    });
    if (inner) {
      const totals = [...sumsOf(comps)].filter(fits);
      if (totals.length && totals.every(t => t === left)) { for (let c = 0; c < n; c++) if (!open[c] && !known[c] && !idx.has(c)) safe.push(c); }
      else if (totals.length && totals.every(t => left - t === inner)) { for (let c = 0; c < n; c++) if (!open[c] && !known[c] && !idx.has(c)) moles.push(c); }
    }
    return { safe, moles };
  }
  // Expert boards: still solvable without guessing, but only with exact reasoning, at least `need` times.
  function expertCheck(W, H, mine, start, totalMoles, need) {
    const n = W * H, num = counts(W, H, mine), open = new Uint8Array(n), known = new Uint8Array(n);
    flood(W, H, num, mine, open, start);
    let safeLeft = 0; for (let c = 0; c < n; c++) if (!mine[c] && !open[c]) safeLeft++;
    let hard = 0, guard = 0;
    while (safeLeft > 0 && guard++ < n * 4) {
      let r = deduce(W, H, num, open, known, totalMoles);
      if (!r.safe.length && !r.moles.length) {
        r = exact(W, H, num, open, known, totalMoles);
        if (!r || (!r.safe.length && !r.moles.length)) return -1;
        hard++;
        // only take one hard step at a time, so each counts once: the easy rules then carry on from it
      }
      r.moles.forEach(c => { known[c] = 1; });
      for (const c of r.safe) safeLeft -= flood(W, H, num, mine, open, c).length;
      if (hard >= need && safeLeft > 0) { /* keep going: it must still finish */ }
    }
    return safeLeft === 0 ? hard : -1;
  }
  function makeExpert(W, H, M, start, need, R = Math.random, maxTries = 200) {
    const n = W * H, keepClear = new Set([start, ...neighbors(W, H, start)]);
    const spots = []; for (let c = 0; c < n; c++) if (!keepClear.has(c)) spots.push(c);
    for (let t = 0; t < maxTries; t++) {
      for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
      const mine = new Uint8Array(n); for (let i = 0; i < M; i++) mine[spots[i]] = 1;
      const hard = expertCheck(W, H, mine, start, M, need);
      if (hard >= need) return { mine, tries: t + 1, hard };
    }
    return null;
  }
  return { neighbors, counts, flood, deduce, solvable, make, rng, exact, expertCheck, makeExpert };
})();
if (typeof module !== "undefined") module.exports = DIG;
