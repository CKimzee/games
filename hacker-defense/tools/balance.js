// Automatic players for the tower defense prototype: node hacker-defense/tools/balance.js [games] [straight|winding]
// Each plan buys towers in its own mix, spending as soon as it can. A good balance: one-tower plans lose, mixes can win.
const TD = require("../engine.js"), G = +process.argv[2] || 60, MAP = process.argv[3] || "straight", M = TD.MAPS[MAP];
let seed = 7; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// best spots first: the ones with the most road in reach
const cover = s => { let n = 0; for (let i = 1; i < M.line.length; i++) for (let k = 0; k < 20; k++) if (Math.hypot(M.line[i - 1][0] + (M.line[i][0] - M.line[i - 1][0]) * k / 20 - s.x, M.line[i - 1][1] + (M.line[i][1] - M.line[i - 1][1]) * k / 20 - s.y) <= 110) n += (M.at[i] - M.at[i - 1]) / 20; return n; };
const ORDER = MAP === "straight" ? [4, 5, 6, 7, 2, 3, 8, 9, 0, 1, 10, 11] : M.spots.map((s, i) => [cover(s), i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
function play(mix, up, wild) {
  const S = TD.create(MAP, Math.floor(R() * 1e9)), types = Object.keys(mix), tot = types.reduce((a, k) => a + mix[k], 0); let want = null; 
  const pick = () => {
    const have = S.towers.map((t, i) => t && i).filter(i => i !== null && i !== false && TD.upgradeCost(S.towers[i])), free = ORDER.filter(i => !S.towers[i]);
    if (!free.length && !have.length) return null;
    if (have.length && (!free.length || R() < up)) return { up: have[Math.floor(R() * have.length)] };
    let r = R() * tot, k = 0; while (r >= mix[types[k]]) r -= mix[types[k++]];
    return { at: wild ? free[Math.floor(R() * free.length)] : free[0], type: types[k] };
  };
  while (S.state !== "won" && S.state !== "lost") {
    for (;;) { want = want || pick(); if (!want) break; if (want.up !== undefined ? TD.upgrade(S, want.up) : TD.build(S, want.at, want.type)) want = null; else break; }
    if (S.state === "ready") TD.startWave(S);
    for (let k = 0; k < 30; k++) TD.step(S, 1 / 60); S.events.length = 0;
  }
  return S;
}
const plans = { "only splash": [{ splash: 1 }, .5], "only quick": [{ quick: 1 }, .5], "only sniper": [{ sniper: 1 }, .5], "splash+quick": [{ splash: 1, quick: 1 }, .5], "quick+sniper": [{ quick: 1, sniper: 1 }, .5], "splash+sniper": [{ splash: 1, sniper: 1 }, .5],
  "all three": [{ splash: 1, quick: 1, sniper: 1 }, .5], "all, mostly new": [{ splash: 1, quick: 1, sniper: 1 }, .2], "all, mostly upgrades": [{ splash: 1, quick: 1, sniper: 1 }, .8], "all, random places": [{ splash: 1, quick: 1, sniper: 1 }, .5, true] };
for (const [name, a] of Object.entries(plans)) {
  let w = 0, lv = 0, tm = 0; const died = {}, D = { splash: 0, quick: 0, sniper: 0 };
  for (let g = 0; g < G; g++) { const S = play(...a); tm += S.t; if (S.state === "won") { w++; lv += S.lives; } else died[S.wave] = (died[S.wave] || 0) + 1; for (const k in D) D[k] += S.dealt[k]; }
  const T = D.splash + D.quick + D.sniper;
  console.log(name.padEnd(22), "wins", (100 * w / G).toFixed(0).padStart(3) + "%", "lives left", w ? (lv / w).toFixed(1) : "-", "min", (tm / G / 60).toFixed(1), "damage s/q/n", Object.values(D).map(x => (100 * x / T).toFixed(0)).join("/"), "lost at", JSON.stringify(died));
}
// how long the laziest opening lasts: two quick towers and nothing else
{ const S = TD.create(MAP, 5); TD.build(S, ORDER[0], "quick"); TD.build(S, ORDER[1], "quick"); const log = [];
  while (S.state !== "lost" && S.state !== "won") { if (S.state === "ready") { if (S.wave) log.push(S.lives); TD.startWave(S); } TD.step(S, 1 / 60); S.events.length = 0; }
  console.log("two quick towers only: hearts left after each wave", log.join(" "), "- lost on wave", S.wave); }
