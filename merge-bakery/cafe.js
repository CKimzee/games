// The café scene for Merge Bakery: pixel art drawn in code on a small canvas (192 × 112), shown scaled up.
// We look out from behind the counter: the dining room and door at the back, customers at the counter,
// the baker on our side, and the machines along the front work counter.
// CAFE.init(canvas) · CAFE.setMachines(["oven", ...], unlockedCount) · CAFE.walkTo(machineIndex) → Promise
// CAFE.arrive(seat, seed) · CAFE.served(seat) → Promise · CAFE.MACHINE_BOX[i], CAFE.SEAT_X[k] for the page's overlays
const CAFE = (() => {
  const W = 192, H = 112;
  const SEAT_X = [50, 96, 142];                 // where customers stand at the counter
  const MACHINE_X = [26, 72, 118, 164];         // centers of the machine spots along the front counter
  const DOOR_X = 170;
  let ctx, machines = [], unlocked = 0, busyMachine = -1, busyUntil = 0;
  const HOME_X = 73;                              // the baker rests between two customers
  const baker = { x: HOME_X, target: HOME_X, step: 0, resolve: null };
  const customers = [null, null, null];          // {x, target, seed, look, mood, leaving, resolve}
  const hearts = [];

  // ---------- little drawing helpers ----------
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const P = (x, y, c) => R(x, y, 1, 1, c);
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- the room ----------
  function room(t) {
    // wall with soft stripes
    R(0, 0, W, 62, "#f6e3c4");
    for (let x = 0; x < W; x += 8) R(x, 0, 4, 46, "#f1d9b5");
    // wainscot panels
    R(0, 46, W, 16, "#9c6a45"); R(0, 46, W, 1, "#b98257"); R(0, 61, W, 1, "#7d5236");
    for (let x = 4; x < W; x += 20) { R(x, 49, 14, 10, "#8d5e3c"); R(x, 49, 14, 1, "#7d5236"); R(x, 58, 14, 1, "#b0784f"); }
    // window with sky, clouds and a plant
    R(6, 6, 40, 34, "#7d5236"); R(8, 8, 36, 30, "#9fd8f2"); R(8, 26, 36, 12, "#bfe6f7");
    const cx = 10 + ((t / 400) % 40); R(cx, 14, 8, 3, "#fff"); R(cx + 2, 12, 5, 2, "#fff");
    R(25, 8, 2, 30, "#7d5236"); R(8, 22, 36, 2, "#7d5236");
    R(4, 40, 44, 3, "#b98257");
    R(32, 34, 8, 6, "#c4643a"); R(31, 34, 10, 1, "#a8512d"); R(33, 28, 2, 6, "#4f9a44"); R(36, 26, 2, 8, "#5cb052"); R(30, 30, 3, 2, "#4f9a44"); R(38, 29, 3, 2, "#5cb052");
    // chalkboard menu
    R(76, 6, 40, 22, "#6b4226"); R(78, 8, 36, 18, "#2f4a3a");
    R(81, 11, 14, 1, "#e8efe9"); R(81, 14, 10, 1, "#c9d6cc"); R(81, 17, 13, 1, "#e8efe9"); R(81, 20, 9, 1, "#c9d6cc");
    R(101, 11, 7, 5, "#f2e6c9"); R(108, 12, 2, 3, "#f2e6c9"); R(102, 17, 6, 1, "#f2e6c9");   // a cup
    R(99, 20, 10, 3, "#e0b070"); R(100, 19, 8, 1, "#e0b070");                                  // a croissant
    // hanging lamps
    for (const lx of [60, 132]) {
      R(lx, 0, 1, 8, "#5a4a3a"); R(lx - 5, 8, 11, 4, "#2f6b5a"); R(lx - 6, 12, 13, 1, "#255848");
      ctx.globalAlpha = 0.18 + 0.04 * Math.sin(t / 500 + lx); R(lx - 9, 13, 19, 6, "#ffe9a8"); ctx.globalAlpha = 1; P(lx, 13, "#fff6c8");
    }
    // the door, with a little window and a bell
    R(DOOR_X - 15, 10, 30, 52, "#7d5236"); R(DOOR_X - 13, 12, 26, 50, "#a5714a");
    R(DOOR_X - 9, 16, 18, 14, "#bfe6f7"); R(DOOR_X - 9, 23, 18, 1, "#a5714a");
    R(DOOR_X - 10, 36, 20, 1, "#8d5e3c"); R(DOOR_X - 10, 48, 20, 1, "#8d5e3c");
    R(DOOR_X + 8, 40, 2, 4, "#f2c14e");
    R(DOOR_X - 1, 8, 2, 3, "#f2c14e");
    // floor on the customers' side
    R(0, 62, W, 8, "#c99a6b"); for (let x = 0; x < W; x += 12) R(x + ((x / 12) % 2 ? 6 : 0), 62, 6, 8, "#b88a5c");
  }

  // ---------- customers (made up from a seed: skin, hair, clothes, hats) ----------
  const SKIN = ["#f6d2b4", "#eab98e", "#d39a6a", "#a86b45", "#7a4a2c"];
  const HAIR = ["#2b1d14", "#5b3a22", "#9b6232", "#d8a74a", "#e7d39a", "#b04a2b", "#8a8a8a"];
  const SHIRT = ["#e86a7c", "#5aa2e8", "#6cc070", "#f2b134", "#9b6bd6", "#ef8a3c", "#3fb6b0", "#d9d9e0"];
  function lookFor(seed) {
    const r = rng(seed * 7919 + 13);
    const pick = a => a[Math.floor(r() * a.length)];
    return { skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT), style: Math.floor(r() * 6), glasses: r() < 0.22, hat: pick(["#e86a7c", "#5aa2e8", "#2f4a3a", "#f2b134"]) };
  }
  function drawCustomer(c, t) {
    const L = c.look, walking = Math.abs(c.target - c.x) > 0.5;
    const bob = walking ? (Math.floor(t / 120) % 2) : (c.mood === "happy" ? -Math.abs(Math.round(2 * Math.sin(t / 90))) : 0);
    const x = Math.round(c.x) - 7, y = 41 + bob;
    ctx.globalAlpha = c.alpha ?? 1;
    // body and arms
    R(x + 1, y + 11, 12, 18, L.shirt); R(x + 1, y + 11, 12, 1, "rgba(255,255,255,0.25)");
    R(x - 1, y + 12, 2, 9, L.shirt); R(x + 13, y + 12, 2, 9, L.shirt);
    R(x - 1, y + 21, 2, 2, L.skin); R(x + 13, y + 21, 2, 2, L.skin);
    R(x + 5, y + 9, 4, 2, L.skin);                                      // neck
    // head
    R(x + 2, y, 10, 10, L.skin);
    // hair styles
    const hc = L.hair;
    if (L.style === 0) { R(x + 2, y - 1, 10, 3, hc); R(x + 2, y + 2, 1, 3, hc); R(x + 11, y + 2, 1, 3, hc); }           // short
    if (L.style === 1) { R(x + 1, y - 1, 12, 3, hc); R(x + 1, y + 2, 2, 9, hc); R(x + 11, y + 2, 2, 9, hc); }           // long
    if (L.style === 2) { R(x + 2, y - 1, 10, 3, hc); R(x + 5, y - 4, 4, 3, hc); }                                     // bun
    if (L.style === 3) { for (let k = 0; k < 6; k++) R(x + 1 + k * 2, y - 2 + (k % 2), 3, 3, hc); R(x + 1, y + 1, 2, 4, hc); R(x + 11, y + 1, 2, 4, hc); } // curly
    if (L.style === 4) { R(x + 2, y - 1, 10, 3, L.hat); R(x + 1, y + 1, 13, 1, L.hat); R(x + 11, y + 1, 4, 1, L.hat); } // cap
    if (L.style === 5) { R(x + 2, y - 2, 10, 4, L.hat); R(x + 2, y + 1, 10, 1, "rgba(0,0,0,0.2)"); R(x + 6, y - 3, 2, 1, "#fff"); } // beanie
    // face
    const blink = Math.floor((t + c.seed * 977) / 140) % 30 === 0;
    R(x + 4, y + 4, 1, blink ? 1 : 2, "#2b1d14"); R(x + 9, y + 4, 1, blink ? 1 : 2, "#2b1d14");
    if (L.glasses) { ctx.strokeStyle = "#3a3a3a"; ctx.lineWidth = 1; ctx.strokeRect(x + 3.5, y + 3.5, 3, 3); ctx.strokeRect(x + 8.5, y + 3.5, 3, 3); R(x + 6, y + 4, 2, 1, "#3a3a3a"); }
    if (c.mood === "happy") { R(x + 5, y + 7, 4, 1, "#7a2a2a"); P(x + 4, y + 6, "#7a2a2a"); P(x + 9, y + 6, "#7a2a2a"); R(x + 3, y + 6, 1, 1, "rgba(232,106,124,0.6)"); R(x + 10, y + 6, 1, 1, "rgba(232,106,124,0.6)"); }
    else if (c.mood === "upset") { R(x + 5, y + 7, 4, 1, "#7a2a2a"); P(x + 4, y + 8, "#7a2a2a"); P(x + 9, y + 8, "#7a2a2a"); R(x + 3, y + 3, 3, 1, "#2b1d14"); R(x + 8, y + 3, 3, 1, "#2b1d14"); }
    else R(x + 6, y + 7, 2, 1, "#7a2a2a");
    ctx.globalAlpha = 1;
  }

  // ---------- the counter and kitchen ----------
  function counter() {
    R(0, 66, W, 2, "#f3c995"); R(0, 68, W, 5, "#e2b07a"); R(0, 73, W, 3, "#b07a4c");
    for (let x = 10; x < W; x += 34) R(x, 69, 12, 1, "#d6a46e");
    // kitchen floor on our side
    R(0, 76, W, 26, "#e4d8c4"); for (let y = 76; y < 102; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) R(x, y, 6, 6, "#d6c8b0");
  }

  // ---------- the baker (seen from behind) ----------
  function drawBaker(t) {
    const walking = Math.abs(baker.target - baker.x) > 0.5;
    const bob = walking ? Math.floor(t / 110) % 2 : 0, swing = walking ? (Math.floor(t / 110) % 2 ? 1 : -1) : 0;
    const x = Math.round(baker.x) - 8, y = 44 + bob;
    // chef's hat
    R(x + 3, y, 10, 6, "#ffffff"); R(x + 2, y + 1, 12, 4, "#ffffff"); R(x + 4, y - 1, 8, 1, "#ffffff"); R(x + 4, y + 6, 8, 2, "#ececec");
    // back of the head
    R(x + 4, y + 8, 8, 7, "#6b4226"); R(x + 3, y + 10, 1, 3, "#e8b88f"); R(x + 12, y + 10, 1, 3, "#e8b88f");
    R(x + 6, y + 15, 4, 1, "#e8b88f");
    // jacket, arms, apron strings
    R(x + 2, y + 16, 12, 18, "#fafafa"); R(x + 2, y + 16, 12, 1, "#e5e5e5"); R(x + 7, y + 17, 1, 16, "#e5e5e5");
    R(x, y + 17 + swing, 2, 11, "#f0f0f0"); R(x + 14, y + 17 - swing, 2, 11, "#f0f0f0");
    R(x, y + 28 + swing, 2, 2, "#e8b88f"); R(x + 14, y + 28 - swing, 2, 2, "#e8b88f");
    R(x + 2, y + 26, 12, 1, "#d9534f"); R(x + 6, y + 26, 4, 3, "#d9534f"); R(x + 5, y + 28, 2, 4, "#c9443f"); R(x + 9, y + 28, 2, 4, "#c9443f");
    R(x + 3, y + 34, 4, 8, "#3c4a66"); R(x + 9, y + 34, 4, 8, "#3c4a66");
  }

  // ---------- the machines ----------
  function oven(cx, t, on) {
    const x = cx - 16, y = 72;
    R(x, y, 32, 32, "#5b5f66"); R(x, y, 32, 2, "#8a9099"); R(x, y + 31, 32, 1, "#3e4248");
    for (let k = 0; k < 4; k++) { R(x + 4 + k * 7, y + 4, 3, 3, "#c9ccd1"); P(x + 5 + k * 7, y + 5, "#5b5f66"); }
    R(x + 4, y + 9, 24, 1, "#c9ccd1");
    R(x + 4, y + 11, 24, 15, "#3a2a20"); R(x + 5, y + 12, 22, 13, on ? "#ffb347" : "#e08a2c");
    R(x + 5, y + 12, 22, 3, on ? "#ffd27a" : "#f0a347");
    R(x + 8, y + 18, 7, 4, "#b8692e"); R(x + 9, y + 17, 5, 1, "#c97f3e"); R(x + 18, y + 18, 7, 4, "#b8692e"); R(x + 19, y + 17, 5, 1, "#c97f3e");
    if (on) for (let k = 0; k < 3; k++) { const yy = y - 3 - ((t / 60 + k * 4) % 10); ctx.globalAlpha = 0.5; R(x + 8 + k * 7 + Math.round(Math.sin(t / 100 + k)), yy, 2, 2, "#ffffff"); ctx.globalAlpha = 1; }
  }
  function mixer(cx, t, on) {
    const x = cx - 14, y = 74;
    R(x + 2, y + 26, 26, 4, "#d27891"); R(x + 2, y + 26, 26, 1, "#f2b8c8");
    R(x + 20, y + 6, 6, 21, "#f29bb2"); R(x + 25, y + 6, 1, 21, "#d27891");
    R(x + 4, y + 2, 22, 7, "#f29bb2"); R(x + 4, y + 2, 22, 1, "#f9c6d4"); R(x + 3, y + 4, 1, 4, "#f29bb2"); R(x + 4, y + 8, 22, 1, "#d27891");
    const wob = on ? (Math.floor(t / 60) % 2) : 0;
    R(x + 10 + wob, y + 9, 2, 8, "#c9ccd1");
    R(x + 4, y + 15, 18, 10, "#c9ccd1"); R(x + 3, y + 15, 20, 2, "#e4e6ea"); R(x + 5, y + 24, 16, 1, "#9aa0a8");
    if (on) { R(x + 6, y + 15, 12, 2, "#fff4dc"); P(x + 8 + wob * 3, y + 14, "#fff4dc"); }
  }
  function fridge(cx, t, on) {
    const x = cx - 15, y = 64;
    R(x, y, 30, 40, "#8fd3c1"); R(x, y, 30, 2, "#b8e6d9"); R(x + 29, y, 1, 40, "#6bb3a1"); R(x, y + 39, 30, 1, "#5a9c8b");
    R(x + 1, y + 14, 28, 1, "#6bb3a1");
    R(x + 24, y + 4, 2, 8, "#e8f5f1"); R(x + 24, y + 18, 2, 14, "#e8f5f1");
    R(x + 5, y + 20, 5, 5, "#f2b134"); R(x + 6, y + 21, 3, 3, "#f9d27a");        // a magnet
    R(x + 4, y - 4, 16, 4, "#d9c3a0"); for (let k = 0; k < 3; k++) R(x + 5 + k * 5, y - 6, 4, 3, "#fff8ea");   // eggs on top
    if (on) { ctx.globalAlpha = 0.35; R(x + 2, y + 16, 22, 22, "#e8fbff"); ctx.globalAlpha = 1; }
  }
  function espresso(cx, t, on) {
    const x = cx - 16, y = 74;
    R(x, y, 32, 30, "#b8bec6"); R(x, y, 32, 2, "#dfe3e8"); R(x + 31, y, 1, 30, "#8e959e");
    R(x + 2, y - 4, 7, 4, "#fafafa"); R(x + 11, y - 4, 7, 4, "#fafafa"); R(x + 2, y - 4, 7, 1, "#e0e0e0"); R(x + 11, y - 4, 7, 1, "#e0e0e0");  // cups on top
    R(x + 3, y + 5, 26, 4, "#d9534f"); R(x + 3, y + 5, 26, 1, "#ef8a86");
    R(x + 11, y + 11, 10, 4, "#6f757d"); R(x + 13, y + 15, 6, 2, "#3a3a3a"); R(x + 19, y + 15, 7, 2, "#2b2b2b");
    R(x + 12, y + 22, 8, 6, "#fafafa"); R(x + 20, y + 23, 2, 3, "#fafafa"); R(x + 13, y + 22, 6, 2, "#6b4226");
    R(x + 4, y + 12, 2, 10, "#8e959e");
    if (on) { R(x + 15, y + 17, 2, 5, "#6b4226"); for (let k = 0; k < 3; k++) { const yy = y - 6 - ((t / 70 + k * 3) % 9); ctx.globalAlpha = 0.5; R(x + 14 + k * 2 + Math.round(Math.sin(t / 90 + k)), yy, 2, 2, "#ffffff"); ctx.globalAlpha = 1; } }
  }
  const DRAW = { oven, mixer, fridge, espresso };
  function lockedSpot(cx) {
    const x = cx - 15, y = 76;
    ctx.globalAlpha = 0.5; R(x, y, 30, 28, "#7c7468"); ctx.globalAlpha = 1;
    R(x + 2, y + 2, 26, 24, "#968d80"); for (let k = 0; k < 26; k += 4) R(x + 2 + k, y + 2, 2, 24, "#8a8174");   // a cloth cover
    R(cx - 4, y + 10, 8, 7, "#f2b134"); R(cx - 3, y + 6, 6, 1, "#c9a23a"); R(cx - 3, y + 6, 1, 4, "#c9a23a"); R(cx + 2, y + 6, 1, 4, "#c9a23a"); P(cx, y + 13, "#7a5a10");
  }
  function frontCounter() {
    R(0, 100, W, 3, "#efe9df"); R(0, 103, W, 9, "#d9d0c2"); R(0, 103, W, 1, "#c4baa9");
    for (let x = 6; x < W; x += 24) R(x, 106, 10, 1, "#cfc5b4");
  }

  // ---------- frame loop ----------
  let last = 0;
  function frame(t) {
    const dt = Math.min(50, t - (last || t)); last = t;
    // move the baker and customers toward their targets
    const step = (o, speed) => { const d = o.target - o.x; if (Math.abs(d) <= speed * dt) { o.x = o.target; return true; } o.x += Math.sign(d) * speed * dt; return false; };
    if (step(baker, 0.09) && baker.resolve) { const r = baker.resolve; baker.resolve = null; r(); }
    customers.forEach((c, k) => {
      if (!c) return;
      const arrived = step(c, 0.06);
      if (c.leaving) { c.alpha = Math.max(0, Math.min(1, (DOOR_X + 4 - c.x) / 20 + (Math.abs(c.x - DOOR_X) < 2 ? 0 : 0))); if (arrived) { customers[k] = null; c.resolve && c.resolve(); } }
      else if (arrived && c.resolve) { const r = c.resolve; c.resolve = null; r(); }
    });
    room(t);
    customers.forEach(c => c && drawCustomer(c, t));
    for (const h of hearts) { const k = (t - h.t0) / 900; if (k > 1) continue; ctx.globalAlpha = 1 - k; const y = h.y - k * 14; R(h.x - 2, y, 2, 2, "#e86a7c"); R(h.x + 1, y, 2, 2, "#e86a7c"); R(h.x - 2, y + 1, 5, 2, "#e86a7c"); R(h.x - 1, y + 3, 3, 1, "#e86a7c"); P(h.x, y + 4, "#e86a7c"); ctx.globalAlpha = 1; }
    counter();
    drawBaker(t);
    frontCounter();
    MACHINE_X.forEach((mx, i) => { if (i >= machines.length) return; if (i >= unlocked) lockedSpot(mx); else DRAW[machines[i]](mx, t, busyMachine === i && t < busyUntil); });
    requestAnimationFrame(frame);
  }

  return {
    W, H, SEAT_X, MACHINE_X,
    // where each machine sits (for the page's tap buttons), in scene pixels
    machineBox: i => ({ x: MACHINE_X[i] - 17, y: { oven: 70, mixer: 72, fridge: 58, espresso: 68 }[machines[i]] ?? 72, w: 34, h: 34 + ({ fridge: 46 - 34 }[machines[i]] || 0) }),
    init(canvas) { ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false; requestAnimationFrame(frame); },
    setMachines(list, open) { machines = list.slice(); unlocked = open; },
    // the baker walks to a machine, which then runs for a moment
    walkTo(i) {
      return new Promise(res => {
        baker.target = MACHINE_X[i];
        const go = () => { busyMachine = i; busyUntil = performance.now() + 500; res(); };
        if (Math.abs(baker.target - baker.x) < 1) go(); else baker.resolve = go;
      });
    },
    bakerHome() { baker.target = HOME_X; },
    placeBaker(x) { baker.x = baker.target = x; },
    // a customer walks in from the door to spot k
    arrive(k, seed, instant) {
      const c = { x: instant ? SEAT_X[k] : DOOR_X, target: SEAT_X[k], seed, look: lookFor(seed), mood: "", alpha: 1 };
      customers[k] = c;
      return new Promise(res => { if (instant) res(); else c.resolve = res; });
    },
    // a served customer cheers, then walks out the door
    served(k) {
      const c = customers[k]; if (!c) return Promise.resolve();
      c.mood = "happy"; hearts.push({ x: SEAT_X[k], y: 36, t0: performance.now() });
      return new Promise(res => setTimeout(() => { c.leaving = true; c.target = DOOR_X + 6; c.resolve = res; }, 700));
    },
    // a customer who ran out of patience frowns and walks out
    leaveUpset(k) {
      const c = customers[k]; if (!c) return;
      c.mood = "upset";
      setTimeout(() => { if (customers[k] === c) { c.leaving = true; c.target = DOOR_X + 6; } }, 500);
    },
    clear() { for (let k = 0; k < 3; k++) customers[k] = null; hearts.length = 0; },
    hasCustomer: k => !!customers[k] && !customers[k].leaving,
    arrived: k => !!customers[k] && !customers[k].leaving && customers[k].mood !== "happy" && Math.abs(customers[k].x - SEAT_X[k]) < 1
  };
})();
