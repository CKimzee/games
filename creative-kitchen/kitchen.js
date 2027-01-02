// Creative Kitchen: the big pixel-art kitchen, drawn on the device (no image files). 240 × 136 scene pixels,
// scaled up crisply by the page. The page puts its tap targets over the boxes listed in BOX.
const SCENE = (() => {
  const W = 240, H = 136;
  let ctx = null;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const P = (x, y, c) => R(x, y, 1, 1, c);
  // where things are, in scene pixels (the page lays its buttons over these)
  const BOX = {
    pantry:  { x: 6,   y: 22, w: 44, h: 96 },
    pantryIn:{ x: 9,   y: 26, w: 38, h: 88 },
    fridge:  { x: 192, y: 50, w: 42, h: 68 },
    fridgeIn:{ x: 195, y: 53, w: 36, h: 62 },
    freezer: { x: 192, y: 18, w: 42, h: 31 },
    pantryTop: { x: 8, y: 3, w: 40, h: 16 },     // and on top of the pantry
    fridgeTop: { x: 194, y: 2, w: 38, h: 16 },    // things that live on top of the fridge, always in reach
    bowl:    { x: 60,  y: 52, w: 30, h: 24 },
    pan:     { x: 100, y: 58, w: 38, h: 18 },
    oven:    { x: 98,  y: 82, w: 42, h: 36 },
    blender: { x: 148, y: 38, w: 26, h: 38 },
    board:   { x: 96,  y: 8,  w: 48, h: 38 },
    pantryDoor: { x: 0, y: 22, w: 9, h: 96 },     // the open doors, swung out to the sides
    fridgeDoor: { x: 231, y: 50, w: 9, h: 68 },
    freezerIce: { x: 196, y: 22, w: 13, h: 25 },   // inside the open freezer: an ice shelf on the left,
    freezerSpot:{ x: 211, y: 22, w: 20, h: 25 },   // and a frosty spot on the right where things go to get cold
    freezerDoor:{ x: 234, y: 18, w: 6, h: 31 },
    toaster: { x: 176, y: 62, w: 15, h: 12 },
    spices:  { x: 148, y: 12, w: 38, h: 14 }       // the spice shelf: four jars in a row
  };
  function wall() {
    R(0, 0, W, 118, "#f7e4c6");
    for (let x = 0; x < W; x += 12) R(x, 0, 6, 118, "#f3dcba");                 // soft wallpaper stripes
    R(0, 116, W, 2, "#d9b98e");
    // floor tiles
    for (let y = 118; y < H; y += 6) for (let x = -12; x < W; x += 12) R(x + ((y / 6) % 2 ? 6 : 0), y, 12, 6, (x / 12 + y / 6) % 2 ? "#e9d3b0" : "#dcc29b");
    R(0, 118, W, 1, "#c7a87c");
  }
  function windowAt(x, y) {
    R(x - 1, y - 1, 32, 36, "#b07a4a"); R(x, y, 30, 34, "#bfe3f5"); R(x, y + 22, 30, 12, "#a6d6ee");
    R(x + 4, y + 6, 8, 3, "#ffffff"); R(x + 10, y + 5, 6, 2, "#ffffff");       // a cloud
    R(x + 14, y, 2, 34, "#b07a4a"); R(x, y + 16, 30, 2, "#b07a4a");
    R(x - 3, y + 34, 36, 3, "#c98f5a");                                           // sill
    R(x + 22, y + 28, 6, 6, "#c66a3d"); R(x + 23, y + 24, 4, 4, "#5aa05a"); P(x + 22, y + 25, "#5aa05a"); P(x + 27, y + 25, "#5aa05a");   // a little pot plant
  }
  function board(open) {
    const b = BOX.board;
    R(b.x - 2, b.y - 2, b.w + 4, b.h + 4, "#8a5a32"); R(b.x, b.y, b.w, b.h, "#d9a066");
    for (let k = 0; k < 18; k++) P(b.x + (k * 37) % b.w, b.y + (k * 23) % b.h, "#c58c55");
    const notes = [[b.x + 4, b.y + 4, "#fff7a8"], [b.x + 18, b.y + 7, "#ffd1dc"], [b.x + 32, b.y + 3, "#c9f0ff"], [b.x + 10, b.y + 21, "#d8f5c4"], [b.x + 27, b.y + 21, "#fff7a8"]];
    notes.forEach(([x, y, c], i) => { R(x, y, 12, 12, c); R(x + 2, y + 4, 8, 1, "#9a8a70"); R(x + 2, y + 7, 6, 1, "#9a8a70"); P(x + 6, y + 1, ["#d9534f", "#3d7fd9", "#4caf6a"][i % 3]); });
    R(b.x + 14, b.y - 6, 20, 5, "#fff7ea"); R(b.x + 16, b.y - 5, 16, 3, "#d9534f");   // a little "ORDERS" banner
  }
  function counter() {
    R(56, 74, 134, 3, "#e8e2d8"); R(56, 77, 134, 3, "#cfc7ba");                   // countertop
    R(58, 80, 130, 38, "#b9824f"); R(58, 80, 130, 2, "#a06d3e");
    for (const x of [60, 142, 166]) { R(x, 84, 20, 30, "#c99460"); R(x + 1, 85, 18, 28, "#b9824f"); R(x + 16, 97, 2, 6, "#e8d2a8"); }
    R(82, 84, 14, 30, "#c99460"); R(83, 85, 12, 28, "#b9824f"); R(85, 97, 2, 6, "#e8d2a8");
  }
  function bowl(lit) {
    // a round mixing bowl with a blue stripe and a wooden spoon in it
    const x = 60, y = 62, c = lit ? "#ffffff" : "#f4efe6", sh = "#d9d1c3";
    R(x + 18, y - 9, 2, 10, "#c98f5a"); R(x + 17, y - 11, 4, 3, "#dca46c"); P(x + 20, y - 1, "#c98f5a");
    R(x, y, 30, 2, "#ffffff"); R(x + 1, y + 2, 28, 1, sh);
    for (let k = 0; k < 9; k++) { const inset = k < 3 ? 1 : k < 6 ? 2 + (k - 3) : 5 + (k - 6) * 2; R(x + inset, y + 3 + k, 30 - inset * 2, 1, k === 3 || k === 4 ? "#6aa9d8" : c); }
    R(x + 9, y + 12, 12, 2, sh);
    if (lit) { P(x + 6, y - 2, "#f2c14e"); P(x + 23, y - 3, "#f2c14e"); }
  }
  function stove(lit) {
    R(98, 70, 42, 4, "#3a3a44");                                                   // cooktop
    R(102, 68, 14, 2, lit ? "#ff8a3d" : "#555560"); R(122, 68, 14, 2, "#555560");
    // the frying pan on the left burner
    R(103, 62, 26, 6, "#2f2f38"); R(104, 61, 24, 2, "#4a4a56"); R(129, 63, 10, 2, "#6b4a2a");
    if (lit) for (let k = 0; k < 3; k++) R(108 + k * 7, 56 - k % 2, 1, 4, "#ffffff");
    // the oven below
    R(98, 82, 42, 36, "#d8d8de"); R(98, 82, 42, 3, "#ececf0"); R(139, 82, 1, 36, "#a8a8b0");
    for (let k = 0; k < 4; k++) R(103 + k * 9, 85, 4, 3, "#55555f");
    R(102, 92, 34, 22, "#3a3a44"); R(105, 95, 28, 16, lit ? "#ffb15a" : "#5a5a66"); R(106, 96, 10, 2, "#8a8a96");
    R(102, 90, 34, 2, "#9a9aa6");
  }
  // a freshly scrubbed oven: a brighter front and twinkles, one fewer each time the sparkle wears down
  function sparkle(n, beat) {
    R(98, 82, 42, 2, "#ffffff"); R(98, 84, 1, 34, "#ffffff"); for (let k = 0; k < 9; k++) { P(118 + k, 108 - k, "#c9c9d6"); P(119 + k, 108 - k, "#ffffff"); P(123 + k, 109 - k, "#9a9aa8"); }
    [[101, 88], [136, 97], [108, 112], [131, 84], [119, 101], [99, 104]].slice(0, n + 1).forEach(([x, y], i) => {
      const s = (i + beat) % 2 ? 1 : 3; R(x - s, y, s * 2 + 1, 1, "#ffe27a"); R(x, y - s, 1, s * 2 + 1, "#ffe27a"); R(x - 1, y, 3, 1, "#ffffff"); R(x, y - 1, 1, 3, "#ffffff"); });
  }
  function toaster(lit) {
    const x = 177, y = 64;
    R(x, y + 1, 13, 9, "#d8d8de"); R(x + 1, y, 11, 2, "#ececf0"); R(x + 12, y + 1, 1, 9, "#a8a8b0"); R(x, y + 9, 13, 1, "#a8a8b0");
    R(x + 2, y, 3, 1, "#3a3a44"); R(x + 7, y, 3, 1, "#3a3a44");                                   // two slots
    R(x + 13, y + 3, 2, 2, "#e05a5a");                                                            // the lever
    R(x + 2, y + 5, 9, 1, "#e05a5a");                                                            // a red stripe
    if (lit) { R(x + 2, y - 2, 3, 2, "#e8b06a"); R(x + 7, y - 2, 3, 2, "#e8b06a"); R(x + 3, y + 3, 7, 1, "#ff8a3d"); }
  }
  function blender(lit) {
    const x = 150, y = 40;
    R(x + 3, y, 16, 3, "#555560"); R(x + 2, y + 3, 18, 20, lit ? "#e6f8ff" : "#cfeefa"); R(x + 2, y + 3, 2, 20, "#ffffff"); R(x + 18, y + 3, 2, 20, "#a6d6ee");
    R(x, y + 23, 22, 11, "#e05a5a"); R(x, y + 23, 22, 2, "#f08a8a"); R(x + 9, y + 27, 4, 4, "#ffffff");
    if (lit) for (let k = 0; k < 3; k++) R(x + 6 + k * 4, y + 10 + (k % 2) * 4, 3, 2, "#9fd3f0");
  }
  function pantry(open) {
    const b = BOX.pantry, wood = "#c58a52", dark = "#a06d3e", light = "#dca46c";
    R(b.x, b.y, b.w, b.h, dark); R(b.x, b.y, b.w, 3, light); R(b.x - 2, b.y - 3, b.w + 4, 4, "#8a5a32");
    if (open) {
      R(b.x + 3, b.y + 4, b.w - 6, b.h - 7, "#f3e3c3");                             // inside
      for (const k of [1, 2, 3]) { const yy = Math.round(b.y + 4 + k * (b.h - 7) / 4) - 2; R(b.x + 3, yy, b.w - 6, 3, wood); R(b.x + 3, yy + 3, b.w - 6, 1, dark); }
      // doors swung out to both sides
      R(b.x - 6, b.y + 2, 6, b.h - 4, wood); R(b.x - 6, b.y + 2, 1, b.h - 4, dark); P(b.x - 3, b.y + 46, "#f2d38a");
      R(b.x + b.w, b.y + 2, 6, b.h - 4, wood); R(b.x + b.w + 5, b.y + 2, 1, b.h - 4, dark); P(b.x + b.w + 2, b.y + 46, "#f2d38a");
      return;
    }
    for (const dx of [2, b.w / 2 + 1]) { R(b.x + dx, b.y + 4, b.w / 2 - 3, b.h - 7, wood); R(b.x + dx + 3, b.y + 8, b.w / 2 - 9, b.h - 15, light); R(b.x + dx + 4, b.y + 9, b.w / 2 - 11, b.h - 17, wood); }
    R(b.x + b.w / 2 - 3, b.y + 46, 2, 4, "#f2d38a"); R(b.x + b.w / 2 + 2, b.y + 46, 2, 4, "#f2d38a");
    R(b.x + 12, b.y + 14, 20, 6, "#fff7ea"); R(b.x + 14, b.y + 16, 16, 2, "#a06d3e");    // a label
  }
  function fridge(open, freezerLit, freezerOpen) {
    const x = 192, y = 18, w = 42, body = "#9ed8ca", light = "#c3eadf", shade = "#74b7a6", dark = "#5a9c8b";
    R(x, y, w, 100, body); R(x, y, w, 2, light); R(x + w - 1, y, 1, 100, shade); R(x, y + 99, w, 1, dark);
    R(x, y + 31, w, 1, dark);                                                       // freezer above, fridge below
    // freezer (a tool: things go in and come out cold)
    if (freezerOpen) {
      R(x + 3, y + 3, w - 6, 26, freezerLit ? "#ffffff" : "#eaf7ff"); R(x + 3, y + 3, w - 6, 1, "#ffffff");
      R(x + 17, y + 4, 1, 24, "#bcd3de");                                           // a divider between shelf and cold spot
      R(x + 4, y + 16, 12, 1, "#bcd3de");                                           // the ice shelf
      // the cold spot: a frosty snowflake that says "put things here"
      const cx = x + 28, cy = y + 16, f = "#9ad0ec";
      R(cx - 5, cy, 11, 1, f); R(cx, cy - 5, 1, 11, f);
      for (let i = -3; i <= 3; i++) { if (i) { P(cx + i, cy + i, f); P(cx + i, cy - i, f); } }
      for (const [dx, dy] of [[-2, -6], [2, -6], [-2, 6], [2, 6], [-6, -2], [-6, 2], [6, -2], [6, 2]]) P(cx + dx, cy + dy, f);
      R(x + w, y + 1, 6, 29, body); R(x + w + 5, y + 1, 1, 29, dark); R(x + w + 2, y + 8, 2, 12, light);     // freezer door, swung out
    } else {
      R(x + 34, y + 6, 2, 18, light); R(x + 4, y + 4, 14, 6, freezerLit ? "#e8fbff" : "#d7f3ec"); R(x + 6, y + 6, 10, 2, "#9ad0ec");
    }
    if (open) {
      R(x + 3, y + 35, w - 6, 62, "#f4fbff"); R(x + 3, y + 35, w - 6, 2, "#ffffff");
      for (const yy of [y + 55, y + 76]) { R(x + 3, yy, w - 6, 1, "#bcd3de"); R(x + 3, yy + 1, w - 6, 1, "#e2eef3"); }
      R(x + w, y + 33, 6, 66, body); R(x + w + 5, y + 33, 1, 66, dark); R(x + w + 2, y + 50, 2, 14, light);   // the door, swung out to the right
      return;
    }
    R(x + 34, y + 40, 2, 26, light);
    R(x + 6, y + 48, 6, 6, "#f2b134"); R(x + 7, y + 49, 4, 4, "#f9d27a");           // magnets and a drawing
    R(x + 14, y + 44, 12, 14, "#ffffff"); R(x + 16, y + 52, 3, 3, "#e57373"); R(x + 21, y + 47, 3, 6, "#5aa05a");
  }
  function lockedLook(name) {
    const b = BOX[name]; ctx.globalAlpha = 0.55; R(b.x, b.y, b.w, b.h, "#f7e4c6"); ctx.globalAlpha = 1;
  }
  // state: { pantryOpen, fridgeOpen, locked: Set of tool names, busy: tool name or null }
  let bakerCanvas = null;
  function draw(canvas, st) {
    ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false;
    wall(); windowAt(60, 12); board();
    // the baker stands behind the counter: seen from the waist up, with the tools on the counter in front of them
    // the spice shelf is on the wall, so it goes behind the baker
    R(148, 26, 38, 2, "#a06d3e"); R(151, 18, 7, 8, "#f2c14e"); R(160, 20, 6, 6, "#e57373"); R(169, 17, 8, 9, "#81c784"); R(179, 21, 5, 5, "#9ad0ec");
    // drawn at double size so they're person-sized next to the counter (the counter comes up to their hips)
    if (st.baker && typeof BAKER_ART !== "undefined") {
      if (!bakerCanvas) { bakerCanvas = document.createElement("canvas"); bakerCanvas.width = 24; bakerCanvas.height = 32; }
      const bc = bakerCanvas.getContext("2d"); bc.imageSmoothingEnabled = false; bc.clearRect(0, 0, 24, 32);
      BAKER_ART.front(bc, 4, 1, st.baker.id, st.baker.t || 0, st.baker.pose);
      ctx.drawImage(bakerCanvas, 0, 0, 24, 32, Math.round(st.baker.x) - 24, 12 + (st.baker.bob || 0) * 2, 48, 64);
    }
    counter();
    bowl(st.busy === "bowl"); stove(st.busy === "pan" || st.busy === "oven"); if (st.shine) sparkle(st.shine, st.beat || 0); blender(st.busy === "blender"); toaster(st.busy === "toaster");
    pantry(st.pantryOpen); fridge(st.fridgeOpen, st.busy === "freezer", st.freezerOpen);
    for (const t of st.locked || []) lockedLook(t);
  }
  // where the baker stands to use each thing (the middle of the baker, in scene pixels), and where they rest
  const SPOT = { pantry: 66, bowl: 76, pan: 112, oven: 119, blender: 160, toaster: 175, fridge: 177, freezer: 177, board: 120, spices: 166, home: 92 };
  const BAKER_BOX = { y: 12, h: 62, w: 34 };      // the part of the baker you can see above the counter
  return { W, H, BOX, SPOT, BAKER_BOX, draw };
})();
