// Garage Getaway rules: shared by the game and by the level builder (tools/build-garage-levels.js).
//
// A level:
//   n: grid size (6)
//   g: gates, e.g. ["R2", "T4"]: side (L R T B) + row/column. A vehicle leaves only by sliding straight through a gate.
//   v: vehicles [color, length, horizontal(1/0), row, col]; color -1 = gray parked car (never leaves)
//   o: 1 if passengers wait in line order (else any order)
//   q: the passenger line, as a list of colors (front first), when o = 1
//   s: number of waiting spots at the bus stop (line order only)
//   p: fewest moves to solve (one move = sliding one vehicle any distance, including out a gate)
const GG = (() => {
  // ---------- state: pos[i] = row/col of vehicle i's top-left along its track, -1 once it has left; k = how many in line have departed ----------
  function start(L) { return { pos: L.v.map(v => (v[2] ? v[4] : v[3])), k: 0 }; }
  const key = st => st.pos.join(",") + "|" + st.k;

  function grid(L, st) {
    const g = new Array(L.n * L.n).fill(-1);
    L.v.forEach((v, i) => {
      const p = st.pos[i]; if (p < 0) return;
      for (let j = 0; j < v[1]; j++) { const r = v[2] ? v[3] : p + j, c = v[2] ? p + j : v[4]; g[r * L.n + c] = i; }
    });
    return g;
  }
  // which gates a vehicle could leave through: "lo" end (left/top) and "hi" end (right/bottom)
  function gatesFor(L, i) {
    const v = L.v[i], out = { lo: false, hi: false };
    if (v[0] < 0) return out;
    L.g.forEach(gt => {
      const side = gt[0], idx = +gt.slice(1);
      if (v[2] && v[3] === idx) { if (side === "L") out.lo = true; if (side === "R") out.hi = true; }
      if (!v[2] && v[4] === idx) { if (side === "T") out.lo = true; if (side === "B") out.hi = true; }
    });
    return out;
  }
  const colored = L => L.v.filter(v => v[0] >= 0).length;
  // Vehicles that have left but are still waiting for their passengers' turn (line order only).
  function waiting(L, st) {
    if (!L.o) return [];
    const gone = new Set(L.q.slice(0, st.k));
    return L.v.map((v, i) => i).filter(i => st.pos[i] < 0 && !gone.has(L.v[i][0]));
  }
  // Can vehicle i leave right now? (any order: always; line order: if its passengers are first, or a waiting spot is free)
  function canLeave(L, st, i) {
    if (L.v[i][0] < 0) return false;
    if (!L.o) return true;
    return L.q[st.k] === L.v[i][0] || waiting(L, st).length < L.s;
  }
  // After vehicle i leaves: board passengers. Returns the new state and the list of vehicles that departed (in order).
  function leave(L, st, i) {
    const pos = st.pos.slice(); pos[i] = -1;
    let k = st.k; const departed = [];
    if (!L.o) { departed.push(i); return { st: { pos, k }, departed }; }
    let again = true;
    while (again) {
      again = false;
      for (let j = 0; j < L.v.length; j++) {
        if (pos[j] < 0 && L.v[j][0] === L.q[k] && !departed.includes(j)) { departed.push(j); k++; again = true; break; }
      }
    }
    return { st: { pos, k }, departed };
  }
  function solved(L, st) {
    if (L.o) return st.k >= L.q.length;
    return L.v.every((v, i) => v[0] < 0 || st.pos[i] < 0);
  }
  // How far vehicle i can slide: { min, max } track positions, and whether it can go out either end.
  function range(L, st, i, g) {
    g = g || grid(L, st);
    const v = L.v[i], p = st.pos[i], n = L.n;
    const at = q => (v[2] ? g[v[3] * n + q] : g[q * n + v[4]]);
    let min = p, max = p;
    while (min - 1 >= 0 && at(min - 1) === -1) min--;
    while (max + v[1] < n && at(max + v[1]) === -1) max++;
    const gt = gatesFor(L, i), ok = canLeave(L, st, i);
    return { min, max, outLo: ok && gt.lo && min === 0, outHi: ok && gt.hi && max + v[1] === n };
  }
  // Every move from a state: { i, to } where to = new position or "out".
  function moves(L, st) {
    const g = grid(L, st), list = [];
    L.v.forEach((v, i) => {
      if (st.pos[i] < 0) return;
      const r = range(L, st, i, g);
      for (let q = r.min; q <= r.max; q++) if (q !== st.pos[i]) list.push({ i, to: q });
      if (r.outLo || r.outHi) list.push({ i, to: "out" });
    });
    return list;
  }
  function apply(L, st, m) {
    if (m.to === "out") return leave(L, st, m.i).st;
    const pos = st.pos.slice(); pos[m.i] = m.to; return { pos, k: st.k };
  }
  // Fewest moves (breadth-first search). Returns { moves, path } or null if it can't be solved (or is too big to search).
  function solve(L, limit = 400000) {
    const s0 = start(L), seen = new Map([[key(s0), null]]);
    let frontier = [s0], depth = 0;
    while (frontier.length) {
      const next = [];
      for (const st of frontier) {
        if (solved(L, st)) {
          const path = []; let kk = key(st);
          while (seen.get(kk)) { const [prev, m] = seen.get(kk); path.unshift(m); kk = prev; }
          return { moves: depth, path };
        }
        for (const m of moves(L, st)) {
          const ns = apply(L, st, m), nk = key(ns);
          if (!seen.has(nk)) { seen.set(nk, [key(st), m]); next.push(ns); if (seen.size > limit) return null; }
        }
      }
      frontier = next; depth++;
    }
    return null;
  }
  // Fast fewest-moves count (no path), used by the level builder. Same rules as solve().
  function count(L, limit = 400000) {
    const V = L.v, n = L.n, m = V.length, isLine = !!L.o;
    const colorOf = V.map(v => v[0]), byColor = {}; V.forEach((v, i) => { if (v[0] >= 0) byColor[v[0]] = i; });
    const nColored = V.filter(v => v[0] >= 0).length;
    const gates = V.map((v, i) => gatesFor(L, i));
    const enc = st => { let x = st[m]; for (let i = 0; i < m; i++) x = x * 7 + (st[i] + 1); return x; };
    const s0 = new Int8Array(m + 1); V.forEach((v, i) => { s0[i] = v[2] ? v[4] : v[3]; }); s0[m] = 0;
    const seen = new Set([enc(s0)]); let frontier = [s0], depth = 0;
    const g = new Int8Array(n * n);
    const isSolved = st => { if (isLine) return st[m] >= L.q.length; for (let i = 0; i < m; i++) if (colorOf[i] >= 0 && st[i] >= 0) return false; return true; };
    while (frontier.length) {
      const next = [];
      for (const st of frontier) {
        if (isSolved(st)) return depth;
        g.fill(-1);
        let exited = 0;
        for (let i = 0; i < m; i++) { const p = st[i]; if (p < 0) { if (colorOf[i] >= 0) exited++; continue; } const v = V[i];
          for (let j = 0; j < v[1]; j++) g[v[2] ? v[3] * n + p + j : (p + j) * n + v[4]] = i; }
        const k = st[m];
        for (let i = 0; i < m; i++) {
          const p = st[i]; if (p < 0) continue; const v = V[i], len = v[1];
          const at = q => (v[2] ? g[v[3] * n + q] : g[q * n + v[4]]);
          let lo = p, hi = p;
          while (lo - 1 >= 0 && at(lo - 1) === -1) lo--;
          while (hi + len < n && at(hi + len) === -1) hi++;
          for (let q = lo; q <= hi; q++) if (q !== p) {
            const ns = st.slice(); ns[i] = q; const e = enc(ns);
            if (!seen.has(e)) { seen.add(e); next.push(ns); }
          }
          if (colorOf[i] >= 0 && ((gates[i].lo && lo === 0) || (gates[i].hi && hi + len === n))) {
            if (isLine && !(L.q[k] === colorOf[i] || exited - k < L.s)) continue;
            const ns = st.slice(); ns[i] = -1;
            if (isLine) { let kk = k; while (kk < L.q.length && ns[byColor[L.q[kk]]] === -1) kk++; ns[m] = kk; }
            const e = enc(ns);
            if (!seen.has(e)) { seen.add(e); next.push(ns); }
          }
        }
        if (seen.size > limit) return null;
      }
      frontier = next; depth++;
    }
    return null;
  }
  return { count, start, key, grid, gatesFor, colored, waiting, canLeave, leave, solved, range, moves, apply, solve };
})();
if (typeof module !== "undefined") module.exports = GG;
