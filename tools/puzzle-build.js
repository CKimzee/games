// Treasure Dig puzzles: builds puzzles.js.
// Each puzzle is a moment from a real game: random garden, opened from a first dig, then solved step by step by a
// player who always uses the simplest trick that works. Whenever that player gets stuck at one level of trick and needs
// a harder one, the position is saved. A puzzle's level is k = the fewest numbers you must think about together to prove
// a square (1 = one number on its own, 2 = a pair like 1-1 or 1-2, ...), or "count" when only the moles-left counter
// settles it. The goal is every square that level proves at that moment; nothing simpler proves anything there.
//
// Run: node tools/puzzle-build.js [seed]   (writes treasure-dig/puzzles.js)
const fs = require("fs"), path = require("path");
let seed = +(process.argv[2] || 7);
const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function nbrs(W, H, c) { const x = c % W, y = (c / W) | 0, o = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H) o.push(b * W + a); } return o; }

// all ways to fill `cells` (hidden squares) so every chosen number gets exactly its remaining count
function enumerate(cells, cons, cap = 200000) {
  // cons: [{vars:[indices into cells], need}]
  const n = cells.length, val = new Int8Array(n).fill(-1), byVar = cells.map(() => []);
  cons.forEach((k, i) => k.vars.forEach(v => byVar[v].push(i)));
  const sum = new Int16Array(cons.length), unk = Int16Array.from(cons.map(k => k.vars.length));
  const seen1 = new Int32Array(n), sols = { count: 0, ones: new Int32Array(n) }; let steps = 0;
  const order = [...Array(n).keys()].sort((a, b) => byVar[b].length - byVar[a].length);
  (function go(i) {
    if (++steps > cap) throw new Error("cap");
    if (i === n) { sols.count++; for (let v = 0; v < n; v++) if (val[v]) sols.ones[v]++; return; }
    const v = order[i];
    for (const b of [0, 1]) {
      let ok = true;
      for (const k of byVar[v]) { const s = sum[k] + b, u = unk[k] - 1; if (s > cons[k].need || s + u < cons[k].need) { ok = false; break; } }
      if (!ok) continue;
      val[v] = b; for (const k of byVar[v]) { sum[k] += b; unk[k]--; }
      go(i + 1);
      for (const k of byVar[v]) { sum[k] -= b; unk[k]++; } val[v] = -1;
    }
  })(0);
  return sols;
}

function makeState(W, H, mines) {
  const n = W * H, mine = new Uint8Array(n); for (const m of mines) mine[m] = 1;
  const num = new Int8Array(n); for (let c = 0; c < n; c++) num[c] = nbrs(W, H, c).filter(d => mine[d]).length;
  return { W, H, n, mine, num, open: new Uint8Array(n), flag: new Uint8Array(n) };
}
function dig(S, c) { const st = [c]; S.open[c] = 1; while (st.length) { const u = st.pop(); if (S.num[u] === 0) for (const v of nbrs(S.W, S.H, u)) if (!S.open[v] && !S.mine[v]) { S.open[v] = 1; st.push(v); } } }
function numbersInfo(S) {
  const out = [];
  for (let c = 0; c < S.n; c++) if (S.open[c]) {
    const nb = nbrs(S.W, S.H, c), hid = nb.filter(d => !S.open[d] && !S.flag[d]);
    if (hid.length) out.push({ c, hid, need: S.num[c] - nb.filter(d => S.flag[d]).length });
  }
  return out;
}
// what can be proven using groups of exactly k numbers (connected through shared squares)? returns Map cell -> "safe"/"mole" and, per cell, the numbers used
function proveK(S, k) {
  const info = numbersInfo(S), found = new Map(), why = new Map();
  const touch = new Map(); info.forEach((I, i) => I.hid.forEach(h => { if (!touch.has(h)) touch.set(h, []); touch.get(h).push(i); }));
  const adj = info.map(I => new Set(I.hid.flatMap(h => touch.get(h))));
  const tried = new Set();
  function test(set) {
    const key = [...set].sort((a, b) => a - b).join(","); if (tried.has(key)) return; tried.add(key);
    const cells = [...new Set([...set].flatMap(i => info[i].hid))], ix = new Map(cells.map((c, i) => [c, i]));
    let sol; try { sol = enumerate(cells, [...set].map(i => ({ vars: info[i].hid.map(h => ix.get(h)), need: info[i].need }))); } catch (e) { return; }
    if (!sol.count) return;
    cells.forEach((c, i) => { if (found.has(c)) return; if (sol.ones[i] === 0) { found.set(c, "safe"); why.set(c, [...set].map(j => info[j].c)); } else if (sol.ones[i] === sol.count) { found.set(c, "mole"); why.set(c, [...set].map(j => info[j].c)); } });
  }
  function grow(set, frontier) {
    if (set.size === k) { test(set); return; }
    for (const j of frontier) { if (set.has(j) || j < [...set][0]) continue; const s2 = new Set(set); s2.add(j); const f2 = new Set([...frontier, ...adj[j]]); grow(s2, f2); if (tried.size > 20000) return; }
  }
  info.forEach((I, i) => grow(new Set([i]), adj[i]));
  return { found, why };
}
// with the moles-left counter: exact over the whole front plus the untouched squares
function proveCount(S) {
  const info = numbersInfo(S), front = [...new Set(info.flatMap(I => I.hid))], ix = new Map(front.map((c, i) => [c, i]));
  const inner = []; for (let c = 0; c < S.n; c++) if (!S.open[c] && !S.flag[c] && !ix.has(c)) inner.push(c);
  const left = [...S.mine].reduce((a, b) => a + b, 0) - [...S.flag].reduce((a, b) => a + b, 0);
  // count solutions by number of front moles
  const n = front.length; if (n > 40) return new Map();
  const cons = info.map(I => ({ vars: I.hid.map(h => ix.get(h)), need: I.need }));
  const byM = new Map(); const val = new Int8Array(n).fill(-1);
  const byVar = front.map(() => []); cons.forEach((k, i) => k.vars.forEach(v => byVar[v].push(i)));
  const sum = new Int16Array(cons.length), unk = Int16Array.from(cons.map(k => k.vars.length)); let steps = 0;
  const C = (a, b) => { if (b < 0 || b > a) return 0; let r = 1; for (let i = 0; i < b; i++) r = r * (a - i) / (i + 1); return r; };
  try {
    (function go(i, m) {
      if (++steps > 300000) throw new Error("cap");
      if (i === n) { const w = C(inner.length, left - m); if (!w) return; let e = byM.get(m); if (!e) { e = { w: 0, ones: new Float64Array(n) }; byM.set(m, e); } e.w += 1; for (let v = 0; v < n; v++) if (val[v]) e.ones[v]++; return; }
      for (const b of [0, 1]) {
        let ok = true; for (const k of byVar[i]) { const s = sum[k] + b, u = unk[k] - 1; if (s > cons[k].need || s + u < cons[k].need) { ok = false; break; } }
        if (!ok) continue; val[i] = b; for (const k of byVar[i]) { sum[k] += b; unk[k]--; } go(i + 1, m + b); for (const k of byVar[i]) { sum[k] -= b; unk[k]++; } val[i] = -1;
      }
    })(0, 0);
  } catch (e) { return new Map(); }
  const found = new Map(); if (!byM.size) return found;
  const ms = [...byM.keys()];
  front.forEach((c, v) => { let any0 = false, any1 = false; for (const m of ms) { const e = byM.get(m); if (e.ones[v] > 0) any1 = true; if (e.ones[v] < e.w) any0 = true; } if (!any1) found.set(c, "safe"); else if (!any0) found.set(c, "mole"); });
  // inner squares: all safe if every possible front count uses up the moles, all moles if none can
  const innerFree = ms.map(m => left - m);
  if (inner.length && innerFree.every(f => f === 0)) inner.forEach(c => found.set(c, "safe"));
  if (inner.length && innerFree.every(f => f === inner.length)) inner.forEach(c => found.set(c, "mole"));
  return found;
}
function apply(S, found) { for (const [c, v] of found) { if (v === "mole") S.flag[c] = 1; else if (!S.open[c]) dig(S, c); } }
function rowsOf(S) { const r = []; for (let y = 0; y < S.H; y++) { let s = ""; for (let x = 0; x < S.W; x++) { const c = y * S.W + x; s += S.open[c] ? "o" : S.flag[c] ? "F" : S.mine[c] ? "*" : "#"; } r.push(s); } return r; }

const MAXK = 7;
// play one random game; collect stuck moments
function playGame(W, H, M) {
  const n = W * H, start = Math.floor(R() * n), sx = start % W, sy = (start / W) | 0;
  const pool = []; for (let c = 0; c < n; c++) { const x = c % W, y = (c / W) | 0; if (Math.abs(x - sx) > 1 || Math.abs(y - sy) > 1) pool.push(c); }
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const S = makeState(W, H, pool.slice(0, M)); dig(S, start);
  const moments = [];
  for (let guard = 0; guard < 400; guard++) {
    let got = null, level = 0, why = null;
    for (let k = 1; k <= MAXK && !got; k++) { const P = proveK(S, k); if (P.found.size) { got = P.found; level = k; why = P.why; } }
    if (!got) { const F = proveCount(S); if (F.size) { got = F; level = "count"; } }
    const leftNow = [...S.mine].reduce((a, b) => a + b, 0) - [...S.flag].reduce((a, b) => a + b, 0);
    if (level === "count" && leftNow === 0) break;   // nothing left to count: not a puzzle
    if (!got) break;                                              // needs a guess (or too big): stop here
    if (level !== 1) moments.push({ level, rows: rowsOf(S), goal: [...got], why: why ? [...why] : null, W, H, M });
    apply(S, got);
    if ([...S.open].reduce((a, b) => a + b, 0) === n - M) break;
  }
  return moments;
}

const CHAPTERS = [
  { id: "pairs", name: "Pairs", icon: "👯", blurb: "Two numbers side by side: the 1-1, the 1-2 and their effective-number cousins.", level: 2, count: 10 },
  { id: "trios", name: "Three-way", icon: "🔺", blurb: "Three numbers working together: the thinking behind 1-2-1s, notches and triangles.", level: 3, count: 10 },
  { id: "deep", name: "Deep logic", icon: "🧠", blurb: "Four numbers at once: the thinking behind boxes, T-patterns and short chains.", level: 4, count: 10 },
  { id: "chains", name: "Long chains", icon: "⛓️", blurb: "Five numbers or more at once: the thinking behind long chains, donuts and proof by contradiction.", level: [5, 6, 7], count: 10 },
  { id: "count", name: "Endgame counting", icon: "🐾", blurb: "Nothing on the board settles it, but the moles-left counter does.", level: "count", count: 10 },
  { id: "mixed", name: "Master mix", icon: "🏆", blurb: "The hardest positions found, any technique: big goals and deep reasoning.", level: "mix", count: 10 },
];
const want = l => CHAPTERS.find(ch => Array.isArray(ch.level) ? ch.level.includes(l) : ch.level === l);
const bins = new Map(CHAPTERS.map(ch => [ch.id, []])); const seenKeys = new Set();
const sizes = [[8, 8, 13], [9, 9, 17], [9, 9, 19], [10, 8, 17], [8, 10, 18], [10, 10, 22], [10, 10, 24]];
const t0 = Date.now(); let games = 0;
while (CHAPTERS.some(ch => ch.level !== "mix" && bins.get(ch.id).length < ch.count * 4) && Date.now() - t0 < 1000 * +(process.env.PUZZLE_SECONDS || 420)) {
  const [W, H, M] = sizes[Math.floor(R() * sizes.length)]; games++;
  for (const m of playGame(W, H, M)) {
    const ch = want(m.level); if (!ch) continue;
    const key = m.rows.join(""); if (seenKeys.has(key)) continue; seenKeys.add(key);
    if (bins.get(ch.id).length < ch.count * 4) bins.get(ch.id).push(m);
  }
  if (games % 200 === 0) console.error(`${games} games, ${Math.round((Date.now() - t0) / 1000)}s:`, CHAPTERS.map(ch => ch.id + " " + bins.get(ch.id).length).join(", "));
}
if (process.env.PUZZLE_RAW) { fs.writeFileSync(process.env.PUZZLE_RAW, JSON.stringify([...bins])); console.log("raw saved"); process.exit(0); }
if (process.env.PUZZLE_MERGE) { for (const f of process.env.PUZZLE_MERGE.split(",")) for (const [id, list] of JSON.parse(fs.readFileSync(f, "utf8"))) for (const m of list) { const key = m.rows.join(""); if (!seenKeys.has(key)) { seenKeys.add(key); bins.get(id).push(m); } } }
// pick: prefer puzzles whose goal is small-to-medium and whose hidden area isn't tiny; order within a chapter from easier to harder
const score = m => (typeof m.level === "number" ? m.level * 10 : 80) + Math.min(m.goal.length, 6);
const out = [];
for (const ch of CHAPTERS) {
  if (ch.level === "mix") continue;
  const molesLeftOf = m => m.rows.join("").split("*").length - 1;   // hidden moles not yet flagged
  const pool = bins.get(ch.id).filter(m => m.goal.length <= 8 && (m.level !== "count" || molesLeftOf(m) >= 1)).sort((a, b) => score(a) - score(b));
  const step = pool.length / ch.count, pick = []; for (let i = 0; i < ch.count && pool.length; i++) { const m = pool[Math.min(pool.length - 1, Math.floor(i * step))]; if (!pick.includes(m)) pick.push(m); }
  out.push({ ...ch, puzzles: pick });
  bins.set(ch.id, pool.filter(m => !pick.includes(m)));
}
// master mix: the deepest leftovers
const big = (list, n) => list.sort((a, b) => (typeof b.level === "number" ? b.level : 5) * 3 + b.goal.length - ((typeof a.level === "number" ? a.level : 5) * 3 + a.goal.length)).slice(0, n);
const rest = [...big(bins.get("chains"), 4), ...big(bins.get("deep"), 3), ...big(bins.get("count").filter(m => m.rows.join("").split("*").length > 2), 3)];
out.push({ ...CHAPTERS.find(c => c.id === "mixed"), puzzles: rest.sort((a, b) => a.goal.length - b.goal.length) });
const data = out.map(ch => ({ id: ch.id, name: ch.name, icon: ch.icon, blurb: ch.blurb,
  puzzles: ch.puzzles.map(m => ({ rows: m.rows, level: m.level, count: m.level === "count" ? 1 : 0,
    goal: m.goal.map(([c, v]) => [c, v === "mole" ? 1 : 0]), hint: m.why ? m.why[0] : null })) }));
const js = "// Treasure Dig puzzles, made by tools/puzzle-build.js. Each puzzle: rows (o dug, # hidden safe, * hidden mole, F flag),\n// goal [[square, 1 = mole / 0 = safe]], level (numbers needed together, or \"count\"), hint [square, [numbers]].\nconst PUZZLES = " + JSON.stringify(data) + ";\nif (typeof module !== \"undefined\") module.exports = { PUZZLES };\n";
fs.writeFileSync(path.join(__dirname, "..", "treasure-dig", "puzzles.js"), js);
console.log("games", games, out.map(ch => `${ch.id}: ${ch.puzzles.length}`).join(", "));
