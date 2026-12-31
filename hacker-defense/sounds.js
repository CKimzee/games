// Crunchy old-computer sounds, worked out in code (no recordings). Each one is built the way an early sound chip would:
// simple waves, few samples, only 32 volume steps. A soft filter then takes off the harsh top, so it's crunchy but not shrill.
// SOUNDS.render(name, pitch) gives the raw samples (tools/sound-preview.js uses it too); SOUNDS.play(audioCtx, name) plays one.
const SOUNDS = (() => {
  const RATE = 22050;
  let noiseSeed = 1; const noise = () => { noiseSeed = noiseSeed * 1103515245 + 12345 & 0x7fffffff; return noiseSeed / 0x3fffffff - 1; };
  // one voice: { w: wave, f: pitch or list of pitches (played in turn), to: slide to, d: seconds, at: start, v: volume, hold: samples to hold (more = crunchier), a: fade-in, curve }
  const V = (w, f, d, v, o = {}) => ({ w, f, d, v, at: 0, hold: 2, a: .002, curve: 1.6, ...o });
  const seq = (w, notes, step, v, o = {}) => notes.map((f, i) => V(w, f, step * (o.ring || 1.5), v, { ...o, at: (o.at || 0) + i * step }));
  const LIST = {
    // defenses
    ping:   { level: .34, gap: .055, voices: [V("square", 760, .055, .7, { to: 430 }), V("noise", 2600, .012, .3)] },
    purge:  { level: .5, gap: .07, voices: [V("square", 330, .12, .5, { to: 110, hold: 3 }), V("tri", 220, .13, .7, { to: 80 }), V("noise", 2600, .06, .5, { to: 900, hold: 3 })] },
    boom:   { level: .75, gap: .08, voices: [V("noise", 3600, .34, .85, { to: 300, hold: 4 }), V("tri", 120, .3, .9, { to: 38 })] },
    trace:  { level: .7, gap: .07, voices: [V("saw", 1250, .24, .6, { to: 110, hold: 3 }), V("square", 625, .2, .35, { to: 60, hold: 3 }), V("noise", 2400, .06, .5, { hold: 2 })] },
    // viruses breaking up
    swarm:  { level: .3, gap: .045, voices: [V("square", 520, .05, .6, { to: 900, hold: 3 })] },
    chief:  { level: .4, gap: .06, voices: [V("square", 420, .07, .6, { to: 700, hold: 3 }), V("noise", 1600, .05, .3, { at: .02, hold: 4 })] },
    runner: { level: .42, gap: .06, voices: [...seq("square", [700, 350, 900, 280], .022, .55, { hold: 3, ring: 1 })] },
    walker: { level: .42, gap: .06, voices: [V("square", 330, .09, .6, { to: 120, hold: 4 }), V("noise", 3000, .07, .5, { hold: 3 })] },
    tank:   { level: .7, gap: .1, voices: [V("noise", 2800, .26, .8, { to: 400, hold: 5 }), V("saw", 170, .26, .6, { to: 45, hold: 5 }), V("square", 240, .06, .4, { hold: 4 })] },
    boss:   { level: .9, gap: .3, voices: [V("saw", 300, 1.1, .6, { to: 35, hold: 5 }), V("noise", 3200, 1.0, .6, { to: 200, hold: 5 }), ...seq("square", [392, 330, 262, 196, 131], .12, .4, { hold: 4 })] },
    // you
    build:  { level: .45, gap: .1, voices: [...[0, .05, .09, .15, .2, .24].map((at, i) => V("noise", [4200, 3400, 4600, 3600, 4400, 3800][i], .018, .8, { at, hold: 3 })), ...seq("square", [330, 494], .07, .5, { at: .36, hold: 3 })] },
    upgrade:{ level: .45, gap: .1, voices: seq("square", [262, 330, 392, 523, 659], .055, .55, { hold: 3, ring: 1.8 }) },
    remove: { level: .42, gap: .1, voices: seq("square", [392, 294, 196], .06, .55, { hold: 4 }) },
    tap:    { level: .22, gap: .03, voices: [V("square", 440, .03, .6, { hold: 3 })] },
    // the big moments
    wave:   { level: .5, gap: .3, voices: [...seq("square", [196, 196, 294], .1, .5, { hold: 3 }), V("tri", 98, .4, .8)] },
    queen:  { level: .7, gap: 1, voices: [0, .32, .64].flatMap(at => [V("saw", 165, .24, .6, { to: 233, at, hold: 4 }), V("square", 82, .24, .5, { to: 117, at, hold: 4 })]) },
    leak:   { level: .8, gap: .25, voices: [V("square", 233, .13, .6, { hold: 4 }), V("square", 165, .2, .6, { at: .13, hold: 4 }), V("noise", 700, .2, .5, { hold: 6 })] },
    clear:  { level: .5, gap: .5, voices: [...seq("square", [392, 494, 587, 784], .085, .5, { hold: 2, ring: 1.7 }), ...seq("tri", [196, 294], .17, .7)] },
    won:    { level: .6, gap: 1, voices: [...seq("square", [262, 330, 392, 523, 392, 523, 659, 784], .12, .45, { hold: 2, ring: 1.6 }), ...seq("tri", [131, 165, 196, 262], .24, .8), V("square", 523, .7, .35, { at: .96 }), V("square", 659, .7, .3, { at: .96 }), V("tri", 131, .7, .8, { at: .96 })] },
    lost:   { level: .7, gap: 1, voices: [...seq("square", [330, 294, 247, 196], .17, .45, { hold: 4, ring: 1.3 }), V("saw", 196, .9, .5, { to: 28, at: .68, hold: 6 }), V("noise", 600, .8, .25, { to: 90, at: .75, hold: 8 })] }
  };
  function render(name, pitch = 1) {
    const S = LIST[name], n = Math.ceil((Math.max(...S.voices.map(v => v.at + v.d)) + .03) * RATE), out = new Float32Array(n); noiseSeed = 7;
    for (const v of S.voices) {
      const s0 = Math.floor(v.at * RATE), L = Math.floor(v.d * RATE); let ph = 0, held = 0, nz = 0;
      for (let i = 0; i < L; i++) {
        const q = i / L, f = v.f * pitch * (v.to ? Math.pow(v.to / v.f, q) : 1), old = ph; ph += f / RATE; if (Math.floor(ph * 2) !== Math.floor(old * 2)) nz = noise();   // noise changes at the pitch's speed
        if (i % v.hold === 0) { const p = ph % 1, x = v.w === "square" ? (p < .5 ? 1 : -1) : v.w === "saw" ? 2 * p - 1 : v.w === "tri" ? 1 - 4 * Math.abs(p - .5) : nz; const env = Math.min(1, i / RATE / v.a) * Math.pow(1 - q, v.curve); held = Math.round(x * env * 15.5) / 15.5; }
        out[s0 + i] += held * v.v * .6;
      }
    }
    let a = 0, b = 0; const k = 1 - Math.exp(-2 * Math.PI * 6200 / RATE); for (let i = 0; i < n; i++) { a += k * (out[i] - a); b += k * (a - b); out[i] = Math.tanh(b * S.level * 1.3) * .8; }   // soft filter, soft ceiling
    for (let i = 0; i < 200 && i < n; i++) out[n - 1 - i] *= i / 200;
    return out;
  }
  // playing: sounds are made once and kept; each has a shortest gap between repeats so a crowd never turns into a roar
  let ctx = null, bus = null, bufs = {}; const last = {};
  function play(c, name, vol = 1) {
    if (!c || c.state !== "running") return;
    try {
      if (c !== ctx) { ctx = c; bufs = {}; for (const k in last) delete last[k]; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = .12; bus = c.createGain(); bus.gain.value = .55; bus.connect(comp); comp.connect(c.destination); }
      const t = c.currentTime; if (last[name] !== undefined && t - last[name] < LIST[name].gap) return; last[name] = t;
      const v = Math.floor(Math.random() * 3), k = name + v;   // three slightly different pitches, so repeats don't drone
      if (!bufs[k]) { const d = render(name, LIST[name].gap < .2 ? [.94, 1, 1.06][v] : 1), b = c.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); bufs[k] = b; }
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = bufs[k]; g.gain.value = vol; s.connect(g); g.connect(bus); s.start();
    } catch {}
  }
  return { RATE, LIST, render, play };
})();
if (typeof module !== "undefined") module.exports = SOUNDS;
