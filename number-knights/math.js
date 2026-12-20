// Math questions for Number Knights, following Georgia's K-12 Mathematics Standards (2021), Kindergarten to 3rd grade.
// Each skill makes one question:
//   { text, say, answer, mode: "choice" | "pad", options?, show?, pic?, hint }
// "answer" can be a number or a word/symbol (for choice questions with options).
// "show" is the finished sentence for the "Not quite!" card. "hint" tells hints.js which picture to build.
const MATH = (() => {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const ICONS = ["🍎", "⭐", "🐟", "🍓", "🌸", "🍪", "🐞", "💎"];

  // ---- helpers that build common question shapes ----
  const count = n => ({ text: "How many?", say: "How many are there?", answer: n, mode: "choice",
    show: `There ${n === 1 ? "is" : "are"} ${n}!`, pic: { kind: n > 10 ? "frames" : "count", n, icon: pick(ICONS) }, hint: { type: "frameCount", n } });
  const add = (a, b, opts = {}) => ({ text: `${a} + ${b} = ?`, say: `${a} plus ${b}`, answer: a + b, mode: opts.mode || "pad",
    pic: opts.pic ? { kind: "add", a, b, icon: pick(ICONS) } : null, hint: opts.hint });
  const sub = (a, b, opts = {}) => ({ text: `${a} − ${b} = ?`, say: `${a} take away ${b}`, answer: a - b, mode: opts.mode || "pad",
    pic: opts.pic ? { kind: "sub", a, b, icon: pick(ICONS) } : null, hint: opts.hint });
  // Extra ways to see a problem. "after" = how many hints for this skill she opens before that way joins in.
  const way = (after, h) => ({ ...h, after });
  const hopsBy = (n, step) => Array(Math.abs(n)).fill(Math.sign(n) * step);
  // open number line: hundreds, then tens (one jump per ten when there are only a few), then ones
  function openHops(b, sign) {
    const h = Math.floor(b / 100), t = Math.floor(b / 10) % 10, o = b % 10, out = [];
    if (h) out.push(sign * h * 100);
    if (t) { if (!h && t <= 4) for (let i = 0; i < t; i++) out.push(sign * 10); else out.push(sign * t * 10); }
    if (o) out.push(sign * o);
    return out;
  }
  const blocksAdd = (a, b) => ({ type: "blocksAdd", a, b, alts: [way(3, { type: "openLine", start: a, hops: openHops(b, 1) })] });
  const blocksSub = (a, b) => ({ type: "blocksSub", a, b, alts: [way(3, { type: "openLine", start: a, hops: openHops(b, -1) })] });

  const kAdd = (a, b) => ({ type: "frameAdd", a, b, alts: [way(3, { type: "numberLine", start: a, hops: hopsBy(b, 1), min: 0, max: 10, intro: `Start at ${a} and count on ${b} hop${b === 1 ? "" : "s"}!` })] });
  const kSub = (a, b) => ({ type: "frameSub", a, b, alts: [way(3, { type: "numberLine", start: a, hops: hopsBy(-b, 1), min: 0, max: 10, intro: `Start at ${a} and hop back ${b}!` })] });

  const SKILLS = [
    // ---------------- Kindergarten ----------------
    { grade: "K", code: "K.NR.1", name: "Counting to 10", gen: () => count(R(1, 10)) },
    { grade: "K", code: "K.NR.1", name: "Counting to 20", gen: () => count(R(11, 20)) },
    { grade: "K", code: "K.NR.1", name: "One more, one less", gen() {
        const more = Math.random() < 0.5, n = more ? R(1, 19) : R(2, 20), ans = more ? n + 1 : n - 1;
        return { text: `1 ${more ? "more" : "less"} than ${n} = ?`, say: `What is 1 ${more ? "more" : "less"} than ${n}?`, answer: ans, mode: "choice",
          show: `1 ${more ? "more" : "less"} than ${n} is ${ans}`, hint: { type: "numberLine", start: n, hops: [more ? 1 : -1], min: 0, max: 20 } };
      } },
    { grade: "K", code: "K.NR.4", name: "Which is more?", gen() {
        let a = R(1, 10), b = R(1, 10); while (b === a) b = R(1, 10);
        const more = Math.random() < 0.7, ans = more ? Math.max(a, b) : Math.min(a, b);
        return { text: more ? "Which is more?" : "Which is less?", say: more ? "Which group has more?" : "Which group has less?",
          answer: ans, mode: "choice", options: [a, b], show: `${ans} is ${more ? "more" : "less"}!`,
          pic: { kind: "two", a, b, icon: pick(ICONS) }, hint: { type: "compareRows", a, b, more } };
      } },
    { grade: "K", code: "K.NR.5", name: "Adding to 5", gen() { const a = R(1, 4), b = R(1, 5 - a); return add(a, b, { mode: "choice", pic: true, hint: kAdd(a, b) }); } },
    { grade: "K", code: "K.NR.5", name: "Taking away to 5", gen() { const a = R(2, 5), b = R(1, a - 1); return sub(a, b, { mode: "choice", pic: true, hint: kSub(a, b) }); } },
    { grade: "K", code: "K.NR.5", name: "Adding to 10", gen() { const a = R(1, 9), b = R(1, 10 - a); return add(a, b, { mode: "choice", pic: true, hint: kAdd(a, b) }); } },
    { grade: "K", code: "K.NR.5", name: "Taking away to 10", gen() { const a = R(4, 10), b = R(1, a - 1); return sub(a, b, { mode: "choice", pic: true, hint: kSub(a, b) }); } },
    { grade: "K", code: "K.NR.3", name: "Ten and some more", gen() { const b = R(1, 9); return add(10, b, { mode: "choice", hint: { type: "frameAdd", a: 10, b } }); } },
    { grade: "K", code: "K.NR.5", name: "Making ten", gen() {
        const a = R(1, 9);
        return { text: `${a} + ? = 10`, say: `${a} plus what makes 10?`, answer: 10 - a, mode: "choice", show: `${a} + ${10 - a} = 10`,
          hint: { type: "frameFill", a, target: 10, alts: [way(3, { type: "numberLine", start: a, hops: hopsBy(10 - a, 1), min: 0, max: 10, intro: `Start at ${a}. How many hops to get to 10?`, outro: `It took ${10 - a} hop${10 - a === 1 ? "" : "s"}! ${a} + ${10 - a} = 10` })] } };
      } },

    // ---------------- 1st grade ----------------
    { grade: "1", code: "1.NR.2", name: "Adding to 20", gen() {
        if (Math.random() < 0.75) {
          const a = R(3, 9), b = R(11 - a, 9), alts = [way(3, { type: "numberLine", start: a, hops: [10 - a, a + b - 10], min: 0, max: 20 })];
          if (Math.abs(a - b) <= 1 && a !== b) alts.push(way(6, { type: "nearDoubles", a, b }));
          return add(a, b, { hint: { type: "makeTen", a, b, alts } });
        }
        const a = R(10, 15), b = R(1, 20 - a); return add(a, b, { hint: { type: "frameAdd", a, b, alts: [way(3, { type: "numberLine", start: a, hops: [b], min: 0, max: 20 })] } });
      } },
    { grade: "1", code: "1.NR.2", name: "Taking away to 20", gen() {
        const a = R(11, 18), b = R(2, Math.min(9, a - 2)), toTen = a - 10;
        const hops = b > toTen ? [-toTen, -(b - toTen)] : [-b];
        return sub(a, b, { hint: { type: "numberLine", start: a, hops, min: 0, max: 20,
          alts: [way(3, { type: "frameSub", a, b }), way(6, { type: "frameFill", a: b, target: a, thinkSub: true })] } });
      } },
    { grade: "1", code: "1.NR.2", name: "Missing numbers", gen() {
        const c = R(8, 20), a = R(2, c - 2), b = c - a;
        const hops = a < 10 && c > 10 ? [10 - a, c - 10] : [b];
        return { text: `${a} + ? = ${c}`, say: `${a} plus what makes ${c}?`, answer: b, mode: "pad", show: `${a} + ${b} = ${c}`,
          hint: { type: "frameFill", a, target: c, alts: [way(3, { type: "numberLine", start: a, hops, min: 0, max: 20, intro: `How far is it from ${a} to ${c}? Hop and see!`, outro: `From ${a} to ${c} is ${b}. ${a} + ${b} = ${c}` })] } };
      } },
    { grade: "1", code: "1.NR.1", name: "Comparing numbers", gen() {
        const a = R(10, 99), b = Math.random() < 0.1 ? a : R(10, 99);
        const ans = a > b ? ">" : a < b ? "<" : "=";
        return { text: `${a} ? ${b}`, say: `Is ${a} greater than, less than, or equal to ${b}?`, answer: ans, mode: "choice",
          options: ["<", "=", ">"], show: `${a} ${ans} ${b}`, hint: { type: "compareBlocks", a, b, alts: [way(3, { type: "compareLine", a, b })] } };
      } },
    { grade: "1", code: "1.NR.5", name: "10 more, 10 less", gen() {
        const more = Math.random() < 0.5, n = more ? R(10, 89) : R(20, 99), ans = more ? n + 10 : n - 10;
        return { text: `10 ${more ? "more" : "less"} than ${n} = ?`, say: `What is 10 ${more ? "more" : "less"} than ${n}?`, answer: ans, mode: "pad",
          show: `10 ${more ? "more" : "less"} than ${n} is ${ans}`, hint: { type: "plusTen", n, delta: more ? 10 : -10, alts: [way(3, { type: "hundredChart", n, delta: more ? 10 : -10 })] } };
      } },
    { grade: "1", code: "1.NR.5", name: "Adding tens", gen() {
        if (Math.random() < 0.5) { const a = R(1, 8) * 10, b = R(1, 9 - a / 10) * 10; return add(a, b, { hint: blocksAdd(a, b) }); }
        const t = R(1, 8) * 10, o = R(1, 8), b = R(1, 9 - o); return add(t + o, b, { hint: blocksAdd(t + o, b) });
      } },

    // ---------------- 2nd grade ----------------
    { grade: "2", code: "2.NR.2", name: "Big adding (to 100)", gen() {
        if (Math.random() < 0.4) { const a1 = R(1, 7), a2 = R(0, 8), b1 = R(1, 8 - a1), b2 = R(0, 9 - a2); const a = a1 * 10 + a2, b = b1 * 10 + b2; return add(a, b, { hint: blocksAdd(a, b) }); }
        const a2 = R(3, 9), b2 = R(10 - a2, 9), a1 = R(1, 7), b1 = R(1, 8 - a1); const a = a1 * 10 + a2, b = b1 * 10 + b2; return add(a, b, { hint: blocksAdd(a, b) });
      } },
    { grade: "2", code: "2.NR.2", name: "Big taking away (to 100)", gen() {
        if (Math.random() < 0.4) { const a1 = R(2, 9), a2 = R(1, 9), b1 = R(1, a1 - 1), b2 = R(0, a2); const a = a1 * 10 + a2, b = b1 * 10 + b2; return sub(a, b, { hint: blocksSub(a, b) }); }
        const a1 = R(3, 9), a2 = R(0, 7), b2 = R(a2 + 1, 9), b1 = R(1, a1 - 2); const a = a1 * 10 + a2, b = b1 * 10 + b2; return sub(a, b, { hint: blocksSub(a, b) });
      } },
    { grade: "2", code: "2.NR.1", name: "Hundreds, tens and ones", gen() {
        const h = R(1, 9), t = R(0, 9), o = R(0, 9), n = h * 100 + t * 10 + o;
        if (Math.random() < 0.5) return { text: `${h * 100} + ${t * 10} + ${o} = ?`, say: `${h * 100} plus ${t * 10} plus ${o}`, answer: n, mode: "pad", hint: { type: "placeValue", n } };
        const pl = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`, words = `${pl(h, "hundred")}, ${pl(t, "ten")}, ${pl(o, "one")}`;
        return { text: `${words} = ?`, say: `What number is ${words}?`, answer: n, mode: "pad", show: `${words} = ${n}`, hint: { type: "placeValue", n } };
      } },
    { grade: "2", code: "2.NR.3", name: "Odd or even", gen() {
        const n = R(2, 20), ans = n % 2 ? "Odd" : "Even";
        return { text: `Is ${n} odd or even?`, say: `Is ${n} odd or even?`, answer: ans, mode: "choice", options: ["Odd", "Even"],
          show: `${n} is ${ans.toLowerCase()}`, hint: { type: "pairUp", n, alts: [way(3, { type: "numberLine", start: 0, hops: hopsBy(Math.floor(n / 2), 2), min: 0, max: Math.max(n + 1, 10),
            labelEven: true, target: n, intro: `Count by 2s from 0. Do we land right on ${n}? (It's the pink mark.)`, outro: n % 2 ? `Counting by 2s skips right over ${n}, so ${n} is odd.` : `Counting by 2s lands right on ${n}, so ${n} is even!` })] } };
      } },
    { grade: "2", code: "2.NR.3", name: "Rows of dots (arrays)", gen() {
        const r = R(2, 5), c = R(2, 5);
        return { text: "How many dots?", say: `How many dots? There are ${r} rows of ${c}.`, answer: r * c, mode: "pad",
          show: `${Array(r).fill(c).join(" + ")} = ${r * c}`, pic: { kind: "array", r, c }, hint: { type: "array", r, c, alts: [way(3, { type: "equalGroups", groups: r, size: c })] } };
      } },
    { grade: "2", code: "2.NR.2", name: "10 or 100 more or less", gen() {
        const step = pick([10, 100]), more = Math.random() < 0.5, n = more ? R(100, 999 - step) : R(100 + step, 999), ans = more ? n + step : n - step;
        return { text: `${step} ${more ? "more" : "less"} than ${n} = ?`, say: `What is ${step} ${more ? "more" : "less"} than ${n}?`, answer: ans, mode: "pad",
          show: `${step} ${more ? "more" : "less"} than ${n} is ${ans}`, hint: { type: "plusTen", n, delta: more ? step : -step, alts: [way(3, { type: "openLine", start: n, hops: [more ? step : -step] })] } };
      } },

    // ---------------- 3rd grade ----------------
    { grade: "3", code: "3.PAR.3", name: "Times 2, 5 and 10", gen() {
        const a = pick([2, 5, 10]), b = R(1, 10);
        return { text: `${b} × ${a} = ?`, say: `${b} times ${a}`, answer: a * b, mode: "pad", hint: { type: "skipCount", groups: b, size: a, alts: [way(3, { type: "equalGroups", groups: b, size: a })] } };
      } },
    { grade: "3", code: "3.PAR.3", name: "Times tables", gen() {
        const a = R(2, 9), b = R(2, 9);
        return { text: `${a} × ${b} = ?`, say: `${a} times ${b}`, answer: a * b, mode: "pad",
          hint: { type: "array", r: a, c: b, times: true, alts: [way(3, { type: "equalGroups", groups: a, size: b }), way(6, { type: "skipCount", groups: a, size: b })] } };
      } },
    { grade: "3", code: "3.PAR.3", name: "Times tens", gen() {
        const a = R(2, 9), m = R(1, 9) * 10;
        return { text: `${a} × ${m} = ?`, say: `${a} times ${m}`, answer: a * m, mode: "pad",
          hint: { type: "groupsTens", a, m, alts: [way(3, { type: "openLine", start: 0, hops: Array(a).fill(m), intro: `${a} × ${m} means ${a} jumps of ${m}. Start at 0!`, outro: `${a} jumps of ${m} lands on ${a * m}. ${a} × ${m} = ${a * m}` })] } };
      } },
    { grade: "3", code: "3.PAR.3", name: "Sharing (dividing)", gen() {
        const g = R(2, 6), each = R(2, 6), p = g * each;
        // two ways to see division: sharing into g groups, or making groups of g
        return { text: `${p} ÷ ${g} = ?`, say: `${p} divided by ${g}`, answer: each, mode: "pad",
          hint: { type: "share", p, g, alts: [{ type: "makeGroups", p, size: g, after: 3 }, { type: "repeatSub", p, size: g, after: 6 }] } };
      } },
    { grade: "3", code: "3.NR.1", name: "Rounding", gen() {
        const to = Math.random() < 0.6 ? 10 : 100;
        let n = to === 10 ? R(11, 99) : R(110, 990); while (n % to === 0) n++;
        const lo = Math.floor(n / to) * to, hi = lo + to, ans = n - lo >= to / 2 ? hi : lo;
        return { text: `Round ${n} to the nearest ${to}`, say: `Round ${n} to the nearest ${to}`, answer: ans, mode: "choice", options: [lo, hi],
          show: `${n} rounds to ${ans}`, hint: { type: "roundLine", n, lo, hi } };
      } },
    { grade: "3", code: "3.PAR.2", name: "Adding and taking away to 1000", gen() {
        if (Math.random() < 0.5) { const a = R(100, 699), b = R(20, 999 - a); return add(a, b, { hint: blocksAdd(a, b) }); }
        const a = R(200, 999), b = R(20, a - 50); return sub(a, b, { hint: blocksSub(a, b) });
      } },
    { grade: "3", code: "3rd grade", name: "Math master mix", gen() { return SKILLS[pick([16, 17, 23, 24, 25, 26, 27])].gen(); } }
  ];

  const GRADE_NAMES = { K: "Kindergarten", 1: "1st grade", 2: "2nd grade", 3: "3rd grade" };

  // Starting points when making a new hero.
  const STARTS = [
    { label: "Kindergarten", sub: "or Pre-K", level: 0, icon: "🍎" },
    { label: "1st grade", sub: "adding to 20", level: SKILLS.findIndex(s => s.grade === "1"), icon: "➕" },
    { label: "2nd grade", sub: "bigger numbers", level: SKILLS.findIndex(s => s.grade === "2"), icon: "🔢" },
    { label: "3rd grade", sub: "times tables", level: SKILLS.findIndex(s => s.grade === "3"), icon: "✖️" }
  ];

  // Heroes made before the Georgia update used a 16-step list; move them to the matching step.
  const OLD_TO_NEW = [0, 0, 4, 6, 5, 7, 10, 11, 12, 15, 16, 17, 22, 23, 25, 28];
  function migrate(hero) {
    if (hero.ladder === 2) return hero;
    hero.level = OLD_TO_NEW[hero.level] ?? 0;
    hero.recent = []; hero.ladder = 2; hero.stats = hero.stats || {};
    return hero;
  }

  // Four big buttons: the answer and three nearby wrong ones.
  function choices(q) {
    if (q.options) return q.options.slice();
    const answer = q.answer, set = new Set([answer]);
    const near = [answer - 1, answer + 1, answer - 2, answer + 2, answer + 3, answer - 3];
    for (const n of near.sort(() => Math.random() - 0.5)) { if (set.size >= 4) break; if (n >= 0) set.add(n); }
    return [...set].sort((x, y) => x - y);
  }

  // Adaptive difficulty: move up after UP_NEED of the last UP_WINDOW questions at the newest skill are right;
  // ease back after 3 of the last 5 wrong. (Was 7 of 8; tripled to 21 of 24 so new ideas come along more slowly.)
  const UP_WINDOW = 24, UP_NEED = 21;
  function record(hero, correct, skill) {
    hero.stats = hero.stats || {};
    const st = hero.stats[skill] || (hero.stats[skill] = [0, 0]);
    st[1]++; if (correct) st[0]++;
    if (skill !== hero.level) { // review questions don't move the level, but they feed smart review
      hero.rev = hero.rev || {};
      const r = hero.rev[skill] || (hero.rev[skill] = []);
      r.push(correct ? 1 : 0); if (r.length > 5) r.shift();
      return null;
    }
    hero.recent.push(correct ? 1 : 0);
    if (hero.recent.length > UP_WINDOW) hero.recent.shift();
    const lastN = hero.recent.slice(-UP_WINDOW), last5 = hero.recent.slice(-5);
    if (lastN.length === UP_WINDOW && lastN.reduce((s, x) => s + x, 0) >= UP_NEED && hero.level < SKILLS.length - 1) { hero.level++; hero.recent = []; return "up"; }
    if (last5.length === 5 && last5.reduce((s, x) => s + x, 0) <= 2 && hero.level > 0) { hero.level--; hero.recent = []; return "down"; }
    return null;
  }

  // Review mix: about half the questions review earlier skills. The skill just before
  // gets the most reviews, and each step further back gets 60% as many, so old skills fade out slowly.
  // Counting skills are their own thing and are never reviewed once she moves past them.
  const REVIEW_SHARE = 0.5, FADE = 0.6;
  const NO_REVIEW = new Set(SKILLS.map((s, i) => /^Counting/.test(s.name) ? i : -1).filter(i => i >= 0));
  // Smart review: each skill remembers its last 5 review answers.
  //   all right      -> half its normal share (fades faster)
  //   some misses    -> more often, up to 3x for a skill she keeps missing
  //   rusty (under 60% right) -> also never drops below a noticeable share, however far back it is
  function reviewScore(hero, k) {
    const r = (hero.rev || {})[k];
    if (!r || r.length < 2) return null;
    return r.reduce((s, x) => s + x, 0) / r.length;
  }
  const isRusty = (hero, k) => { const a = reviewScore(hero, k); return a !== null && a < 0.6; };
  function reviewWeights(level, hero) {
    const out = [];
    for (let k = level - 1; k >= 0; k--) {
      if (NO_REVIEW.has(k)) continue;
      let w = Math.pow(FADE, level - 1 - k);
      const a = hero ? reviewScore(hero, k) : null;
      if (a !== null) w *= 0.5 + 2.5 * (1 - a);
      if (hero && isRusty(hero, k)) w = Math.max(w, 0.3);
      out.push([k, w]);
    }
    return out;
  }
  function next(hero) {
    const weights = reviewWeights(hero.level, hero);
    let lv = hero.level;
    if (weights.length && Math.random() < REVIEW_SHARE) {
      const total = weights.reduce((s, [, w]) => s + w, 0);
      let r = Math.random() * total;
      for (const [k, w] of weights) { r -= w; if (r <= 0) { lv = k; break; } }
      if (r > 0) lv = weights[weights.length - 1][0];
    }
    return { ...SKILLS[lv].gen(), skill: lv, review: lv !== hero.level };
  }

  // The finished sentence for the "Not quite!" card.
  function solved(q) { return q.show || q.text.replace("?", String(q.answer)); }

  return { SKILLS, STARTS, GRADE_NAMES, choices, record, next, migrate, solved, reviewWeights, reviewScore, isRusty };
})();
