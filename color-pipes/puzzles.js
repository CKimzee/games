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

  function make(level) {
    const { n, colors } = spec(level);
    const r = rng(level * 104729 + 7);
    let best = null, bestScore = -1;
    for (let attempt = 0; attempt < 40; attempt++) {
      const path = hamiltonian(n, r);
      // split n*n squares into `colors` pieces, each at least 3 long
      const lens = Array(colors).fill(3);
      for (let left = n * n - 3 * colors; left > 0; left--) lens[Math.floor(r() * colors)]++;
      const pieces = []; let at = 0;
      for (const L of lens) { pieces.push(path.slice(at, at + L)); at += L; }
      // prefer puzzles where no pair of dots sits right next to each other
      const score = pieces.filter(p => !adjacent(p[0], p[p.length - 1], n)).length;
      if (score > bestScore) { best = pieces; bestScore = score; }
      if (score === colors) break;
    }
    // shuffle which color goes to which piece so colors don't always appear in the same order
    const order = best.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const solution = order.map(i => best[i]);
    const dots = solution.map(p => [p[0], p[p.length - 1]]);
    return { n, dots, solution };
  }

  return { make, spec, neighbors };
})();
