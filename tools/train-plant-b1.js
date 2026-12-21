// Treasure Dig training ground: finds a B1 practice garden with a corner 1 (its mole tucked diagonally) and a 3 on the right
// side with its three moles in a column, and nothing else provable. Run: node tools/train-plant-b1.js <seed>
const { TRAIN } = require("../treasure-dig/training.js");
const N = TRAIN.neighbors, W = 7, H = 6, n = W * H, at = (y, x) => y * W + x;
let seed = +(process.argv[2] || 1); const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const found = [];
for (let t = 0; t < 3000000 && found.length < 6; t++) {
  const oy = 1 + Math.floor(R() * 2), ox = 1 + Math.floor(R() * 2);            // the corner 1, its mole up-left
  const ty = 2 + Math.floor(R() * 2), tx = 4;                                  // the 3, its moles in the column to its right
  const mine = new Uint8Array(n), mustOpen = new Set(), mustMine = new Set([at(oy - 1, ox - 1), at(ty - 1, tx + 1), at(ty, tx + 1), at(ty + 1, tx + 1)]);
  N(W, H, at(oy, ox)).forEach(c => { if (!mustMine.has(c)) mustOpen.add(c); }); mustOpen.add(at(oy, ox));
  N(W, H, at(ty, tx)).forEach(c => { if (!mustMine.has(c)) mustOpen.add(c); }); mustOpen.add(at(ty, tx));
  if ([...mustMine].some(c => mustOpen.has(c))) continue;
  const dens = 0.16 + R() * 0.16;
  for (let c = 0; c < n; c++) mine[c] = mustMine.has(c) ? 1 : mustOpen.has(c) ? 0 : (R() < dens ? 1 : 0);
  const g = { W, H, n, mine }, num = TRAIN.counts(g), open = new Uint8Array(n), flag = new Uint8Array(n);
  const dig = c => { const st = [c]; open[c] = 1; while (st.length) { const u = st.pop(); if (num[u] === 0) for (const v of N(W, H, u)) if (!open[v] && !mine[v]) { open[v] = 1; st.push(v); } } };
  mustOpen.forEach(dig);
  // join the two dug areas with a few more digs between them, like a player would
  for (let k = 0, extra = Math.floor(R() * 4); k < extra; k++) { const c = Math.floor(R() * n); if (!mine[c]) dig(c); }
  let ok = true; for (let c = 0; c < n; c++) if (open[c] && num[c] === 0 && N(W, H, c).some(d => !open[d])) ok = false;
  if (!ok) continue;
  const nOpen = open.reduce((a, x) => a + x, 0); if (nOpen > n * 0.7) continue;
  { const first = open.indexOf(1), seen = new Uint8Array(n), st = [first]; seen[first] = 1; let k = 0;
    while (st.length) { const u = st.pop(); k++; for (const v of N(W, H, u)) if (open[v] && !seen[v]) { seen[v] = 1; st.push(v); } }
    if (k !== nOpen) continue; }
  const P = TRAIN.patterns(g, num, open, flag);
  if (P.B1.length !== 2 || P.B2.length || P["1-1"].length) continue;
  const ex = TRAIN.certain(g, num, open, flag); if (!ex.ways) continue;
  const proven = [...ex.cert].filter(([, v]) => v);
  if (proven.length !== 4 || proven.some(([c, v]) => v !== "mole" || !mustMine.has(c))) continue;
  const rows = []; for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += open[c] ? "o" : mine[c] ? "*" : "#"; } rows.push(s); }
  found.push(rows);
  console.log(JSON.stringify(rows));
  for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += (open[c] ? (num[c] || "·") : ex.cert.get(c) === "mole" ? "M" : (mine[c] ? "*" : "#")) + " "; } console.log("   " + s); }
}
console.log(found.length, "found");
