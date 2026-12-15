// Original chiptune loops for Number Knights, played with the device's own sound chip (Web Audio).
// Notes are [name, beats]; null is a rest. Each tune loops forever, quietly.
const MUSIC = (() => {
  const NOTE = { C: -9, "C#": -8, D: -7, "D#": -6, E: -5, F: -4, "F#": -3, G: -2, "G#": -1, A: 0, "A#": 1, B: 2 };
  const freq = n => { const m = n.match(/^([A-G]#?)(\d)$/); return 440 * Math.pow(2, (NOTE[m[1]] + (m[2] - 4) * 12) / 12); };

  // Build an arpeggio track from chord names: 8 eighth notes per bar.
  const CHORDS = {
    Am: ["A4", "C5", "E5", "C5", "A4", "C5", "E5", "A5"], F: ["F4", "A4", "C5", "A4", "F4", "A4", "C5", "F5"],
    C: ["C5", "E5", "G5", "E5", "C5", "E5", "G5", "C6"], G: ["G4", "B4", "D5", "B4", "G4", "B4", "D5", "G5"],
    E: ["E4", "G#4", "B4", "G#4", "E4", "G#4", "B4", "E5"], Dm: ["D4", "F4", "A4", "F4", "D4", "F4", "A4", "D5"]
  };
  const arp = names => names.flatMap(c => CHORDS[c].map(n => [n, 0.5]));
  const bass = (roots, pattern = "rf") => roots.flatMap(r => {
    const [root, fifth] = r;
    return pattern === "drive" ? Array(8).fill(0).map((_, i) => [i % 2 ? fifth : root, 0.5]) : [[root, 1], [fifth, 1], [root, 1], [fifth, 1]];
  });

  const TUNES = {
    // Title screen: heroic and adventurous, G major
    title: { bpm: 120, tracks: [
      { wave: "square", vol: 0.028, notes: [
        ["D5", 1], ["G5", 1.5], ["A5", .5], ["B5", 1],
        ["A5", .5], ["G5", .5], ["E5", 1], ["D5", 2],
        ["C5", 1], ["E5", 1.5], ["F#5", .5], ["G5", 1],
        ["A5", 1], ["F#5", 1], ["D5", 2],
        ["D5", 1], ["G5", 1.5], ["A5", .5], ["B5", 1],
        ["C6", .5], ["B5", .5], ["A5", 1], ["G5", 1], ["E5", 1],
        ["C6", 1], ["B5", .5], ["A5", .5], ["G5", 1], ["F#5", 1],
        ["G5", 3], [null, 1] ] },
      { wave: "square", vol: 0.012, notes: [
        ["B4", 2], ["D5", 2], ["B4", 2], ["G4", 2], ["G4", 2], ["C5", 2], ["F#4", 2], ["A4", 2],
        ["B4", 2], ["D5", 2], ["E5", 2], ["C5", 2], ["E5", 2], ["D5", 2], ["B4", 3], [null, 1] ] },
      { wave: "triangle", vol: 0.08, notes: bass([["G2", "D3"], ["E2", "B2"], ["C3", "G3"], ["D3", "A3"], ["G2", "D3"], ["C3", "G3"], ["D3", "A3"], ["G2", "D3"]], "drive") }
    ], hat: [0.5, 0.006] },

    // Meadow: sunny, bouncy, C major
    meadow: { bpm: 116, tracks: [
      { wave: "square", vol: 0.028, notes: [
        ["E5", .5], ["G5", .5], ["C6", 1], ["G5", .5], ["E5", .5], ["D5", 1],
        ["C5", .5], ["D5", .5], ["E5", .5], ["G5", .5], ["A5", 1], ["G5", 1],
        ["F5", .5], ["A5", .5], ["C6", 1], ["A5", .5], ["F5", .5], ["E5", 1],
        ["D5", .5], ["E5", .5], ["F5", .5], ["D5", .5], ["G5", 2],
        ["E5", .5], ["G5", .5], ["C6", 1], ["G5", .5], ["E5", .5], ["D5", 1],
        ["C5", .5], ["D5", .5], ["E5", .5], ["G5", .5], ["A5", 1], ["C6", 1],
        ["B5", .5], ["A5", .5], ["G5", .5], ["F5", .5], ["E5", 1], ["D5", 1],
        ["C5", 2], [null, 2] ] },
      { wave: "triangle", vol: 0.07, notes: bass([["C3", "G3"], ["C3", "G3"], ["F3", "C4"], ["G3", "D4"], ["C3", "G3"], ["A2", "E3"], ["G2", "D3"], ["C3", "G3"]]) }
    ], hat: [0.5, 0.006] },

    // Crystal Cave: twinkly and mysterious, A minor
    cave: { bpm: 92, tracks: [
      { wave: "triangle", vol: 0.05, notes: arp(["Am", "F", "C", "G", "Am", "F", "E", "E"]) },
      { wave: "square", vol: 0.018, notes: [
        [null, 2], ["E5", 1], ["C5", 1], [null, 2], ["F5", 1], ["A5", 1],
        ["G5", 2], ["E5", 2], ["D5", 3], [null, 1],
        [null, 2], ["E5", 1], ["A5", 1], ["C6", 2], ["A5", 2],
        ["B5", 2], ["G#5", 2], ["E5", 3], [null, 1] ] },
      { wave: "triangle", vol: 0.06, notes: bass([["A2", "E3"], ["F2", "C3"], ["C3", "G3"], ["G2", "D3"], ["A2", "E3"], ["F2", "C3"], ["E2", "B2"], ["E2", "B2"]]) }
    ] },

    // Spooky Castle: tiptoe-spooky but silly, D minor
    castle: { bpm: 108, tracks: [
      { wave: "square", vol: 0.026, notes: [
        ["D5", .5], [null, .5], ["A4", .5], ["D5", .5], ["F5", 1], ["E5", 1],
        ["D5", .5], [null, .5], ["A4", .5], ["D5", .5], ["E5", 2],
        ["F5", .5], [null, .5], ["C5", .5], ["F5", .5], ["A5", 1], ["G5", 1],
        ["F5", .5], ["E5", .5], ["D5", .5], ["C#5", .5], ["D5", 2],
        ["D5", .5], [null, .5], ["A4", .5], ["D5", .5], ["F5", 1], ["A5", 1],
        ["A#5", .5], ["A5", .5], ["G5", .5], ["F5", .5], ["E5", 2],
        ["F5", .5], ["G5", .5], ["A5", .5], ["F5", .5], ["E5", .5], ["F5", .5], ["D5", 1],
        ["C#5", 1], ["E5", 1], ["A4", 2] ] },
      { wave: "triangle", vol: 0.07, notes: bass([["D3", "A2"], ["D3", "A2"], ["F3", "C3"], ["A2", "D3"], ["D3", "A2"], ["A#2", "F3"], ["F3", "C3"], ["A2", "E3"]]) }
    ], hat: [1, 0.005] },

    // Sunken Sea: gentle and swaying, F major
    sea: { bpm: 100, tracks: [
      { wave: "triangle", vol: 0.06, notes: [
        ["F5", 1.5], ["A5", .5], ["C6", 1], ["A5", 1],
        ["G5", 1.5], ["A5", .5], ["G5", 1], ["F5", 1],
        ["D5", 1.5], ["F5", .5], ["A5", 1], ["G5", 1],
        ["E5", 1.5], ["G5", .5], ["C5", 2],
        ["F5", 1.5], ["A5", .5], ["C6", 1], ["D6", 1],
        ["C6", 1.5], ["A5", .5], ["F5", 1], ["D5", 1],
        ["E5", 1], ["G5", 1], ["A#5", 1], ["E5", 1],
        ["F5", 3], [null, 1] ] },
      { wave: "square", vol: 0.012, notes: [
        ["A4", 2], ["C5", 2], ["G4", 2], ["E4", 2], ["F4", 2], ["A4", 2], ["G4", 2], ["E4", 2],
        ["A4", 2], ["C5", 2], ["F4", 2], ["A4", 2], ["C5", 2], ["G4", 2], ["A4", 3], [null, 1] ] },
      { wave: "triangle", vol: 0.07, notes: bass([["F2", "C3"], ["C3", "G3"], ["D3", "A3"], ["C3", "G3"], ["F2", "C3"], ["D3", "A3"], ["C3", "G3"], ["F2", "C3"]]) }
    ] },

    // THE BAD GUY: dramatic and villainous, C minor
    villain: { bpm: 132, tracks: [
      { wave: "square", vol: 0.027, notes: [
        ["C5", .5], ["C5", .5], ["D#5", .5], ["C5", .5], ["G5", 1], ["F#5", 1],
        ["F5", .5], ["D#5", .5], ["D5", .5], ["D#5", .5], ["C5", 2],
        ["G#4", .5], ["C5", .5], ["D#5", .5], ["G#5", .5], ["G5", 1], ["D#5", 1],
        ["F5", .5], ["G5", .5], ["F5", .5], ["D#5", .5], ["D5", 1], ["B4", 1],
        ["C5", .5], ["C5", .5], ["D#5", .5], ["C5", .5], ["G5", 1], ["G#5", 1],
        ["G5", .5], ["F5", .5], ["D#5", .5], ["F5", .5], ["G5", 2],
        ["G#5", 1], ["G5", 1], ["F5", 1], ["D#5", 1],
        ["D5", 1], ["B4", 1], ["C5", 2] ] },
      { wave: "triangle", vol: 0.085, notes: bass([["C2", "C3"], ["C2", "C3"], ["G#2", "G#1"], ["G2", "G1"], ["C2", "C3"], ["D#2", "D#3"], ["F2", "F3"], ["G2", "G1"]], "drive") }
    ], hat: [0.5, 0.009] },

    // Boss: faster and driving, E minor
    boss: { bpm: 144, tracks: [
      { wave: "square", vol: 0.026, notes: [
        ["E5", .5], ["E5", .5], ["G5", .5], ["E5", .5], ["A5", .5], ["G5", .5], ["E5", .5], ["D5", .5],
        ["E5", .5], ["E5", .5], ["G5", .5], ["E5", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["A5", .5],
        ["C6", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["A5", .5], ["G5", .5], ["E5", .5], ["D5", .5],
        ["E5", 1], ["B4", 1], ["D5", 1], ["D#5", 1],
        ["G5", .5], ["G5", .5], ["B5", .5], ["G5", .5], ["C6", .5], ["B5", .5], ["A5", .5], ["G5", .5],
        ["F#5", .5], ["G5", .5], ["A5", .5], ["F#5", .5], ["D5", 1], ["F#5", 1],
        ["E5", .5], ["F#5", .5], ["G5", .5], ["A5", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["F#5", .5],
        ["E5", 2], ["B4", 1], ["D#5", 1] ] },
      { wave: "triangle", vol: 0.08, notes: bass([["E2", "E3"], ["E2", "E3"], ["C3", "C2"], ["B2", "B1"], ["G2", "G3"], ["D2", "D3"], ["C3", "C2"], ["B2", "B1"]], "drive") }
    ], hat: [0.5, 0.008] }
  };

  let ctx = null, master = null, bus = null, current = null, timer = null, enabled = true, volume = 0.36;

  function ensure(audioCtx) {
    if (ctx) return true;
    try {
      ctx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      bus = ctx.createGain(); bus.gain.value = volume; bus.connect(ctx.destination); // the music volume knob
      return true;
    } catch { return false; }
  }

  function noise() {
    const len = ctx.sampleRate * 0.05, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function play(name, audioCtx) {
    if (!enabled) { current = { name, waiting: true }; return; }
    if (current && current.name === name && !current.waiting) return;
    stop();
    if (!ensure(audioCtx)) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const tune = TUNES[name];
    master = ctx.createGain(); master.gain.value = 0; master.connect(bus);
    master.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2); // gentle fade-in
    const beat = 60 / tune.bpm;
    const loopBeats = Math.max(...tune.tracks.map(t => t.notes.reduce((s, n) => s + n[1], 0)));
    const state = { name, tune, beat, loopBeats, start: ctx.currentTime + 0.15, next: tune.tracks.map(() => ({ i: 0, t: 0 })), hatT: 0, gain: master, hatBuf: noise() };
    current = state;
    const schedule = () => {
      if (current !== state) return;
      const ahead = ctx.currentTime + 0.4;
      tune.tracks.forEach((tr, k) => {
        const cur = state.next[k];
        while (state.start + cur.t * beat < ahead) {
          const [n, len] = tr.notes[cur.i % tr.notes.length];
          const when = state.start + cur.t * beat;
          if (n) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = tr.wave; o.frequency.value = freq(n);
            const dur = len * beat * 0.9;
            g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(tr.vol, when + 0.01);
            g.gain.setValueAtTime(tr.vol, when + dur * 0.6); g.gain.linearRampToValueAtTime(0, when + dur);
            o.connect(g); g.connect(state.gain); o.start(when); o.stop(when + dur + 0.02);
          }
          cur.t += len; cur.i++;
        }
      });
      if (tune.hat) {
        const [every, vol] = tune.hat;
        while (state.start + state.hatT * beat < ahead) {
          const when = state.start + state.hatT * beat;
          const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
          s.buffer = state.hatBuf; f.type = "highpass"; f.frequency.value = 7000;
          g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
          s.connect(f); f.connect(g); g.connect(state.gain); s.start(when); s.stop(when + 0.05);
          state.hatT += every;
        }
      }
    };
    schedule();
    timer = setInterval(schedule, 100);
  }

  function stop() {
    clearInterval(timer); timer = null;
    if (current && current.gain && ctx) {
      const g = current.gain;
      try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(g.gain.value, ctx.currentTime); g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3); } catch {}
      setTimeout(() => { try { g.disconnect(); } catch {} }, 400);
    }
    current = null;
  }

  function setEnabled(on, audioCtx) {
    enabled = on;
    if (!on) { const name = current && current.name; stop(); if (name) current = { name, waiting: true }; }
    else if (current && current.waiting) { const name = current.name; current = null; play(name, audioCtx); }
  }

  // Pause when the app is in the background, resume when it comes back.
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    try { document.hidden ? ctx.suspend() : ctx.resume(); } catch {}
  });

  // 0 to 1, from the slider
  function setVolume(v) {
    volume = v;
    if (bus && ctx) { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(v, ctx.currentTime, 0.05); }
  }

  return { play, stop, setEnabled, setVolume, TUNES, get context() { return ctx; }, get playing() { return current && !current.waiting ? current.name : null; } };
})();
