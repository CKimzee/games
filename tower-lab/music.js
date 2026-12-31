// Hacker Defense music: original chip tunes, worked out in code (no recordings).
//   rain   "Digital Rain": the title screen. Hushed question, brighter answer, then a sparse, eerie stretch where the rain takes over.
//   breach "Breach": the battle. Same world, but quicker: short punchy phrases, bouncing bass, a backbeat, little echo.
// A loop is made once, a little at a time so the game never stutters, then repeats without a seam.
const MUSIC = (() => {
  const RATE = 22050;
  const SEMI = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
  const hz = n => 440 * Math.pow(2, (SEMI[n.slice(0, -1)] + 12 * n.slice(-1) - 57) / 12);
  // one entry per measure: bass note, then the chord from low to high
  const CH = { Em: ["E2", "E4", "G4", "B4", "D5"], C: ["C2", "E4", "G4", "B4", "C5"], Am: ["A2", "E4", "A4", "C5", "G5"], Bm: ["B2", "D4", "F#4", "A4", "B4"], Bs: ["B2", "E4", "F#4", "A4", "B4"], D: ["D2", "D4", "F#4", "A4", "E5"], G: ["G2", "D4", "G4", "B4", "D5"], F: ["F2", "E4", "A4", "C5", "E5"], B7: ["B2", "D#4", "F#4", "A4", "B4"],
    Am7: ["A2", "E4", "G4", "A4", "C5"], D7: ["D2", "F#4", "A4", "C5", "D5"], F7: ["F2", "E4", "F4", "A4", "C5"], G6: ["G2", "D4", "G4", "B4", "E5"], Em7: ["E2", "D4", "G4", "B4", "E5"], C7: ["C2", "E4", "G4", "B4", "C5"], Dm: ["D2", "D4", "F4", "A4", "C5"], E7: ["E2", "D4", "E4", "G#4", "B4"] };
  // ---------- Digital Rain ----------
  const BARS = ["Em", "Em", "C", "C", "Am", "Am", "Bm", "Bs", "C", "D", "Em", "G", "C", "D", "Bm", "Em", "Am", "Em", "F", "Em", "Am", "Em", "F", "B7"];
  // the melody: [note, beats], null = rest
  const LEAD = [
    [null, 1], ["B4", 1.5], ["E5", .5], ["F#5", 1],   ["G5", 1.5], ["F#5", .5], ["D5", 2],   [null, 1], ["E5", 1.5], ["D5", .5], ["B4", 1],   ["G4", 3], [null, 1],
    [null, 1], ["A4", 1.5], ["C5", .5], ["E5", 1],   ["D5", 1.5], ["C5", .5], ["B4", 2],   [null, 1], ["D5", 1.5], ["B4", .5], ["F#4", 1],   ["A4", 1.5], ["B4", 2.5],
    ["E5", 1], ["G5", 1], ["B5", 1.5], ["A5", .5],   ["A5", 2], ["F#5", 1], ["D5", 1],   [null, .5], ["G5", 1], ["F#5", .5], ["E5", 2],   ["D5", 3], [null, 1],
    ["E5", 1], ["G5", 1], ["A5", 1.5], ["G5", .5],   ["F#5", 2], ["D5", 1], ["A4", 1],   ["B4", 1.5], ["D5", .5], ["F#5", 2],   ["E5", 3], [null, 1],
    ["C5", 4],   ["B4", 3], [null, 1],   ["A4", 2], ["C5", 2],   ["B4", 3], [null, 1],
    ["E5", 3], ["D5", 1],   ["B4", 3], [null, 1],   ["C5", 2], ["A4", 2],   ["D#5", 2], ["F#4", 1], [null, 1]
  ];
  // rain: which chord notes fall, and when (in quarter-beats); a different shower each measure
  const RAIN = [[[0, 4], [3, 3], [6, 2], [10, 3], [13, 1]], [[2, 3], [5, 2], [8, 4], [11, 2], [14, 1]], [[0, 3], [2, 2], [6, 4], [9, 3], [12, 1]], [[1, 4], [4, 2], [7, 3], [10, 1], [14, 2]]];
  const STORM = [[0, 4], [1, 3], [2, 2], [4, 4], [5, 2], [7, 1], [8, 3], [9, 4], [10, 2], [12, 3], [13, 2], [14, 1]];
  // every note as a small job: [start beat, beats, pitch, voice, volume]
  function rainJobs() {
    const J = []; let t = 0; for (const [n, b] of LEAD) { if (n) J.push([t, b, hz(n), "lead", t >= 64 ? .8 : 1]); t += b; }
    BARS.forEach((c, m) => {
      const [root, ...ch] = CH[c], r = hz(root), b = m * 4, sec = Math.floor(m / 8);
      if (sec === 0) { J.push([b, 1.5, r, "bass", 1], [b + 2, .5, r, "bass", .8], [b + 2.5, .5, r * 1.5, "bass", .7], [b + 3, 1, r * 2, "bass", .75]); }
      else if (sec === 1) { J.push([b, 1.75, r, "bass", 1], [b + 2, 1, r * 1.5, "bass", .8], [b + 3, .75, r * 2, "bass", .8]); }
      else J.push([b, 3.8, r, "bass", 1]);
      ch.slice(0, 3).forEach(n => J.push([b, 3.9, hz(n) / 2, "pad", sec === 2 ? 1.2 : 1]));
      (sec === 2 ? STORM : RAIN[m % 4]).forEach(([q, k]) => J.push([b + q / 4, .3, hz(ch[k - 1]) * (sec < 2 || q % 4 === 0 ? 2 : 1), "rain", sec === 2 ? .85 : 1]));
      // drums stay soft: heartbeat kick, brushed tap, light ticks
      if (sec < 2) { J.push([b, .3, 0, "kick", 1], [b + 2.5, .3, 0, "kick", .7], [b + 1, .25, 0, "brush", .8], [b + 3, .25, 0, "brush", 1]); for (const q of [.5, 1.5, 2, 3.5]) J.push([b + q, .1, 0, "tick", q === 2 ? .6 : 1]); }
      else { J.push([b, .3, 0, "kick", .8]); if (m % 2) J.push([b + 3, .25, 0, "brush", .6]); for (const q of [1.5, 3.5]) J.push([b + q, .1, 0, "tick", .7]); }
    });
    return J;
  }
  // ---------- Breach ----------
  const B_BARS = ["Am7", "Am7", "D7", "D7", "Am7", "Am7", "F7", "G6", "F7", "G6", "Am7", "C7", "F7", "G6", "Em7", "Am7", "Am7", "Am7", "F7", "F7", "Dm", "Dm", "E7", "E7", "Am7", "C7", "D7", "F7", "Am7", "C7", "F7", "E7"];
  const hook = (a, b, c, d, e) => [[a, .75], [b, .75], [c, .5], [null, .5], [d, .5], [e, .5], [null, .5]], land = (a, b, c) => [[a, 1], [b, .5], [c, 1.5], [null, 1]];
  const B_LEAD = [
    ...hook("A4", "C5", "E5", "D5", "C5"), ...land("A4", "G4", "A4"), ...hook("A4", "D5", "F#5", "E5", "D5"), ...land("D5", "C5", "A4"),
    ...hook("E5", "D5", "C5", "A4", "C5"), ...land("E5", "G5", "E5"), ...hook("C5", "A4", "C5", "D5", "C5"), ...land("B4", "D5", "B4"),
    ["A4", .5], ["C5", .5], ["F5", 1.5], ["E5", .5], ["C5", 1],   ["D5", 1.5], ["B4", .5], ["G4", 1], [null, 1],   ["A4", .5], ["C5", .5], ["E5", 1.5], ["D5", .5], ["E5", 1],   ["G5", 2], ["E5", 1], [null, 1],
    ["A5", 1.5], ["G5", .5], ["F5", 1], ["C5", 1],   ["D5", 1.5], ["G5", .5], ["B4", 1], [null, 1],   ["E5", .75], ["D5", .75], ["B4", .5], ["G4", 1], ["B4", 1],   ["A4", 3], [null, 1],
    [null, 4],   ["A4", .5], [null, .5], ["A4", .5], ["C5", .5], [null, 2],   [null, 4],   ["C5", .5], [null, .5], ["C5", .5], ["A4", .5], [null, 2],
    ["D5", 1.5], ["F5", .5], ["A5", 2],   ["G5", 1], ["F5", 1], ["D5", 2],   ["E5", 1.5], ["D5", .5], ["B4", 2],   ["G#4", 1], ["B4", 1], ["D5", 1], ["E5", 1],
    ...hook("A4", "C5", "E5", "D5", "C5"), ...land("G5", "E5", "C5"), ...hook("A4", "D5", "F#5", "E5", "D5"), ...land("A5", "F5", "C5"),
    ...hook("E5", "G5", "A5", "G5", "E5"), ...land("G5", "E5", "C5"), ...hook("C5", "D5", "F5", "E5", "C5"), ...land("B4", "D5", "E5")
  ];
  function breachJobs() {
    const J = []; let t = 0; for (const [n, b] of B_LEAD) { if (n) J.push([t, b * .86, hz(n), "lead", 1]); t += b; }
    B_BARS.forEach((c, m) => {
      const [root, ...ch] = CH[c], r = hz(root), b = m * 4, sec = Math.floor(m / 8), late = m % 8 > 3;
      // bass: a bounce, then steady eighths, then held notes that wake up, then the bounce with more push
      if (sec === 0 || sec === 3) for (const [q, l, k, v] of [[0, .6, 1, 1], [.75, .5, 1, .8], [1.5, .4, 2, .75], [2, .6, 1, .95], [2.75, .5, sec ? 1.5 : 1, .8], [3.5, .4, 2, .75]]) J.push([b + q, l, r * k, "bass", v]);
      else if (sec === 1) for (let q = 0; q < 8; q++) J.push([b + q / 2, .38, r * [1, 1, 2, 1, 1, 1.5, 2, 1.5][q], "bass", q % 2 ? .72 : .95]);
      else if (!late) J.push([b, 2.6, r, "bass", 1], [b + 3, .4, r * 2, "bass", .7], [b + 3.5, .4, r * 1.5, "bass", .7]);
      else for (let q = 0; q < 8; q++) J.push([b + q / 2, .38, r * (q % 4 === 3 ? 2 : 1), "bass", .7 + .035 * q]);
      ch.slice(0, 3).forEach(n => { if (sec === 1 || sec === 2) J.push([b, 3.8, hz(n) / 2, "pad", .9]); else J.push([b + .5, .3, hz(n), "stab", 1], [b + 2.5, .3, hz(n), "stab", .8]); });
      // data: rising sixteenths instead of falling rain, thicker as the tune goes on
      const up = [[0, 1, 2, 3], [1, 2, 3, 1], [0, 2, 3, 2], [3, 2, 1, 2]][m % 4]; for (let q = 0; q < 16; q++) if (sec === 2 || (sec === 1 ? q % 2 === 0 : [2, 3, 6, 10, 11, 14].includes(q))) J.push([b + q / 4, .22, hz(ch[up[q % 4]]) * (sec === 2 ? 2 - (q % 8 > 3 && !late ? 1 : 0) : 2), "rain", (sec === 2 ? .55 + (late ? .25 : 0) : .8) * (q % 4 ? .85 : 1)]);
      // drums: a real backbeat, thinned out and then built back up in the third part
      const thin = sec === 2 && !late; J.push([b, .3, 0, "kick", 1]); if (!thin) J.push([b + 2, .3, 0, "kick", .9], [b + (m % 2 ? 2.75 : 1.5), .3, 0, "kick", .65], [b + 1, .25, 0, "brush", 1.5], [b + 3, .25, 0, "brush", 1.7]);
      for (let q = 0; q < 8; q++) if (!thin || q % 2) J.push([b + q / 2, .1, 0, "tick", q % 2 ? 1.5 : .8]);
      if (m === 23 || m === 31) for (const q of [3.25, 3.5, 3.75]) J.push([b + q, .2, 0, "brush", .7 + (q - 3)]);
    });
    return J;
  }
  // echo: how loud each repeat of the melody and rain is. level: set so both tunes sit equally under the sound effects
  const TUNES = {
    rain:   { name: "Digital Rain", bpm: 86,  beats: 96,  lead: LEAD, bars: BARS, jobs: rainJobs, echo: [.36, .15, .06], tail: .22, level: .244 },
    breach: { name: "Breach", bpm: 108, beats: 128, lead: B_LEAD, bars: B_BARS, jobs: breachJobs, echo: [.13, .04], tail: .07, level: .244 }
  };
  for (const T of Object.values(TUNES)) { T.beat = 60 / T.bpm; T.n = Math.round(T.beats * T.beat * RATE); }
  let sd = 9; const noise = () => { sd = sd * 1103515245 + 12345 & 0x7fffffff; return sd / 0x3fffffff - 1; };
  const step = (x, n) => Math.round(x * n) / n;                       // few volume steps = the old-chip grain
  function voice(T, out, [at, len, f, w, vol]) {
    const BEAT = T.beat, N = T.n;
    const s0 = Math.round(at * BEAT * RATE), D = len * BEAT, tail = { lead: T.tail, pad: .5, stab: .05, rain: .25, bass: .06 }[w] || .1, L = Math.floor((D + tail) * RATE); let ph = 0, ph2 = 0, a = 0, b = 0, held = 0;
    const cut = { lead: 3000, pad: 1200, stab: 2200, rain: 5000, bass: 1300, kick: 700, brush: 2200, tick: 4200 }[w], k = 1 - Math.exp(-2 * Math.PI * cut / RATE), lv = vol * { lead: .15, pad: .017, stab: .06, rain: .15, bass: .17, kick: .3, brush: .2, tick: .16 }[w];
    for (let i = 0; i < L; i++) {
      const t = i / RATE; let x = 0, e = 1;
      const off = t > D ? Math.max(0, 1 - (t - D) / tail) : 1;
      if (w === "lead") { ph += f * (1 + .004 * Math.sin(t * 31) * Math.min(1, Math.max(0, t - .35) * 2)) / RATE; ph2 += f * 1.003 / RATE; x = ((ph % 1) < .5 ? 1 : -1) * .7 + (1 - 4 * Math.abs((ph2 % 1) - .5)) * .6; e = Math.min(1, t / .025) * (.55 + .45 * Math.exp(-t * 2.2)) * off * off; }
      else if (w === "pad") { ph += f / RATE; ph2 += f * 1.006 / RATE; x = ((ph % 1) < .5 ? 1 : -1) + ((ph2 % 1) < .5 ? 1 : -1); e = Math.min(1, t / .5) * off; }
      else if (w === "stab") { ph += f / RATE; x = (ph % 1) < .5 ? 1 : -1; e = Math.min(1, t / .004) * Math.exp(-t * 9) * off; }
      else if (w === "rain") { ph += f / RATE; x = (ph % 1) < .25 ? 1.4 : -.47; e = Math.min(1, t / .003) * Math.exp(-t * 11) * off; }
      else if (w === "bass") { ph += f / RATE; const p = ph % 1; x = (1 - 4 * Math.abs(p - .5)) + (((ph * 2) % 1) < .5 ? .3 : -.3) + (p < .5 ? .2 : -.2); e = Math.min(1, t / .008) * (.65 + .35 * Math.exp(-t * 4)) * off; }
      else if (w === "kick") { ph += (48 + 95 * Math.exp(-t * 32)) / RATE; x = Math.sin(ph * 2 * Math.PI); e = Math.exp(-t * 13) * off; }
      else { x = noise(); e = Math.min(1, t / .004) * Math.exp(-t * (w === "tick" ? 60 : 20)) * off; }
      if (i % 2 === 0) held = w === "kick" ? x * e : step(x * e, 24); a += k * (held - a); b += k * (a - b); out[(s0 + i) % N] += (w === "brush" || w === "tick" ? held - a * .5 - b * .5 : b) * lv;   // wrapping round the end keeps the loop seamless
    }
  }
  // echo on the rain and melody only, then a gentle ceiling
  function finish(T, wet, dry) { const N = T.n, d = Math.round(T.beat * .75 * RATE), o = new Float32Array(N); T.echo.forEach((g, k) => { for (let i = 0; i < N; i++) o[(i + d * (k + 1)) % N] += wet[i] * g; }); for (let i = 0; i < N; i++) o[i] = Math.tanh((o[i] + wet[i] + dry[i]) * 1.1) / 1.1; return o; }
  const isWet = j => j[3] === "rain" || j[3] === "lead";
  function render(name, only) { const T = TUNES[name], wet = new Float32Array(T.n), dry = new Float32Array(T.n); sd = 9; for (const j of T.jobs()) if (!only || only.includes(j[3])) voice(T, isWet(j) ? wet : dry, j); return finish(T, wet, dry); }

  // ---------- playing ----------
  const made = {}, waiting = {};
  function make(name, done) {   // a few notes at a time between frames
    if (made[name]) return done(made[name]); if (waiting[name]) { waiting[name].push(done); return; } waiting[name] = [done];
    const T = TUNES[name], J = T.jobs(), wet = new Float32Array(T.n), dry = new Float32Array(T.n); let i = 0, seed = 9;
    (function some() { sd = seed; const t = Date.now(); while (i < J.length && Date.now() - t < 6) { voice(T, isWet(J[i]) ? wet : dry, J[i]); i++; } seed = sd; if (i < J.length) return setTimeout(some, 4); made[name] = finish(T, wet, dry); waiting[name].forEach(f => f(made[name])); delete waiting[name]; })();
  }
  let want = null, on = true, quiet = false, ctx = null, live = null;
  function drop(fade = .5) { if (!live) return; const L = live; live = null; try { L.g.gain.cancelScheduledValues(L.c.currentTime); L.g.gain.setTargetAtTime(0, L.c.currentTime, fade / 3); L.s.stop(L.c.currentTime + fade * 1.5); } catch {} }
  function update(c) {          // call any time: starts, swaps or stops the music to match what's wanted
    if (c && c !== ctx) { live = null; ctx = c; }
    if (!on || !want) return drop();
    if (live && live.name !== want) drop();
    if (live) { live.g.gain.setTargetAtTime(quiet ? 0 : TUNES[want].level, ctx.currentTime, .08); return; }
    if (!ctx || ctx.state !== "running") return;
    const name = want, c0 = ctx;
    make(name, d => { if (want !== name || !on || live || ctx !== c0) return; try { const b = c0.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); const s = c0.createBufferSource(), g = c0.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(quiet ? 0 : TUNES[name].level, c0.currentTime, .15); s.connect(g); g.connect(c0.destination); s.start(); live = { name, s, g, c: c0 }; } catch {} });
  }
  return { RATE, TUNES, render, make,
    play(c, name) { want = name; update(c); }, stop() { want = null; update(); }, setOn(v, c) { on = v; update(c); }, hush(v) { if (v !== quiet) { quiet = v; update(); } }, check(c) { if (want && on && (!live || c !== ctx)) update(c); },
    get playing() { return live && live.name; } };
})();
if (typeof module !== "undefined") module.exports = MUSIC;
