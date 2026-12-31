// the board: circuit floor, the data pipe, empty sockets, the way in and the computer core at the end
const SCENE = (() => {
let sd = 5; const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function board(M, side) {   // side: turned to run left to right
  sd = 5; const W = side ? 560 : 360, H = side ? 360 : 560, where = (M, d, o) => { const [x, y] = TD.where(M, d, o); return side ? [y, x] : [x, y]; }, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), w, h); };
  R(0, 0, W, H, "#0e1230"); for (let y = 0; y < H; y += 20) for (let x = 0; x < W; x += 20) if ((x + y) / 20 % 2) R(x, y, 20, 20, "#10153a");
  for (let i = 0; i < 46; i++) { let x = Math.floor(rnd() * W / 10) * 10, y = Math.floor(rnd() * H / 10) * 10, k = rnd() < .5 ? "#1c2a5e" : "#2a1f5c"; R(x - 1, y - 1, 4, 4, k); for (let s = 0; s < 3; s++) { const L = (2 + Math.floor(rnd() * 5)) * 10, dir = Math.floor(rnd() * 4), dx = [1, 0, -1, 0][dir], dy = [0, 1, 0, -1][dir]; for (let q = 0; q <= L; q++) R(x + dx * q, y + dy * q, 2, 2, k); x += dx * L; y += dy * L; } R(x - 1, y - 1, 4, 4, k); R(x, y, 2, 2, "#3f5fb0"); }
  // distance to the road, so the pipe's edges are crisp pixels
  const P = []; for (let d = -40; d <= M.length + 40; d += .5) P.push([...where(M, d, 0), d]);
  const grid = new Map(); P.forEach(p => { const k = (p[0] >> 4) + "," + (p[1] >> 4); (grid.get(k) || grid.set(k, []).get(k)).push(p); });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let b = 1e9, at = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const p of grid.get(((x >> 4) + i) + "," + ((y >> 4) + j)) || []) { const e = (p[0] - x - .5) ** 2 + (p[1] - y - .5) ** 2; if (e < b) { b = e; at = p[2]; } } b = Math.sqrt(b);
    if (b < 33) { const k = b > 31.5 ? "#0a0a18" : b > 28.5 ? "#1f8f9c" : b > 27 ? "#5ff5ff" : b > 25 ? "#0b3a4a" : ((at % 24) + 24) % 24 < 1.5 ? "#0c3444" : "#082330"; R(x, y, 1, 1, k); } }
  // streams of ones and zeros
  for (let d = 6; d < M.length; d += 12) for (const o of [-15, -5, 5, 15]) if (rnd() < .55) { const [x, y] = where(M, d + rnd() * 6, o), k = rnd() < .25 ? "#1f7f86" : "#0f4a57"; if (rnd() < .5) R(x, y - 2, 1, 5, k); else { R(x - 1, y - 2, 3, 1, k); R(x - 1, y + 2, 3, 1, k); R(x - 1, y - 1, 1, 3, k); R(x + 1, y - 1, 1, 3, k); } }
  return c;
}
function socket(g, x, y) { const R = (a, b, w, h, k) => { g.fillStyle = k; g.fillRect(Math.round(x + a), Math.round(y + b), w, h); }; R(-19, -19, 38, 38, "#141a3a"); for (const [a, b] of [[-19, -19], [11, -19], [-19, 17], [11, 17]]) R(a, b, 8, 2, "#5b6fc4"); for (const [a, b] of [[-19, -19], [17, -19], [-19, 11], [17, 11]]) R(a, b, 2, 8, "#5b6fc4"); R(-6, -1, 12, 2, "#8ea2f5"); R(-1, -6, 2, 12, "#8ea2f5"); }
return { board, socket };
})();
