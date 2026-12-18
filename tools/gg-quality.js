// Garage Getaway puzzle quality: maps every arrangement reachable from a level's start, then measures what
// makes a level interesting, not just long. Used by tools/build-garage-levels.js.
//
// Ideas borrowed (not puzzles) from Michael Fogleman's Rush Hour study (michaelfogleman.com/rush):
//   - start at the hardest arrangement reachable from the layout, not partway along an easier route
//   - "minimal": every parked car matters (removing it changes the fewest-moves count)
//   - no row packed solid with sideways cars or column with up-down cars (they can never move)
// Plus our own measures of how much thinking a level needs:
//   - traps: share of moves along the best route that make things worse or don't help
//   - layers: vehicles that must move more than once
//   - detours: colored vehicles that must first move away from their gate
const GG = require("../garage-getaway/engine.js");

function makeSucc(L) {
  const V = L.v, n = L.n, m = V.length, isLine = !!L.o;
  const colorOf = V.map(v => v[0]), byColor = {}; V.forEach((v, i) => { if (v[0] >= 0) byColor[v[0]] = i; });
  const gates = V.map((v, i) => GG.gatesFor(L, i));
  const g = new Int8Array(n * n);
  // calls out(ns, i, to) for every move from st (to = -1 means it leaves)
  return function (st, out) {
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
      for (let q = lo; q <= hi; q++) if (q !== p) { const ns = st.slice(); ns[i] = q; out(ns, i, q); }
      if (colorOf[i] >= 0 && ((gates[i].lo && lo === 0) || (gates[i].hi && hi + len === n))) {
        if (isLine && !(L.q[k] === colorOf[i] || exited - k < L.s)) continue;
        const ns = st.slice(); ns[i] = -1;
        if (isLine) { let kk = k; while (kk < L.q.length && ns[byColor[L.q[kk]]] === -1) kk++; ns[m] = kk; }
        out(ns, i, -1);
      }
    }
  };
}
function isSolvedFn(L) {
  const m = L.v.length, colorOf = L.v.map(v => v[0]);
  return st => { if (L.o) return st[m] >= L.q.length; for (let i = 0; i < m; i++) if (colorOf[i] >= 0 && st[i] >= 0) return false; return true; };
}
const enc = (st, m) => { let x = st[m]; for (let i = 0; i < m; i++) x = x * 7 + (st[i] + 1); return x; };

// Maps everything reachable. Returns null if bigger than limit.
function explore(L, limit = 600000) {
  const V = L.v, m = V.length, succ = makeSucc(L), isSolved = isSolvedFn(L);
  const s0 = new Int8Array(m + 1); V.forEach((v, i) => { s0[i] = v[2] ? v[4] : v[3]; });
  const index = new Map([[enc(s0, m), 0]]), states = [s0];
  let eFrom = new Int32Array(1 << 20), eTo = new Int32Array(1 << 20), ne = 0;
  for (let a = 0; a < states.length; a++) {
    succ(states[a], ns => {
      const e = enc(ns, m); let b = index.get(e);
      if (b === undefined) { b = states.length; index.set(e, b); states.push(ns); }
      if (ne === eFrom.length) { const f = new Int32Array(ne * 2), t = new Int32Array(ne * 2); f.set(eFrom); t.set(eTo); eFrom = f; eTo = t; }
      eFrom[ne] = a; eTo[ne] = b; ne++;
    });
    if (states.length > limit) return null;
  }
  const S = states.length;
  // reverse edges (CSR), then distance to solved by breadth-first search backward
  const rStart = new Int32Array(S + 1); for (let e = 0; e < ne; e++) rStart[eTo[e] + 1]++;
  for (let i = 0; i < S; i++) rStart[i + 1] += rStart[i];
  const rList = new Int32Array(ne), fill = rStart.slice(0, S);
  for (let e = 0; e < ne; e++) rList[fill[eTo[e]]++] = eFrom[e];
  const dist = new Int32Array(S).fill(-1); let q = [];
  for (let i = 0; i < S; i++) if (isSolved(states[i])) { dist[i] = 0; q.push(i); }
  while (q.length) { const nq = []; for (const b of q) for (let r = rStart[b]; r < rStart[b + 1]; r++) { const a = rList[r]; if (dist[a] < 0) { dist[a] = dist[b] + 1; nq.push(a); } } q = nq; }
  return { states, index, dist, succ, m, S };
}

// Measures one start arrangement (index a) in an explored map.
function measure(L, X, a) {
  const { states, index, dist, succ, m } = X, d = dist[a];
  let st = states[a], traps = 0, total = 0, firstGood = 0, firstAll = 0, trapExits = 0, freeParks = 0, parks = 0;
  // cars whose way out is already clear at the start
  const start = { pos: Array.from(st.slice(0, m)), k: st[m] };
  const clearAtStart = L.v.map((v, i) => { if (v[0] < 0) return false; const r = GG.range(L, start, i); return r.outLo || r.outHi; });
  const moved = new Array(m).fill(0), away = new Array(m).fill(false);
  const gates = L.v.map((v, i) => GG.gatesFor(L, i));
  for (let step = 0; step < d; step++) {
    let best = null, good = 0, all = 0;
    succ(st, (ns, i, to) => {
      const b = index.get(enc(ns, m)); all++;
      const isGood = dist[b] === dist[index.get(enc(st, m))] - 1;
      const isPark = to < 0 && L.o && L.q[st[m]] !== L.v[i][0];
      if (isGood) { good++; if (!best || (best.park && !isPark)) { best = [ns, i, to]; best.park = isPark; } } // prefer routes that don't park
      else if (step === 0 && to < 0) trapExits++; // an exit available right away that is a wrong turn
    });
    total += all; traps += all - good;
    if (step === 0) { firstGood = good; firstAll = all; }
    const [ns, i, to] = best; moved[i]++;
    if (to < 0 && L.o && L.q[st[m]] !== L.v[i][0]) { parks++; if (clearAtStart[i] && moved[i] === 1) freeParks++; } // parked in a waiting spot
    if (to >= 0 && L.v[i][0] >= 0) { // colored vehicle sliding: away from all its gates?
      const p = st[i], gt = gates[i];
      if ((gt.lo && !gt.hi && to > p) || (gt.hi && !gt.lo && to < p)) away[i] = true;
    }
    st = ns;
  }
  return {
    moves: d,
    trapShare: total ? traps / total : 0,                 // how many choices along the way are wrong turns
    firstGood, firstAll,                                    // good opening moves out of all opening moves
    layers: moved.filter(c => c >= 2).length,               // vehicles moved two or more times (counting leaving)
    movedCars: moved.filter((c, i) => c > 0 && L.v[i][0] < 0).length,
    detours: away.filter(Boolean).length,
    trapExits,                                              // tempting exits at the start that are wrong turns
    parks,                                                  // waiting-spot uses in the best route
    freeParks                                               // ...of a car that was free from the start and never moved before (no puzzle to it)
  };
}
// Level with vehicles placed as in state st
function withStart(L, st) {
  return { ...L, v: L.v.map((v, i) => (v[2] ? [v[0], v[1], 1, v[3], st[i]] : [v[0], v[1], 0, st[i], v[4]])) };
}
function lockedLine(L) {
  const n = L.n;
  for (let r = 0; r < n; r++) { let c = 0; L.v.forEach(v => { if (v[2] && v[3] === r) c += v[1]; }); if (c === n) return true; }
  for (let col = 0; col < n; col++) { let c = 0; L.v.forEach(v => { if (!v[2] && v[4] === col) c += v[1]; }); if (c === n) return true; }
  return false;
}
// Arrangements with every vehicle still parked (the ones a level could start from), with their distance
function startChoices(X) {
  const out = [];
  for (let i = 0; i < X.S; i++) { const st = X.states[i]; let ok = st[X.m] === 0; for (let j = 0; ok && j < X.m; j++) if (st[j] < 0) ok = false; if (ok && X.dist[i] > 0) out.push(i); }
  return out;
}
// Drops parked cars that don't matter (removing them keeps the fewest-moves count), one at a time.
function makeMinimal(L) {
  let cur = L, p = GG.count(L, 600000);
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < cur.v.length; i++) {
      if (cur.v[i][0] >= 0) continue;
      const cand = { ...cur, v: cur.v.filter((v, j) => j !== i) };
      if (GG.count(cand, 600000) === p) { cur = cand; changed = true; break; }
    }
  }
  return cur;
}
// Overall score: higher is a better puzzle at the same move count.
function score(q) {
  return q.trapShare * 10 + q.layers * 1.2 + q.detours * 1.5 + q.movedCars * 0.3 - (q.firstGood / Math.max(1, q.firstAll)) * 2;
}
function analyze(L, limit) {
  const X = explore(L, limit); if (!X) return null;
  const q = measure(L, X, 0);
  let hardest = 0; for (const i of startChoices(X)) if (X.dist[i] > X.dist[hardest]) hardest = i;
  return { ...q, score: score(q), hardestMoves: X.dist[hardest], states: X.S, minimal: makeMinimal(L).v.length === L.v.length };
}
module.exports = { explore, measure, withStart, lockedLine, startChoices, makeMinimal, score, analyze, enc };
