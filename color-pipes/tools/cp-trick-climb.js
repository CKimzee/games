// Climb toward Color Pipes puzzles that show off one trick (trap, cut, wrap or bottle) without much of the others.
// node tools/cp-trick-climb.js <trick> <n> <colors> <seconds> <seed> <out.jsonl>
// Uniqueness is checked with cp-search (CP_SEARCH env, default /tmp/cp-search).
const { trickProfile } = require("./cp-tricks.js"), fs = require("fs"), { spawn } = require("child_process");
const [TRICK, n, K, SECS, SEED, OUT] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], +process.argv[6], process.argv[7]];
let seed = SEED; const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; const RI = k => Math.floor(R() * k);
const N = n * n, nb = c => { const x = c % n, y = c / n | 0, o = []; if (x > 0) o.push(c - 1); if (x < n - 1) o.push(c + 1); if (y > 0) o.push(c - n); if (y < n - 1) o.push(c + n); return o; };
const chk = spawn(process.env.CP_SEARCH || "/tmp/cp-search", ["check"]); let buf = "", waiters = [];
chk.stdout.on("data", d => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); waiters.shift()(l); } });
const unique = paths => new Promise(res => { waiters.push(l => res(+l.split(" ")[0] === 1)); chk.stdin.write(n + " " + paths.map(p => p[0] + " " + p[p.length - 1]).join(" ") + "\n"); });
function serp() { const p = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) p.push(y * n + (y % 2 ? n - 1 - x : x)); return p; }
function backbite(p) { if (R() < 0.5) p.reverse(); const e = p[p.length - 1], pos = new Map(p.map((c, i) => [c, i])); const cand = nb(e).filter(c => pos.get(c) !== p.length - 2); const c = cand[RI(cand.length)]; const i = pos.get(c); const tail = p.splice(i + 1).reverse(); p.push(...tail); }
function split(ham, lens) { const out = []; let at = 0; for (const L of lens) { out.push(ham.slice(at, at + L)); at += L; } return out; }
function turns(p) { let t = 0; for (let i = 1; i < p.length - 1; i++) if (p[i] - p[i - 1] !== p[i + 1] - p[i]) t++; return t; }
function randLens() { for (;;) { const cuts = new Set(); while (cuts.size < K - 1) cuts.add(1 + RI(N - 1)); const c = [0, ...[...cuts].sort((a, b) => a - b), N]; const L = c.slice(1).map((v, i) => v - c[i]); if (L.every(x => x >= 3)) return L; } }
const hi = (x, m) => Math.max(0, x - m);
// the star trick counts a lot; the other tricks are kept quiet so the level is about one idea
const SCORE = {
  trap:   t => 28 * Math.min(t.trap, 3) - 4 * hi(t.cut, 4) - 18 * t.wrap - 18 * t.bottle,
  cut:    t => 6 * Math.min(t.cut, 10) + 6 * Math.min(t.cutColors, 4) - 14 * hi(t.trap, 1) - 18 * t.wrap - 18 * t.bottle,
  wrap:   t => 34 * Math.min(t.wrap, 2) - 8 * hi(t.trap, 1) - 3 * hi(t.cut, 5) - 18 * t.bottle,
  bottle: t => 34 * Math.min(t.bottle, 2) - 8 * hi(t.trap, 1) - 3 * hi(t.cut, 5) - 18 * t.wrap
};
const GOOD = {
  trap:   t => t.trap >= 2 && t.cut <= 5 && t.wrap === 0 && t.bottle === 0,
  cut:    t => t.cut >= 6 && t.cutColors >= 3 && t.trap <= 1 && t.wrap === 0 && t.bottle === 0,
  wrap:   t => t.wrap >= 1 && t.trap <= 1 && t.cut <= 6 && t.bottle === 0,
  bottle: t => t.bottle >= 1 && t.trap <= 1 && t.cut <= 6 && t.wrap === 0
};
const score = t => SCORE[TRICK](t) - 120 * hi(t.guessShare, 0.12);
const out = fs.openSync(OUT, "a"); const t0 = Date.now(); let kept = 0, evals = 0;
(async () => {
  while ((Date.now() - t0) / 1000 < SECS) {
    let ham = serp(); for (let i = 0; i < N * 30; i++) backbite(ham); let lens = randLens();
    let paths = split(ham, lens); if (paths.some(p => turns(p) > 7) || !(await unique(paths))) continue;
    let A = trickProfile(n, paths), S = score(A), stuck = 0;
    while (stuck < 200 && (Date.now() - t0) / 1000 < SECS) {
      stuck++; const h2 = ham.slice(), l2 = lens.slice(); const m = R();
      if (m < 0.45) { const k = 1 + RI(3); for (let i = 0; i < k; i++) backbite(h2); }
      else if (m < 0.85) { const i = RI(K - 1), d = R() < 0.5 ? -1 : 1; l2[i] += d; l2[i + 1] -= d; if (l2[i] < 3 || l2[i + 1] < 3) continue; }
      else { const i = RI(K), j = RI(K), d = 1 + RI(3); if (i === j || l2[i] - d < 3) continue; l2[i] -= d; l2[j] += d; }
      const p2 = split(h2, l2); if (p2.some(p => turns(p) > 7)) continue;
      if (!(await unique(p2))) continue;
      evals++; const A2 = trickProfile(n, p2), S2 = score(A2);
      if (S2 >= S) { if (S2 > S) stuck = 0; ham = h2; lens = l2; paths = p2; A = A2; S = S2; }
    }
    if (GOOD[TRICK](A) && A.guessShare <= 0.12) { fs.writeSync(out, JSON.stringify({ trick: TRICK, n, paths, trap: A.trap, cut: A.cut, cutColors: A.cutColors, wrap: A.wrap, bottle: A.bottle, guess: A.guess, guessShare: A.guessShare, score: S }) + "\n"); kept++; }
  }
  console.log(TRICK, n, K, "evals", evals, "kept", kept); chk.stdin.end(); process.exit(0);
})();
