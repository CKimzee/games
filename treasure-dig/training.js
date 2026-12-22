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
  // Exact reasoning: try every way of placing moles on the hidden squares next to a dug number
  // (flags count as moles), keep the ways that fit every number, and see what's the same in all of them.
  // With molesLeft (the moles not yet flagged), the count must fit too, and hidden squares away from every number
  // are included: if the count leaves no moles (or only moles) for them, that's certain as well.
  // Returns cert[c] = "mole" | "safe" | null for each hidden, unflagged square it could judge.
  function certain(g, num, open, flag, molesLeft = null) {
    const front = [], idx = new Map();
    for (let c = 0; c < g.n; c++) if (!open[c] && !flag[c] && neighbors(g.W, g.H, c).some(d => open[d])) { idx.set(c, front.length); front.push(c); }
    const inner = []; if (molesLeft !== null) for (let c = 0; c < g.n; c++) if (!open[c] && !flag[c] && !idx.has(c)) inner.push(c);
    const cons = [];
    for (let c = 0; c < g.n; c++) if (open[c]) {
      const nb = neighbors(g.W, g.H, c), vars = nb.filter(d => idx.has(d)).map(d => idx.get(d));
      cons.push({ vars, need: num[c] - nb.filter(d => flag[d]).length });
    }
    const byVar = front.map(() => []); cons.forEach((k, i) => k.vars.forEach(v => byVar[v].push(i)));
    const val = new Int8Array(front.length).fill(-1);
    const waysK = new Map(), moleK = new Map();   // by how many moles the frontier holds
    let ones = 0;
    const ok = i => { const k = cons[i]; let m = 0, u = 0; for (const v of k.vars) { if (val[v] === 1) m++; else if (val[v] < 0) u++; } return m <= k.need && m + u >= k.need; };
    (function go(v) {
      if (molesLeft !== null && ones > molesLeft) return;
      if (v === front.length) {
        waysK.set(ones, (waysK.get(ones) || 0) + 1);
        if (!moleK.has(ones)) moleK.set(ones, new Array(front.length).fill(0));
        const mk = moleK.get(ones); for (let i = 0; i < front.length; i++) if (val[i] === 1) mk[i]++;
        return;
      }
      for (const b of [0, 1]) { val[v] = b; ones += b; if (byVar[v].every(ok)) go(v + 1); ones -= b; }
      val[v] = -1;
    })(0);
    const good = [...waysK.keys()].filter(k => molesLeft === null || (molesLeft - k >= 0 && molesLeft - k <= inner.length));
    const ways = good.reduce((a, k) => a + waysK.get(k), 0);
    const cert = new Map();
    front.forEach((c, i) => { const m = good.reduce((a, k) => a + moleK.get(k)[i], 0); cert.set(c, ways === 0 ? null : m === ways ? "mole" : m === 0 ? "safe" : null); });
    if (molesLeft !== null && inner.length) {
      const allNone = good.length && good.every(k => molesLeft - k === 0), allFull = good.length && good.every(k => molesLeft - k === inner.length);
      inner.forEach(c => cert.set(c, allNone ? "safe" : allFull ? "mole" : null));
    }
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
  {"id":"1-2-1R","icon":"🧩","name":"1-2-1R · Shrink, then 1-2-1","idea":"Count the flags first: a 2-3-2 with a flag under the middle shrinks into a 1-2-1, and the 1-2-1 trick does the rest.","steps":[{"lit":{"gold":["A","B","C"],"ring":["F"]},"text":"Count the flags first. Both {A}s touch the flag 🚩, so each acts like a 1. The {B} touches it too, so it acts like a 2."},{"lit":{"gold":["A","B","C"],"red":["r"]},"text":"So {A}-{B}-{C} is really a 1-2-1! From each side, a 1-2 puts a mole past the middle number (red)."},{"lit":{"gold":["A","B","C"],"red":["r"]},"pulse":true,"text":"Flag both red squares 🚩 (tap 🚩 Flag at the bottom, or press and hold)."}],"bonus":{"lit":{"gold":["A","B","C"],"blue":["g"]},"text":"Yes! Now all three numbers have all their moles, so the blue squares are safe. Dig them ⛏️."},"hint":{"lit":{"gold":["A","B","C"],"ring":["F"],"red":["r"],"blue":["g"]},"text":"Count the flags: the 2s act like 1s and the 3 acts like a 2. That makes a 1-2-1, so the red squares are moles and the blue squares are safe."},"guided":{"rows":["##*#*##","#ooooo#","*ooFoo*","#*#*###","#######"],"roles":{"g":[1,3,5],"r":[2,4],"A":[9],"B":[10],"C":[11],"F":[17]}},"practice":[{"rows":["####*##","###**#*","###**#o","*ooFoo*","oooooo*","##*#*##"],"roles":{"g":[36,38,40],"r":[37,39],"A":[32],"B":[31],"C":[30],"F":[24]}},{"rows":["#*#*#*","*oo###","ooo*#*","#Fo###","#oo*##","*oo###","##o*##"],"roles":{"g":[9,21,33],"r":[15,27],"A":[26],"B":[20],"C":[14],"F":[19]}}]},
  {"id":"H1","icon":"🕳️","digOnly":true,"name":"H1 · A notch","idea":"A 1 poking into the grass (a notch) can share its hidden squares with another 1. If one 1's two squares are all touched by the other, the other's remaining squares are safe.","steps":[{"lit":{"gold":["B"],"yellow":["y"]},"text":"Look at the lower 1. It touches just the two yellow squares, so one of them is a mole."},{"lit":{"gold":["A"],"yellow":["y"],"blue":["g"]},"text":"Now the other 1. It touches the same two yellow squares, plus the blue ones."},{"lit":{"gold":["A","B"],"yellow":["y"],"blue":["g"]},"pulse":true,"text":"Its one mole is already in the yellow pair, so every blue square is safe. Dig them ⛏️."}],"hint":{"lit":{"gold":["A","B"],"yellow":["y"],"blue":["g"]},"text":"One 1 touches only the yellow pair, so the pair holds its mole. The other 1 touches that pair too, so its blue squares are safe."},"guided":{"rows":["**#*##","######","#####*","#*o#*o","ooooo#","ooooo*"],"roles":{"g":[13,14,15],"y":[19,21],"A":[20],"B":[26]}},"practice":[{"rows":["*ooooo","#ooooo","o#*o#*","*#####","###*##","######"],"roles":{"g":[20,21,22],"y":[14,16],"A":[15],"B":[9]}},{"rows":["*##**oo","*####oo","##*#ooo","####*oo","##*##oo","###*o*#"],"roles":{"g":[10,17,24],"y":[11,25],"A":[18],"B":[19]}}]},
  {"id":"H2","icon":"🕳️","digOnly":true,"name":"H2 · A notch (another shape)","idea":"A 1 poking into the grass (a notch) can share its hidden squares with another 1. If one 1's two squares are all touched by the other, the other's remaining squares are safe.","steps":[{"lit":{"gold":["B"],"yellow":["y"]},"text":"Look at the lower 1. It touches just the two yellow squares, so one of them is a mole."},{"lit":{"gold":["A"],"yellow":["y"],"blue":["g"]},"text":"Now the other 1. It touches the same two yellow squares, plus the blue ones."},{"lit":{"gold":["A","B"],"yellow":["y"],"blue":["g"]},"pulse":true,"text":"Its one mole is already in the yellow pair, so every blue square is safe. Dig them ⛏️."}],"hint":{"lit":{"gold":["A","B"],"yellow":["y"],"blue":["g"]},"text":"One 1 touches only the yellow pair, so the pair holds its mole. The other 1 touches that pair too, so its blue squares are safe."},"guided":{"rows":["##*###","#####*","#*ooo#","o#*o#*","#ooooo","*ooooo"],"roles":{"g":[8,9,10],"A":[15],"y":[20,22],"B":[21]}},"practice":[{"rows":["*#o*##","ooooo#","ooooo*","#*o#*#","*ooo##","####*#"],"roles":{"g":[31,32,33],"A":[26],"y":[19,21],"B":[20]}},{"rows":["#*#**oo","#*#o#oo","###oooo","###o*oo","*##*#oo","#*##o#*"],"roles":{"g":[9,16,23],"A":[17],"y":[11,25],"B":[18]}}]},
  {"id":"H3","icon":"🕳️","digOnly":true,"name":"H3 · A notch (another shape)","idea":"A 1 poking into the grass (a notch) can share its hidden squares with another 1. If one 1's two squares are all touched by the other, the other's remaining squares are safe.","steps":[{"lit":{"gold":["B"],"yellow":["y"]},"text":"Look at the lower 1. It touches just the two yellow squares, so one of them is a mole."},{"lit":{"gold":["A"],"yellow":["y"],"blue":["g"]},"text":"Now the other 1. It touches the same two yellow squares, plus the blue ones."},{"lit":{"gold":["A","B"],"yellow":["y"],"blue":["g"]},"pulse":true,"text":"Its one mole is already in the yellow pair, so every blue square is safe. Dig them ⛏️."}],"hint":{"lit":{"gold":["A","B"],"yellow":["y"],"blue":["g"]},"text":"One 1 touches only the yellow pair, so the pair holds its mole. The other 1 touches that pair too, so its blue squares are safe."},"notes":[null,"Look for the notch: a 1 whose only hidden squares are two that another 1 also touches."],"guided":{"rows":["#*###*","##o###","#*ooo#","o*#o*#","*ooooo","#ooooo"],"roles":{"g":[9,10,11,17],"A":[16],"y":[22,23],"B":[28]}},"practice":[{"rows":["*ooooo","#ooooo","o*#o*#","*#ooo*","####o#","#***##"],"roles":{"g":[19,25,26,27],"A":[20],"y":[13,14],"B":[8]}},{"rows":["##*#o*#","###*#oo","**oo*oo","*##oooo","###o#oo","*###*oo"],"roles":{"g":[23,30,37,38],"A":[31],"y":[32,39],"B":[33]}}]},
  {"id":"T1","icon":"🔺","digOnly":true,"name":"T1 · A triangle of three","idea":"Like a notch, but with three shared squares in a triangle: if one 1's three hidden squares are all touched by another 1, the other's remaining squares are safe.","steps":[{"lit":{"gold":["B"],"yellow":["y"]},"text":"Look at the lower 1. It touches the three yellow squares, so they hold one mole."},{"lit":{"gold":["A"],"yellow":["y"],"blue":["g"]},"text":"Now the upper 1. It touches all three yellow squares, plus the blue ones."},{"lit":{"gold":["A","B"],"yellow":["y"],"blue":["g"]},"pulse":true,"text":"Its one mole is already among the yellow squares, so the blue squares are safe. Dig them ⛏️."}],"hint":{"lit":{"gold":["A","B"],"yellow":["y"],"blue":["g"]},"text":"One 1's only hidden squares are the three yellow ones, so they hold its mole. The other 1 touches all three too, so its blue squares are safe."},"guided":{"rows":["*#####","##*o#*","#*#ooo","##oooo","##*ooo","###ooo"],"roles":{"g":[2,3,4],"y":[8,10,14],"A":[9],"B":[15]}},"practice":[{"rows":["###*##","##ooo#","#*oooo","##ooo*","##*#o#","######"],"roles":{"g":[33,34,35],"y":[23,27,29],"A":[28],"B":[22]}},{"rows":["##*#o*#","##oooo*","###ooo#","*#*ooo#","*##*##*","*####*#"],"roles":{"g":[1,8,15],"y":[2,3,16],"A":[9],"B":[10]}}]},
  {"id":"T2","icon":"🔺","name":"T2 · Triangle, at most one","idea":"Three squares that all touch a 1 hold one mole at most. If a 2 touches them plus one more square, that square is a mole.","steps":[{"lit":{"gold":["A"],"purple":["p"]},"text":"Look at the purple squares. They all touch the 1, so they hold one mole at most."},{"lit":{"gold":["B"],"purple":["p"],"red":["r"]},"text":"Now the 2. It touches the purple squares plus one more (red)."},{"lit":{"gold":["A","B"],"purple":["p"],"red":["r"]},"pulse":true,"text":"The purple squares give it one mole at most, so its other mole must be the red square. Flag it 🚩 (tap 🚩 Flag at the bottom, or press and hold)."}],"bonus":{"lit":{"gold":["A"],"purple":["p"],"blue":["g"]},"text":"Yes! With the red mole flagged, the 2 needs exactly one more from the purple squares. That's the 1's mole, so the 1's blue squares are safe. Dig them ⛏️."},"hint":{"lit":{"gold":["A","B"],"purple":["p"],"red":["r"],"blue":["g"]},"text":"The purple squares hold one mole at most (they all touch the 1). So the 2's other mole is the red square, and then the 1's blue squares are safe."},"guided":{"rows":["######","#o#**#","*ooo*#","*ooo##","#ooo*#","##*##*"],"roles":{"g":[0,1,2],"p":[6,8,12],"A":[7],"B":[13],"r":[18]}},"practice":[{"rows":["###*##","##ooo#","#*ooo*","##ooo*","##*#o#","######"],"roles":{"g":[33,34,35],"p":[23,27,29],"A":[28],"B":[22],"r":[17]}},{"rows":["###**##","#ooooo#","#*oooo*","##oooo#","##*##*#","#*##*#*"],"roles":{"g":[0,7,14],"p":[1,2,15],"A":[8],"B":[9],"r":[3]}}]},
  {"id":"T3","icon":"🔺","name":"T3 · Triangle, at most two","idea":"Three squares that all touch a 2 hold two moles at most. If a 3 touches them plus one more square, that square is a mole.","steps":[{"lit":{"gold":["A"],"purple":["p"]},"text":"Look at the purple squares. They all touch the 2, so they hold two moles at most."},{"lit":{"gold":["B"],"purple":["p"],"red":["r"]},"text":"Now the 3. It touches the purple squares plus one more (red)."},{"lit":{"gold":["A","B"],"purple":["p"],"red":["r"]},"pulse":true,"text":"The purple squares give it two moles at most, so its third mole must be the red square. Flag it 🚩 (tap 🚩 Flag at the bottom, or press and hold)."}],"bonus":{"lit":{"gold":["A"],"purple":["p"],"blue":["g"]},"text":"Yes! With the red mole flagged, the 3 needs exactly two more from the purple squares. Those are the 2's moles, so the 2's blue squares are safe. Dig them ⛏️."},"hint":{"lit":{"gold":["A","B"],"purple":["p"],"red":["r"],"blue":["g"]},"text":"The purple squares hold two moles at most (they all touch the 2). So the 3's third mole is the red square, and then the 2's blue squares are safe."},"guided":{"rows":["######","***o*#","*##ooo","##*ooo","##*ooo","**#o#*"],"roles":{"g":[2,3,4],"p":[8,10,14],"A":[9],"B":[15],"r":[20]}},"practice":[{"rows":["#*##*#","##ooo#","**ooo*","#*ooo#","**o#*#","#####*"],"roles":{"g":[31,32,33],"p":[19,25,27],"A":[26],"B":[20],"r":[13]}},{"rows":["###*###","*######","###**##","##ooooo","##*ooo*","*##ooo#"],"roles":{"g":[15,22,29],"p":[16,17,30],"A":[23],"B":[24],"r":[18]}}]},
  {"id":"T4","icon":"🔺","name":"T4 · Triangle, two left over","idea":"Three squares that all touch a 2 hold two moles at most. A 4 touching them plus two more squares needs both of those to be moles.","steps":[{"lit":{"gold":["A"],"purple":["p"]},"text":"Look at the purple squares. They all touch the 2, so they hold two moles at most."},{"lit":{"gold":["B"],"purple":["p"],"red":["r"]},"text":"Now the 4. It touches the purple squares plus two more (red)."},{"lit":{"gold":["A","B"],"purple":["p"],"red":["r"]},"pulse":true,"text":"The purple squares give it two moles at most, so its other two moles must be the red squares. Flag them 🚩 (tap 🚩 Flag at the bottom, or press and hold)."}],"bonus":{"lit":{"gold":["A"],"purple":["p"],"blue":["g"]},"text":"Yes! With the red moles flagged, the 4 needs exactly two from the purple squares. Those are the 2's moles, so the 2's blue squares are safe. Dig them ⛏️."},"hint":{"lit":{"gold":["A","B"],"purple":["p"],"red":["r"],"blue":["g"]},"text":"The purple squares hold two moles at most (they all touch the 2). So the 4's other two moles are the red squares, and then the 2's blue squares are safe."},"guided":{"rows":["#*#**#","#ooo##","#*o*#*","*#ooo#","oo#***","oo*###"],"roles":{"g":[0,6,12],"p":[1,2,13],"r":[3,15],"A":[7],"B":[8]}},"practice":[{"rows":["#**#*#","o*#o**","#ooo##","*#*o*#","#*ooo#","##**##"],"roles":{"g":[23,29,35],"p":[22,33,34],"r":[20,32],"A":[28],"B":[27]}},{"rows":["#**###*","###*o##","#*o*o*#","#*ooo#*","#*o#*oo","#####oo"],"roles":{"g":[36,37,38],"p":[22,29,31],"r":[15,17],"A":[30],"B":[23]}}]},
  {"id":"T5","icon":"🔺","name":"T5 · Triangle, around a corner","idea":"Two squares that both touch a 1 hold one mole at most. A 2 touching them plus one more square needs that square to be a mole.","steps":[{"lit":{"gold":["A"],"purple":["p"]},"text":"Look at the purple squares. They both touch the 1, so they hold one mole at most."},{"lit":{"gold":["B"],"purple":["p"],"red":["r"]},"text":"Now the 2 between them. It touches both purple squares plus one more (red)."},{"lit":{"gold":["A","B"],"purple":["p"],"red":["r"]},"pulse":true,"text":"The purple squares give it one mole at most, so its other mole must be the red square. Flag it 🚩 (tap 🚩 Flag at the bottom, or press and hold)."}],"bonus":{"lit":{"gold":["A"],"purple":["p"],"blue":["g"]},"text":"Yes! With the red mole flagged, the 2 needs exactly one more from the purple squares. That's the 1's mole, so the 1's blue squares are safe. Dig them ⛏️."},"hint":{"lit":{"gold":["A","B"],"purple":["p"],"red":["r"],"blue":["g"]},"text":"The purple squares hold one mole at most (both touch the 1). So the 2's other mole is the red square, and then the 1's blue squares are safe."},"guided":{"rows":["*###*#","*ooo##","#*o#**","#*ooo#","*oooo*","###*##"],"roles":{"g":[1,2,3],"A":[8],"p":[13,15],"B":[14],"r":[19]}},"practice":[{"rows":["##*###","*oooo*","#*ooo#","*#o*##","#ooo*#","*#####"],"roles":{"g":[31,32,33],"A":[26],"p":[19,21],"B":[20],"r":[13]}},{"rows":["*####**","#o**o##","*oooo##","#oo#o##","#oo**##","#**####"],"roles":{"g":[12,19,26],"A":[18],"p":[10,24],"B":[17],"r":[9]}}]},
  {"id":"1-3-1C","icon":"📐","name":"1-3-1 corner","idea":"Two pairs, each touching a 1, hold one mole each at most. A 3 at the corner touching both pairs plus a corner square needs that corner to be a mole.","steps":[{"lit":{"gold":["A"],"purple":["p"]},"text":"Look at the purple squares. They both touch this 1, so they hold one mole at most."},{"lit":{"gold":["C"],"orange":["q"]},"text":"Now the orange squares. They both touch the other 1, so they hold one mole at most too."},{"lit":{"gold":["B"],"purple":["p"],"orange":["q"],"red":["r"]},"text":"Now the 3. Purple and orange can give it two moles at most, so its third mole must be the red corner square."},{"lit":{"gold":["A","B","C"],"purple":["p"],"orange":["q"],"red":["r"]},"pulse":true,"text":"Flag the red corner 🚩 (tap 🚩 Flag at the bottom, or press and hold)."}],"bonus":{"lit":{"gold":["A","C"],"purple":["p"],"orange":["q"],"blue":["g"]},"text":"Yes! The 3 still needs two more: one in purple, one in orange. Those are the two 1s' moles, so their blue squares are safe. Dig them ⛏️."},"hint":{"lit":{"gold":["A","B","C"],"purple":["p"],"orange":["q"],"red":["r"],"blue":["g"]},"text":"Purple and orange each hold one mole at most (each touches a 1). The 3 needs three, so the red corner is a mole; then each pair holds exactly one, and the 1s' blue squares are safe."},"guided":{"rows":["###*#**","*oooo*#","#oooo#*","#oooo##","*oooo**","##**###","#*####*"],"roles":{"g":[2,26],"p":[3,4],"r":[5],"A":[10],"B":[11],"q":[12,19],"C":[18]}},"practice":[{"rows":["#*#*##*","####*##","#*oooo#","##oooo*","##oooo#","#*oooo#","#**##**"],"roles":{"g":[22,46],"p":[44,45],"r":[43],"A":[38],"B":[37],"q":[29,36],"C":[30]}},{"rows":["*#*####","#oooo*#","*oooo*#","#oooo##","#oooo*#","#*##***","###**##"],"roles":{"g":[3,21],"p":[7,14],"r":[0],"A":[15],"B":[8],"q":[1,2],"C":[9]}}]},
  {"id":"2-2-2C","icon":"📐","digOnly":true,"name":"2-2-2 corner","idea":"A 2 with a flag needs one more; if its only hidden squares are a pair, that pair holds at least one mole. Two such pairs already give a corner 2 both its moles, so its corner square is safe.","steps":[{"lit":{"gold":["A"],"ring":["F"],"purple":["p"]},"text":"Look at the purple squares. This 2 already has a flag 🚩, so it needs one more, and purple is all it has left. If both purple squares were empty, it couldn't reach 2, so purple holds at least one mole."},{"lit":{"gold":["C"],"ring":["F"],"orange":["q"]},"text":"The same with the orange squares: the other 2 has a flag and needs one more from orange. So orange holds at least one mole too."},{"lit":{"gold":["B"],"purple":["p"],"orange":["q"],"blue":["g"]},"pulse":true,"text":"Now the corner 2. Purple and orange already give it at least two moles, which is all it needs. So the corner square (blue) is safe. Dig it ⛏️."}],"hint":{"lit":{"gold":["A","B","C"],"ring":["F"],"purple":["p"],"orange":["q"],"blue":["g"]},"text":"Purple and orange each hold at least one mole (each is all that's left for a 2 with a flag). That's already two for the corner 2, so its blue square is safe."},"guided":{"rows":["##F*##*","*oooo*#","#oooo#*","#ooooF#","*oooo**","##**###","#*####*"],"roles":{"F":[2,26],"p":[3,4],"g":[5],"A":[10],"B":[11],"q":[12,19],"C":[18]}},"practice":[{"rows":["#*#*##*","####*##","#*oooo#","#Foooo*","##oooo#","#*oooo#","##*#F**"],"roles":{"F":[22,46],"p":[44,45],"g":[43],"A":[38],"B":[37],"q":[29,36],"C":[30]}},{"rows":["##*F###","#oooo*#","*oooo*#","Foooo##","#oooo*#","#*##***","###**##"],"roles":{"F":[3,21],"p":[7,14],"g":[0],"A":[15],"B":[8],"q":[1,2],"C":[9]}}]},
  {"id":"1>2<1","icon":"🎀","digOnly":true,"name":"1>2<1 · One from each side","idea":"Two pairs, each touching a 1, hold one mole each at most. A 2 whose only hidden squares are those two pairs needs exactly one from each, and then the 1s' other squares are safe.","steps":[{"lit":{"gold":["A"],"purple":["p"]},"text":"Look at the purple squares. They both touch the top 1, so they hold one mole at most."},{"lit":{"gold":["C"],"orange":["q"]},"text":"The orange squares both touch the bottom 1, so they hold one mole at most too."},{"lit":{"gold":["B"],"purple":["p"],"orange":["q"]},"text":"Now the 2. Its only hidden squares are purple and orange, and each gives one mole at most. To reach 2, each must hold exactly one!"},{"lit":{"gold":["A","C"],"purple":["p"],"orange":["q"],"blue":["g"]},"pulse":true,"text":"So the purple mole is the top 1's mole, and the orange mole is the bottom 1's. Every other square around the 1s (blue) is safe. Dig them ⛏️."}],"hint":{"lit":{"gold":["A","B","C"],"purple":["p"],"orange":["q"],"blue":["g"]},"text":"Purple and orange each hold one mole at most (each touches a 1). The 2 needs two, so each holds exactly one, and the 1s' blue squares are safe."},"guided":{"rows":["##o*#*","##*oo#","###oo#","*##o*#","##*oo#","#*#oo*","###oo#","#**###"],"roles":{"g":[11,17,41],"A":[16],"p":[22,23],"B":[28],"q":[29,35],"C":[34]}},"practice":[{"rows":["####**#*","###*###o","#ooo*oo#","*oooooo*","##*##*##","###**##*"],"roles":{"g":[9,13,14],"A":[21],"p":[12,20],"B":[19],"q":[10,11],"C":[18]}},{"rows":["##*##*","#oo###","#oo###","#*o#*#","#oo###","*oo###","#oo*##","###o*#"],"roles":{"g":[6,12,36],"A":[13],"p":[18,19],"B":[25],"q":[24,30],"C":[31]}}]},
  {"id":"T-pattern","icon":"🅃","name":"T-pattern","idea":"Several groups at once: two 1s tell you about yellow and purple, the 2 then tells you about orange, and the 3 puts its last mole in the corner.","steps":[{"lit":{"gold":["C"],"yellow":["y","w"]},"text":"This 1 touches just the two yellow squares, so they hold one mole."},{"lit":{"gold":["D"],"purple":["w","p"]},"text":"This other 1 touches the two purple squares (one of them is also yellow), so they hold one mole too."},{"lit":{"gold":["B"],"purple":["w","p"],"orange":["q","g"]},"text":"The 2 touches the purple squares, which give it one mole. So its orange squares hold exactly one mole."},{"lit":{"gold":["A"],"yellow":["y","w"],"orange":["q"],"red":["r"]},"text":"Now the 3. Yellow and these two orange squares can give it two moles at most, so its third mole must be the red corner."},{"lit":{"gold":["A"],"red":["r"]},"pulse":true,"text":"Flag the red corner 🚩 (tap 🚩 Flag at the bottom, or press and hold)."}],"bonus":{"lit":{"gold":["A","B"],"orange":["q"],"blue":["g"]},"text":"Yes! Look at the 3 again: one mole in the corner, one in yellow, so its third is in these two orange squares. That's the 2's orange mole, so the other orange squares (blue) are safe. Dig them ⛏️."},"hint":{"lit":{"gold":["A","B","C","D"],"yellow":["y","w"],"purple":["w","p"],"orange":["q"],"red":["r"],"blue":["g"]},"text":"The 1s say yellow and purple hold one mole each, so the 2's orange squares hold one. The 3 can only get two from yellow and its orange pair, so the red corner is a mole; then its orange pair holds the 2's mole, and the blue squares are safe."},"guided":{"rows":["#**##","#ooo#","#*o#*","ooooo","ooooo","ooooo"],"roles":{"r":[1],"q":[2,3],"g":[4,9],"A":[7],"B":[8],"y":[11],"C":[12],"w":[13],"p":[14],"D":[18]}},"practice":[{"rows":["**###","#*#**","#ooo#","*#o*#","ooooo","ooooo"],"roles":{"r":[8],"q":[6,7],"g":[5,10],"A":[12],"B":[11],"y":[18],"C":[17],"w":[16],"p":[15],"D":[21]}},{"rows":["*##*oo","##o#oo","**oooo","**o*oo","**##oo"],"roles":{"r":[19],"q":[7,13],"g":[1,2],"A":[14],"B":[8],"y":[21],"C":[15],"w":[9],"p":[3],"D":[10]}}]},
  {"id":"Chain","sayName":"Chains","icon":"⛓️","digOnly":true,"targetRoles":true,"name":"Dependency chain","idea":"Each number passes what it knows to the next: one pair holds exactly one mole, so the next pair does too, and so on down the line, until a number at the end is already full and its last pair is safe.","steps":[{"lit":{"gold":["A"],"yellow":["y"]},"text":"This is a dependency chain: each link passes what it knows to the next. Start at the top. The lit-up {A} is on the edge, and its only hidden neighbors are the two yellow squares. So exactly one of them is a mole (we don't know which yet, and we don't need to)."},{"lit":{"gold":["A"],"yellow":["y"]},"text":"A note before we go on: the numbers in the second column also touch the unexplored grass on the right, so they can't pin anything down. The chain runs through the numbers on the edge."},{"lit":{"gold":["B"],"yellow":["y"],"purple":["p"]},"text":"Next link. The {B} touches exactly two hidden pairs: yellow and purple. Yellow holds exactly 1 mole, so the {B}'s other mole must be in the purple pair. Purple holds exactly 1."},{"lit":{"gold":["C"],"purple":["p"],"orange":["q"]},"text":"Same again. The {C} touches the purple pair (exactly 1 mole) and the orange pair, and nothing else hidden. So the orange pair holds exactly 1."},{"lit":{"gold":["D"],"orange":["q"],"yellow":["b"]},"text":"And again. The {D} touches the orange pair (exactly 1 mole) and the yellow pair below it, so that yellow pair holds exactly 1."},{"lit":{"gold":["E"],"yellow":["b"],"blue":["g"]},"pulse":true,"text":"Last link. The {E} touches the yellow pair, which we now know holds exactly 1 mole, and the blue pair. That's the {E}'s only mole, so both blue squares are safe. Dig them ⛏️."}],"hint":{"lit":{"gold":["A","B","C","D","E"],"blue":["g"]},"text":"Follow the numbers along the edge from the end where a number touches only one pair: that pair holds exactly 1 mole. Each next number touches the previous pair and one new pair, so you know how many moles the new pair holds. At the far end, the last number is already full, so the blue pair is safe."},"guided":{"rows":["oo**##","#*###*","oo*#**","*##**#","oo*#*#","*####*","oo*#*#","*####*","oo**##","#####*"],"roles":{"A":[0],"y":[6,7],"B":[12],"p":[18,19],"C":[24],"q":[30,31],"D":[36],"b":[42,43],"E":[48],"g":[54,55]}},"practice":[{"rows":["*#####","##**oo","#**##*","**#*oo","#*###*","##**oo","#*###*","##**oo","*###*#","##**oo"],"roles":{"A":[59],"y":[52,53],"B":[47],"p":[40,41],"C":[35],"q":[28,29],"D":[23],"b":[16,17],"E":[11],"g":[4,5]}},{"rows":["#o*o*o*o#o","#o#o#o#o*o","#*#*#*#*#*","*####*#***","*##*###*#*","###**####*"],"roles":{"A":[9],"y":[8,18],"B":[7],"p":[6,16],"C":[5],"q":[4,14],"D":[3],"b":[2,12],"E":[1],"g":[0,10]}}]},
  {"id":"Counting","sayName":"Mine counting","icon":"🔢","digOnly":true,"count":true,"targetRoles":true,"name":"Mine counting","idea":"At the end of a game, count! If the colored groups already need exactly as many moles as the counter says are left, every other hidden square is safe.","steps":[{"lit":{"yellow":["y"]},"text":"The garden is nearly done, so count! The numbers around the yellow squares need 2 moles there."},{"lit":{"purple":["p"],"orange":["q"]},"text":"The purple squares need 1 mole, and so do the orange squares."},{"lit":{"yellow":["e"],"purple":["b"]},"text":"These squares need 1 mole, and so do these."},{"lit":{"yellow":["y","e"],"purple":["p","b"],"orange":["q"],"blue":["g"]},"pulse":true,"text":"That's 2 + 1 + 1 + 1 + 1 = 6 moles, and the counter says exactly 6 are left. So there are no moles anywhere else: the blue squares are safe. Dig them ⛏️."}],"hint":{"lit":{"yellow":["y","e"],"purple":["p","b"],"orange":["q"],"blue":["g"]},"text":"Add up what the colored groups need: 6 moles. The counter says 6 are left, so the blue squares can't hold any: they're safe."},"guided":{"rows":["##F*#","oooo#","*oF#*","#oFoo","oFooo","*oooo","#oooo","ooooo","*oFoF","##*##"],"roles":{"p":[0,1,10],"F":[2,12,17,21,42,44],"y":[3,4,9,13,14],"q":[15,25],"e":[30,40],"g":[45,46],"b":[47,48,49]}},"practice":[{"rows":["#*F##","#oooo","*#Fo*","ooFo#","oooFo","oooo*","oooo#","ooooo","FoFo*","##*##"],"roles":{"p":[3,4,14],"F":[2,12,17,23,40,42],"y":[0,1,5,10,11],"q":[19,29],"e":[34,44],"g":[48,49],"b":[45,46,47]}},{"rows":["##*##","*oFoF","ooooo","#oooo","*oooo","oFooo","#oFoo","*oF#*","oooo#","##F*#"],"roles":{"p":[35,45,46],"F":[7,9,26,32,37,47],"y":[38,39,44,48,49],"q":[20,30],"e":[5,15],"g":[0,1],"b":[2,3,4]}}]},
  {"id":"Combos","sayName":"Combinations","icon":"🔀","digOnly":true,"count":true,"targetRoles":true,"name":"Combinations","idea":"When nothing else works, test a square: suppose it's a mole and follow what that forces. If the forced moles add up to more than the counter says are left, the square must be safe.","steps":[{"lit":{"yellow":["g"]},"text":"No simple trick works here, so we'll test a square. Suppose the yellow square is a mole, and follow what that forces. Keep an eye on the counter: 5 moles are left."},{"lit":{"gold":["A"],"yellow":["g"],"blue":["a"]},"text":"The {A} already has 3 flags. A mole on yellow would be its 4th, so its other hidden square (blue) would be safe."},{"lit":{"gold":["C"],"orange":["c","d"]},"text":"Now the top-right corner. The {C} touches only the two orange squares, so exactly one of them is a mole."},{"lit":{"gold":["B"],"blue":["a"],"orange":["c","d"],"red":["b"]},"text":"The {B} has 1 flag, so it needs 2 more moles among its hidden squares: blue, the orange pair and the red square. Blue would be safe and the orange pair holds only 1, so the red square would have to be a mole."},{"lit":{"gold":["D"],"red":["b"],"blue":["d","e"]},"text":"The {D} has 1 flag and needs 1 more. The red square would give it that, so its other hidden squares (blue) would be safe."},{"lit":{"blue":["d","e"],"red":["c","f"]},"text":"That settles two more. The top-right pair's mole would be in the corner (red), since the other square of that pair is safe. And the 2 and the 3 lower down need exactly one mole between the lower blue square and the square under it, so that square (red) would be a mole."},{"lit":{"gold":["E"],"red":["b"],"blue":["a","d","e"],"purple":["h"]},"text":"Now the {E}. It needs 2 moles. Its hidden squares are the red one (a mole), three that would be safe (blue), and the purple one. So purple would be a mole too."},{"lit":{"red":["g","b","c","f","h"],"orange":["i","j"]},"text":"Count the moles this forces: yellow plus the 4 others = 5 (red). And the 1 in the bottom-left corner still needs one mole in the orange pair. That's 6 moles."},{"lit":{"blue":["g"]},"pulse":true,"text":"But the counter says only 5 moles are left. The supposition breaks the count, so the yellow square can't be a mole: it's safe! Dig it ⛏️."}],"hint":{"lit":{"blue":["g"]},"text":"Suppose the blue square is a mole. It fills the 4, and following the numbers from there forces 4 more moles, plus 1 that the corner 1 still needs. That's 6, but the counter says only 5 are left. So it's safe."},"guided":{"rows":["FoFo#o","F#*#*o","F*#ooF","Foo#oo","o##*oo","o*oFFo"],"roles":{"F":[0,2,6,12,17,18,33,34],"A":[1],"B":[3],"c":[4],"C":[5],"g":[7],"a":[8],"b":[9],"d":[10],"h":[14],"E":[15],"D":[16],"e":[21],"i":[25],"f":[27],"j":[31]}},"practice":[{"rows":["o#oFoF","o*#*#F","Foo#*F","oo#ooF","oo*##o","oFFo*o"],"roles":{"F":[3,5,11,12,17,23,31,32],"A":[4],"B":[2],"c":[1],"C":[0],"g":[10],"a":[9],"b":[8],"d":[7],"h":[15],"E":[14],"D":[13],"e":[20],"i":[28],"f":[26],"j":[34]}},{"rows":["o*oFFo","o##*oo","Foo#oo","F*#ooF","F#*#*o","FoFo#o"],"roles":{"F":[3,4,12,18,23,24,30,32],"A":[31],"B":[33],"c":[34],"C":[35],"g":[25],"a":[26],"b":[27],"d":[28],"h":[20],"E":[21],"D":[22],"e":[15],"i":[7],"f":[9],"j":[1]}}]},
];
if (typeof module !== "undefined") module.exports = { TRAIN, LESSONS };
