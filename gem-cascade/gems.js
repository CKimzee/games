// Gem Cascade rules, shared by the game page and the tests.
// The board is an array of N*N gems: {c: color 0-6 (or -1 for a rainbow gem), sp: "" | "flame" | "bolt" | "rainbow"}.
// The page keeps its own drawing info on the same gem objects; these functions only read and set c and sp.
const GEMS = (() => {
  const N = 8;
  const rc = i => [Math.floor(i / N), i % N], at = (r, c) => r * N + c;
  const same = (a, b) => a && b && a.c >= 0 && a.c === b.c;
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // groups of 3+ in a row (runs that touch and share a color join into one group, which makes L and T shapes)
  function findGroups(g) {
    const parent = [...Array(N * N).keys()], inRun = new Array(N * N).fill(false), runLen = new Array(N * N).fill(0), dirs = new Array(N * N).fill(0);
    const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const join = (a, b) => { parent[find(a)] = find(b); };
    for (const horiz of [true, false]) {
      for (let line = 0; line < N; line++) {
        let k = 0;
        while (k < N) {
          let e = k + 1;
          const idx = p => (horiz ? at(line, p) : at(p, line));
          while (e < N && same(g[idx(k)], g[idx(e)])) e++;
          if (e - k >= 3) {
            for (let p = k; p < e; p++) { const i = idx(p); inRun[i] = true; runLen[i] = Math.max(runLen[i], e - k); dirs[i] |= horiz ? 1 : 2; if (p > k) join(i, idx(p - 1)); }
          }
          k = e;
        }
      }
    }
    const groups = new Map();
    for (let i = 0; i < N * N; i++) if (inRun[i]) { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    return [...groups.values()].map(cells => {
      const maxRun = Math.max(...cells.map(i => runLen[i])), both = cells.some(i => dirs[i] === 3) || (cells.some(i => dirs[i] & 1) && cells.some(i => dirs[i] & 2));
      const make = maxRun >= 5 ? "rainbow" : both ? "bolt" : maxRun === 4 ? "flame" : "";
      return { cells, c: g[cells[0]].c, maxRun, both, make };
    });
  }
  const hasMatch = g => findGroups(g).length > 0;

  function canSwap(g, a, b) {
    const [ra, ca] = rc(a), [rb, cb] = rc(b);
    if (Math.abs(ra - rb) + Math.abs(ca - cb) !== 1) return false;
    if (g[a].sp === "rainbow" || g[b].sp === "rainbow") return true;
    [g[a], g[b]] = [g[b], g[a]];
    const ok = findGroups(g).some(gr => gr.cells.includes(a) || gr.cells.includes(b));
    [g[a], g[b]] = [g[b], g[a]];
    return ok;
  }
  // a swap that works, or null
  function findMove(g) {
    for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) {
      if (j >= N * N || (j === i + 1 && j % N === 0)) continue;
      if (canSwap(g, i, j)) return [i, j];
    }
    return null;
  }
  function randomGem(R, colors) { return { c: Math.floor(R() * colors), sp: "" }; }
  // a fresh board with no matches and at least one move
  function fill(R, colors) {
    for (;;) {
      const g = [];
      for (let i = 0; i < N * N; i++) {
        const [r, c] = rc(i);
        let gem;
        do { gem = randomGem(R, colors); } while ((c >= 2 && g[i - 1].c === gem.c && g[i - 2].c === gem.c) || (r >= 2 && g[i - N].c === gem.c && g[i - 2 * N].c === gem.c));
        g.push(gem);
      }
      if (findMove(g)) return g;
    }
  }
  // Squares a special gem clears when it goes off. Rainbow (set off by a blast): clears the most common color.
  function blast(g, i, color) {
    const [r, c] = rc(i), sp = g[i].sp, out = [];
    if (sp === "flame") { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N) out.push(at(rr, cc)); } }
    else if (sp === "bolt") { for (let k = 0; k < N; k++) { out.push(at(r, k)); out.push(at(k, c)); } }
    else if (sp === "rainbow") {
      let col = color;
      if (col === undefined || col < 0) { const cnt = {}; g.forEach(x => { if (x && x.c >= 0) cnt[x.c] = (cnt[x.c] || 0) + 1; }); col = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; }
      g.forEach((x, k) => { if (x && x.c === col) out.push(k); });
      out.push(i);
    }
    return out;
  }
  // Everything that goes when the cells in `start` clear: specials among them set off their blasts, which can set off more.
  // `keep` are squares that just became new special gems (they stay). Returns {cleared: Set, blasts: [{i, sp}]}.
  function spread(g, start, keep = new Set(), firstColor) {
    const cleared = new Set(), blasts = [], queue = [...start];
    while (queue.length) {
      const i = queue.shift();
      if (cleared.has(i) || keep.has(i) || !g[i]) continue;
      cleared.add(i);
      if (g[i].sp) { blasts.push({ i, sp: g[i].sp }); for (const j of blast(g, i, g[i].sp === "rainbow" ? firstColor : undefined)) if (!cleared.has(j)) queue.push(j); }
    }
    return { cleared, blasts };
  }
  // Work out one round of clearing after a swap or a fall.
  // swapped: the squares the player just swapped (new special gems go there when they're part of the match).
  // Returns {groups, cleared:Set, make:[{i, c, sp}], blasts} without changing the board.
  function plan(g, swapped = []) {
    const groups = findGroups(g);
    const make = [], keep = new Set(), start = [];
    for (const gr of groups) {
      start.push(...gr.cells);
      if (gr.make) {
        // the new special goes where the player swapped (or the middle), never on a special gem (that one goes off)
        const plain = gr.cells.filter(i => !g[i].sp && !keep.has(i)).sort((a, b) => a - b);
        const spot = swapped.find(i => plain.includes(i)) ?? plain[Math.floor(plain.length / 2)];
        if (spot !== undefined) { keep.add(spot); make.push({ i: spot, c: gr.make === "rainbow" ? -1 : gr.c, sp: gr.make }); }
      }
    }
    const { cleared, blasts } = spread(g, start, keep);
    return { groups, cleared, make, blasts };
  }
  // A rainbow gem swapped with a gem: clears that color (with another rainbow: the whole board).
  function rainbowPlan(g, a, b) {
    const ra = g[a].sp === "rainbow" ? a : b, other = ra === a ? b : a;
    let start;
    if (g[other].sp === "rainbow") start = [...Array(N * N).keys()];
    else { start = [ra]; g.forEach((x, k) => { if (x.c === g[other].c) start.push(k); }); }
    const keep = new Set();
    const res = spread(g, start, keep, g[other].c);
    return { groups: [], cleared: res.cleared, make: [], blasts: res.blasts };
  }
  // Drop gems into gaps and add new ones on top. Returns [{gem, from, to}] where from < 0 means it starts above the board.
  function fall(g, R, colors) {
    const moves = [];
    for (let c = 0; c < N; c++) {
      let write = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        const gem = g[at(r, c)];
        if (gem) { if (write !== r) { g[at(write, c)] = gem; g[at(r, c)] = null; moves.push({ gem, from: r, to: write, c }); } write--; }
      }
      for (let r = write, k = 1; r >= 0; r--, k++) { const gem = randomGem(R, colors); g[at(r, c)] = gem; moves.push({ gem, from: -k, to: r, c, fresh: true }); }
    }
    return moves;
  }
  function shuffle(g, R) {
    for (let tries = 0; tries < 200; tries++) {
      const gems = g.slice();
      for (let i = gems.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [gems[i], gems[j]] = [gems[j], gems[i]]; }
      if (!hasMatch(gems) && findMove(gems)) { gems.forEach((x, i) => { g[i] = x; }); return true; }
    }
    return false;
  }
  // Apply a plan to the board: cleared squares empty out, new specials take their place (the gem object is kept).
  function apply(g, p) {
    for (const i of p.cleared) g[i] = null;
    for (const m of p.make) { g[m.i].c = m.c; g[m.i].sp = m.sp; }
  }
  const points = (gr, cascade) => (50 * (gr.cells.length - 2)) * cascade;
  return { N, rc, at, rng, findGroups, hasMatch, canSwap, findMove, fill, randomGem, blast, spread, plan, rainbowPlan, fall, shuffle, apply, points };
})();
if (typeof module !== "undefined") module.exports = GEMS;
