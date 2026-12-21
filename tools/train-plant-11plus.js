// Treasure Dig training ground: finds a 1-1+ walk-through garden shaped like the classic picture: a 1 whose only hidden squares
// are the pair above it, and the 1 beside it touching that pair plus three squares around the corner. Run: node tools/train-plant-11plus.js <seed>
const { TRAIN } = require("../treasure-dig/training.js");
const N = TRAIN.neighbors, W = 6, H = 5, n = W * H, at = (y, x) => y * W + x;
let seed = +(process.argv[2] || 1); const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const found = [];
for (let t = 0; t < 3000000 && found.length < 6; t++) {
  const py = 2, px = 2 + Math.floor(R() * 2), qx = px + 1;          // P and Q side by side, the dug area turns down after Q
  const pair = [at(py - 1, px), at(py - 1, qx)], extra = [at(py - 1, qx + 1), at(py, qx + 1), at(py + 1, qx + 1)];
  if (qx + 1 >= W) continue;
  const mine = new Uint8Array(n), mustOpen = new Set(), mustSafe = new Set(extra);
  const pm = pair[Math.floor(R() * 2)];
  N(W, H, at(py, px)).forEach(c => { if (!pair.includes(c)) mustOpen.add(c); }); mustOpen.add(at(py, px));
  N(W, H, at(py, qx)).forEach(c => { if (!pair.includes(c) && !extra.includes(c)) mustOpen.add(c); }); mustOpen.add(at(py, qx));
  const dens = 0.18 + R() * 0.16;
  for (let c = 0; c < n; c++) mine[c] = c === pm ? 1 : (pair.includes(c) || mustOpen.has(c) || mustSafe.has(c)) ? 0 : (R() < dens ? 1 : 0);
  const g = { W, H, n, mine }, num = TRAIN.counts(g), open = new Uint8Array(n), flag = new Uint8Array(n);
  const dig = c => { const st = [c]; open[c] = 1; while (st.length) { const u = st.pop(); if (num[u] === 0) for (const v of N(W, H, u)) if (!open[v] && !mine[v]) { open[v] = 1; st.push(v); } } };
  mustOpen.forEach(dig);
  for (let k = 0, ex = Math.floor(R() * 3); k < ex; k++) { const c = Math.floor(R() * n); if (!mine[c]) dig(c); }
  if (pair.some(c => open[c]) || extra.some(c => open[c])) continue;
  let ok = true; for (let c = 0; c < n; c++) if (open[c] && num[c] === 0 && N(W, H, c).some(d => !open[d])) ok = false;
  if (!ok) continue;
  const nOpen = open.reduce((a, x) => a + x, 0); if (nOpen > n * 0.7) continue;
  { const first = open.indexOf(1), seen = new Uint8Array(n), st = [first]; seen[first] = 1; let k = 0;
    while (st.length) { const u = st.pop(); k++; for (const v of N(W, H, u)) if (open[v] && !seen[v]) { seen[v] = 1; st.push(v); } }
    if (k !== nOpen) continue; }
  const P = TRAIN.patterns(g, num, open, flag);
  if (P.B1.length || P.B2.length || P["1-1"].length !== 1) continue;
  const ex = TRAIN.certain(g, num, open, flag); if (!ex.ways) continue;
  const proven = [...ex.cert].filter(([, v]) => v);
  if (proven.length !== 3 || proven.some(([c, v]) => v !== "safe" || !extra.includes(c))) continue;
  const rows = []; for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += open[c] ? "o" : mine[c] ? "*" : "#"; } rows.push(s); }
  found.push(rows); console.log(JSON.stringify(rows));
  for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += (open[c] ? (num[c] || "·") : ex.cert.get(c) === "safe" ? "S" : (mine[c] ? "*" : "#")) + " "; } console.log("   " + s); }
}
console.log(found.length, "found");
