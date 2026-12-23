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
  let ctx, mainCtx, machines = [], unlocked = 0, busyMachine = -1, busyUntil = 0, flair = new Set();
  const has = id => flair.has(id);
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
    lamps(t);
    // the door, with a little window and a bell
    R(DOOR_X - 15, 10, 30, 52, "#7d5236"); R(DOOR_X - 13, 12, 26, 50, "#a5714a");
    R(DOOR_X - 9, 16, 18, 14, "#bfe6f7"); R(DOOR_X - 9, 23, 18, 1, "#a5714a");
    R(DOOR_X - 10, 36, 20, 1, "#8d5e3c"); R(DOOR_X - 10, 48, 20, 1, "#8d5e3c");
    R(DOOR_X + 8, 40, 2, 4, "#f2c14e");
    R(DOOR_X - 1, 8, 2, 3, "#f2c14e");
    // floor on the customers' side
    R(0, 62, W, 8, "#c99a6b"); for (let x = 0; x < W; x += 12) R(x + ((x / 12) % 2 ? 6 : 0), 62, 6, 8, "#b88a5c");
    flairBack(t);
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

  // ---------- the bakers: seen from behind, and turned to face a machine while they use it ----------
  // Four bakers to choose from (one per profile). Each has skin, hair (base, light, dark), eye colors, a hair style and a neckerchief.
  const BAKERS = {
    maple:  { name: "Maple",  style: "ponytail", skin: "#f0c4a0", hair: ["#b07f4f", "#cd9c68", "#8a5d35"], eyes: ["#8a9a4a", "#4f6e2e"], scarf: ["#d9534f", "#b8403c"], lashes: true },
    coco:   { name: "Coco",   style: "curly",    skin: "#e2b48c", hair: ["#1f1813", "#3d2f25", "#0e0a07"], eyes: ["#7a4a26", "#4a2a12"], scarf: ["#3d7fd9", "#2c62b0"] },
    ginger: { name: "Ginger", style: "bun",      skin: "#f7d6bf", hair: ["#c8552a", "#e3804a", "#963a1a"], eyes: ["#5aa05a", "#2f7a3a"], scarf: ["#4caf6a", "#358a50"], lashes: true, freckles: true },
    basil:  { name: "Basil",  style: "short",    skin: "#8d5a3b", hair: ["#231a14", "#3e2f24", "#120d09"], eyes: ["#5a3a22", "#3a2414"], scarf: ["#f0b429", "#c98f12"], glasses: true }
  };
  let look = BAKERS.maple;
  const HAT = (x, y) => { R(x + 3, y, 10, 6, "#ffffff"); R(x + 2, y + 1, 12, 4, "#ffffff"); R(x + 4, y - 1, 8, 1, "#ffffff"); R(x + 4, y + 6, 8, 2, "#ececec"); };
  function drawBaker(t) {
    const walking = Math.abs(baker.target - baker.x) > 0.5;
    const bob = walking ? Math.floor(t / 110) % 2 : 0, swing = walking ? (Math.floor(t / 110) % 2 ? 1 : -1) : 0;
    const x = Math.round(baker.x) - 8, y = 44 + bob;
    const working = !walking && busyMachine >= 0 && Math.abs(baker.x - MACHINE_X[busyMachine]) < 1 && t < busyUntil + 400;
    if (working) return bakerFront(x, y, t);
    bakerBack(x, y, swing);
  }
  function bakerBack(x, y, swing) {
    const L = look, [H0, H1, H2] = L.hair, SK = L.skin, sw = swing > 0 ? 1 : swing < 0 ? -1 : 0;
    HAT(x, y);
    // back of the head
    if (L.style === "ponytail") { R(x + 3, y + 8, 10, 7, H0); R(x + 4, y + 8, 8, 1, H1); R(x + 3, y + 14, 10, 1, H2); P(x + 2, y + 10, SK); P(x + 13, y + 10, SK); }
    else if (L.style === "curly") {
      // a round cloud of tight curls, peeking out all around the hat
      R(x + 2, y + 7, 12, 8, H0); R(x + 1, y + 8, 1, 5, H0); R(x + 14, y + 8, 1, 5, H0); R(x + 3, y + 15, 10, 1, H0);
      for (let k = 0; k < 6; k++) { P(x + 2 + k * 2, y + 8 + (k % 2), H1); P(x + 3 + k * 2, y + 11 + (k % 2), H1); P(x + 2 + k * 2, y + 14 - (k % 2), H2); }
      P(x + 1, y + 9, H1); P(x + 14, y + 11, H1); P(x + 1, y + 13, H2); P(x + 14, y + 13, H2);
    } else if (L.style === "bun") {
      R(x + 3, y + 8, 10, 7, H0); R(x + 4, y + 8, 8, 1, H1); R(x + 3, y + 14, 10, 1, H2); P(x + 2, y + 10, SK); P(x + 13, y + 10, SK);
      // a round bun at the back of the head
      R(x + 6, y + 9, 4, 1, H2); R(x + 5, y + 10, 6, 4, H2); R(x + 6, y + 14, 4, 1, H2);
      R(x + 6, y + 10, 4, 4, H0); P(x + 6, y + 10, H1); P(x + 7, y + 10, H1); P(x + 6, y + 11, H1); P(x + 9, y + 13, H2);
    } else {   // short
      R(x + 3, y + 8, 10, 5, H0); R(x + 4, y + 8, 8, 1, H1); R(x + 3, y + 12, 10, 1, H2); R(x + 4, y + 13, 8, 2, SK);
      P(x + 2, y + 10, SK); P(x + 13, y + 10, SK); P(x + 2, y + 11, SK); P(x + 13, y + 11, SK);
    }
    // jacket, arms, apron strings
    R(x + 2, y + 16, 12, 18, "#fafafa"); R(x + 2, y + 16, 12, 1, "#e5e5e5"); R(x + 7, y + 17, 1, 16, "#e5e5e5");
    R(x, y + 17 + swing, 2, 11, "#f0f0f0"); R(x + 14, y + 17 - swing, 2, 11, "#f0f0f0");
    R(x, y + 28 + swing, 2, 2, SK); R(x + 14, y + 28 - swing, 2, 2, SK);
    R(x + 2, y + 26, 12, 1, "#d9534f"); R(x + 6, y + 26, 4, 3, "#d9534f"); R(x + 5, y + 28, 2, 4, "#c9443f"); R(x + 9, y + 28, 2, 4, "#c9443f");
    R(x + 3, y + 34, 4, 8, "#3c4a66"); R(x + 9, y + 34, 4, 8, "#3c4a66");
    if (L.style === "ponytail") {
      // tied at the nape, full in the middle, tapering to a tip that sways as she walks
      R(x + 6, y + 14, 4, 2, L.scarf[0]); P(x + 6, y + 15, L.scarf[1]); P(x + 9, y + 15, L.scarf[1]);
      R(x + 6, y + 16, 4, 1, H0);
      R(x + 5, y + 17, 6, 3, H0); R(x + 5, y + 17, 1, 3, H2); R(x + 10, y + 17, 1, 3, H2);
      R(x + 6 + sw, y + 20, 4, 2, H0); P(x + 6 + sw, y + 21, H2); P(x + 9 + sw, y + 20, H2); P(x + 9 + sw, y + 21, H2);
      R(x + 7 + sw, y + 22, 2, 1, H2); P(x + 7 + sw, y + 23, H2);
      R(x + 7, y + 16, 1, 4, H1); P(x + 7 + sw, y + 20, H1);
    } else {
      R(x + 5, y + 15, 6, 1, L.scarf[0]);   // the knot of the neckerchief at the back
    }
  }
  function bakerFront(x, y, t) {
    const L = look, [H0, H1, H2] = L.hair, SK = L.skin, work = Math.floor(t / 130) % 2;
    HAT(x, y);
    R(x + 4, y + 8, 8, 8, SK);
    if (L.style === "ponytail") {
      // face framed by light brown hair: side-swept bangs, hair down past her ears
      R(x + 3, y + 8, 1, 9, H0); R(x + 12, y + 8, 1, 9, H0); R(x + 2, y + 11, 1, 5, H2); R(x + 13, y + 11, 1, 5, H2);
      R(x + 4, y + 8, 8, 1, H0); R(x + 4, y + 9, 4, 1, H0); P(x + 5, y + 8, H1); P(x + 6, y + 8, H1); P(x + 11, y + 9, H0);
    } else if (L.style === "curly") {
      // tight black curls: a bumpy fringe under the hat and full sides
      R(x + 3, y + 8, 10, 1, H0); for (let k = 0; k < 5; k++) P(x + 4 + k * 2, y + 9, H0);
      R(x + 2, y + 8, 2, 6, H0); R(x + 12, y + 8, 2, 6, H0); P(x + 1, y + 9, H0); P(x + 14, y + 9, H0); P(x + 1, y + 12, H0); P(x + 14, y + 12, H0);
      P(x + 2, y + 9, H1); P(x + 13, y + 10, H1); P(x + 5, y + 8, H1); P(x + 9, y + 8, H1); P(x + 2, y + 13, H2); P(x + 13, y + 13, H2);
    } else if (L.style === "bun") {
      // red hair parted in the middle and swept back to the bun, tucked behind the ears
      R(x + 4, y + 8, 8, 1, H0); P(x + 7, y + 8, H2); P(x + 8, y + 8, H2); P(x + 5, y + 8, H1); P(x + 10, y + 8, H1);
      R(x + 3, y + 8, 1, 5, H0); R(x + 12, y + 8, 1, 5, H0); P(x + 4, y + 9, H0); P(x + 11, y + 9, H0);
    } else {   // short
      R(x + 4, y + 8, 8, 1, H0); P(x + 5, y + 8, H1); P(x + 9, y + 8, H1);
      R(x + 3, y + 8, 1, 3, H0); R(x + 12, y + 8, 1, 3, H0); P(x + 3, y + 11, SK); P(x + 12, y + 11, SK);
    }
    // eyes (lashes on the bakers who have them)
    if (!L.glasses) {
      if (L.lashes) { R(x + 5, y + 10, 2, 1, "#2b1d14"); R(x + 9, y + 10, 2, 1, "#2b1d14"); }
      else { P(x + 6, y + 10, "#2b1d14"); P(x + 9, y + 10, "#2b1d14"); }   // brows
      P(x + 5, y + 11, L.eyes[0]); P(x + 6, y + 11, L.eyes[1]); P(x + 9, y + 11, L.eyes[1]); P(x + 10, y + 11, L.eyes[0]);
    }
    if (L.glasses) {   // round glasses: a thin dark rim, light lenses, and the eyes behind them
      const g = "#1c1c26";
      R(x + 4, y + 10, 3, 1, g); R(x + 9, y + 10, 3, 1, g); P(x + 7, y + 11, g); P(x + 8, y + 11, g);
      P(x + 4, y + 11, g); P(x + 11, y + 11, g); R(x + 5, y + 12, 2, 1, g); R(x + 9, y + 12, 2, 1, g);
      P(x + 5, y + 11, "#e6eef5"); P(x + 10, y + 11, "#e6eef5"); P(x + 6, y + 11, L.eyes[1]); P(x + 9, y + 11, L.eyes[1]);
    }
    // cheeks and a smile
    if (L.freckles) { P(x + 4, y + 12, "#d98e5c"); P(x + 5, y + 13, "#d98e5c"); P(x + 11, y + 12, "#d98e5c"); P(x + 10, y + 13, "#d98e5c"); }
    else if (!L.glasses) { P(x + 4, y + 12, L.skin === "#8d5a3b" ? "#a8604a" : "#ec9a9a"); P(x + 11, y + 12, L.skin === "#8d5a3b" ? "#a8604a" : "#ec9a9a"); }
    const lip = L.skin === "#8d5a3b" ? "#5a2e2a" : "#c0525a";
    R(x + 7, y + 14, 2, 1, lip); P(x + 6, y + 13, lip); P(x + 9, y + 13, lip);
    // jacket with two rows of buttons and a neckerchief
    R(x + 2, y + 16, 12, 18, "#fafafa"); R(x + 2, y + 16, 12, 1, "#e5e5e5");
    if (L.style === "ponytail") { R(x + 3, y + 16, 1, 2, H0); R(x + 12, y + 16, 1, 2, H0); }
    R(x + 6, y + 16, 4, 2, L.scarf[0]); P(x + 7, y + 18, L.scarf[0]); P(x + 8, y + 18, L.scarf[1]);
    for (let k = 0; k < 3; k++) { P(x + 5, y + 21 + k * 4, "#9aa0a8"); P(x + 10, y + 21 + k * 4, "#9aa0a8"); }
    // arms reaching for the machine, hands busy
    R(x, y + 17, 2, 8, "#f0f0f0"); R(x + 14, y + 17, 2, 8, "#f0f0f0");
    R(x + 1, y + 25 + work, 3, 2, SK); R(x + 12, y + 26 - work, 3, 2, SK);
    R(x + 3, y + 34, 4, 8, "#3c4a66"); R(x + 9, y + 34, 4, 8, "#3c4a66");
  }
  // a baker's picture for the profile screen: drawn front-on onto its own little canvas (20 × 30 pixels)
  function portrait(canvas, id) {
    const keep = ctx, keepLook = look;
    ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, canvas.width, canvas.height);
    look = BAKERS[id] || BAKERS.maple;
    if (canvas.dataset.back) bakerBack(2, 2, 0); else bakerFront(2, 2, 0);
    ctx = keep; look = keepLook;
  }

  // ---------- café decorations bought with coins (drawn when owned) ----------
  function flairBack(t) {
    if (has("fairy")) {   // fairy lights around the window
      for (let k = 0; k < 14; k++) { const [px, py] = k < 5 ? [6 + k * 10, 5] : k < 9 ? [46, 9 + (k - 5) * 8] : [46 - (k - 9) * 10, 41]; const on = (Math.floor(t / 300) + k) % 3 !== 0; P(px, py, on ? ["#ffe066", "#ff8fa3", "#8fd3ff"][k % 3] : "#c9a070"); }
    }
    if (has("wincat")) {  // a cat napping on the inside windowsill
      const x = 12, y = 34, swish = Math.floor(t / 400) % 2;
      R(x, y + 2, 9, 4, "#f0a35a"); R(x + 7, y - 1, 5, 5, "#f0a35a"); P(x + 7, y - 2, "#f0a35a"); P(x + 11, y - 2, "#f0a35a");
      P(x + 9, y + 1, "#3a2a20"); R(x + 2, y + 3, 4, 1, "#d98a40"); R(x - 2, y + 4 - swish, 3, 1, "#f0a35a"); P(x - 2, y + 3 - swish, "#f0a35a");
    }
    if (has("clock")) {   // a wall clock with moving hands
      const cx = 52, cy = 27; R(cx - 5, cy - 5, 11, 11, "#6b4226"); R(cx - 4, cy - 4, 9, 9, "#fff8ea"); R(cx - 5, cy - 3, 1, 7, "#6b4226"); R(cx + 5, cy - 3, 1, 7, "#6b4226");
      P(cx, cy - 3, "#6b4226"); P(cx, cy + 3, "#6b4226"); P(cx - 3, cy, "#6b4226"); P(cx + 3, cy, "#6b4226");
      const a = t / 1000 % (Math.PI * 2); R(cx, cy, 1, 1, "#2b1d14"); P(cx + Math.round(Math.cos(a) * 3), cy + Math.round(Math.sin(a) * 3), "#d9534f"); P(cx, cy - 2, "#2b1d14");
    }
    if (has("painting")) {  // a little landscape painting
      R(120, 22, 30, 20, "#c9a23a"); R(121, 23, 28, 18, "#b08920"); R(122, 24, 26, 16, "#9fd8f2");
      R(122, 34, 26, 6, "#6cc070"); R(126, 29, 8, 6, "#5aa060"); R(131, 27, 9, 8, "#4f9a44"); R(140, 26, 3, 3, "#ffe066"); R(122, 38, 26, 2, "#5aa2e8");
    }
    if (has("plant")) {   // a hanging plant
      R(150, 0, 1, 14, "#5a4a3a"); R(146, 14, 9, 5, "#c4643a"); R(146, 14, 9, 1, "#a8512d");
      for (let k = 0; k < 5; k++) { const sw = Math.round(Math.sin(t / 700 + k)); R(144 + k * 2 + sw, 18, 2, 4 + (k % 3) * 2, k % 2 ? "#4f9a44" : "#5cb052"); }
    }
    if (has("bunting")) {   // bunting flags across the top
      const cols = ["#e86a7c", "#f2b134", "#5aa2e8", "#6cc070", "#9b6bd6"];
      for (let x = 0; x < W; x += 8) { const y = 3 + Math.round(2 * Math.sin(x / 30)); R(x, y, 8, 1, "#8a6a4a"); for (let k = 0; k < 3; k++) R(x + 1 + k, y + 1 + k, 6 - 2 * k, 1, cols[(x / 8) % 5]); }
    }
  }
  function lamps(t) {
    for (const lx of [60, 132]) {
      if (has("chandelier")) {   // brass chandeliers with little candle bulbs
        R(lx, 0, 1, 6, "#8a6a2a"); R(lx - 6, 7, 13, 2, "#c9a23a"); R(lx - 6, 5, 1, 2, "#c9a23a"); R(lx + 6, 5, 1, 2, "#c9a23a"); R(lx, 5, 1, 2, "#c9a23a");
        for (const dx of [-6, 0, 6]) { P(lx + dx, 4, Math.floor(t / 200 + dx) % 4 ? "#ffe066" : "#fff6c8"); }
        ctx.globalAlpha = 0.22 + 0.05 * Math.sin(t / 400 + lx); R(lx - 10, 9, 21, 8, "#ffe9a8"); ctx.globalAlpha = 1;
      } else {
        R(lx, 0, 1, 8, "#5a4a3a"); R(lx - 5, 8, 11, 4, "#2f6b5a"); R(lx - 6, 12, 13, 1, "#255848");
        ctx.globalAlpha = 0.18 + 0.04 * Math.sin(t / 500 + lx); R(lx - 9, 13, 19, 6, "#ffe9a8"); ctx.globalAlpha = 1; P(lx, 13, "#fff6c8");
      }
    }
  }
  const notes = [];
  function flairCounter(t) {
    if (has("record")) {   // a record player at the end of the counter, with floating notes
      R(4, 60, 18, 7, "#8a5a3a"); R(4, 60, 18, 1, "#b0784f"); R(6, 58, 12, 3, "#2b2b2b"); R(11, 58, 2, 1, "#d9534f");
      P(7 + (Math.floor(t / 150) % 10), 58, "#5a5a5a"); R(19, 56, 1, 4, "#c9ccd1");
      if (!notes.length || t - notes[notes.length - 1].t0 > 1100) notes.push({ t0: t, x: 12 + Math.random() * 6 });
      while (notes.length && t - notes[0].t0 > 2400) notes.shift();
      notes.forEach(n => { const k = (t - n.t0) / 2400; ctx.globalAlpha = 1 - k; const nx = Math.round(n.x + 3 * Math.sin(k * 6)), ny = Math.round(54 - k * 22); R(nx, ny, 2, 2, "#4a2c17"); R(nx + 1, ny - 4, 1, 4, "#4a2c17"); P(nx + 2, ny - 4, "#4a2c17"); ctx.globalAlpha = 1; });
    }
    if (has("case")) {   // a glass cake case on the counter
      const x = 160, y = 52;
      R(x, y + 12, 28, 3, "#b07a4c"); ctx.globalAlpha = 0.45; R(x + 1, y, 26, 12, "#dff3fb"); ctx.globalAlpha = 1;
      R(x, y, 28, 1, "#c9ccd1"); R(x, y, 1, 12, "#c9ccd1"); R(x + 27, y, 1, 12, "#c9ccd1");
      R(x + 3, y + 6, 8, 6, "#f7c6d4"); R(x + 3, y + 6, 8, 1, "#fff"); P(x + 7, y + 5, "#d9534f");   // cake
      R(x + 14, y + 8, 5, 4, "#c97f3e"); R(x + 14, y + 7, 5, 1, "#e0b070");                          // pie
      R(x + 21, y + 8, 4, 4, "#d9b38c"); R(x + 20, y + 6, 6, 2, "#9b6bd6");                          // cupcake
    }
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
  // the fridge: mint green, or pink once the "Pink fridge" is bought; tap it and the door swings open to show the shelves
  let fridgeOpen = false;
  function fridge(cx, t, on) {
    const x = cx - 15, y = 64, pink = has("pinkfridge");
    const [body, light, shade, dark] = pink ? ["#f4a9c6", "#fbd3e2", "#d97ea3", "#b9628a"] : ["#8fd3c1", "#b8e6d9", "#6bb3a1", "#5a9c8b"];
    R(x + 4, y - 4, 16, 4, "#d9c3a0"); for (let k = 0; k < 3; k++) R(x + 5 + k * 5, y - 6, 4, 3, "#fff8ea");   // eggs on top
    if (fridgeOpen) {
      // the cabinet with the light on inside, shelves across, and the door swung out to the left
      R(x, y, 30, 40, body); R(x, y, 30, 2, light); R(x + 29, y, 1, 40, shade); R(x, y + 39, 30, 1, dark);
      R(x + 2, y + 3, 26, 35, "#f4fbff"); R(x + 2, y + 3, 26, 2, "#ffffff"); R(x + 27, y + 3, 1, 35, "#d6e6ee");
      for (const yy of [y + 15, y + 27]) { R(x + 2, yy, 26, 1, "#bcd3de"); R(x + 2, yy + 1, 26, 1, "#e2eef3"); }
      R(x - 7, y + 1, 7, 38, body); R(x - 7, y + 1, 1, 38, dark); R(x - 1, y + 1, 1, 38, shade);
      R(x - 5, y + 18, 2, 12, light);
      return;
    }
    R(x, y, 30, 40, body); R(x, y, 30, 2, light); R(x + 29, y, 1, 40, shade); R(x, y + 39, 30, 1, dark);
    R(x + 1, y + 14, 28, 1, shade);
    R(x + 24, y + 4, 2, 8, light); R(x + 24, y + 18, 2, 14, light);
    if (pink) { R(x + 5, y + 20, 5, 5, "#e04f86"); R(x + 6, y + 21, 3, 3, "#ffffff"); P(x + 7, y + 22, "#e04f86"); }   // a pink-and-white magnet
    else { R(x + 5, y + 20, 5, 5, "#f2b134"); R(x + 6, y + 21, 3, 3, "#f9d27a"); }        // a magnet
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
  // pantry sources (for the recipe version)
  function sack(cx, t, on) {
    const x = cx - 13, y = 78, puff = on ? Math.floor(t / 80) % 3 : -1;
    R(x + 3, y + 4, 20, 22, "#d9c39a"); R(x + 1, y + 10, 24, 16, "#d9c39a"); R(x + 2, y + 25, 22, 1, "#b8a070");
    R(x + 5, y + 1, 16, 4, "#cdb486"); R(x + 4, y + 4, 18, 1, "#9b8256"); R(x + 7, y - 1, 12, 2, "#f6f2ea");   // open top with flour
    R(x + 7, y + 12, 12, 8, "#f6f2ea"); R(x + 9, y + 14, 8, 1, "#c4643a"); R(x + 9, y + 16, 6, 1, "#c4643a"); R(x + 12, y + 18, 2, 1, "#c4643a"); // label
    R(x + 1, y + 10, 1, 16, "#b8a070"); R(x + 24, y + 10, 1, 16, "#b8a070");
    if (puff >= 0) { ctx.globalAlpha = 0.6; R(x + 8 + puff * 3, y - 4 - puff * 2, 3, 3, "#ffffff"); R(x + 14 - puff, y - 6 - puff, 2, 2, "#ffffff"); ctx.globalAlpha = 1; }
  }
  function jar(cx, t, on) {
    const x = cx - 11, y = 80;
    R(x + 4, y, 14, 4, "#e86a7c"); R(x + 4, y, 14, 1, "#f29bb2");
    ctx.globalAlpha = 0.55; R(x + 2, y + 4, 18, 20, "#dff3fb"); ctx.globalAlpha = 1;
    R(x + 3, y + 10, 16, 14, "#fbfbff"); for (let k = 0; k < 7; k++) P(x + 4 + k * 2, y + 10 + (k % 2), "#e9e9f5");
    R(x + 2, y + 4, 1, 20, "#c9ccd1"); R(x + 19, y + 4, 1, 20, "#c9ccd1"); R(x + 2, y + 23, 18, 1, "#c9ccd1");
    R(x + 6, y + 14, 10, 5, "#f2b134"); R(x + 7, y + 15, 8, 1, "#fff4c8");
    if (on) { const k = Math.floor(t / 70) % 4; P(x + 8 + k, y + 2 - k, "#ffffff"); P(x + 13 - k, y + 1 - k, "#ffffff"); }
  }
  function grinder(cx, t, on) {
    const x = cx - 12, y = 70, a = on ? t / 90 : 0;
    R(x + 3, y + 14, 18, 18, "#8b5a3c"); R(x + 3, y + 14, 18, 1, "#a8714a"); R(x + 2, y + 31, 20, 2, "#6b3f22");
    R(x + 8, y + 20, 8, 7, "#6b3f22"); R(x + 10, y + 23, 4, 1, "#c9a23a");                 // drawer
    R(x + 6, y + 8, 12, 6, "#c9ccd1"); R(x + 7, y + 6, 10, 2, "#e4e6ea"); R(x + 11, y + 2, 2, 4, "#9aa0a8");
    const hx = Math.round(Math.cos(a) * 6), hy = Math.round(Math.sin(a) * 2);
    R(x + 12, y + 2, hx >= 0 ? hx : 1, 1, "#9aa0a8"); if (hx < 0) R(x + 12 + hx, y + 2, -hx, 1, "#9aa0a8");
    R(x + 11 + hx, y + 1 + hy, 3, 3, "#6b3f22");                                          // crank knob
    if (on) for (let k = 0; k < 2; k++) P(x + 10 + k * 3, y + 28 + (Math.floor(t / 100) + k) % 3, "#4a2c17");
  }
  const DRAW = { oven, mixer, fridge, espresso, sack, jar, grinder };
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

  // ---------- the storefront (home screen): the bakery from the street, 192 × 120 ----------
  // owned: the outside upgrades bought (paint, awning, sign, flowers, window, lights, table, board, bike,
  // tree, cat, lamp, chimney, gold). Runs its own little animation loop while it's on screen.
  const FONT = { B: "110101110101110", A: "010101111101101", K: "101110100110101", E: "111100110100111", R: "110101110101101", Y: "101101010010010", S: "011100010001110", T: "111010010010010" };
  function text(str, x, y, c) { for (const ch of str) { const g = FONT[ch]; if (g) for (let k = 0; k < 15; k++) if (g[k] === "1") P(x + k % 3, y + Math.floor(k / 3), c); x += 4; } }
  function storefront(canvas) {
    const fctx = canvas.getContext("2d"); fctx.imageSmoothingEnabled = false;
    let own = new Set(), walker = null;
    const FW = 192;
    function draw(t) {
      if (!canvas.offsetParent) { requestAnimationFrame(draw); return; }
      ctx = fctx;
      const o = id => own.has(id);
      R(0, 0, FW, 120, "#c6e8f8");   // start every frame from a clean picture
      // sky, sun, drifting clouds, rooftops in the distance
      R(0, 0, FW, 24, "#8fd0f0"); R(0, 24, FW, 22, "#a9dcf4"); R(0, 46, FW, 30, "#c6e8f8");
      for (let dy = -6; dy <= 6; dy++) { const w = Math.round(Math.sqrt(36 - dy * dy)); R(168 - w, 16 + dy, w * 2, 1, "#ffe17a"); }
      [[0, 14, 0.006], [90, 26, 0.004], [150, 8, 0.005]].forEach(([x0, y0, v]) => { const x = ((x0 + t * v) % (FW + 40)) - 20; R(x, y0, 14, 3, "#fff"); R(x + 3, y0 - 2, 8, 2, "#fff"); R(x + 10, y0 - 1, 6, 2, "#fff"); });
      for (const [x, w, h] of [[0, 22, 26], [20, 16, 34], [150, 20, 30], [168, 24, 22]]) R(x, 76 - h, w, h, "#bcd3e0");
      // neighbors: a brick shop on the left, a blue one on the right
      R(0, 44, 28, 60, "#b5654a"); for (let y = 46; y < 104; y += 4) for (let x = (y / 4) % 2 ? 0 : 3; x < 28; x += 7) R(x, y, 6, 1, "#a3573e");
      R(5, 54, 16, 14, "#7d9fb5"); R(5, 76, 16, 14, "#7d9fb5"); R(12, 54, 1, 14, "#e8dcc8"); R(12, 76, 1, 14, "#e8dcc8");
      R(164, 48, 28, 56, "#6d8fb3"); R(164, 48, 28, 2, "#5a7a9c"); R(170, 58, 16, 18, "#cfe6f2"); R(177, 58, 1, 18, "#5a7a9c"); R(168, 84, 20, 20, "#4a6a8c");
      R(28, 44, 2, 60, "#6e4f42");   // the narrow alley between the brick shop and the bakery
      // our bakery
      const wall = o("paint") ? "#f4b6a4" : "#cfc6bb", wallDark = o("paint") ? "#e8a090" : "#bdb3a7", trim = o("paint") ? "#fff4e6" : "#e6e0d8";
      if (o("chimney")) {
        R(134, 20, 12, 20, "#b5543c"); R(132, 18, 16, 3, "#8f3e2b"); for (let y = 22; y < 40; y += 4) R(134, y, 12, 1, "#a04a33");
        for (let k = 0; k < 4; k++) { const age = ((t / 900) + k / 4) % 1; fctx.globalAlpha = 0.75 * (1 - age); const r = 2 + Math.round(age * 4); R(140 - r + Math.round(Math.sin(age * 6 + k) * 3), 16 - age * 18 - r, r * 2, r * 2, "#ffffff"); fctx.globalAlpha = 1; }
      }
      R(30, 40, 134, 64, wall); for (let y = 46; y < 104; y += 6) R(30, y, 134, 1, wallDark);
      R(28, 36, 138, 5, "#8b5a3c"); R(28, 36, 138, 1, "#a8714a"); R(30, 41, 134, 2, trim);
      if (o("gold")) {   // a golden star on the roof, and a ribbon
        const tw = Math.floor(t / 250) % 4 === 0;
        R(93, 22, 7, 7, "#f2b134"); R(95, 19, 3, 3, "#f2b134"); R(90, 24, 13, 3, "#f2b134"); R(92, 29, 3, 3, "#f2b134"); R(98, 29, 3, 3, "#f2b134"); P(96, 24, tw ? "#fff" : "#ffd96a");
        R(80, 31, 33, 5, "#d9534f"); text("BEST", 89, 31, "#fff4c8");
      }
      // window and door
      R(38, 58, 64, 36, trim); R(40, 60, 60, 32, "#bfe6f7");
      for (let k = 0; k < 3; k++) R(46 + k * 18, 62 + k, 6, 1, "#e8f7fc");   // shine
      R(69, 60, 2, 32, trim);
      if (o("window")) {   // treats on display
        R(40, 86, 60, 2, "#c58d52");
        R(44, 82, 9, 4, "#e0b070"); R(45, 81, 7, 1, "#e9c58a"); P(44, 84, "#c08040"); P(52, 84, "#c08040");      // croissant
        R(58, 78, 10, 8, "#f7c6d4"); R(58, 78, 10, 2, "#fff"); P(62, 77, "#d9534f");                              // cake
        R(74, 81, 6, 5, "#d9b38c"); R(73, 79, 8, 3, "#9b6bd6"); P(76, 78, "#f2b134");                               // cupcake
        R(85, 82, 11, 4, "#c97f3e"); R(85, 81, 11, 1, "#e0b070");                                                   // loaf
      }
      if (o("cat")) {   // the bakery cat naps in the window
        const sw = Math.floor(t / 500) % 2, blink = Math.floor(t / 180) % 25 === 0;
        R(80, 86, 12, 5, "#4a4a52"); R(89, 82, 6, 6, "#4a4a52"); P(89, 81, "#4a4a52"); P(94, 81, "#4a4a52");
        if (!blink) { P(91, 84, "#9fe870"); P(93, 84, "#9fe870"); }
        R(77, 88 - sw, 4, 1, "#4a4a52"); P(77, 87 - sw, "#4a4a52");
      }
      R(118, 56, 30, 48, trim); R(120, 58, 26, 46, "#8b5a3c"); R(123, 61, 20, 14, "#bfe6f7"); R(132, 61, 1, 14, "#8b5a3c");
      R(123, 80, 20, 1, "#7a4c30"); R(123, 92, 20, 1, "#7a4c30"); R(141, 84, 2, 3, "#f2c14e");
      R(116, 104, 34, 2, "#9a9085");
      if (o("awning")) {   // striped awning over the window, with a scalloped edge
        for (let x = 34, k = 0; x < 106; x += 4, k++) { const c = k % 2 ? "#ffffff" : "#e86a7c"; R(x, 51, 4, 6, c); R(x + 1, 57, 2, 1, c); }
        R(34, 50, 72, 1, "#c94a5c");
      }
      if (o("sign")) { R(50, 43, 46, 8, "#6b3f22"); R(50, 43, 46, 1, "#8b5a3c"); text("BAKERY", 62, 44, "#ffe9b8"); R(49, 42, 1, 2, "#4a2c17"); R(96, 42, 1, 2, "#4a2c17"); }
      if (o("lights")) {   // string lights along the roofline
        for (let x = 28; x < 166; x += 2) P(x, 40 + Math.round(Math.sin(x / 7)), "#5a4a3a");
        for (let x = 30, k = 0; x < 166; x += 7, k++) { const on = (Math.floor(t / 350) + k) % 4 !== 0; R(x, 41 + Math.round(Math.sin(x / 7)), 2, 2, on ? ["#ff5f6d", "#ffd93d", "#6bcb77", "#4d96ff"][k % 4] : "#8a7a6a"); }
      }
      if (o("flowers")) {   // flower box under the window
        R(36, 94, 68, 5, "#8b5a3c"); R(36, 94, 68, 1, "#a8714a");
        for (let k = 0; k < 11; k++) { const x = 39 + k * 6, sw = Math.round(Math.sin(t / 600 + k) * 0.6); R(x + sw, 90, 1, 4, "#4f9a44"); R(x - 1 + sw, 87, 3, 3, ["#e86a7c", "#f2b134", "#ff8fc7", "#ffffff"][k % 4]); }
      }
      // sidewalk and street
      R(0, 104, FW, 9, "#d8d2c8"); for (let x = 0; x < FW; x += 16) R(x, 104, 1, 9, "#c4bdb2"); R(0, 104, FW, 1, "#c4bdb2");
      R(0, 113, FW, 2, "#a9a39a"); R(0, 115, FW, 5, "#6b6f76"); for (let x = 4; x < FW; x += 24) R(x, 117, 10, 1, "#e8e4d8");   // lane markings
      // sidewalk things
      if (o("lamp")) {   // street lamp at the corner
        R(27, 56, 2, 48, "#3a3a3a"); R(24, 50, 8, 6, "#3a3a3a"); R(25, 51, 6, 4, "#ffe17a");
        fctx.globalAlpha = 0.25 + 0.08 * Math.sin(t / 700); R(19, 46, 18, 14, "#fff2a8"); fctx.globalAlpha = 1; R(25, 102, 6, 2, "#3a3a3a");
      }
      if (o("table")) {   // a little table and two chairs on the sidewalk
        R(6, 95, 12, 2, "#5a5a5a"); R(11, 97, 2, 7, "#5a5a5a"); R(8, 103, 8, 1, "#5a5a5a"); R(9, 92, 4, 3, "#fafafa"); P(13, 93, "#fafafa");
        R(1, 92, 1, 12, "#5a5a5a"); R(1, 98, 5, 1, "#5a5a5a"); R(5, 98, 1, 6, "#5a5a5a");
        R(22, 92, 1, 12, "#5a5a5a"); R(18, 98, 5, 1, "#5a5a5a"); R(18, 98, 1, 6, "#5a5a5a");
      }
      if (o("board")) {   // chalkboard sign by the door
        R(104, 88, 10, 16, "#6b3f22"); R(105, 89, 8, 10, "#2f4a3a"); R(106, 91, 6, 1, "#e8efe9"); R(106, 94, 4, 1, "#e8efe9"); R(107, 96, 3, 2, "#f7c6d4");
      }
      if (o("tree")) {    // potted tree on the other side of the door
        R(151, 96, 9, 8, "#b5543c"); R(151, 96, 9, 1, "#d0684c"); R(155, 84, 1, 12, "#6b3f22");
        R(149, 74, 13, 11, "#4f9a44"); R(151, 72, 9, 2, "#5cb052"); R(147, 77, 2, 6, "#4f9a44"); R(162, 77, 2, 5, "#4f9a44"); P(152, 76, "#7fd06f"); P(157, 79, "#7fd06f");
      }
      if (o("bike")) {    // delivery bike with a basket of bread
        const wh = (cx, cy) => { R(cx - 4, cy - 1, 9, 3, "#2b2b2b"); R(cx - 3, cy - 3, 7, 7, "#2b2b2b"); R(cx - 2, cy - 2, 5, 5, "#d8d2c8"); P(cx, cy, "#888"); };
        wh(170, 99); wh(186, 99); R(170, 96, 16, 1, "#d9534f"); R(176, 92, 1, 5, "#d9534f"); R(174, 91, 4, 1, "#2b2b2b"); R(185, 91, 1, 6, "#d9534f"); R(184, 90, 3, 1, "#2b2b2b");
        R(186, 92, 6, 4, "#c58d52"); R(187, 89, 2, 3, "#e0b070"); R(189, 88, 2, 4, "#e0b070");
      }
      // now and then someone strolls by
      if (!walker && Math.random() < 0.004) walker = { x: Math.random() < 0.5 ? -8 : FW + 8, look: lookFor(Math.floor(Math.random() * 1e6)) };
      if (walker) {
        walker.dir = walker.dir || (walker.x < 0 ? 1 : -1); walker.x += walker.dir * 0.35;
        // a grown-up, about three quarters as tall as the door, seen from the side
        const L = walker.look, x = Math.round(walker.x), fy = 112, d = walker.dir, step = Math.floor(t / 150) % 2;
        const pants = ["#3c4a66", "#5a4636", "#2f3a44", "#6a6f7a"][L.style % 4], shoe = "#2b1d14";
        R(x - 3 + (step ? d : -d), fy - 12, 3, 11, pants); R(x + 1 - (step ? d : -d), fy - 12, 3, 11, pants);          // legs, mid-stride
        R(x - 3 + (step ? d : -d) + (d > 0 ? 0 : -1), fy - 1, 4, 1, shoe); R(x + 1 - (step ? d : -d) + (d > 0 ? 0 : -1), fy - 1, 4, 1, shoe);
        R(x - 4, fy - 25, 9, 14, L.shirt); R(x - 4, fy - 25, 9, 1, "rgba(0,0,0,0.12)");                                 // body
        R(x - 1 - (step ? d : -d), fy - 24, 3, 10, L.shirt); R(x - 1 - (step ? d : -d), fy - 14, 3, 2, L.skin);       // swinging arm
        R(x - 1, fy - 27, 3, 2, L.skin);                                                                                // neck
        R(x - 3, fy - 34, 7, 7, L.skin);                                                                                // head
        if (L.style >= 4) { R(x - 3, fy - 35, 7, 2, L.hat); R(x - 4 + (d > 0 ? 1 : 0), fy - 33, 9, 1, L.hat); }      // hat with a brim
        else { R(x - 3, fy - 35, 7, 3, L.hair); R(d > 0 ? x - 3 : x + 2, fy - 33, 2, 3, L.hair);
               if (L.style === 1 || L.style === 3) R(d > 0 ? x - 4 : x + 3, fy - 33, 2, 10, L.hair); }               // some have long hair
        P(x + 2 * d, fy - 31, "#2b1d14");                                                                               // eye, looking the way they walk
        if (L.glasses) { R(x + d, fy - 31, 3, 1, "#2b1d14"); P(x + 2 * d, fy - 31, "#9fd3f0"); }
        P(x + 3 * d, fy - 29, "#c98f78");                                                                               // a bit of nose
        if (x < -10 || x > FW + 10) walker = null;
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
    return { set(list) { own = new Set(list); } };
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
    if (!mainCtx.canvas.offsetParent) { requestAnimationFrame(frame); return; }   // not on screen
    ctx = mainCtx;
    room(t);
    customers.forEach(c => c && drawCustomer(c, t));
    for (const h of hearts) { const k = (t - h.t0) / 900; if (k > 1) continue; ctx.globalAlpha = 1 - k; const y = h.y - k * 14; R(h.x - 2, y, 2, 2, "#e86a7c"); R(h.x + 1, y, 2, 2, "#e86a7c"); R(h.x - 2, y + 1, 5, 2, "#e86a7c"); R(h.x - 1, y + 3, 3, 1, "#e86a7c"); P(h.x, y + 4, "#e86a7c"); ctx.globalAlpha = 1; }
    counter();
    flairCounter(t);
    drawBaker(t);
    frontCounter();
    MACHINE_X.forEach((mx, i) => { if (i >= machines.length) return; const open = Array.isArray(unlocked) ? unlocked[i] : i < unlocked; if (!open) lockedSpot(mx); else DRAW[machines[i]](mx, t, busyMachine === i && t < busyUntil); });
    requestAnimationFrame(frame);
  }

  return {
    W, H, SEAT_X, MACHINE_X,
    // where each machine sits (for the page's tap buttons), in scene pixels
    machineBox: i => ({ x: MACHINE_X[i] - 17, y: { oven: 70, mixer: 72, fridge: 58, espresso: 68, sack: 74, jar: 76, grinder: 68 }[machines[i]] ?? 72, w: 34, h: 34 + ({ fridge: 46 - 34 }[machines[i]] || 0) }),
    init(canvas) { mainCtx = ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false; requestAnimationFrame(frame); },
    setFlair(list) { flair = new Set(list); },
    setFridgeOpen(v) { fridgeOpen = !!v; },
    BAKERS, portrait,
    setBaker(id) { look = BAKERS[id] || BAKERS.maple; },
    storefront,
    setMachines(list, open) { machines = list.slice(); unlocked = open; },   // open: how many (from the left), or a list of true/false per spot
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
