// random deals: node pp-deals.js colors empty count seed
const [colors, empty, count, seed0] = process.argv.slice(2).map(Number);
let seed = seed0; const r = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const out = [];
while (out.length < count) {
  const pool = []; for (let c = 0; c < colors; c++) for (let i = 0; i < 4; i++) pool.push(c);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const st = []; for (let v = 0; v < colors; v++) st.push(pool.slice(v * 4, v * 4 + 4));
  if (st.some(v => v.every(c => c === v[0]))) continue;
  for (let e = 0; e < empty; e++) st.push([]);
  out.push(st.map(v => v.map(c => c.toString(36)).join("")).join("|"));
}
console.log(out.join("\n"));
