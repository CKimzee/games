// Math questions for Number Knights, from counting up to sharing (division).
// Each skill makes one question: { text, say, answer, mode: "choice" | "pad", pic? }
const MATH = (() => {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const ICONS = ["🍎", "⭐", "🐟", "🍓", "🌸", "🍪", "🐞", "💎"];

  const SKILLS = [
    { name: "Counting to 5", gen() { const n = R(1, 5); return count(n); } },
    { name: "Counting to 10", gen() { const n = R(4, 10); return count(n); } },
    { name: "Adding to 5", gen() { const a = R(1, 4), b = R(1, 5 - a); return add(a, b, true); } },
    { name: "Adding to 10", gen() { const a = R(1, 9), b = R(1, 10 - a); return add(a, b, true); } },
    { name: "Taking away to 5", gen() { const a = R(2, 5), b = Math.random() < 0.1 ? a : R(1, a - 1); return sub(a, b, true); } },
    { name: "Taking away to 10", gen() { const a = R(4, 10), b = Math.random() < 0.1 ? a : R(1, a - 1); return sub(a, b, true); } },
    { name: "Adding to 20", gen() { const a = R(3, 15), b = R(Math.max(1, 6 - a), 20 - a); return add(a, b, false); } },
    { name: "Taking away to 20", gen() { const a = R(11, 20), b = R(2, a - 1); return sub(a, b, false); } },
    { name: "Missing numbers", gen() {
        const c = R(5, 20), a = R(1, c - 1), b = c - a;
        return Math.random() < 0.5
          ? { text: `${a} + ? = ${c}`, say: `${a} plus what makes ${c}?`, answer: b, mode: "pad" }
          : { text: `? + ${b} = ${c}`, say: `What plus ${b} makes ${c}?`, answer: a, mode: "pad" };
      } },
    { name: "Adding tens", gen() {
        if (Math.random() < 0.5) { const a = R(1, 8) * 10, b = R(1, 9 - a / 10) * 10; return add(a, b, false); }
        const t = R(1, 8) * 10, o = R(1, 8), b = R(1, 9 - o); return add(t + o, b, false);
      } },
    { name: "Big adding", gen() {
        if (Math.random() < 0.5) { // no carrying
          const a1 = R(1, 7), a2 = R(0, 8), b1 = R(1, 8 - a1), b2 = R(0, 9 - a2);
          return add(a1 * 10 + a2, b1 * 10 + b2, false);
        }
        const a = R(15, 69), b = R(12, 99 - a); return add(a, b, false);
      } },
    { name: "Big taking away", gen() {
        if (Math.random() < 0.5) { // no borrowing
          const a1 = R(2, 9), a2 = R(1, 9), b1 = R(1, a1 - 1), b2 = R(0, a2);
          return sub(a1 * 10 + a2, b1 * 10 + b2, false);
        }
        const a = R(30, 99), b = R(11, a - 5); return sub(a, b, false);
      } },
    { name: "Times 2, 5 and 10", gen() { const a = pick([2, 5, 10]), b = R(1, 10); return mul(b, a); } },
    { name: "Times tables", gen() { return mul(R(2, 10), R(2, 10)); } },
    { name: "Sharing (dividing)", gen() {
        const a = R(2, 10), b = R(2, 10), p = a * b;
        return { text: `${p} ÷ ${a} = ?`, say: `${p} divided by ${a}`, answer: b, mode: "pad" };
      } },
    { name: "Math master mix", gen() { return SKILLS[R(9, 14)].gen(); } }
  ];

  function count(n) {
    return { text: "How many?", say: "How many are there?", answer: n, mode: "choice", pic: { kind: "count", n, icon: pick(ICONS) } };
  }
  function add(a, b, pic) {
    return { text: `${a} + ${b} = ?`, say: `${a} plus ${b}`, answer: a + b, mode: pic ? "choice" : "pad",
      pic: pic ? { kind: "add", a, b, icon: pick(ICONS) } : null };
  }
  function sub(a, b, pic) {
    return { text: `${a} − ${b} = ?`, say: `${a} take away ${b}`, answer: a - b, mode: pic ? "choice" : "pad",
      pic: pic ? { kind: "sub", a, b, icon: pick(ICONS) } : null };
  }
  function mul(a, b) {
    return { text: `${a} × ${b} = ?`, say: `${a} times ${b}`, answer: a * b, mode: "pad" };
  }

  // Four big buttons: the answer and three nearby wrong ones.
  function choices(answer) {
    const set = new Set([answer]);
    const near = [answer - 1, answer + 1, answer - 2, answer + 2, answer + 3, answer - 3];
    for (const n of near.sort(() => Math.random() - 0.5)) { if (set.size >= 4) break; if (n >= 0) set.add(n); }
    return [...set].sort((x, y) => x - y);
  }

  // Grown-ups: starting points shown when making a new hero.
  const STARTS = [
    { label: "Counting", sub: "ages 4–5", level: 0, icon: "🍎" },
    { label: "Adding", sub: "ages 5–6", level: 2, icon: "➕" },
    { label: "Bigger numbers", sub: "ages 6–7", level: 6, icon: "🔢" },
    { label: "Times tables", sub: "ages 8+", level: 12, icon: "✖️" }
  ];

  // Adaptive difficulty: move up after 7 of the last 8 right; ease back after 3 of the last 5 wrong.
  function record(hero, correct) {
    hero.recent.push(correct ? 1 : 0);
    if (hero.recent.length > 8) hero.recent.shift();
    const last8 = hero.recent.slice(-8), last5 = hero.recent.slice(-5);
    if (last8.length === 8 && last8.reduce((s, x) => s + x, 0) >= 7 && hero.level < SKILLS.length - 1) {
      hero.level++; hero.recent = []; return "up";
    }
    if (last5.length === 5 && last5.reduce((s, x) => s + x, 0) <= 2 && hero.level > 0) {
      hero.level--; hero.recent = []; return "down";
    }
    return null;
  }

  // Mostly questions at her level, with an easier review one now and then (reviews don't count).
  function next(hero) {
    if (hero.level > 0 && Math.random() < 0.2) {
      const lv = Math.max(0, hero.level - R(1, 2));
      return { ...SKILLS[lv].gen(), review: true };
    }
    return { ...SKILLS[hero.level].gen(), review: false };
  }

  return { SKILLS, STARTS, choices, record, next };
})();
