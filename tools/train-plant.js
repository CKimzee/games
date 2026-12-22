// Treasure Dig training ground: the general garden-maker.
// A lesson's pattern is drawn as a little picture (copied from the pattern guide), planted in a random garden in any of the
// 8 directions, with everything else random. A garden is kept only when the exact checker proves exactly the squares marked
// r (moles) and g (safe), nothing else, and the simpler tricks named in "simpler" find nothing.
//
// Picture letters:
//   .  outside the picture: random            o  dug (any number)            0-8  dug, showing exactly this number
//   A-E, G-L  the key numbers, dug, with the values given in "values"            #  hidden, random
//   other lowercase letters (y, p, q, w, c, ...)  hidden squares in a colored group; "sets" says how many moles a group really
//      holds (leave a group out of "sets" and its squares are random, so only the numbers decide)
//   r  hidden mole the lesson proves          g  hidden safe square the lesson proves
//   F  a flag already placed (a mole)          m / x  hidden mole / safe square the lesson doesn't prove
//
// Run: node tools/train-plant.js <spec.json> [seed]   prints JSON lines {rows, roles, turn}
const { TRAIN } = require("../treasure-dig/training.js");
const fs = require("fs");
const N = TRAIN.neighbors;
const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
let seed = +(process.argv[3] || 1);
const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const T = spec.template.map(r => r.replace(/\s+/g, ""));
const TH = T.length, TW = T[0].length;
const W = spec.W || TW, H = spec.H || TH, n = W * H, at = (y, x) => y * W + x;
const SYM = [([y, x]) => [y, x], ([y, x]) => [y, -x], ([y, x]) => [-y, x], ([y, x]) => [-y, -x], ([y, x]) => [x, y], ([y, x]) => [x, -y], ([y, x]) => [-x, y], ([y, x]) => [-x, -y]];
const turns = spec.turns || [0, 1, 2, 3, 4, 5, 6, 7];
const want = +(spec.want || 1), tries = +(spec.tries || 3000000);
const found = [];
// for spec.solve: a random mole layout for the picture's free squares (#, groups) that makes every dug number in the
// picture show the number it should, found by trying squares one at a time and backing up
function solveFit(role, mine) {
  const free = [], want = [];
  for (const [c, ch] of role) if (ch === "#" || (/[a-z]/.test(ch) && !"orgmx".includes(ch) && (spec.sets || {})[ch] === undefined)) free.push(c);
  for (const [c, ch] of role) { const v = /[0-9]/.test(ch) ? +ch : /[A-EG-L]/.test(ch) ? spec.values[ch] : null; if (v !== null) want.push([c, v]); }
  const st = Int8Array.from(mine);   // -1 = not decided yet (the mole array itself can't hold -1)
  const byCell = new Map(); want.forEach(([c, v], i) => N(W, H, c).forEach(d => { if (!byCell.has(d)) byCell.set(d, []); byCell.get(d).push(i); }));
  // squares no number touches stay as they are (random); only squares next to numbers are searched
  const loose = free.filter(c => !byCell.has(c)); free.splice(0, free.length, ...free.filter(c => byCell.has(c)));
  free.sort(() => R() - 0.5); free.forEach(c => (st[c] = -1));
  const fits = i => { const [c, v] = want[i]; let m = 0, u = 0; for (const d of N(W, H, c)) { if (st[d] === 1) m++; else if (st[d] === -1) u++; } return m <= v && m + u >= v; };
  let steps = 0;
  const go = k => { if (++steps > 200000) return false; if (k === free.length) return true; const c = free[k];
    for (const b of (R() < 0.5 ? [0, 1] : [1, 0])) { st[c] = b; if ((byCell.get(c) || []).every(fits) && go(k + 1)) return true; }
    st[c] = -1; return false; };
  const ok = want.every((_, i) => fits(i)) && go(0);
  if (ok) free.forEach(c => (mine[c] = st[c] === 1 ? 1 : 0));
  return ok;
}
for (let t = 0; t < tries && found.length < want; t++) {
  const si = turns[Math.floor(R() * turns.length)], S = SYM[si];
  // place the picture: transform its cells, then shift into the board
  const cells = []; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (T[y][x] !== ".") cells.push([S([y, x]), T[y][x]]);
  const ys = cells.map(c => c[0][0]), xs = cells.map(c => c[0][1]);
  const minY = Math.min(...ys), minX = Math.min(...xs), spanY = Math.max(...ys) - minY, spanX = Math.max(...xs) - minX;
  if (spanY >= H || spanX >= W) continue;
  const oy = Math.floor(R() * (H - spanY)) - minY, ox = Math.floor(R() * (W - spanX)) - minX;
  const role = new Map(); for (const [[y, x], ch] of cells) role.set(at(y + oy, x + ox), ch);
  // moles: r, F, m, and the chosen members of each colored group; random elsewhere
  const mine = new Uint8Array(n), dens = (spec.density || [0.16, 0.3])[0] + R() * ((spec.density || [0.16, 0.3])[1] - (spec.density || [0.16, 0.3])[0]);
  const isGroup = ch => /[a-z]/.test(ch) && !"orgmx".includes(ch);
  const groups = {}; for (const [c, ch] of role) if (isGroup(ch)) (groups[ch] = groups[ch] || []).push(c);
  for (let c = 0; c < n; c++) {
    const ch = role.get(c);
    if (ch === undefined || ch === "#" || (isGroup(ch) && (spec.sets || {})[ch] === undefined)) mine[c] = R() < dens ? 1 : 0;
    else if ("rFm".includes(ch)) mine[c] = 1;
  }
  for (const [ch, list] of Object.entries(groups)) { const k = (spec.sets || {})[ch]; if (k === undefined) continue; const sh = list.slice().sort(() => R() - 0.5); sh.forEach(c => (mine[c] = 0)); sh.slice(0, k).forEach(c => (mine[c] = 1)); }
  // whole-board pictures: find a mole layout that fits every number in the picture (instead of hoping a random one does)
  if (spec.solve && !solveFit(role, mine)) continue;
  if (spec.total && mine.reduce((a, x) => a + x, 0) !== spec.total) continue;   // whole-board endgames: the counter must match
  const g = { W, H, n, mine }, num = TRAIN.counts(g), open = new Uint8Array(n), flag = new Uint8Array(n);
  const dig = c => { const st = [c]; open[c] = 1; while (st.length) { const u = st.pop(); if (num[u] === 0) for (const v of N(W, H, u)) if (!open[v] && !mine[v]) { open[v] = 1; st.push(v); } } };
  for (const [c, ch] of role) { if (ch === "F") flag[c] = 1; if (ch === "o" || /[0-9A-EG-L]/.test(ch)) dig(c); }
  if (!spec.noDigs) for (let k = 0, ex = Math.floor(R() * 3); k < ex; k++) { const c = Math.floor(R() * n); if (!mine[c] && !role.has(c)) dig(c); }
  // the picture's hidden squares must stay hidden, and its numbers must say what the picture says
  let ok = true;
  for (const [c, ch] of role) {
    if ((/[#rgFmx]/.test(ch) || isGroup(ch)) && open[c]) ok = false;
    if (/[0-9]/.test(ch) && num[c] !== +ch) ok = false;
    if (/[A-EG-L]/.test(ch) && num[c] !== spec.values[ch]) ok = false;
  }
  if (!ok) continue;
  for (let c = 0; c < n; c++) if (open[c] && num[c] === 0 && N(W, H, c).some(d => !open[d])) ok = false;
  if (!ok) continue;
  const nOpen = open.reduce((a, x) => a + x, 0);
  if (!spec.fixed && (nOpen > n * (spec.maxOpen || 0.7) || nOpen < n * (spec.minOpen || 0.25))) continue;
  if (spec.connected !== false) {
    const first = open.indexOf(1), seen = new Uint8Array(n), st = [first]; seen[first] = 1; let k = 0;
    while (st.length) { const u = st.pop(); k++; for (const v of N(W, H, u)) if (open[v] && !seen[v]) { seen[v] = 1; st.push(v); } }
    if (k !== nOpen) continue;
  }
  const P = TRAIN.patterns(g, num, open, flag);
  if ((spec.simpler || []).some(id => P[id] && P[id].length)) continue;
  const left = spec.count ? mine.reduce((a, x) => a + x, 0) - flag.reduce((a, x) => a + x, 0) : null;
  const ex = TRAIN.certain(g, num, open, flag, left); if (!ex.ways) continue;
  const proven = new Map([...ex.cert].filter(([, v]) => v));
  const expect = new Map(); for (const [c, ch] of role) { if (ch === "r") expect.set(c, "mole"); if (ch === "g") expect.set(c, "safe"); }
  // atLeast (whole-board lessons): the marked squares must be proven; other proven squares are allowed
  if ((!spec.atLeast && proven.size !== expect.size) || [...expect].some(([c, v]) => proven.get(c) !== v)) continue;
  const rows = []; for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += flag[c] ? "F" : open[c] ? "o" : mine[c] ? "*" : "#"; } rows.push(s); }
  const roles = {}; for (const [c, ch] of role) if (/[A-EG-L]/.test(ch) || "rgF".includes(ch) || isGroup(ch)) (roles[ch] = roles[ch] || []).push(c);
  for (const k of Object.keys(roles)) roles[k].sort((a, b) => a - b);
  found.push({ rows, roles, turn: si });
  console.log(JSON.stringify({ rows, roles, turn: si }));
}
if (!found.length) console.log(JSON.stringify({ none: true }));
