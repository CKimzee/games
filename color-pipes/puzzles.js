// Puzzle maker for Color Pipes.
// It draws one long random path that visits every square, then cuts it into pieces.
// Each piece becomes a color: its two ends are the dots. So every puzzle has a full solution.
const PUZZLES = (() => {
  function rng(seed) { // mulberry32
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function spec(level) {
    // levels 1-200 come from levels.js; their size and color count are read from there
    if (typeof LEVELS !== "undefined" && LEVELS[level - 1]) return { n: LEVELS[level - 1][0], colors: LEVELS[level - 1][1].length };
    if (level <= 5) return { n: 4, colors: level <= 2 ? 3 : 4 };
    if (level <= 15) return { n: 5, colors: level <= 9 ? 4 : 5 };
    if (level <= 30) return { n: 6, colors: level <= 22 ? 5 : 6 };
    if (level <= 50) return { n: 7, colors: level <= 40 ? 6 : 7 };
    return { n: 8, colors: 7 + Math.min(2, Math.floor((level - 51) / 15)) };
  }

  function neighbors(c, n) {
    const x = c % n, y = (c / n) | 0, out = [];
    if (x > 0) out.push(c - 1); if (x < n - 1) out.push(c + 1);
    if (y > 0) out.push(c - n); if (y < n - 1) out.push(c + n);
    return out;
  }

  // A random path through every square ("backbite" shuffling of a zig-zag path).
  function hamiltonian(n, r) {
    let path = [];
    for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) path.push(y * n + (y % 2 ? n - 1 - i : i));
    const steps = n * n * 40;
    for (let s = 0; s < steps; s++) {
      if (r() < 0.5) path.reverse();
      const end = path[path.length - 1], prev = path[path.length - 2];
      const opts = neighbors(end, n).filter(v => v !== prev);
      const v = opts[Math.floor(r() * opts.length)];
      const i = path.indexOf(v);
      path = path.slice(0, i + 1).concat(path.slice(i + 1).reverse());
    }
    return path;
  }

  const adjacent = (a, b, n) => neighbors(a, n).includes(b);

  // ---- "Go around" moments ----
  // A pair is a trap when EVERY shortest route between its dots would cut off some other pair,
  // so the player has to route that pipe the long way around.
  function reachable(n, a, z, blocked) {
    const seen = new Set([a]), q = [a];
    while (q.length) { const u = q.shift(); if (u === z) return true;
      for (const v of neighbors(u, n)) if (!seen.has(v) && (!blocked.has(v) || v === z)) { seen.add(v); q.push(v); } }
    return false;
  }
  function shortestRoutes(n, a, z, blocked, cap = 150) {
    const dist = new Map([[a, 0]]), q = [a];
    while (q.length) { const u = q.shift(); for (const v of neighbors(u, n)) { if (dist.has(v) || (blocked.has(v) && v !== z)) continue; dist.set(v, dist.get(u) + 1); if (v !== z) q.push(v); } }
    if (!dist.has(z)) return [];
    const out = [];
    (function walk(u, path) {
      if (out.length >= cap) return;
      if (u === a) { out.push(path); return; }
      for (const v of neighbors(u, n)) if (dist.get(v) === dist.get(u) - 1) walk(v, [v, ...path]);
    })(z, [z]);
    return out;
  }
  function traps(n, dots) {
    const dotSet = new Set(dots.flat()); let count = 0;
    dots.forEach(([a, z], c) => {
      const routes = shortestRoutes(n, a, z, dotSet);
      if (!routes.length) return;
      const blocks = routes.every(r => {
        const used = new Set([...dotSet, ...r]);
        return dots.some(([b, y], d) => { if (d === c) return false; used.delete(b); used.delete(y); const ok = reachable(n, b, y, used); used.add(b); used.add(y); return !ok; });
      });
      if (blocks) count++;
    });
    return count;
  }

  function candidate(n, colors, r) {
    let best = null, bestScore = -1;
    for (let attempt = 0; attempt < 12; attempt++) {
      const path = hamiltonian(n, r);
      const lens = Array(colors).fill(3);
      for (let left = n * n - 3 * colors; left > 0; left--) lens[Math.floor(r() * colors)]++;
      const pieces = []; let at = 0;
      for (const L of lens) { pieces.push(path.slice(at, at + L)); at += L; }
      const score = pieces.filter(p => !adjacent(p[0], p[p.length - 1], n)).length;
      if (score > bestScore) { best = pieces; bestScore = score; }
      if (score === colors) break;
    }
    const order = best.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const solution = order.map(i => best[i]);
    return { n, dots: solution.map(p => [p[0], p[p.length - 1]]), solution };
  }

  // How many "go around" moments each level should have.
  // Levels 1-200 come from levels.js (see tools/build-levels.js for their plan).
  // Past 200 they are built on the device, aiming for two traps so it stays quick.
  function trapTarget(level) {
    if (level <= 5) return 0;
    if (level <= 9) return 1;
    return 2;
  }

  const cache = {};
  function make(level) {
    if (cache[level]) return cache[level];
    // Levels built ahead of time (levels.js) load instantly.
    if (typeof LEVELS !== "undefined" && LEVELS[level - 1]) {
      const [n, solution, traps] = LEVELS[level - 1];
      return (cache[level] = { n, solution, traps, dots: solution.map(p => [p[0], p[p.length - 1]]) });
    }
    const { n, colors } = spec(level);
    const r = rng(level * 104729 + 7);
    const want = trapTarget(level);
    let best = null, bestGap = Infinity;
    for (let tries = 0; tries < 600; tries++) {
      const P = candidate(n, colors, r);
      const t = want === 0 ? 0 : traps(n, P.dots);
      const gap = t >= want ? (t - want) * 0.5 : (want - t) * 2;   // prefer reaching the target
      if (gap < bestGap) { best = P; bestGap = gap; best.traps = t; }
      if (t === want) break;
    }
    return (cache[level] = best);
  }

  return { make, spec, neighbors, traps, candidate, trapTarget };
})();
