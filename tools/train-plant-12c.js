// Treasure Dig training ground: finds classic 1-2 gardens: a 1 touching a purple pair plus one more square, beside a bigger
// number touching the pair plus extra squares that are all moles. EXTRAS=1 is 1-2C (a 2); EXTRAS=2 or 3 is 1-2C+ (a 3, or a 4 around
// a corner). TURN=0..7 picks the direction, MINOPEN the smallest dug share. Run: node tools/train-plant-12c.js <seed> <width> <height>
const { TRAIN } = require("../treasure-dig/training.js");
const N = TRAIN.neighbors;
const W = +(process.argv[3] || 6), H = +(process.argv[4] || 5), n = W * H, at = (y, x) => y * W + x;
let seed = +(process.argv[2] || 1); const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// classic 1-2 (Q = the bigger number at 0,0): the 1 beside it touches the purple pair plus one more square (pex);
// Q touches the purple pair plus its extra squares (all moles). EXTRAS=1 is 1-2C (Q is a 2), EXTRAS=3 is 1-2C+ (a 4 around a corner)
const NX = +(process.env.EXTRAS || 1);
const SHAPE = NX === 1 ? { P: [0, -1], S: [[-1, -1], [-1, 0]], X: [[-1, 1]], PEX: [[-1, -2]] }
            : NX === 2 ? { P: [0, -1], S: [[-1, -1], [-1, 0]], X: [[-1, 1], [0, 1]], PEX: [[-1, -2]] }
                       : { P: [0, -1], S: [[-1, -1], [-1, 0]], X: [[-1, 1], [0, 1], [1, 1]], PEX: [[-1, -2]] };
const SYM = [([y, x]) => [y, x], ([y, x]) => [y, -x], ([y, x]) => [-y, x], ([y, x]) => [-y, -x], ([y, x]) => [x, y], ([y, x]) => [x, -y], ([y, x]) => [-x, y], ([y, x]) => [-x, -y]];
const ONLY = process.env.TURN !== undefined ? +process.env.TURN : null;
const found = [];
for (let t = 0; t < 20000000 && found.length < 2; t++) {
  const si = ONLY !== null ? ONLY : Math.floor(R() * 8), T = SYM[si];
  const qy = Math.floor(R() * H), qx = Math.floor(R() * W);
  const pos = ([dy, dx]) => { const [a, b] = T([dy, dx]); const y = qy + a, x = qx + b; return y >= 0 && x >= 0 && y < H && x < W ? at(y, x) : -1; };
  const Q = at(qy, qx), P = pos(SHAPE.P), S = SHAPE.S.map(pos), X = SHAPE.X.map(pos), PEX = SHAPE.PEX.map(pos);
  if ([P, ...S, ...X, ...PEX].includes(-1)) continue;
  const hidden = new Set([...S, ...X, ...PEX]), mustOpen = new Set([P, Q]);
  N(W, H, P).forEach(c => { if (!hidden.has(c)) mustOpen.add(c); });
  N(W, H, Q).forEach(c => { if (!hidden.has(c)) mustOpen.add(c); });
  // P's hidden squares must be exactly S + PEX, Q's exactly S + X
  if (N(W, H, P).filter(c => hidden.has(c)).length !== S.length + PEX.length || N(W, H, Q).filter(c => hidden.has(c)).length !== S.length + X.length) continue;
  const sm = S[Math.floor(R() * 2)], dens = 0.16 + R() * 0.16, mine = new Uint8Array(n);
  for (let c = 0; c < n; c++) mine[c] = c === sm || X.includes(c) ? 1 : (S.includes(c) || PEX.includes(c) || mustOpen.has(c)) ? 0 : (R() < dens ? 1 : 0);
  const g = { W, H, n, mine }, num = TRAIN.counts(g), open = new Uint8Array(n), flag = new Uint8Array(n);
  const dig = c => { const st = [c]; open[c] = 1; while (st.length) { const u = st.pop(); if (num[u] === 0) for (const v of N(W, H, u)) if (!open[v] && !mine[v]) { open[v] = 1; st.push(v); } } };
  mustOpen.forEach(dig);
  for (let k = 0, ex = Math.floor(R() * 3); k < ex; k++) { const c = Math.floor(R() * n); if (!mine[c]) dig(c); }
  if ([...hidden].some(c => open[c])) continue;
  let ok = true; for (let c = 0; c < n; c++) if (open[c] && num[c] === 0 && N(W, H, c).some(d => !open[d])) ok = false;
  if (!ok) continue;
  const nOpen = open.reduce((a, x) => a + x, 0); if (nOpen > n * 0.65 || nOpen < n * (+process.env.MINOPEN || 0.3)) continue;
  { const first = open.indexOf(1), seen = new Uint8Array(n), st = [first]; seen[first] = 1; let k = 0;
    while (st.length) { const u = st.pop(); k++; for (const v of N(W, H, u)) if (open[v] && !seen[v]) { seen[v] = 1; st.push(v); } }
    if (k !== nOpen) continue; }
  if (num[P] !== 1 || num[Q] !== 1 + NX) continue;
  const Pt = TRAIN.patterns(g, num, open, flag);
  if (Pt.B1.length || Pt.B2.length || Pt["1-1"].length || Pt["1-2"].length || Pt["1-2C"].length !== 1) continue;
  const ex = TRAIN.certain(g, num, open, flag); if (!ex.ways) continue;
  const proven = new Map([...ex.cert].filter(([, v]) => v));
  if (proven.size !== X.length + PEX.length || X.some(c => proven.get(c) !== "mole") || PEX.some(c => proven.get(c) !== "safe")) continue;
  const rows = []; for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += open[c] ? "o" : mine[c] ? "*" : "#"; } rows.push(s); }
  found.push(rows); console.log(`turn ${si}`, JSON.stringify(rows));
  for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += (c === P || c === Q ? "[" + num[c] + "]" : open[c] ? " " + (num[c] || "·") + " " : S.includes(c) ? " P " : X.includes(c) ? " M " : PEX.includes(c) ? " S " : " # "); } console.log("   " + s); }
}
console.log(found.length, "found");
