// Pixel art for the hacker tower defense, drawn in code (no files, nothing downloaded). 1 art pixel = 1 field unit. Enemies are seen from above, facing down.
const ART = (() => {
  const INK = "#0a0a18", cache = {};
  function sprite(key, w, h, fn, outline = INK) {
    if (cache[key]) return cache[key];
    const G = Array.from({ length: h }, () => Array(w).fill(null)), px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) G[y][x] = c; };
    const T = { px, get: (x, y) => (G[y] || [])[x],
      rect(x, y, a, b, c) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) px(x + i, y + j, c); },
      ell(cx, cy, rx, ry, c) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) G[y][x] = c; },
      line(x0, y0, x1, y1, c, t = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) for (let k = 0; k < t; k++) px(Math.floor(x0 + (x1 - x0) * i / n) + k, Math.floor(y0 + (y1 - y0) * i / n), c); },
      mirror() { for (let y = 0; y < h; y++) for (let x = 0; x < w / 2; x++) G[y][w - 1 - x] = G[y][x]; } };
    fn(T); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = G[y][x]; if (!v && outline && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (G[y + b] || [])[x + a])) v = outline; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } }
    return (cache[key] = c);
  }
  // legs: [hip y, knee out, knee y, foot out, foot y] measured from the middle; f swings alternate legs
  function legs(T, W, cx, set, col, tip, f, t = 1) { set.forEach(([hy, ko, ky, fo, fy], i) => { const s = (i + f) % 2 ? 1.6 : -1.6; T.line(cx - 1, hy, cx - ko, ky + s * .5, col, t); T.line(cx - ko, ky + s * .5, cx - fo, fy + s, col, t); T.px(cx - fo, fy + s, tip); T.px(cx - fo, fy + s + 1, tip); }); }
  const E = {
    // crawler: the everyday bug
    walker: f => sprite("w" + f, 34, 32, T => { legs(T, 34, 17, [[12, 8, 6, 13, 2], [14, 10, 11, 15, 11], [17, 10, 18, 15, 20], [19, 7, 23, 11, 28]], "#3f9a5c", "#b6ffc4", f); T.ell(17, 12, 7, 7.5, "#2f7d4a"); T.ell(16.6, 11, 5.6, 6, "#4cc474"); T.ell(17, 21, 4.5, 4, "#3a9458"); T.rect(14, 8, 3, 1, "#b6ffc4"); T.rect(16, 8, 1, 7, "#b6ffc4"); T.rect(13, 12, 4, 1, "#b6ffc4"); T.px(13, 13, "#b6ffc4"); T.px(14, 22, "#ff4d6d"); T.px(15, 22, "#ffd0d8"); T.px(14, 20, "#ff4d6d"); T.px(16, 24, "#3f9a5c"); T.mirror(); }),
    // glitch: skinny, long legs, leaves broken pixels behind
    runner: f => sprite("r" + f, 32, 32, T => { legs(T, 32, 16, [[13, 6, 5, 9, 1], [15, 9, 11, 14, 8], [17, 9, 20, 14, 24], [18, 5, 24, 7, 30]], "#c9a21a", "#fff6b0", f); T.ell(16, 12, 3.6, 6.5, "#d8b021"); T.ell(16, 11, 2.4, 5, "#ffe95e"); T.ell(16, 20, 3, 3, "#c9a21a"); T.px(14, 21, "#ff3df0"); T.px(15, 21, "#fff"); T.px(15, 9, "#fff"); T.mirror(); T.rect(9 + f * 3, 2, 3, 1, "#ff3df0"); T.rect(20 - f * 3, 5, 3, 1, "#37e7ff"); }),
    // bit: tiny
    swarm: f => sprite("s" + f, 18, 18, T => { legs(T, 18, 9, [[7, 4, 4, 7, 2], [9, 5, 9, 8, 9], [10, 4, 12, 6, 15]], "#c2417f", "#ffb3da", f); T.ell(9, 8, 3.8, 4, "#e8589c"); T.ell(9, 7.4, 2.6, 2.6, "#ff8cc6"); T.px(7, 11, "#fff"); T.px(8, 11, "#fff"); T.mirror(); }),
    // byte: carries the little ones
    chief: f => sprite("c" + f, 26, 26, T => { legs(T, 26, 13, [[10, 6, 5, 10, 2], [12, 8, 9, 12, 8], [14, 8, 15, 12, 17], [15, 5, 19, 8, 23]], "#8f2a66", "#ff9ad1", f); T.ell(13, 10, 6.2, 6.4, "#a83377"); T.ell(12.8, 9.2, 5, 5, "#d6478f"); T.rect(9, 7, 2, 2, "#ffc2e2"); T.rect(12, 5, 2, 2, "#ffc2e2"); T.rect(11, 11, 2, 2, "#ffc2e2"); T.ell(13, 17.5, 3.6, 3, "#a83377"); T.px(11, 18, "#fff"); T.px(12, 19, "#fff"); T.mirror(); }),
    // trojan: armor plates over everything
    tank: f => sprite("t" + f, 46, 44, T => { legs(T, 46, 23, [[16, 11, 9, 18, 4], [20, 14, 16, 21, 15], [24, 14, 25, 21, 28], [27, 10, 32, 16, 39]], "#5d6b80", "#ffb45e", f, 2); T.ell(23, 17, 11.5, 12, "#4a566a"); T.ell(22.6, 15.6, 10, 10, "#7f8fa6"); T.rect(12, 14, 11, 1, "#4a566a"); T.rect(13, 20, 10, 1, "#4a566a"); T.rect(22, 5, 1, 23, "#4a566a"); T.rect(15, 9, 5, 1, "#c4d0e0"); T.rect(14, 16, 6, 1, "#c4d0e0"); T.px(16, 12, "#2c3444"); T.px(16, 23, "#2c3444"); T.ell(23, 31, 7, 5.5, "#5d6b80"); T.rect(17, 28, 6, 2, "#94a4bb"); T.rect(18, 32, 3, 2, "#ff8a1f"); T.px(18, 32, "#ffe0a8"); T.rect(20, 36, 2, 3, "#c4d0e0"); T.mirror(); }),
    // the queen
    boss: f => sprite("b" + f, 76, 72, T => { legs(T, 76, 38, [[26, 18, 13, 30, 4], [32, 23, 25, 36, 21], [38, 23, 40, 36, 46], [44, 17, 52, 27, 66]], "#7a1f3d", "#ff5c7a", f, 3); T.ell(38, 26, 19, 21, "#5c1530"); T.ell(37.4, 24, 16.5, 18, "#a3264c"); T.ell(37.4, 22, 13, 13.5, "#c93360");
      for (const [x, y, a, b] of [[37, 9, 1, 26], [28, 17, 10, 1], [28, 17, 1, 7], [30, 28, 8, 1], [30, 28, 1, 6], [33, 12, 5, 1]]) T.rect(x, y, a, b, "#ffd1da"); T.rect(27, 24, 3, 3, "#ff5c7a"); T.rect(29, 34, 3, 3, "#ff5c7a"); T.rect(32, 11, 2, 2, "#ff5c7a");
      T.ell(38, 51, 11, 9, "#7a1f3d"); T.ell(37.6, 49.6, 9, 6.6, "#a3264c"); T.rect(31, 51, 4, 3, "#37e7ff"); T.rect(31, 51, 2, 1, "#e6ffff"); T.rect(35, 48, 2, 2, "#37e7ff"); T.rect(35, 55, 2, 2, "#37e7ff"); T.rect(33, 59, 2, 6, "#ffd1da"); T.px(35, 64, "#ffd1da");
      T.mirror(); T.rect(30, 38, 16, 2, "#5c1530"); }) };
  // ---------- defenses, three versions each ----------
  const base = (T, c, lv) => { T.rect(4, 32, 36, 8, "#232a45"); T.rect(4, 32, 36, 2, "#3b4670"); T.rect(4, 38, 36, 2, "#161b30"); for (let i = 0; i < 3; i++) T.rect(15 + i * 5, 35, 4, 2, i <= lv ? c : "#10142a"); };
  const D = {
    quick: lv => sprite("dq" + lv, 44, 44, T => { const c = "#37c8ff", L = "#c4f3ff", K = "#1d6fa3"; base(T, c, lv); T.rect(20, 18, 4, 14, "#5a678f"); T.rect(20, 18, 1, 14, "#8d9bc4"); T.rect(14, 28, 16, 4, "#46527a");
      const dish = (cx, cy, r) => { T.ell(cx, cy, r, r * .82, K); T.ell(cx, cy, r - 1.5, r * .82 - 1.5, c); T.ell(cx, cy + .6, r - 3.5, Math.max(1, r * .82 - 3.4), K); T.rect(cx - 1, cy - 1, 2, 2, L); }; if (lv > 1) { T.line(20, 27, 9, 21, "#5a678f", 2); T.line(22, 27, 33, 21, "#5a678f", 2); dish(8, 19, 6); dish(36, 19, 6); } dish(22, 13, lv ? 11 : 9); if (lv) T.rect(21, 2 - (lv > 1 ? 1 : 0), 2, 3, L); }),
    splash: lv => sprite("do" + lv, 44, 44, T => { const c = "#ff8a2b", L = "#ffe2a8", K = "#a8420f"; base(T, c, lv); T.rect(9, 26, 26, 6, "#46527a"); T.rect(9, 26, 26, 1, "#8d9bc4"); const r = [9, 10.5, 12][lv]; T.ell(22, 17, r + 1.6, r + 1.6, "#2b2338"); T.ell(22, 17, r, r, K); T.ell(21.6, 16.4, r - 2, r - 2, c); T.ell(20.8, 15.4, r - 5, r - 5, "#ffc25e"); T.ell(20, 14.4, 2.2, 2.2, "#fff7dd");
      T.rect(22 - r - 3, 15, 4, 10, "#5a678f"); T.rect(22 + r - 1, 15, 4, 10, "#5a678f"); if (lv) { T.rect(22 - r - 3, 13, 4, 2, L); T.rect(22 + r - 1, 13, 4, 2, L); } if (lv > 1) { T.rect(19, 1, 6, 3, "#5a678f"); T.rect(20, 0, 4, 1, L); } }),
    sniper: lv => sprite("dp" + lv, 44, 44, T => { const c = "#b56bff", L = "#eed9ff", K = "#5f2ba3"; base(T, c, lv); for (let y = 0; y < 14; y++) T.rect(22 - 4 - y * .5, 18 + y, 8 + Math.floor(y * .5) * 2, 1, y % 4 === 0 ? "#6f7cab" : "#46527a"); T.rect(21, 20, 2, 11, c);
      const h = [12, 15, 17][lv]; for (let y = 0; y < h; y++) { const w = Math.round(6.5 * Math.sin(Math.PI * (y + 1) / (h + 1))); T.rect(22 - w, 18 - h + y, w * 2, 1, K); if (w > 1) T.rect(22 - w + 1, 18 - h + y, w * 2 - 2, 1, c); if (w > 3) T.rect(22 - w + 2, 18 - h + y, 2, 1, L); } if (lv) { T.rect(11, 14, 2, 12, "#5a678f"); T.rect(31, 14, 2, 12, "#5a678f"); T.rect(11, 12, 2, 3, L); T.rect(31, 12, 2, 3, L); } if (lv > 1) { T.rect(6, 19, 2, 11, "#5a678f"); T.rect(36, 19, 2, 11, "#5a678f"); T.rect(6, 17, 2, 3, c); T.rect(36, 17, 2, 3, c); } }) };
  // little pictures for the buttons and the bar along the top
  const bits = (key, rows, pal) => sprite(key, rows[0].length + 2, rows.length + 2, T => rows.forEach((r, y) => [...r].forEach((c, x) => { if (pal[c]) T.px(x + 1, y + 1, pal[c]); })));
  const I = {
    trash: () => bits("trash", ["....rrr....", ".rrrrrrrrr.", "...........", "..rrrrrrr..", "..r.r.r.r..", "..r.r.r.r..", "..r.r.r.r..", "..r.r.r.r..", "..r.r.r.r..", "..rrrrrrr.."], { r: "#ff8fa3" }),
    bolt: () => bits("bolt", ["....yy.", "...yy..", "..yyw..", ".yyyyyy", "...wyy.", "..yy...", ".yy....", ".y....."], { y: "#ffd84d", w: "#fff6c4" }),
    heart: () => bits("heart", [".rr.rr.", "rwrrrrr", "rwrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."], { r: "#ff4d6d", w: "#ffd0d8" }),
    pipe: () => bits("pipe", ["cdc....", "cdcccc.", "cddddc.", "ccccdc.", "...cdc.", "...cdc."], { c: "#5ff5ff", d: "#0b3a4a" }),
    sound: () => bits("sound", ["...c....d", "..cc..d.d", "cccc.d.dd", "cccc.d.dd", "cccc.d.dd", "..cc..d.d", "...c....d"], { c: "#d9f7ff", d: "#37e7ff" }),
    mute: () => bits("mute", ["...c.....", "..cc.r.r.", "cccc.r.r.", "cccc..r..", "cccc.r.r.", "..cc.r.r.", "...c....."], { c: "#7f8fa6", r: "#ff4d6d" }),
    note: () => bits("note", ["...ccc", "...cdc", "...c.c", "...c.c", ".ccc.c", "cccccc", ".cc.cc"], { c: "#d9f7ff", d: "#37e7ff" }),
    noteOff: () => bits("noteOff", ["...ccr", "...crr", "...rrc", "..rr.c", ".rrc.c", "rrcccc", "rcc.cc"], { c: "#7f8fa6", r: "#ff4d6d" }),
    pause: () => bits("pause", ["cc.cc", "cc.cc", "cc.cc", "cc.cc", "cc.cc", "cc.cc"], { c: "#d9f7ff" }),
    play: () => bits("play", ["cc....", "cccc..", "cccccc", "cccccc", "cccc..", "cc...."], { c: "#d9f7ff" })
  };
  // chunky letters for the title
  const FONT = { H: "101101111101101", A: "111101111101101", C: "111100100100111", K: "101101110101101", E: "111100110100111", R: "111101110101101", D: "110101101101110", F: "111100110100100", N: "111101101101101", S: "111100111001111" };
  function words(t, c, hi) { return sprite("t" + t + c, t.length * 16, 24, T => [...t].forEach((L, i) => [...FONT[L]].forEach((b, k) => { if (b === "1") { const x = i * 16 + 1 + (k % 3) * 4, y = 2 + Math.floor(k / 3) * 4; T.rect(x, y, 4, 4, c); if (k < 3 || FONT[L][k - 3] === "0") T.rect(x, y, 4, 1, hi); } }))); }
  const urls = {}, url = c => { const k = c.width + "x" + c.height + c.getContext("2d").getImageData(0, 0, c.width, c.height).data.join(""); return urls[k] || (urls[k] = c.toDataURL()); };
  // an enemy turned to one of 8 directions (0 = facing down), optionally flashed white (gently on the big ones, which get hit constantly)
  const turned = {};
  function bug(type, f, dir, white) {
    const k = type + f + dir + (white ? "w" : ""); if (turned[k]) return turned[k];
    const s = E[type](f), n = Math.ceil(Math.hypot(s.width, s.height)) + 2, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    g.translate(n / 2, n / 2); g.rotate(dir * Math.PI / 4); g.drawImage(s, -s.width / 2, -s.height / 2); if (white) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = type === "boss" ? "rgba(255,255,255,0.14)" : type === "tank" ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.6)"; g.fillRect(0, 0, n, n); }
    return (turned[k] = c);
  }
  // the computer core at the end of the pipe; it goes from blue to yellow to red as it gets hurt
  function core(health) { const m = health > .6 ? 0 : health > .3 ? 1 : 2, c = ["#37e7ff", "#ffd84d", "#ff4d6d"][m], d = ["#0f5f78", "#8a6a10", "#7a1f3d"][m];
    return sprite("core" + m, 72, 34, T => { T.rect(2, 8, 68, 25, "#232a45"); T.rect(2, 8, 68, 2, "#5a678f"); T.rect(2, 10, 2, 23, "#3b4670"); T.rect(68, 10, 2, 23, "#161b30"); for (const x of [7, 60]) for (let i = 0; i < 4; i++) T.rect(x, 14 + i * 4, 5, 2, i % 2 ? d : c); T.ell(36, 19, 17, 17, "#10142a"); T.ell(36, 19, 14.5, 14.5, d); T.ell(36, 19, 10.5, 10.5, c); T.ell(35, 17.5, 6, 6, "#ffffff"); T.rect(35, 2, 2, 6, d); T.rect(18, 18, 6, 2, d); T.rect(48, 18, 6, 2, d); }); }
  return { E, D, I, bug, core, words, url, sprite, INK };
})();
