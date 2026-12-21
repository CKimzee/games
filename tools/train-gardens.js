// Treasure Dig training ground: searches for small gardens that teach exactly one pattern.
// A garden is kept only if the exact checker proves exactly the squares the pattern finds. Guided gardens hold the pattern in one spot.
// Run: node tools/train-gardens.js <seed>   (prints the gardens; copy the rows into treasure-dig/training.js)
// CHAIN=<rounds> W=<w> H=<h> searches B2 gardens that keep going round after round (dig, read the new number, dig again).
// KIND=1-1+ or KIND=1-2 searches gardens for that lesson.
// KIND=1-1R or KIND=1-2R searches reduction gardens (flags start in place; numbers shrink by their flags).
const { TRAIN } = require("../treasure-dig/training.js");
const N = TRAIN.neighbors;
let seed = +(process.argv[2] || 7);
const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function flood(g, num, open, c) { const st = [c]; open[c] = 1; while (st.length) { const u = st.pop(); if (num[u] === 0) for (const v of N(g.W, g.H, u)) if (!open[v] && !g.mine[v]) { open[v] = 1; st.push(v); } } }
// what each pattern finds, as {cell: "mole"/"safe"} plus where it was found
function info(g, num, open, flag) {
  const nums = []; for (let c = 0; c < g.n; c++) if (open[c] && num[c] > 0) { const nb = N(g.W, g.H, c); const hid = nb.filter(d => !open[d] && !flag[d]); if (hid.length) nums.push({ c, hid, v: num[c] - nb.filter(d => flag[d]).length, f: nb.filter(d => flag[d]).length }); }
  const b1 = nums.filter(k => k.v === k.hid.length && k.v > 0), b2 = nums.filter(k => k.v === 0 && k.f > 0);
  const p11 = [];
  for (const P of nums) for (const Q of nums) if (P !== Q && P.v === 1 && Q.v === 1 && P.hid.length === 2 && P.hid.every(d => Q.hid.includes(d)) && Q.hid.length > 2) p11.push({ P, Q, extra: Q.hid.filter(d => !P.hid.includes(d)) });
  const p12 = [];   // a 1 with just two hidden squares, inside the hidden squares of a 2 that has exactly one more
  for (const P of nums) for (const Q of nums) if (P !== Q && P.v === 1 && P.hid.length === 2 && Q.v >= 2 && P.hid.every(d => Q.hid.includes(d)) && Q.hid.length - 2 === Q.v - 1) p12.push({ P, Q, extra: Q.hid.filter(d => !P.hid.includes(d)) });
  return { nums, b1, b2, p11, p12 };
}
function sameSet(a, b) { return a.size === b.size && [...a].every(x => b.has(x)); }
let chainRounds = 0;
function search(kind, W, H, guided, tries = 400000) {
  for (let t = 0; t < tries; t++) {
    const n = W * H, mine = new Uint8Array(n), M = Math.round(n * (0.16 + R() * 0.12));
    const sp = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [sp[i], sp[j]] = [sp[j], sp[i]]; } sp.slice(0, M).forEach(c => (mine[c] = 1));
    const g = { W, H, n, mine }; const num = TRAIN.counts(g); const open = new Uint8Array(n), flag = new Uint8Array(n);
    const digs = 1 + Math.floor(R() * 4); for (let k = 0; k < digs; k++) { const c = Math.floor(R() * n); if (!mine[c]) flood(g, num, open, c); }
    const nOpen = open.reduce((a, x) => a + x, 0); if (nOpen < n * 0.3 || nOpen > n * 0.72) continue;
    { const first = open.indexOf(1), seen = new Uint8Array(n), st = [first]; seen[first] = 1; let k = 0;
      while (st.length) { const u = st.pop(); k++; for (const v of N(W, H, u)) if (open[v] && !seen[v]) { seen[v] = 1; st.push(v); } }
      if (k !== nOpen) continue; }   // one connected dug patch, like a real game
    // B2 lessons start with some flags on moles the simple rules could already prove
    if (kind === "B2" || kind === "1-1R" || kind === "1-2R") { const i0 = info(g, num, open, flag); i0.b1.forEach(k => k.hid.forEach(d => (flag[d] = 1))); if (!flag.some(x => x)) continue; }
    const ex = TRAIN.certain({ ...g }, num, open, flag); if (!ex.ways) continue;
    const proven = new Map([...ex.cert].filter(([, v]) => v)); if (!proven.size) continue;
    const I = info(g, num, open, flag); let found = new Map(), focus = [], pair = [];
    if (kind === "B1") { if (!I.b1.length || I.b2.length) continue; I.b1.forEach(k => k.hid.forEach(d => found.set(d, "mole"))); if (guided && I.b1.length !== 1) continue; focus = I.b1.map(k => k.c); }
    if (kind === "B2") { if (I.b1.length || !I.b2.length) continue; I.b2.forEach(k => k.hid.forEach(d => found.set(d, "safe"))); if (guided && I.b2.length !== 1) continue; focus = I.b2.map(k => k.c); }
    if (kind === "1-1R") { if (I.b1.length || I.b2.length || !I.p11.length) continue;
      if (I.p11.some(p => !p.P.f && !p.Q.f)) continue;                       // every spot needs flags counted first
      I.p11.forEach(p => p.extra.forEach(d => found.set(d, "safe")));
      if (guided && (I.p11.length !== 1 || !I.p11[0].P.f || !I.p11[0].Q.f)) continue;   // the walk-through: both numbers reduce
      focus = I.p11.flatMap(p => [p.P.c, p.Q.c]); pair = I.p11.flatMap(p => p.P.hid); }
    if (kind === "1-2R") { if (I.b1.length || I.b2.length || I.p11.length || !I.p12.length) continue;
      if (I.p12.some(p => !p.P.f && !p.Q.f)) continue;                       // every spot needs flags counted first
      I.p12.forEach(p => p.extra.forEach(d => found.set(d, "mole")));
      if (guided && (I.p12.length !== 1 || !I.p12[0].P.f || !I.p12[0].Q.f)) continue;   // the walk-through: both numbers reduce
      focus = I.p12.flatMap(p => [p.P.c, p.Q.c]); pair = I.p12.flatMap(p => p.P.hid); }
    if (kind === "1-2") { if (I.b1.length || I.b2.length || I.p11.length || !I.p12.length) continue;
      if (I.p12.some(p => p.Q.v !== 2)) continue;   // plain 1-2: the second number is a 2 with one extra square
      I.p12.forEach(p => p.extra.forEach(d => found.set(d, "mole")));
      if (guided && I.p12.length !== 1) continue;
      focus = I.p12.flatMap(p => [p.P.c, p.Q.c]); pair = I.p12.flatMap(p => p.P.hid); }
    if (kind === "1-1+") { if (I.b1.length || I.b2.length || !I.p11.length) continue;
      if (!I.p11.some(p => p.extra.length >= 2)) continue;
      I.p11.forEach(p => p.extra.forEach(d => found.set(d, "safe")));
      if (guided) { if (I.p11.length !== 1) continue; const ex3 = I.p11[0].extra; if (ex3.length < 3) continue;
        const xs = new Set(ex3.map(d => d % W)), ys = new Set(ex3.map(d => (d / W) | 0)); if (xs.size < 2 || ys.size < 2) continue; }   // wraps a corner
      else if (I.p11.some(p => p.extra.length < 2)) continue;
      focus = I.p11.flatMap(p => [p.P.c, p.Q.c]); pair = I.p11.flatMap(p => p.P.hid); }
    if (kind === "1-1") { if (I.b1.length || I.b2.length || !I.p11.length) continue; I.p11.forEach(p => p.extra.forEach(d => found.set(d, "safe")));
      if (guided && I.p11.length !== 1) continue; focus = I.p11.flatMap(p => [p.P.c, p.Q.c]); pair = I.p11.flatMap(p => p.P.hid); }
    if (!sameSet(new Set(found.keys()), new Set(proven.keys())) || [...found].some(([c, v]) => proven.get(c) !== v)) continue;
    if (process.env.CHAIN) {
      let rounds = 0, okc = true; const o2 = open.slice();
      for (;;) {
        const exk = TRAIN.certain({ ...g }, num, o2, flag), pk = new Map([...exk.cert].filter(([, v]) => v));
        if (!pk.size) break;
        const Ik = info(g, num, o2, flag), fk = new Set(Ik.b2.flatMap(k => k.hid));
        if ([...pk.values()].some(v => v !== "safe") || !sameSet(fk, new Set(pk.keys())) || Ik.b1.length) { okc = false; break; }
        rounds++; for (const c of pk.keys()) flood(g, num, o2, c);
      }
      if (!okc || rounds < +process.env.CHAIN) continue;
      chainRounds = rounds;
    }
    if (found.size > (guided ? (kind === "1-1+" ? 4 : 3) : process.env.CHAIN ? 3 : 6)) continue;
    const rows = []; for (let y = 0; y < H; y++) { let s = ""; for (let x = 0; x < W; x++) { const c = y * W + x; s += open[c] ? "o" : flag[c] ? "F" : mine[c] ? "*" : "#"; } rows.push(s); }
    return { rounds: chainRounds, rows, focus: [...new Set(focus)], pair: [...new Set(pair)], targets: [...found].map(([c, v]) => [c, v]), tries: t + 1 };
  }
  return null;
}
const out = {};
if (process.env.KIND) { const kind = process.env.KIND, res = { guided: search(kind, 6, 5, true, 3000000), practice: [search(kind, 6, 6, false, 3000000), search(kind, 7, 6, false, 3000000)] };
  for (const [lab, r] of [["guided", res.guided], ["practice 1", res.practice[0]], ["practice 2", res.practice[1]]]) { console.log(lab, r ? `after ${r.tries}` : "none"); if (r) { r.rows.forEach(l => console.log("    " + l)); console.log(JSON.stringify(r.rows)); } }
  process.exit(0); }
if (process.env.CHAIN) { const r = search("B2", +(process.env.W || 6), +(process.env.H || 6), false, 3000000); console.log(r ? `rounds ${r.rounds}, after ${r.tries}` : "none"); if (r) { r.rows.forEach(l => console.log("    " + l)); console.log(JSON.stringify(r.rows)); } process.exit(0); }
for (const kind of ["B1", "B2", "1-1"]) {
  out[kind] = { guided: search(kind, 5, 5, true), practice: [search(kind, 6, 6, false), search(kind, 7, 6, false)] };
  const pr = (label, r) => { console.log(`${kind} ${label}: ${r ? `found after ${r.tries}, focus ${r.focus} pair ${r.pair} targets ${JSON.stringify(r.targets)}` : "NONE"}`); if (r) r.rows.forEach(l => console.log("    " + l)); };
  pr("guided", out[kind].guided); out[kind].practice.forEach((p, i) => pr("practice " + (i + 1), p));
}
require("fs").writeFileSync(process.env.OUT || "train-gardens.json", JSON.stringify(out));
