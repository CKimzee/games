// Treasure Dig training ground: finds 1-2+ gardens: a 1 whose only hidden squares are a pair, beside a bigger number touching
// that pair plus extra squares that are all moles (EXTRAS=3 for a 4 around a corner, EXTRAS=2 for a 3; TURN=0..7 picks the direction).
// Run: node tools/train-plant-12plus.js <seed> <width> <height>
const { TRAIN } = require("../treasure-dig/training.js");
const N = TRAIN.neighbors;
const W = +(process.argv[3] || 6), H = +(process.argv[4] || 6), n = W * H, at = (y, x) => y * W + x;
let seed = +(process.argv[2] || 1); const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// the corner shape around the second 1 (Q at 0,0): P beside it, the pair along one edge, the extras down the side around the corner
const NX = +(process.env.EXTRAS || 3);
const SHAPE = NX === 3 ? { P: [0, -1], pair: [[-1, -1], [-1, 0]], extra: [[-1, 1], [0, 1], [1, 1]] }
                       : { P: [0, -1], pair: [[-1, -1], [-1, 0]], extra: [[-1, 1], [0, 1]] };   // 2 extras: a 3, not a 4
const ONLY = process.env.TURN !== undefined ? +process.env.TURN : null;
// the 8 ways to turn or mirror it; the walk-through uses #0 (pair above, extras on the right), so skip that one
const SYM = [([y, x]) => [y, x], ([y, x]) => [y, -x], ([y, x]) => [-y, x], ([y, x]) => [-y, -x], ([y, x]) => [x, y], ([y, x]) => [x, -y], ([y, x]) => [-x, y], ([y, x]) => [-x, -y]];
const found = [];
for (let t = 0; t < 4000000 && found.length < 4; t++) {
  const si = ONLY !== null ? ONLY : 1 + Math.floor(R() * 7), T = SYM[si];
  const qy = 1 + Math.floor(R() * (H - 2)), qx = 1 + Math.floor(R() * (W - 2));
  const pos = ([dy, dx]) => { const [a, b] = T([dy, dx]); const y = qy + a, x = qx + b; return y >= 0 && x >= 0 && y < H && x < W ? at(y, x) : -1; };
  const Q = at(qy, qx), P = pos(SHAPE.P), pair = SHAPE.pair.map(pos), extra = SHAPE.extra.map(pos);
  if ([P, ...pair, ...extra].includes(-1)) continue;
  const mine = new Uint8Array(n), mustOpen = new Set();
  N(W, H, P).forEach(c => { if (!pair.includes(c)) mustOpen.add(c); }); mustOpen.add(P);
  N(W, H, Q).forEach(c => { if (!pair.includes(c) && !extra.includes(c)) mustOpen.add(c); }); mustOpen.add(Q);
  if (pair.some(c => mustOpen.has(c)) || extra.some(c => mustOpen.has(c))) continue;
  const pm = pair[Math.floor(R() * 2)], dens = 0.18 + R() * 0.16;
  for (let c = 0; c < n; c++) mine[c] = c === pm || extra.includes(c) ? 1 : (pair.includes(c) || mustOpen.has(c)) ? 0 : (R() < dens ? 1 : 0);
  const g = { W, H, n, mine }, num = TRAIN.counts(g), open = new Uint8Array(n), flag = new Uint8Array(n);
  const dig = c => { const st = [c]; open[c] = 1; while (st.length) { const u = st.pop(); if (num[u] === 0) for (const v of N(W, H, u)) if (!open[v] && !mine[v]) { open[v] = 1; st.push(v); } } };
  mustOpen.forEach(dig);
  for (let k = 0, ex = Math.floor(R() * 3); k < ex; k++) { const c = Math.floor(R() * n); if (!mine[c]) dig(c); }
  if (pair.some(c => open[c]) || extra.some(c => open[c])) continue;
  let ok = true; for (let c = 0; c < n; c++) if (open[c] && num[c] === 0 && N(W, H, c).some(d => !open[d])) ok = false;
  if (!ok) continue;
  const nOpen = open.reduce((a, x) => a + x, 0); if (nOpen > n * 0.65 || nOpen < n * 0.3) continue;
  { const first = open.indexOf(1), seen = new Uint8Array(n), st = [first]; seen[first] = 1; let k = 0;
    while (st.length) { const u = st.pop(); k++; for (const v of N(W, H, u)) if (open[v] && !seen[v]) { seen[v] = 1; st.push(v); } }
    if (k !== nOpen) continue; }
  const Pt = TRAIN.patterns(g, num, open, flag);
  if (Pt.B1.length || Pt.B2.length || Pt["1-1"].length) continue;
  const p12 = []; { const nums = []; for (let c = 0; c < n; c++) if (open[c] && num[c] > 0) { const hid = N(W, H, c).filter(d => !open[d]); if (hid.length) nums.push({ c, hid, need: num[c] }); }
    for (const A of nums) for (const Bq of nums) if (A !== Bq && A.need === 1 && A.hid.length === 2 && Bq.need >= 2 && A.hid.every(d => Bq.hid.includes(d)) && Bq.hid.length - 2 === Bq.need - 1) p12.push(Bq); }
  if (p12.length !== 1 || p12[0].c !== Q || num[Q] !== 1 + NX) continue;
  const ex = TRAIN.certain(g, num, open, flag); if (!ex.ways) continue;
  const proven = [...ex.cert].filter(([, v]) => v);
  if (proven.length !== NX || proven.some(([c, v]) => v !== "mole" || !extra.includes(c))) continue;
  const rows = []; for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += open[c] ? "o" : mine[c] ? "*" : "#"; } rows.push(s); }
  found.push(rows); console.log(`turn ${si}`, JSON.stringify(rows));
  for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += (c === P || c === Q ? "[" + num[c] + "]" : open[c] ? " " + (num[c] || "·") + " " : pair.includes(c) ? " Y " : ex.cert.get(c) === "mole" ? " M " : " # "); } console.log("   " + s); }
}
console.log(found.length, "found");
