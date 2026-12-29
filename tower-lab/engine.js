// Tower defense prototype: the rules only (no drawing), so the page and tools/balance.js play exactly the same game.
// The field is 360 x 560 units. Enemies march straight down the middle. All the numbers to tune are in this first part.
const TD = (() => {
  const W = 360, H = 560, PATH_X = 180, START_ENERGY = 160, LIVES = 10, SELL = 0.7;
  const SPOTS = []; for (let r = 0; r < 6; r++) for (const x of [112, 248]) SPOTS.push({ x, y: 70 + r * 84 });
  // each list is level 1, 2, 3. reload = seconds between shots
  const TOWERS = {
    splash: { name: "Splash", cost: [70, 80, 130], dmg: [17, 29, 48], reload: [1.7, 1.6, 1.5], range: [106, 112, 118], radius: [42, 48, 56] },
    quick:  { name: "Quick",  cost: [50, 60, 100], dmg: [5, 10, 18], reload: [0.36, 0.33, 0.3], range: [130, 140, 152] },
    sniper: { name: "Sniper", cost: [90, 110, 170], dmg: [60, 125, 250], reload: [4.4, 4.2, 4.0], range: [250, 290, 340] }
  };
  // armor takes that much off every hit (never below 1), so tanks shrug off small shots
  const ENEMIES = {
    walker: { name: "Walker", hp: 34, speed: 42, armor: 0, pay: 7, hurt: 1, r: 11 },
    runner: { name: "Runner", hp: 24, speed: 95, armor: 0, pay: 7, hurt: 1, r: 8 },
    swarm:  { name: "Swarm",  hp: 14, speed: 52, armor: 0, pay: 2, hurt: 1, r: 6 },
    tank:   { name: "Tank",   hp: 130, speed: 28, armor: 4, pay: 22, hurt: 2, r: 15 },
    boss:   { name: "Boss",   hp: 650, speed: 20, armor: 5, pay: 120, hurt: 10, r: 23 }
  };
  // each wave: groups of [enemy, how many, seconds between them, seconds to wait before the group]
  const WAVES = [
    [["walker", 8, 1.0, 0]],
    [["walker", 11, 0.75, 0]],
    [["walker", 8, 0.7, 0], ["runner", 6, 0.8, 1]],
    [["swarm", 20, 0.32, 0], ["walker", 5, 0.8, 1]],
    [["walker", 10, 0.65, 0], ["tank", 2, 2.2, 1]],
    [["runner", 14, 0.5, 0], ["swarm", 18, 0.22, 1]],
    [["tank", 3, 2.4, 0], ["walker", 8, 0.7, 0]],
    [["swarm", 30, 0.2, 0], ["runner", 8, 0.5, 0]],
    [["walker", 14, 0.5, 0], ["tank", 3, 2, 0]],
    [["boss", 1, 1, 0], ["swarm", 16, 0.3, 3]],
    [["runner", 20, 0.35, 0]],
    [["tank", 6, 1.8, 0], ["swarm", 24, 0.2, 0]],
    [["walker", 22, 0.35, 0], ["runner", 12, 0.35, 0]],
    [["tank", 8, 1.4, 0], ["runner", 14, 0.4, 0]],
    [["boss", 2, 7, 0], ["swarm", 40, 0.18, 1], ["tank", 4, 1.5, 0]]
  ];
  const PACK = { swarm: 6 };            // these arrive in packs of this many, three across; everyone else picks a spot across the road
  const LATE = 0.7;                     // past this much of the road, an enemy is about to get through
  const ROAD = 27;                      // half the road's width
  const hpScale = w => Math.pow(1.1, Math.min(w, 5) - 1) * Math.pow(1.16, Math.max(0, w - 5)), waveBonus = w => 24 + 4 * w;

  // S.smart: towers go for what they're best at (false = everyone but snipers just aims at whoever is furthest along)
  function create(seed = Math.floor(Math.random() * 1e9)) {
    return { seed, smart: true, side: 1, energy: START_ENERGY, lives: LIVES, wave: 0, state: "ready", t: 0, enemies: [], shells: [], queue: [], towers: SPOTS.map(() => null),
      events: [], dealt: { splash: 0, quick: 0, sniper: 0 }, kills: 0, id: 0 };
  }
  const stat = (tw, k) => TOWERS[tw.type][k][tw.lv];
  const upgradeCost = tw => tw.lv < 2 ? TOWERS[tw.type].cost[tw.lv + 1] : null;
  const sellValue = tw => Math.floor(TOWERS[tw.type].cost.slice(0, tw.lv + 1).reduce((a, b) => a + b, 0) * SELL);
  const rnd = S => { S.seed = S.seed + 0x6D2B79F5 | 0; let t = Math.imul(S.seed ^ S.seed >>> 15, 1 | S.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function build(S, i, type) { const c = TOWERS[type].cost[0]; if (S.towers[i] || S.energy < c || S.state === "lost") return false; S.energy -= c; S.towers[i] = { type, lv: 0, cool: 0.3, x: SPOTS[i].x, y: SPOTS[i].y, aim: 0 }; return true; }
  function upgrade(S, i) { const tw = S.towers[i], c = tw && upgradeCost(tw); if (!c || S.energy < c) return false; S.energy -= c; tw.lv++; return true; }
  function sell(S, i) { const tw = S.towers[i]; if (!tw) return false; S.energy += sellValue(tw); S.towers[i] = null; return true; }
  function startWave(S) {
    if (S.state !== "ready") return false;
    S.wave++; S.state = "wave"; let t = S.t;
    for (const [type, n, gap, wait] of WAVES[S.wave - 1]) { t += wait; const pack = PACK[type] || 1;
      for (let k = 0; k < n; k++) {
        const room = Math.max(0, ROAD - ENEMIES[type].r - 2); let dx, dy = 0;
        if (pack > 1) { const j = k % pack; dx = ((j % 3) - 1) * 15 + (rnd(S) - .5) * 5; dy = Math.floor(j / 3) * 15 + (rnd(S) - .5) * 5; }
        else { S.side = -S.side; dx = S.side * room * (.15 + .85 * rnd(S)); }          // left, right, left, right, by different amounts
        S.queue.push({ at: t, type, dx: Math.max(-room, Math.min(room, dx)), dy }); if (pack === 1 || (k + 1) % pack === 0 || k === n - 1) t += gap * pack;
      } }
    return true;
  }
  function hit(S, e, dmg, type) {
    if (e.dead) return; const d = Math.min(e.hp, Math.max(1, dmg - e.armor)); e.hp -= d; e.flash = 0.1; S.dealt[type] += d;
    if (e.hp <= 0) { e.dead = true; S.kills++; S.energy += e.pay; S.events.push({ k: "kill", x: e.x, y: e.y, pay: e.pay, type: e.type }); }
  }
  // how much a tower wants to shoot an enemy; ties go to whoever is furthest along
  function want(S, tw, e) {
    if (tw.type === "sniper") return e.hp;                                       // the toughest
    if (!S.smart) return 0;
    const late = e.y > H * LATE ? 1000 * (1 + e.hurt) : 0;                       // about to get through: drop everything, biggest threat first
    if (tw.type === "quick") { const d = stat(tw, "dmg"); return late + (e.type === "runner" ? 2 : (d - e.armor) / d >= 0.6 ? 1 : 0); }   // runners first; armor last, until its hits are strong enough
    let sum = late; const r = stat(tw, "radius"), d = stat(tw, "dmg");           // splash: wherever the blast does the most
    for (const o of S.enemies) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= r + o.r * 0.5) sum += Math.min(o.hp, Math.max(1, d - o.armor));
    return sum;
  }
  function step(S, dt) {
    if (S.state === "lost" || S.state === "won") return; S.t += dt;
    while (S.queue.length && S.queue[0].at <= S.t) { const q = S.queue.shift(), E = ENEMIES[q.type], hp = Math.round(E.hp * hpScale(S.wave)); S.enemies.push({ id: ++S.id, type: q.type, x: PATH_X + q.dx, y: -E.r - q.dy, hp, max: hp, speed: E.speed, armor: E.armor, pay: E.pay, hurt: E.hurt, r: E.r, flash: 0 }); }
    for (const e of S.enemies) { e.y += e.speed * dt; e.flash = Math.max(0, e.flash - dt);
      if (e.y > H + e.r) { e.dead = true; S.lives = Math.max(0, S.lives - e.hurt); S.events.push({ k: "leak" }); } }
    for (const tw of S.towers) { if (!tw) continue; tw.cool -= dt; if (tw.cool > 0) continue;
      const R = stat(tw, "range"); let best = null;
          const see = S.enemies.filter(e => !e.dead && e.y > 0 && Math.hypot(e.x - tw.x, e.y - tw.y) <= R + e.r * 0.5); let top = -Infinity;
      for (const e of see) { const v = want(S, tw, e); if (v > top || (v === top && e.y > best.y)) { top = v; best = e; } }
      if (!best) { tw.cool = 0; continue; }
      tw.cool = stat(tw, "reload"); tw.aim = Math.atan2(best.y - tw.y, best.x - tw.x);
      if (tw.type === "sniper") { S.events.push({ k: "beam", x: tw.x, y: tw.y, x2: best.x, y2: best.y }); hit(S, best, stat(tw, "dmg"), "sniper"); }
      else S.shells.push({ type: tw.type, x: tw.x, y: tw.y, to: best, tx: best.x, ty: best.y, v: tw.type === "quick" ? 520 : 300, dmg: stat(tw, "dmg"), radius: tw.type === "splash" ? stat(tw, "radius") : 0 }); }
    for (const s of S.shells) { if (!s.to.dead) { s.tx = s.to.x; s.ty = s.to.y; } const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), m = s.v * dt;
      if (d > m) { s.x += dx / d * m; s.y += dy / d * m; continue; } s.dead = true;
      if (s.type === "quick") hit(S, s.to, s.dmg, "quick");
      else { S.events.push({ k: "boom", x: s.tx, y: s.ty, r: s.radius }); for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - s.tx, e.y - s.ty) <= s.radius + e.r * 0.5) hit(S, e, s.dmg, "splash"); } }
    S.enemies = S.enemies.filter(e => !e.dead); S.shells = S.shells.filter(s => !s.dead);
    if (S.lives <= 0) { S.state = "lost"; S.events.push({ k: "lost" }); }
    else if (S.state === "wave" && !S.queue.length && !S.enemies.length) { const b = waveBonus(S.wave); S.energy += b; S.state = S.wave >= WAVES.length ? "won" : "ready"; S.events.push({ k: S.state === "won" ? "won" : "clear", bonus: b }); }
  }
  return { W, H, PATH_X, SPOTS, TOWERS, ENEMIES, WAVES, LIVES, create, build, upgrade, sell, startWave, step, stat, upgradeCost, sellValue };
})();
if (typeof module !== "undefined") module.exports = TD;
