// Color Pipes tricks: finds which of four solving tricks a puzzle needs, from its one solution.
//   trap    – two dots look close, but the pipe has to go the long way (the short route looks fine for a while, then fails)
//   cut     – an obvious move is ruled out because it would wall off another color's dots
//   wrap    – one pipe has to curl around another color's whole pipe (bordering it on three sides)
//   bottle  – a one-square gap that only one color can use, with another color's dot right beside it
// trickProfile(n, paths) -> { trap, cut, cutColors, wrap, bottle, fill, guess, guessShare, ... }
const { analyze, trapDepths } = require("./cp-reasoning.js");

function grid(n) {
  const N = n * n, NB = [];
  for (let c = 0; c < N; c++) { const x = c % n, y = (c / n) | 0, o = []; if (x > 0) o.push(c - 1); if (x < n - 1) o.push(c + 1); if (y > 0) o.push(c - n); if (y < n - 1) o.push(c + n); NB.push(o); }
  return { N, NB };
}

// how many colors' pipes are curled around by another pipe
function wraps(n, paths) {
  const { N, NB } = grid(n), owner = new Int8Array(N).fill(-1);
  paths.forEach((p, k) => p.forEach(c => owner[c] = k));
  const wrapped = new Set();
  paths.forEach((A, a) => {
    const comp = new Int32Array(N).fill(-1); let id = 0;
    for (let c = 0; c < N; c++) if (owner[c] !== a && comp[c] < 0) {
      const st = [c]; comp[c] = id;
      while (st.length) { const u = st.pop(); for (const v of NB[u]) if (owner[v] !== a && comp[v] < 0) { comp[v] = id; st.push(v); } }
      id++;
    }
    if (id < 2) return;   // pipe A doesn't split the board, so it can't wrap anything
    paths.forEach((B, b) => {
      if (b === a) return;
      const cid = comp[B[0]]; if (!B.every(c => comp[c] === cid)) return;
      // which sides of B's area does A touch? three or more means A curls around it
      const sides = new Set();
      for (let c = 0; c < N; c++) if (comp[c] === cid) for (const v of NB[c]) if (owner[v] === a) sides.add(v - c);
      const size = comp.reduce((s, x) => s + (x === cid ? 1 : 0), 0);
      if (sides.size >= 3 && size <= N * 0.45) wrapped.add(b);
    });
  });
  return wrapped.size;
}

// one-square gaps on the starting board that exactly one color must squeeze through, with another color's dot beside them
function bottlenecks(n, paths) {
  const { N, NB } = grid(n), dot = new Int8Array(N).fill(-1), owner = new Int8Array(N).fill(-1);
  paths.forEach((p, k) => { dot[p[0]] = k; dot[p[p.length - 1]] = k; p.forEach(c => owner[c] = k); });
  const free = c => dot[c] === -1;
  const crossing = new Set();
  for (let x = 0; x < N; x++) {
    if (!free(x)) continue;
    // remove x and look at the free areas around it
    const comp = new Int32Array(N).fill(-1); comp[x] = -2; let id = 0; const sizes = [];
    for (const s of NB[x]) if (free(s) && comp[s] === -1) {
      let size = 0; const st = [s]; comp[s] = id;
      while (st.length) { const u = st.pop(); size++; for (const v of NB[u]) if (free(v) && comp[v] === -1) { comp[v] = id; st.push(v); } }
      sizes.push(size); id++;
    }
    if (id < 2 || sizes.filter(z => z >= 3).length < 2) continue;   // not a real gap between two areas
    const k = owner[x];
    const side = c => { const s = new Set(); for (const v of NB[c]) if (comp[v] >= 0) s.add(comp[v]); if (NB[c].includes(x)) s.add(-2); return s; };
    const sa = side(paths[k][0]), sb = side(paths[k][paths[k].length - 1]);
    const same = [...sa].some(z => sb.has(z) && z !== -2);
    if (same) continue;                                                    // color k doesn't have to go through x
    // another color's dot right beside the gap makes it a real choice
    const near = c => { const x0 = c % n, y0 = (c / n) | 0, x1 = x % n, y1 = (x / n) | 0; return Math.abs(x0 - x1) + Math.abs(y0 - y1) <= 2; };
    const tempted = paths.some((p, j) => j !== k && (near(p[0]) || near(p[p.length - 1])));
    if (tempted) crossing.add(k);
  }
  return crossing.size;
}

function trickProfile(n, paths) {
  const a = analyze(n, paths), d = trapDepths(n, paths);
  return { ...a, trap: d.filter(x => x >= 3).length, wrap: wraps(n, paths), bottle: bottlenecks(n, paths) };
}
module.exports = { trickProfile, wraps, bottlenecks };
