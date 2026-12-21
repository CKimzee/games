// Treasure Dig training ground: small hand-made gardens that each teach one way of thinking,
// and an exact checker that says, for every hidden square, whether the numbers on show PROVE it's a mole,
// PROVE it's safe, or leave it unknown. (Used to make sure every lesson teaches what it says, and to explain wrong taps.)
//
// A garden is drawn as rows of letters:
//   o  dug (shows its number)       #  hidden, safe       *  hidden mole       F  hidden mole with a flag already on it
const TRAIN = (() => {
  function parse(rows) {
    const grid = rows.map(r => r.replace(/\s+/g, ""));
    const H = grid.length, W = grid[0].length, n = W * H;
    const mine = new Uint8Array(n), open = new Uint8Array(n), flag = new Uint8Array(n);
    grid.forEach((r, y) => [...r].forEach((ch, x) => {
      const c = y * W + x;
      if (ch === "*" || ch === "F") mine[c] = 1;
      if (ch === "F") flag[c] = 1;
      if (ch === "o") open[c] = 1;
    }));
    return { W, H, n, mine, open, flag };
  }
  function neighbors(W, H, c) {
    const x = c % W, y = (c / W) | 0, out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H) out.push(ny * W + nx);
    }
    return out;
  }
  function counts(g) {
    const num = new Int8Array(g.n);
    for (let c = 0; c < g.n; c++) num[c] = neighbors(g.W, g.H, c).filter(d => g.mine[d]).length;
    return num;
  }
  // Exact reasoning: try every way of placing moles on the hidden squares next to a dug number
  // (flags count as moles), keep the ways that fit every number, and see what's the same in all of them.
  // Returns cert[c] = "mole" | "safe" | null for each hidden, unflagged square next to a number.
  function certain(g, num, open, flag) {
    const front = [], idx = new Map();
    for (let c = 0; c < g.n; c++) if (!open[c] && !flag[c] && neighbors(g.W, g.H, c).some(d => open[d])) { idx.set(c, front.length); front.push(c); }
    const cons = [];
    for (let c = 0; c < g.n; c++) if (open[c]) {
      const nb = neighbors(g.W, g.H, c), vars = nb.filter(d => idx.has(d)).map(d => idx.get(d));
      cons.push({ vars, need: num[c] - nb.filter(d => flag[d]).length });
    }
    const byVar = front.map(() => []); cons.forEach((k, i) => k.vars.forEach(v => byVar[v].push(i)));
    const val = new Int8Array(front.length).fill(-1), moleWays = new Array(front.length).fill(0);
    let ways = 0;
    const ok = i => { const k = cons[i]; let m = 0, u = 0; for (const v of k.vars) { if (val[v] === 1) m++; else if (val[v] < 0) u++; } return m <= k.need && m + u >= k.need; };
    (function go(v) {
      if (v === front.length) { ways++; for (let i = 0; i < front.length; i++) if (val[i] === 1) moleWays[i]++; return; }
      for (const b of [0, 1]) { val[v] = b; if (byVar[v].every(ok)) go(v + 1); }
      val[v] = -1;
    })(0);
    const cert = new Map();
    front.forEach((c, i) => cert.set(c, ways === 0 ? null : moleWays[i] === ways ? "mole" : moleWays[i] === 0 ? "safe" : null));
    return { cert, ways };
  }
  // Where each pattern shows up on the board right now (used to light things up and explain them).
  //   B1: a number whose hidden squares (not counting flags) exactly match the moles it still needs
  //   B2: a number whose flags already account for all its moles, with hidden squares left
  //   1-1: a 1 with just two hidden squares, both shared by another 1 that has more hidden squares
  function patterns(g, num, open, flag) {
    const nums = [];
    for (let c = 0; c < g.n; c++) if (open[c] && num[c] > 0) {
      const nb = neighbors(g.W, g.H, c), hid = nb.filter(d => !open[d] && !flag[d]), f = nb.filter(d => flag[d]).length;
      if (hid.length) nums.push({ c, hid, need: num[c] - f, flags: f, n: num[c] });
    }
    const out = { B1: [], B2: [], "1-1": [] };
    nums.forEach(k => { if (k.need > 0 && k.need === k.hid.length) out.B1.push({ focus: [k.c], light: k.hid, targets: k.hid.map(d => [d, "mole"]), k }); });
    nums.forEach(k => { if (k.need === 0 && k.flags > 0) out.B2.push({ focus: [k.c], light: k.hid, targets: k.hid.map(d => [d, "safe"]), k }); });
    for (const P of nums) for (const Q of nums)
      if (P !== Q && P.need === 1 && Q.need === 1 && P.hid.length === 2 && Q.hid.length > 2 && P.hid.every(d => Q.hid.includes(d))) {
        const extra = Q.hid.filter(d => !P.hid.includes(d));
        out["1-1"].push({ focus: [P.c, Q.c], pair: P.hid, light: extra, targets: extra.map(d => [d, "safe"]), P, Q });
      }
    // 1-2: a 1 with just two hidden squares, all inside the hidden squares of a bigger number; when that number's
    //   other hidden squares exactly fit its remaining moles, they're all moles
    out["1-2"] = [];
    for (const P of nums) for (const Q of nums)
      if (P !== Q && P.need === 1 && P.hid.length === 2 && Q.need >= 2 && P.hid.every(d => Q.hid.includes(d)) && Q.hid.length - 2 === Q.need - 1) {
        const extra = Q.hid.filter(d => !P.hid.includes(d));
        out["1-2"].push({ focus: [P.c, Q.c], pair: P.hid, light: extra, targets: extra.map(d => [d, "mole"]), P, Q, moles: true });
      }
    out["1-2+"] = out["1-2"];
    out["1-2R"] = out["1-2"];   // reduction: count each number's flags first, and a 1-2 appears
    // 1-2C (classic): a 1 touching a purple pair AND more; the pair can hold at most one mole (two would be too many for the 1).
    //   A bigger number touching that pair plus extra squares that exactly fit its other moles: they're all moles. Then the
    //   pair must hold exactly one, which is the 1's mole, so the 1's other hidden squares are safe.
    out["1-2C"] = [];
    for (const P of nums) for (const Q of nums) {
      if (P === Q || P.need !== 1 || Q.need < 2) continue;
      const S = P.hid.filter(d => Q.hid.includes(d)); if (S.length < 2 || S.length === P.hid.length) continue;
      const extra = Q.hid.filter(d => !S.includes(d)); if (!extra.length || extra.length !== Q.need - 1) continue;
      const pex = P.hid.filter(d => !S.includes(d));
      out["1-2C"].push({ focus: [P.c, Q.c], purple: S, light: extra, safe: pex, targets: [...extra.map(d => [d, "mole"]), ...pex.map(d => [d, "safe"])], P, Q, classic: true });
    }
    out["1-2C+"] = out["1-2C"];
    // 1-2-1: a 2 between two 1s in a line, each 1 making a 1-2 with it. From the left, the 2's other mole is past the right 1's
    //   side; from the right, past the left 1's side. Then the 2 and both 1s have all their moles, so their other squares are safe.
    out["1-2-1"] = [];
    const sideOf = (P, Q) => { const S = P.hid.filter(d => Q.hid.includes(d)); if (S.length !== 2) return null;
      const X = Q.hid.filter(d => !S.includes(d)); return X.length === 1 ? { P, S, X, pex: P.hid.filter(d => !S.includes(d)) } : null; };
    for (const Bq of nums) {
      if (Bq.need !== 2) continue;
      const bx = Bq.c % g.W, by = (Bq.c / g.W) | 0;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const A = nums.find(k => k.c === (by - dy) * g.W + bx - dx && bx - dx >= 0 && by - dy >= 0), C = nums.find(k => k.c === (by + dy) * g.W + bx + dx && bx + dx < g.W && by + dy < g.H);
        if (!A || !C || A.need !== 1 || C.need !== 1) continue;
        const L1 = sideOf(A, Bq), R1 = sideOf(C, Bq); if (!L1 || !R1 || L1.X[0] === R1.X[0]) continue;
        const moles = [L1.X[0], R1.X[0]], safe = [...new Set([...Bq.hid.filter(d => !moles.includes(d)), ...L1.pex, ...R1.pex])];
        out["1-2-1"].push({ focus: [A.c, Bq.c, C.c], left: L1, right: R1, light: moles, safe, purple: [...new Set([...L1.S, ...R1.S])],
          targets: [...moles.map(d => [d, "mole"]), ...safe.map(d => [d, "safe"])], trio: true });
      }
    }
    // 1-2-2-1: two 2s side by side between two 1s. The 1-2 from the left puts the first 2's other mole over the second 2;
    //   the 2-1 from the right puts the second 2's other mole over the first 2. Then everything else they touch is safe.
    out["1-2-2-1"] = [];
    for (const Q1 of nums) {
      if (Q1.need !== 2) continue;
      const qx = Q1.c % g.W, qy = (Q1.c / g.W) | 0;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const at2 = (k) => { const x = qx + dx * k, y = qy + dy * k; return x >= 0 && y >= 0 && x < g.W && y < g.H ? nums.find(m => m.c === y * g.W + x) : null; };
        const A = at2(-1), Q2 = at2(1), C = at2(2);
        if (!A || !Q2 || !C || A.need !== 1 || Q2.need !== 2 || C.need !== 1) continue;
        const L1 = sideOf(A, Q1), R1 = sideOf(C, Q2); if (!L1 || !R1 || L1.X[0] === R1.X[0]) continue;
        const moles = [L1.X[0], R1.X[0]];
        const safe = [...new Set([...A.hid, ...Q1.hid, ...Q2.hid, ...C.hid].filter(d => !moles.includes(d)))];
        out["1-2-2-1"].push({ focus: [A.c, Q1.c, Q2.c, C.c], left: L1, right: R1, light: moles, safe, purple: [...new Set([...L1.S, ...R1.S])],
          targets: [...moles.map(d => [d, "mole"]), ...safe.map(d => [d, "safe"])], trio: true, Q1, Q2 });
      }
    }   // the same idea with a bigger number and more red squares   // 1-2+ is the same idea with a bigger number and more extra squares
    out["1-1+"] = out["1-1"];
    out["1-1R"] = out["1-1"];   // reduction: numbers count only the moles they still need (flags already found), so a 2 with a flag acts like a 1   // 1-1+ is the same idea; its lessons use gardens where the second 1 has several extra squares
    return out;
  }
  return { parse, neighbors, counts, certain, patterns };
})();

// ---------- the lessons ----------
// Gardens found by a search (tools/train-gardens.js: random small gardens, kept only when the exact checker
// proves exactly the squares the lesson's pattern finds, nothing more). Guided gardens hold the pattern in one spot.
const LESSONS = [
  { id: "B1", icon: "1️⃣", flagOnly: true, name: "B1 · Nowhere else to hide",
    idea: "If a number touches exactly as many hidden squares as its value, every one of those squares is a mole.",
    guided: ["**###", "oo*#*", "ooo*#", "oo###", "oo*#*"], practice: [["oo*###", "ooo###", "ooo*##", "ooo#*#", "ooo#*#", "oo**##"], ["###*###", "#*ooo*#", "*oooo*#", "#oooo*#", "###*###", "**##*##"]] },
  { id: "B2", icon: "2️⃣", name: "B2 · All found already",
    idea: "If a number already touches as many flags as its value, every other hidden square around it is safe.",
    guided: ["ooFF#", "oooo#", "oooo*", "oooo#", "ooF##"], practice: [["oooooo", "oooooo", "#Foooo", "#FFFF#", "###**#", "##*##*"], ["##ooooF", "#Fooooo", "#Fooooo", "#FFFooo", "#**oooo", "###oooo"]],
    digOnly: true, chain: true },
  { id: "1-1", icon: "🔗", digOnly: true, name: "1-1 · Two 1s share a pair",
    idea: "When one 1 has just two hidden squares and a neighboring 1 touches both of them, the second 1's mole is in that pair, so its other hidden squares are safe.",
    guided: ["**###", "#*o##", "oooo#", "oooo*", "oooo#"], practice: [["*##*##", "ooo*#*", "ooo##*", "ooo###", "ooo*##", "ooo###"], ["#***###", "####*##", "**oooo#", "##oooo#", "##oooo*", "#*oooo#"]] },
  { id: "1-1+", icon: "➕", digOnly: true, name: "1-1+ · Lots of extra squares",
    idea: "Just like 1-1, but the second 1 touches several extra squares, even around a corner. Its mole is still in the shared pair, so every extra square is safe.",
    guided: ["####*#", "#o*###", "#ooo##", "#ooo##", "#*##*#"],
    practice: [["oo###*", "oo**##", "#*ooo#", "###oo#", "*#*oo*", "*#####"], ["##*####", "#*#*o##", "##oooo*", "#*oooo*", "**oooo#", "####*##"]],
    // a note shown at the top of a practice garden, before the usual instructions
    notes: [null, "A small twist on the same idea. Can you spot it?"] },
  { id: "1-2", icon: "🎯", flagOnly: true, name: "1-2 · The second mole",
    idea: "When a 1's two hidden squares are both touched by a 2 that has just one more hidden square, the 2's first mole is in the 1's pair, so its second mole must be in that extra square.",
    guided: ["#####*", "*##*#*", "##oooo", "#**ooo", "###ooo"],
    practice: [["#*####", "#**###", "###***", "#**#*o", "ooooo#", "ooooo*"], ["#######", "##*###*", "#oooo*#", "*oooo*#", "*oooo#*", "#oooo**"]] },
  { id: "1-2+", icon: "🏹", flagOnly: true, name: "1-2+ · Fill every spot",
    idea: "Like 1-2, but with a bigger number. Its first mole is in the 1's pair; if its other hidden squares exactly fit the moles it still needs, they're all moles.",
    guided: ["######", "##o*#*", "*oooo*", "##ooo*", "*o#*##"],
    practice: [["##***#", "*#oo##", "#*oo*#", "*#oooo", "*##ooo", "##*ooo"], ["##**ooo", "#**#ooo", "#*ooooo", "#oooo*#", "***#*##", "#######"]] },
  { id: "1-2C", icon: "💜", name: "1-2C · Can't both be moles",
    idea: "If a 1 touches two squares (and more), those two can't both be moles. So a 2 touching that pair plus one more square must have a mole in that extra square.",
    guided: ["###**#", "*oooo#", "*oooo#", "#oooo*", "*#*###"],
    practice: [["###*##", "*#ooo*", "**ooo*", "#*ooo#", "*#ooo#", "###*##"], ["*#**##*", "##oooo#", "#*oooo*", "#ooooo*", "*#*##*#", "#######"]] },
  { id: "1-2C+", icon: "🔮", name: "1-2C+ · Can't both, bigger number",
    idea: "Like 1-2C, but with a bigger number. The purple pair holds one mole at most, so if the number's other hidden squares exactly fit the moles it still needs, they're all moles.",
    guided: ["####**", "##ooo*", "#*ooo*", "oo##*#", "oo*#*#"],
    practice: [["####*oo", "*####oo", "###oo#*", "##*oo*#", "*##oo##", "#****##"], ["#*#**##", "#**o**#", "*#oo#oo", "#*ooooo", "##oo*oo", "*#*##oo"]] },
  { id: "1-2-1", icon: "🧩", name: "1-2-1 · Two 1-2s at once",
    idea: "A 2 between two 1s is just two 1-2 patterns: one from each side. The squares past each 1 (next to the 2) are moles, and every other square they touch is safe.",
    guided: ["*#*####", "##*#*##", "#ooooo#", "*ooooo*", "###*###"],
    practice: [["*##**#", "#*ooo#", "##ooo*", "##ooo#", "#*ooo*", "##ooo#", "#*#**#"], ["o##*###", "*ooooo#", "*ooooo*", "##*#*##", "#######", "#######"]] },
  { id: "1-2-2-1", icon: "🪞", name: "1-2-2-1 · Two 1-2s facing each other",
    idea: "Two 2s between two 1s: a 1-2 from the left and a 2-1 from the right. The squares next to the two 2s are moles, and every other square they touch is safe.",
    guided: ["####*###", "###**##*", "*oooooo*", "#oooooo#", "##*##*##"],
    practice: [["###*##", "###oo#", "###oo*", "##*oo#", "##*oo#", "#*#oo*", "#*#oo#", "####*#"], ["***###*#", "**#**#*#", "#oooooo#", "*oooooo*", "###**###", "*#######"]] },
  { id: "1-1R", icon: "➖", digOnly: true, name: "1-1R · Count the flags first",
    idea: "A number that already touches flags only needs the rest: a 2 with one flag acts like a 1. Shrink the numbers first, and a 1-1 can appear.",
    guided: ["#*##*#", "#ooooF", "#ooooo", "*ooooo", "#oFooo"],
    practice: [["#ooooo", "*ooooo", "#oFFoo", "#**#*#", "#*##*#", "###*#*"], ["ooooooo", "ooooooo", "ooooFoo", "oooFFoo", "oooF#*#", "ooFF###"]] },
  { id: "1-2R", icon: "✂️", flagOnly: true, name: "1-2R · Shrink, then 1-2",
    idea: "Count the flags first: a 2 with one flag acts like a 1, and a 3 with one flag acts like a 2. Shrink the numbers, and a 1-2 can appear.",
    guided: ["##*###", "Fooo##", "Fooo##", "oooo*#", "#**##*"],
    practice: [["######", "#**###", "ooF###", "ooFo##", "ooo**#", "ooo###"], ["###oooo", "*#*oooo", "##FFooo", "#*Foooo", "#*ooooo", "##ooooo"]] },
];
if (typeof module !== "undefined") module.exports = { TRAIN, LESSONS };
