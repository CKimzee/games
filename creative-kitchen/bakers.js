// The four bakers from Merge Bakery (Maple, Coco, Ginger, Basil), drawn in code so Creative Kitchen can show the same
// characters. Copied from merge-bakery/cafe.js so this game stands on its own.
// BAKER_ART.front(ctx, x, y, id, t, pose) · BAKER_ART.portrait(canvas, id) · BAKER_ART.BAKERS
const BAKER_ART = (() => {
  let ctx;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const P = (x, y, c) => R(x, y, 1, 1, c);
  // Four bakers to choose from (one per profile). Each has skin, hair (base, light, dark), eye colors, a hair style and a neckerchief.
  const BAKERS = {
    maple:  { name: "Maple",  style: "ponytail", skin: "#f0c4a0", hair: ["#b07f4f", "#cd9c68", "#8a5d35"], eyes: ["#8a9a4a", "#4f6e2e"], scarf: ["#d9534f", "#b8403c"], lashes: true },
    coco:   { name: "Coco",   style: "curly",    skin: "#e2b48c", hair: ["#1f1813", "#3d2f25", "#0e0a07"], eyes: ["#7a4a26", "#4a2a12"], scarf: ["#3d7fd9", "#2c62b0"] },
    ginger: { name: "Ginger", style: "bun",      skin: "#f7d6bf", hair: ["#c8552a", "#e3804a", "#963a1a"], eyes: ["#5aa05a", "#2f7a3a"], scarf: ["#4caf6a", "#358a50"], lashes: true, freckles: true },
    basil:  { name: "Basil",  style: "short",    skin: "#8d5a3b", hair: ["#231a14", "#3e2f24", "#120d09"], eyes: ["#5a3a22", "#3a2414"], scarf: ["#f0b429", "#c98f12"], glasses: true }
  };
  let look = BAKERS.maple;
  const HAT = (x, y) => { R(x + 3, y, 10, 6, "#ffffff"); R(x + 2, y + 1, 12, 4, "#ffffff"); R(x + 4, y - 1, 8, 1, "#ffffff"); R(x + 4, y + 6, 8, 2, "#ececec"); };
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
  function bakerFront(x, y, t, arms = true) {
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
    if (arms) {
      R(x, y + 17, 2, 8, "#f0f0f0"); R(x + 14, y + 17, 2, 8, "#f0f0f0");
      R(x + 1, y + 25 + work, 3, 2, SK); R(x + 12, y + 26 - work, 3, 2, SK);
    }
    R(x + 3, y + 34, 4, 8, "#3c4a66"); R(x + 9, y + 34, 4, 8, "#3c4a66");
  }
  // wave: both arms up, hands by the hat
  function wave(x, y, t) {
    bakerFront(x, y, 0, false);
    const SK = look.skin, up = Math.floor(t / 160) % 2;
    R(x - 1, y + 9 + up, 2, 9, "#f0f0f0"); R(x + 15, y + 10 - up, 2, 9, "#f0f0f0");
    R(x - 2, y + 7 + up, 3, 2, SK); R(x + 15, y + 8 - up, 3, 2, SK);
  }
  return {
    BAKERS,
    front(c, x, y, id, t, pose) { ctx = c; look = BAKERS[id] || BAKERS.maple; if (pose === "wave") wave(x, y, t); else bakerFront(x, y, pose === "work" ? t : 0); },
    portrait(canvas, id) {
      ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, canvas.width, canvas.height);
      look = BAKERS[id] || BAKERS.maple; bakerFront(2, 2, 0);
    }
  };
})();
if (typeof module !== "undefined") module.exports = BAKER_ART;
