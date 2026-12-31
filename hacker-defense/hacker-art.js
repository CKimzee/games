// The title picture: a hacker in profile at the computer, lit green by the screen. Drawn in code at 220 x 160.
// Shapes go in as flat materials; then a light pass brightens whatever faces the screen (on the right) and lets the rest fall into shadow.
const HACKER = (() => {
  const W = 220, H = 160, cache = [];
  // each material from deep shadow to full green light
  const MAT = {
    skin:   ["#101c22", "#1b3a35", "#2f7a55", "#6fdc8c", "#d4ffc8"], hair: ["#0c1020", "#141f33", "#1c4a47", "#35a06c", "#8effa8"], streak: ["#4a1050", "#8a1c80", "#d62fb4", "#ff6ad5", "#ffd0f2"],
    coat:   ["#10162b", "#16243c", "#1a4446", "#277a56", "#62dc88"], sleeve: ["#141b35", "#1b2b48", "#205450", "#329464", "#7cf09c"], shirt: ["#0a0c18", "#10202a", "#1b5140", "#2f9a62", "#7cf09a"],
    phones: ["#141a2e", "#222c4a", "#2f5a5c", "#4cb47c", "#c0ffd0"], chair: ["#0e1325", "#151d34", "#193038", "#1a4038", "#2a6a4c"], desk: ["#0d1224", "#131c34", "#1c4a44", "#2f8a5e", "#7df0a0"], metal: ["#141a30", "#1f2947", "#2c4a58", "#3f8a70", "#a0ffc0"]
  };
  function frame(f) {
    if (cache[f]) return cache[f];
    const m = Array.from({ length: H }, () => Array(W).fill(null)), part = Array.from({ length: H }, () => Array(W).fill(0)), px = {}; let pid = 0;
    const set = (x, y, k) => { if (x >= 0 && y >= 0 && x < W && y < H) { m[y][x] = k; part[y][x] = pid; } }, glow = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) px[x + "," + y] = c; };
    const poly = (k, P) => { pid++; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y + .5) !== (e > y + .5) && x + .5 < (d - a) * (y + .5 - b) / (e - b) + a) c = !c; } if (c) set(x, y, k); } };
    const ell = (k, cx, cy, rx, ry) => { pid++; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) set(x, y, k); };
    const tap = f % 2;
    // chair, then the body leaning in
    poly("chair", [[30, 84], [36, 78], [44, 80], [48, 96], [50, 160], [34, 160], [31, 120]]);
    poly("coat", [[84, 84], [70, 87], [57, 96], [48, 111], [44, 130], [44, 160], [100, 160], [103, 138], [105, 118], [102, 98], [97, 86]]);
    poly("shirt", [[94, 86], [100, 90], [105, 104], [106, 124], [101, 122], [97, 104]]);
    poly("skin", [[82, 66], [98, 74], [97, 90], [80, 90]]);                                          // neck
    poly("coat", [[76, 80], [84, 77], [90, 86], [97, 88], [96, 95], [82, 94], [73, 89]]);             // collar
    poly("skin", [[86, 32], [98, 29], [105, 33], [108, 39], [109, 45], [108, 49], [111, 54], [114, 58], [112, 61], [109, 61], [110, 64], [109, 66], [110, 69], [107, 71], [107, 75], [104, 79], [99, 80], [91, 77], [85, 71], [82, 58]]);
    poly("skin", [[84, 52], [89, 50], [91, 55], [89, 62], [85, 62]]);
    // hair: shaved at the side, long and swept back on top
    poly("hair", [[108, 39], [111, 32], [108, 24], [101, 18], [91, 15], [79, 16], [67, 21], [59, 29], [50, 31], [55, 36], [47, 42], [55, 44], [50, 53], [59, 52], [57, 62], [65, 59], [67, 69], [74, 63], [80, 68], [83, 57], [84, 46], [90, 39], [99, 37]]);
    // bright strands following the sweep of the hair
    pid++; for (const [y0, y1, dip, x1] of [[28, 41, 9, 53], [31, 51, 10, 56], [23, 33, 7, 57]]) for (let x = 106; x > x1; x--) { const t = (106 - x) / (106 - x1), y = y0 + (y1 - y0) * t * t - dip * Math.sin(t * Math.PI) * .8; set(x, Math.round(y), "streak"); if (t > .12 && t < .75) set(x, Math.round(y) + 1, "streak"); }
    // headphones over the top
    poly("phones", [[82, 15], [88, 13], [92, 22], [92, 36], [89, 48], [84, 48], [87, 36], [87, 24]]);
    ell("phones", 85, 55, 8, 9.5); ell("coat", 84.5, 55, 5, 6.5);
    // desk, keyboard, arm and hand
    poly("desk", [[98, 129], [215, 129], [215, 136], [98, 136]]); poly("metal", [[204, 136], [210, 136], [210, 160], [204, 160]]);
    poly("metal", [[118, 125], [148, 125], [150, 129], [116, 129]]);
    poly("sleeve", [[70, 96], [82, 94], [91, 102], [101, 118], [98, 129], [89, 130], [76, 118], [68, 106]]);
    poly("sleeve", [[88, 119], [100, 115], [121, 117], [122, 125], [100, 131], [90, 130]]);
    poly("skin", [[120, 118], [128, 117], [134, 119 + tap], [138, 123 + tap], [136, 125 + tap], [131, 122], [132, 125 - tap], [128, 125], [121, 124]]);
    // a can and the monitor (thin from the side, its face turned a little toward us)
    poly("metal", [[190, 114], [198, 114], [198, 129], [190, 129]]);
    poly("metal", [[166, 110], [173, 108], [174, 126], [184, 126], [184, 129], [158, 129], [158, 126], [166, 125]]);
    poly("metal", [[153, 42], [174, 34], [181, 38], [181, 110], [174, 114], [153, 106]]);
    // ---------- light ----------
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), LX = 153, LY = 74, B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    // the glow in the air, dithered so it stays pixel art
    for (let y = 0; y < H; y++) for (let x = 40; x < LX; x++) { const d = LX - x, v = Math.max(0, 1 - Math.hypot(d / 122, (y - LY) / 74)) * 1.05 * Math.max(0, 1 - Math.max(0, 42 - y, y - 106) / (4 + d * .55)); if (v * 16 > B[y & 3][x & 3] + 1) { g.fillStyle = v > .6 ? "rgba(77,255,140,0.24)" : "rgba(60,220,120,0.15)"; g.fillRect(x, y, 1, 1); } }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) { const k = m[y][x]; if (!k) continue;
        // how far to the edge of this part, going toward the screen, and is that edge open to the light?
        let n = 0; while (n < 16 && x + n + 1 < W && part[y][x + n + 1] === part[y][x]) n++; let open = true; for (let q = x + n + 1; q < Math.min(LX, x + n + 26); q++) if (m[y][q] && !(q > 116 && y > 116)) { open = false; break; }
        let up = 0; while (up < 6 && y - up - 1 >= 0 && part[y - up - 1][x] === part[y][x]) up++;
        const far = Math.max(0, 1 - Math.max(0, LX - x) / 135), beam = Math.max(.25, 1 - Math.abs(y - LY) / 105); let v = x > LX ? .7 : (open ? 4.7 - n * .3 : 2.5 - n * .2) * (.5 + far * .6) * beam + far * .55;
        if (up < 2 && x < LX && k !== "desk" && k !== "chair") v += .7;   // tops of things catch some light too
        if (k === "desk") v = x < LX ? 3.6 - up * 1.1 - Math.abs(x - 134) / 22 : 1 - up * .4; if (k === "metal" && x < 152 && y > 120) v = 3.4 - up * .8; if (k === "chair") v = Math.max(1, v * .8); if (k === "streak") v = Math.max(1.8, v + .6);
        v += (B[y & 3][x & 3] / 16 - .5) * .75; g.fillStyle = MAT[k][Math.max(0, Math.min(4, Math.round(v)))]; g.fillRect(x, y, 1, 1); } }
    // dark lines between overlapping parts, so arm and body don't melt together
    g.fillStyle = "rgba(5,7,16,0.75)"; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (m[y][x] && ((m[y][x - 1] && part[y][x - 1] > part[y][x] && m[y][x] !== "desk") || (m[y - 1][x] && part[y - 1][x] > part[y][x] && m[y][x] !== "desk"))) g.fillRect(x, y, 1, 1);
    // ---------- things that shine by themselves ----------
    for (let y = 44; y < 108; y++) for (let x = 155; x < 173; x++) { const top = 44.5 - (x - 155) * .4, bot = 103.5 + (x - 155) * .4; if (y >= top && y <= bot) glow(x, y, "#0c5a34"); }
    for (let r = 0; r < 14; r++) { const q = (r * 7 + f * 3) % 11, len = 5 + q, y = 45 + r * 4.2; for (let i = 0; i < Math.min(len, 14); i++) if ((i * 5 + r + f) % 6) glow(157 + i + (r % 3), y - i * .06, r % 4 === f % 4 ? "#eafff0" : "#4dff8c"); }
    for (let y = 43; y < 106; y++) { glow(153, y, "#b8ffcf"); glow(154, y, "#4dff8c"); }
    for (let x = 95; x < 111; x++) for (let y = 43; y < 49; y++) if (!(x > 109 && y > 47) && !(x < 97 && (y < 44 || y > 47))) glow(x, y, y === 43 ? "#eafff0" : (x + y + f) % 5 === 0 ? "#eafff0" : x > 106 ? "#b8ffcf" : "#38e07a");   // visor full of code
    for (let x = 88; x < 95; x++) glow(x, 46, "#1f8f5a");
    for (const [x, y] of [[84, 55], [85, 55], [84, 56], [85, 56]]) glow(x, y, "#ff6ad5"); for (let a = 0; a < 7; a += .4) glow(84.5 + Math.cos(a) * 4, 55.5 + Math.sin(a) * 5.4, "#d62fb4");
    for (const [x, y] of [[96, 66], [96, 67], [96, 68], [97, 69], [98, 70], [99, 70], [100, 70], [94, 72], [95, 73], [96, 73]]) glow(x, y, "#37e7ff");   // circuit lines on the jaw
    for (let i = 0; i < 26; i++) { const t = i / 26; if (i % 5 !== 4) glow(74 + t * 19, 101 + t * 23, "#37e7ff"); } for (let i = 0; i < 24; i++) if (i % 5 !== 4) glow(97 + i, 124 - i * .16, "#37e7ff");   // light seam on the sleeve
    for (let x = 120; x < 147; x += 3) glow(x, 126, (x + f) % 4 ? "#7dffaa" : "#ffffff"); for (let y = 117; y < 126; y++) { glow(192, y, "#ff6ad5"); if (y % 3) glow(194, y, "#37e7ff"); } glow(178, 100, f % 2 ? "#ff4d6d" : "#7a1f3d");
    for (const k in px) { const [x, y] = k.split(",").map(Number); g.fillStyle = px[k]; g.fillRect(x, y, 1, 1); }
    return (cache[f] = c);
  }
  return { W, H, frame };
})();
