// Treasure Dig training ground: finds 1-2-1 gardens (SHAPE=1221 for 1-2-2-1): the numbers in a line against a hidden row that holds
// the moles the pattern proves and safe squares elsewhere. TURN=0..7 picks the direction. Run: node tools/train-plant-121.js <seed> <width> <height>
const { TRAIN } = require("../treasure-dig/training.js");
const N = TRAIN.neighbors;
const W = +(process.argv[3] || 7), H = +(process.argv[4] || 5), n = W * H, at = (y, x) => y * W + x;
let seed = +(process.argv[2] || 1); const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// 1-2-1 along a wall (the 2 at 0,0): the hidden row above holds a mole over each 1; the rest of that row is safe
const SHAPE = process.env.SHAPE === "1221"
  ? { A: [0, -1], B2: [0, 1], C: [0, 2], HID: [[-1, -2], [-1, -1], [-1, 0], [-1, 1], [-1, 2], [-1, 3]], MOLE: [[-1, 0], [-1, 1]] }
  : { A: [0, -1], C: [0, 1], HID: [[-1, -2], [-1, -1], [-1, 0], [-1, 1], [-1, 2]], MOLE: [[-1, -1], [-1, 1]] };
const SYM = [([y, x]) => [y, x], ([y, x]) => [y, -x], ([y, x]) => [-y, x], ([y, x]) => [-y, -x], ([y, x]) => [x, y], ([y, x]) => [x, -y], ([y, x]) => [-x, y], ([y, x]) => [-x, -y]];
const ONLY = process.env.TURN !== undefined ? +process.env.TURN : null, MINOPEN = +(process.env.MINOPEN || 0.25);
const found = [];
for (let t = 0; t < 20000000 && found.length < 3; t++) {
  const si = ONLY !== null ? ONLY : Math.floor(R() * 8), T = SYM[si];
  const by = Math.floor(R() * H), bx = Math.floor(R() * W);
  const pos = ([dy, dx]) => { const [a, b] = T([dy, dx]); const y = by + a, x = bx + b; return y >= 0 && x >= 0 && y < H && x < W ? at(y, x) : -1; };
  const B = at(by, bx), A = pos(SHAPE.A), C = pos(SHAPE.C), B2 = SHAPE.B2 ? pos(SHAPE.B2) : null, HID = SHAPE.HID.map(pos), MOLE = SHAPE.MOLE.map(pos);
  if ([A, C, ...HID].includes(-1) || B2 === -1) continue;
  const NUMS = B2 !== null ? [A, B, B2, C] : [A, B, C];
  const hidden = new Set(HID), mustOpen = new Set(NUMS);
  NUMS.forEach(k => N(W, H, k).forEach(c => { if (!hidden.has(c)) mustOpen.add(c); }));
  const dens = 0.16 + R() * 0.16, mine = new Uint8Array(n);
  for (let c = 0; c < n; c++) mine[c] = MOLE.includes(c) ? 1 : (hidden.has(c) || mustOpen.has(c)) ? 0 : (R() < dens ? 1 : 0);
  const g = { W, H, n, mine }, num = TRAIN.counts(g), open = new Uint8Array(n), flag = new Uint8Array(n);
  const dig = c => { const st = [c]; open[c] = 1; while (st.length) { const u = st.pop(); if (num[u] === 0) for (const v of N(W, H, u)) if (!open[v] && !mine[v]) { open[v] = 1; st.push(v); } } };
  mustOpen.forEach(dig);
  for (let k = 0, ex = Math.floor(R() * 3); k < ex; k++) { const c = Math.floor(R() * n); if (!mine[c]) dig(c); }
  if (HID.some(c => open[c])) continue;
  if (num[A] !== 1 || num[B] !== 2 || num[C] !== 1 || (B2 !== null && num[B2] !== 2)) continue;
  let ok = true; for (let c = 0; c < n; c++) if (open[c] && num[c] === 0 && N(W, H, c).some(d => !open[d])) ok = false;
  if (!ok) continue;
  const nOpen = open.reduce((a, x) => a + x, 0); if (nOpen > n * 0.65 || nOpen < n * MINOPEN) continue;
  { const first = open.indexOf(1), seen = new Uint8Array(n), st = [first]; seen[first] = 1; let k = 0;
    while (st.length) { const u = st.pop(); k++; for (const v of N(W, H, u)) if (open[v] && !seen[v]) { seen[v] = 1; st.push(v); } }
    if (k !== nOpen) continue; }
  const Pt = TRAIN.patterns(g, num, open, flag);
  if (Pt.B1.length || Pt.B2.length || Pt["1-1"].length) continue;
  const ex = TRAIN.certain(g, num, open, flag); if (!ex.ways) continue;
  const proven = new Map([...ex.cert].filter(([, v]) => v));
  if (proven.size !== HID.length || HID.some(c => proven.get(c) !== (MOLE.includes(c) ? "mole" : "safe"))) continue;
  const rows = []; for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += open[c] ? "o" : mine[c] ? "*" : "#"; } rows.push(s); }
  found.push(rows); console.log(`turn ${si}`, JSON.stringify(rows));
  for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = at(y, x); s += (NUMS.includes(c) ? "[" + num[c] + "]" : open[c] ? " " + (num[c] || "·") + " " : MOLE.includes(c) ? " M " : HID.includes(c) ? " S " : " # "); } console.log("   " + s); }
}
console.log(found.length, "found");
