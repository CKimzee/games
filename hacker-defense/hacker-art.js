// The title picture: a plain dark figure at a computer, with only the screen's light and the glint on the glasses to pick it out. Drawn in code at 220 x 160.
const HACKER = (() => {
  const W = 220, H = 160, FRAMES = 12, cache = {}, LX = 153, TOP = 42, BOT = 106, LY = 74, B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  // smooth shapes, cut to crisp pixels
  const mask = draw => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#fff"; draw(g); const d = g.getImageData(0, 0, W, H).data; return (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 127; };
  const path = (g, P) => { g.beginPath(); g.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 6) g.bezierCurveTo(...P.slice(i, i + 6)); g.closePath(); g.fill(); };
  const LOOK = {
    hood: { head: g => path(g, [111, 37, 108, 26, 98, 18, 86, 18, 74, 18, 66, 22, 55, 30, 60, 38, 57, 52, 60, 64, 62, 74, 62, 82, 57, 92, 74, 100, 94, 100, 106, 94, 102, 88, 101, 82, 104, 76, 107, 70, 104, 66, 105, 58, 105, 50, 108, 44, 111, 37]),
      hole: g => path(g, [109, 38, 98, 34, 90, 42, 89, 54, 88, 66, 94, 74, 104, 76, 107, 70, 105, 64, 105, 58, 105, 50, 107, 44, 109, 38]) }
  };
  function frame(f, look = "hood") {
    const key = look + f; if (cache[key]) return cache[key];
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
    const head = mask(LOOK[look].head), body = mask(g => path(g, [76, 77, 57, 79, 44, 91, 42, 118, 41, 136, 43, 150, 43, 160, 70, 160, 90, 160, 104, 160, 104, 146, 106, 128, 107, 110, 108, 98, 107, 88, 102, 82, 94, 77, 84, 76, 76, 77]));
    const arm = mask(g => path(g, [64, 91, 73, 85, 86, 90, 92, 102, 95, 112, 99, 115, 104, 116, 112, 117, 122, 117, 131, 119, 135, 120, 136, 125, 132, 126, 120, 127, 108, 129, 96, 129, 80, 128, 56, 108, 64, 91]));
    const chair = mask(g => path(g, [33, 92, 33, 84, 43, 84, 44, 92, 47, 112, 48, 140, 49, 160, 44, 160, 40, 160, 34, 160, 34, 140, 32, 112, 33, 92])), fig = (x, y) => head(x, y) || body(x, y) || arm(x, y);
    // the light: a cone that starts as tall as the screen and widens as it travels, fading with distance
    const cone = (x, y) => { const d = LX - x; if (d < 0) return 0; const up = TOP + 3 - d * .42, dn = BOT - 3 + d * .3; if (y < up || y > dn) return 0; const e = Math.min(1, Math.min(y - up, dn - y) / (3 + d * .1)); return e * Math.max(0, 1 - d / 142); };
    const shade = (x, y) => { if (x > 112) return 1; let hit = 0; for (const sy of [TOP + 8, LY, BOT - 8]) for (let q = Math.max(0, 40 - x); q < 114 - x; q += 2) if (fig(x + q, Math.round(y + (sy - y) * q / (LX - x)))) { hit++; break; } return 1 - hit * .24; };   // the figure blocks some of it
    for (let y = 0; y < 129; y++) for (let x = 0; x < LX; x++) { const v = cone(x, y) * (cone(x, y) ? shade(x, y) : 1); if (v * 15 > B[y & 3][x & 3] + .5) R(x, y, 1, 1, v > .62 ? "#17492f" : v > .34 ? "#113525" : "#0e2620"); }
    for (let y = 0; y < H; y++) for (let x = 0; x < 60; x++) if (chair(x, y)) R(x, y, 1, 1, "#0d1226");
    // desk, keyboard, monitor from the side
    R(98, 129, 117, 1, "#2c4a58"); R(98, 130, 117, 5, "#141b36"); R(204, 135, 6, 25, "#141b36"); for (let x = 98; x < LX; x++) { const v = 1 - Math.abs(x - 134) / 40; if (v * 16 > B[1][x & 3]) R(x, 129, 1, 1, "#4dff8c"); }
    R(118, 126, 32, 3, "#1f2947"); for (let x = 120; x < 148; x += 3) R(x, 126, 2, 1, "#5fe092");
    g.fillStyle = "#1b2342"; g.beginPath(); g.moveTo(153, 40); g.lineTo(176, 34); g.lineTo(181, 38); g.lineTo(181, 110); g.lineTo(176, 114); g.lineTo(153, 108); g.fill(); R(166, 111, 7, 16, "#1b2342"); R(157, 126, 27, 3, "#1b2342");
    // the figure: nearly black, with a thin edge of green wherever it faces the screen
    for (let y = 0; y < H; y++) for (let x = 40; x < 140; x++) { if (!fig(x, y)) continue;
      const part = arm(x, y) ? arm : head(x, y) ? head : body, dx = LX - x, dy = (LY - y), L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; let n = 1; while (n < 14 && part(Math.round(x + ux * n), Math.round(y + uy * n))) n++;
      let open = true; for (let q = n; q < 40; q += 1) { const a = Math.round(x + ux * q), b = Math.round(y + uy * q); if (fig(a, b) && q > n + 1) { open = false; break; } }
      const lit = open ? Math.min(1, .45 + cone(Math.min(LX - 1, x + n), y) * 1.1) : .25, v = lit * (n <= 1 ? 1 : n <= 2 ? .72 : n <= 4 ? .42 : n <= 8 ? .24 : .1) + (B[y & 3][x & 3] / 16 - .5) * .1;
      R(x, y, 1, 1, v > .82 ? "#b8ffcf" : v > .58 ? "#4dd888" : v > .36 ? "#1f7a52" : v > .2 ? "#15403a" : "#0f1830"); }
    if (LOOK[look].hole) { const hole = mask(LOOK[look].hole); for (let y = 0; y < H; y++) for (let x = 80; x < 115; x++) if (hole(x, y)) R(x, y, 1, 1, hole(x + 1, y) ? hole(x - 1, y) ? "#060914" : "#1c5a48" : "#1f7a52"); }
    // the glasses: one clean dark band with a bright edge, the screen's code reflected, and a glint that sweeps across now and then
    const y0 = 44, x0 = 92, x1 = 112; for (let y = 0; y < 10; y++) { const l = x0 + Math.max(0, y - 5), r = x1 - Math.max(0, y - 4); for (let x = l; x < r; x++) R(x, y0 + y, 1, 1, y === 0 ? "#b8ffcf" : x >= r - 1 ? "#7dffaa" : (x + y + f) % 6 === 0 ? "#c8ffdc" : (x + y + f) % 6 === 1 ? "#38e07a" : x >= r - 6 ? "#1c8a55" : "#0f5a3c"); }
    const at = f < 5 ? x0 - 3 + f * 6 : -99; for (let y = 0; y < 10; y++) for (const [o, w, k] of [[0, 3, "#ffffff"], [5, 1, "#d8ffe6"]]) for (let i = 0; i < w; i++) { const x = at + o + i + 4 - Math.floor(y / 2), l = x0 + Math.max(0, y - 5), r = x1 - Math.max(0, y - 4); if (x >= l && x < r) R(x, y0 + y, 1, 1, k); }
    if (f === 3 || f === 4 || f === 5) { const n = f === 4 ? 6 : 3, X = x1 - 1, Y = y0 + 1; for (let i = -n; i <= n; i++) { R(X + i, Y, 1, 1, Math.abs(i) < n - 1 ? "#ffffff" : "#7dffaa"); R(X, Y + i, 1, 1, Math.abs(i) < n - 1 ? "#ffffff" : "#7dffaa"); } R(X - 1, Y - 1, 3, 3, "#ffffff"); }
    // the screen: its bright face, and lines of code
    for (let x = 155; x < 173; x++) { const a = Math.round(44 - (x - 155) * .4), b = Math.round(104 + (x - 155) * .4); R(x, a, 1, b - a, "#0c5a34"); }
    for (let r = 0; r < 14; r++) { const len = 5 + (r * 7 + (f % 4) * 3) % 11; for (let i = 0; i < Math.min(len, 14); i++) if ((i * 5 + r + f % 4) % 6) R(157 + i + r % 3, Math.round(45 + r * 4.2), 1, 1, r % 4 === f % 4 ? "#eafff0" : "#4dff8c"); }
    R(153, TOP, 1, BOT - TOP, "#d8ffe6"); R(154, TOP, 1, BOT - TOP, "#4dff8c");
    return (cache[key] = c);
  }
  return { W, H, FRAMES, frame };
})();
