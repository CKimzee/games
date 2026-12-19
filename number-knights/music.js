// Original music for Number Knights, played live by the device (Web Audio), not recordings.
// Each tune has two verses (the second answers the first) and loops quietly.
// Notes are [name, beats]; null is a rest. Tracks say which soft instrument plays them.
const MUSIC = (() => {
  const NOTE = { C: -9, "C#": -8, D: -7, "D#": -6, E: -5, F: -4, "F#": -3, G: -2, "G#": -1, A: 0, "A#": 1, B: 2 };
  const freq = n => { const m = n.match(/^([A-G]#?)(\d)$/); return 440 * Math.pow(2, (NOTE[m[1]] + (m[2] - 4) * 12) / 12); };

  // ---------- note builders ----------
  const CHORDS = {
    Am: ["A4", "C5", "E5", "C5", "A4", "C5", "E5", "A5"], F: ["F4", "A4", "C5", "A4", "F4", "A4", "C5", "F5"],
    C: ["C5", "E5", "G5", "E5", "C5", "E5", "G5", "C6"], G: ["G4", "B4", "D5", "B4", "G4", "B4", "D5", "G5"],
    E: ["E4", "G#4", "B4", "G#4", "E4", "G#4", "B4", "E5"], Dm: ["D4", "F4", "A4", "F4", "D4", "F4", "A4", "D5"]
  };
  const arp = names => names.flatMap(c => CHORDS[c].map(n => [n, 0.5]));
  const bass = (roots, pattern = "rf") => roots.flatMap(([root, fifth]) =>
    pattern === "drive" ? Array(8).fill(0).map((_, i) => [i % 2 ? fifth : root, 0.5]) : [[root, 1], [fifth, 1], [root, 1], [fifth, 1]]);

  // Bass lines built one measure at a time, so the bass can change from section to section.
  const SH = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const shift = (n, k) => { const m = n.match(/^([A-G]#?)(\d)$/), i = SH.indexOf(m[1]) + +m[2] * 12 + k; return SH[i % 12] + Math.floor(i / 12); };
  const BASS = {
    hold: r => [[r, 4]],                                                             // one long tone
    half: r => [[r, 2], [shift(r, 7), 2]],                                           // two calm half notes
    walk: (r, next) => [[r, 1], [shift(r, 7), 1], [shift(r, 12), 1], [shift(next, -1), 1]], // walks up and leads into the next chord
    sync: r => [[r, 1.5], [shift(r, 7), 1.5], [shift(r, 12), 1]],                     // a lilting 3-3-2 rhythm
    bounce: r => { const f = shift(r, 7), o = shift(r, 12); return [[r, .5], [null, .5], [o, .5], [r, .5], [f, .5], [null, .5], [o, .5], [f, .5]]; },
    tiptoe: r => [[r, .5], [null, 1.5], [shift(r, 7), .5], [null, 1.5]]              // sneaky, with space
  };
  const line = spec => spec.flatMap(([r, pat], i) => BASS[pat](r, (spec[i + 1] || spec[0])[0]));

  // ---------- soft instruments: play(ctx, frequency, start, length, output, volume) ----------
  function tone(ctx, type, f, t, out, shape, detune = 0, stopAt = 4) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = detune;
    shape(g.gain); o.connect(g); g.connect(out); o.start(t); o.stop(t + stopAt);
  }
  const INST = {
    // a sweet chiming music box
    musicBox(ctx, f, t, dur, out, vol) {
      const ring = Math.max(1.6, dur * 1.1); // long notes ring out longer
      [[1, 1, ring], [2, 0.25, 0.6], [5.4, 0.06, 0.25]].forEach(([m, a, d]) =>
        tone(ctx, "sine", f * m, t, out, g => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(vol * a, t + 0.004); g.exponentialRampToValueAtTime(0.0001, t + d); }, 0, d + 0.1));
    },
    // wooden mallets
    marimba(ctx, f, t, dur, out, vol) {
      const strike = (at, v) => [[1, 1, 0.7], [4, 0.18, 0.12], [9.9, 0.05, 0.05]].forEach(([m, a, d]) =>
        tone(ctx, "sine", f * m, at, out, g => { g.setValueAtTime(0, at); g.linearRampToValueAtTime(v * a, at + 0.003); g.exponentialRampToValueAtTime(0.0001, at + d); }, 0, 0.8));
      strike(t, vol);
      if (dur > 0.8) for (let at = t + 0.11, k = 0; at < t + dur - 0.05; at += 0.11, k++) // a soft roll holds long notes, fading away
        strike(at, vol * 0.45 * Math.pow(0.15, (at - t) / dur) * (k % 2 ? 0.85 : 1));
    },
    // soft breathy flute with a gentle wobble
    flute(ctx, f, t, dur, out, vol) {
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = f * 3; lp.connect(out);
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = "triangle"; o.frequency.value = f; lfo.frequency.value = 5;
      lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.15); lg.gain.linearRampToValueAtTime(f * 0.004, t + 0.35);
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.07); g.gain.setValueAtTime(vol, t + dur * 0.85); g.gain.linearRampToValueAtTime(0, t + dur + 0.12);
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 0.2); lfo.start(t); lfo.stop(t + dur + 0.2);
    },
    // plucked strings (pizzicato): bright for an instant, then mellow
    pluck(ctx, f, t, dur, out, vol) {
      if (dur > 0.8) { // long notes: the same pluck, with a soft bow fading in underneath to hold the note
        const bl = ctx.createBiquadFilter(); bl.type = "lowpass"; bl.frequency.value = Math.min(f * 1.8, 1600); bl.connect(out);
        const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.type = "sawtooth"; o.frequency.value = f; lfo.frequency.value = 5;
        lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.35); lg.gain.linearRampToValueAtTime(f * 0.003, t + 0.7);
        lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 0.42, t + 0.35); g.gain.setValueAtTime(vol * 0.42, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur + 0.25);
        // gentle tremolo (a soft pulsing in volume) that grows in once the bow is holding the note
        const trem = ctx.createGain(), tl = ctx.createOscillator(), td = ctx.createGain();
        tl.frequency.value = 6.5; trem.gain.value = 0.82;
        td.gain.setValueAtTime(0, t); td.gain.setValueAtTime(0, t + 0.35); td.gain.linearRampToValueAtTime(0.18, t + 0.8);
        tl.connect(td); td.connect(trem.gain);
        o.connect(g); g.connect(trem); trem.connect(bl); o.start(t); o.stop(t + dur + 0.3); lfo.start(t); lfo.stop(t + dur + 0.3); tl.start(t); tl.stop(t + dur + 0.3);
      }
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 1;
      lp.frequency.setValueAtTime(Math.min(f * 4, 3000), t); lp.frequency.exponentialRampToValueAtTime(f * 1.3, t + 0.2); lp.connect(out);
      tone(ctx, "sawtooth", f, t, lp, g => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(vol, t + 0.004); g.exponentialRampToValueAtTime(0.0001, t + 0.55); }, 0, 0.6);
    },
    // warm, rounded brass for boss fights
    brass(ctx, f, t, dur, out, vol) {
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.7;
      lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(f * 3.2, t + 0.06); lp.frequency.linearRampToValueAtTime(f * 2.2, t + 0.25); lp.connect(out);
      [-5, 5].forEach(det => tone(ctx, "sawtooth", f, t, lp, g => {
        g.setValueAtTime(0, t); g.linearRampToValueAtTime(vol * 0.5, t + 0.04); g.setValueAtTime(vol * 0.5, t + dur * 0.8); g.linearRampToValueAtTime(0, t + dur + 0.1);
      }, det, dur + 0.15));
    },
    // deep held tone with a slow shimmer, for the sea and the cave
    drone(ctx, f, t, dur, out, vol) {
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; lp.connect(out);
      [[0.5, 0.35, 0], [1, 0.6, -4], [1, 0.6, 4], [2, 0.22, 0]].forEach(([m, a, det]) =>
        tone(ctx, "sine", f * m, t, lp, g => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(vol * a, t + 0.4); g.linearRampToValueAtTime(vol * a * 0.75, t + dur);
          g.linearRampToValueAtTime(0, t + dur + 0.7); }, det, dur + 0.8));
    },
    // sleigh bells: a quick shimmer of tiny high bells (higher written notes ring louder, for the beat)
    sleighBells(ctx, f, t, dur, out, vol) {
      const v = vol * (f > 400 ? 1 : 0.45);
      [2637, 3322, 3951, 4699].forEach((hz, i) => tone(ctx, "sine", hz, t + i * 0.006, out, g => {
        g.setValueAtTime(0, t); g.linearRampToValueAtTime(v * (1 - i * 0.15), t + 0.004 + i * 0.006); g.exponentialRampToValueAtTime(0.0001, t + 0.13); }, i * 6, 0.16));
    },
    // soft round bass
    softBass(ctx, f, t, dur, out, vol) {
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500; lp.connect(out);
      const len = Math.max(dur, 0.36);
      tone(ctx, "triangle", f, t, lp, g => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(vol, t + 0.01); g.exponentialRampToValueAtTime(vol * 0.3, t + 0.35);
        g.setValueAtTime(vol * 0.3, t + len); g.exponentialRampToValueAtTime(0.0001, t + len + 0.15); }, 0, len + 0.2);
    }
  };

  // ---------- the tunes (verse A, then verse B that answers it) ----------
  // level: overall loudness, set so each tune sits a little under the old chiptune music
  const TUNES = {
    // Title screen: heroic and adventurous, G major
    title: { bpm: 120, reverb: 0.3, level: 0.23, tracks: [
      { inst: "flute", vol: 0.16, oct: -1, notes: [
        ["D5", 1], ["G5", 1.5], ["A5", .5], ["B5", 1],   ["A5", .5], ["G5", .5], ["E5", 1], ["D5", 2],
        ["C5", 1], ["E5", 1.5], ["F#5", .5], ["G5", 1],  ["A5", 1], ["F#5", 1], ["D5", 2],
        ["D5", 1], ["G5", 1.5], ["A5", .5], ["B5", 1],   ["C6", .5], ["B5", .5], ["A5", 1], ["G5", 1], ["E5", 1],
        ["C6", 1], ["B5", .5], ["A5", .5], ["G5", 1], ["F#5", 1],   ["G5", 3], [null, 1],
        // verse B
        ["E5", 1], ["G5", 1.5], ["F#5", .5], ["E5", 1],  ["D5", .5], ["E5", .5], ["G5", 1], ["B5", 2],
        ["C6", 1], ["B5", 1.5], ["A5", .5], ["G5", 1],   ["A5", 1], ["B5", 1], ["A5", 2],
        ["E5", 1], ["G5", 1.5], ["F#5", .5], ["E5", 1],  ["D5", .5], ["G5", .5], ["B5", 1], ["D6", 2],
        ["C6", 1], ["A5", .5], ["F#5", .5], ["A5", 1], ["D5", 1],   ["G5", 3], [null, 1] ] },
      { inst: "musicBox", vol: 0.07, oct: 0, notes: [
        ["B4", 2], ["D5", 2], ["B4", 2], ["G4", 2], ["G4", 2], ["C5", 2], ["F#4", 2], ["A4", 2],
        ["B4", 2], ["D5", 2], ["E5", 2], ["C5", 2], ["E5", 2], ["D5", 2], ["B4", 3], [null, 1],
        ["C5", 2], ["E5", 2], ["B4", 2], ["D5", 2], ["E5", 2], ["G5", 2], ["F#5", 2], ["D5", 2],
        ["C5", 2], ["E5", 2], ["B4", 2], ["D5", 2], ["E5", 2], ["C5", 2], ["B4", 3], [null, 1] ] },
      { inst: "softBass", vol: 0.16, oct: 0, notes: bass([["G2", "D3"], ["E2", "B2"], ["C3", "G3"], ["D3", "A3"], ["G2", "D3"], ["C3", "G3"], ["D3", "A3"], ["G2", "D3"],
        ["C3", "G3"], ["G2", "D3"], ["A2", "E3"], ["D3", "A3"], ["C3", "G3"], ["G2", "D3"], ["D3", "A3"], ["G2", "D3"]], "drive") }
    ] },

    // Meadow: sunny and bouncy, C major, music box
    meadow: { bpm: 116, reverb: 0.3, level: 0.35, tracks: [
      { inst: "musicBox", vol: 0.13, oct: 0, notes: [
        ["E5", .5], ["G5", .5], ["C6", 1], ["G5", .5], ["E5", .5], ["D5", 1],
        ["C5", .5], ["D5", .5], ["E5", .5], ["G5", .5], ["A5", 1], ["G5", 1],
        ["F5", .5], ["A5", .5], ["C6", 1], ["A5", .5], ["F5", .5], ["E5", 1],
        ["D5", .5], ["E5", .5], ["F5", .5], ["D5", .5], ["G5", 2],
        ["E5", .5], ["G5", .5], ["C6", 1], ["G5", .5], ["E5", .5], ["D5", 1],
        ["C5", .5], ["D5", .5], ["E5", .5], ["G5", .5], ["A5", 1], ["C6", 1],
        ["B5", .5], ["A5", .5], ["G5", .5], ["F5", .5], ["E5", 1], ["D5", 1],
        ["C5", 2], [null, 2],
        // verse B
        ["A5", .5], ["G5", .5], ["E5", 1], ["G5", .5], ["A5", .5], ["C6", 1],
        ["B5", .5], ["A5", .5], ["G5", 1], ["E5", 2],
        ["F5", .5], ["E5", .5], ["D5", 1], ["F5", .5], ["A5", .5], ["G5", 1],
        ["E5", .5], ["D5", .5], ["C5", .5], ["D5", .5], ["E5", 2],
        ["A5", .5], ["G5", .5], ["E5", 1], ["G5", .5], ["A5", .5], ["C6", 1],
        ["D6", .5], ["C6", .5], ["B5", 1], ["A5", 1], ["G5", 1],
        ["F5", .5], ["E5", .5], ["D5", .5], ["G5", .5], ["C6", 1], ["B5", 1],
        ["C6", 2], [null, 2] ] },
      { inst: "softBass", vol: 0.16, oct: 0, notes: bass([["C3", "G3"], ["C3", "G3"], ["F3", "C4"], ["G3", "D4"], ["C3", "G3"], ["A2", "E3"], ["G2", "D3"], ["C3", "G3"],
        ["A2", "E3"], ["E2", "B2"], ["D3", "A3"], ["C3", "G3"], ["A2", "E3"], ["G2", "D3"], ["G2", "D3"], ["C3", "G3"]]) }
    ] },

    // Sunken Sea: gentle, deep and swaying, F major, soft flute over a deep held tone
    sea: { bpm: 100, reverb: 0.45, level: 0.22, tracks: [
      { inst: "flute", vol: 0.16, oct: -1, notes: [
        ["F5", 1.5], ["A5", .5], ["C6", 1], ["A5", 1],   ["G5", 1.5], ["A5", .5], ["G5", 1], ["F5", 1],
        ["D5", 1.5], ["F5", .5], ["A5", 1], ["G5", 1],   ["E5", 1.5], ["G5", .5], ["C5", 2],
        ["F5", 1.5], ["A5", .5], ["C6", 1], ["D6", 1],   ["C6", 1.5], ["A5", .5], ["F5", 1], ["D5", 1],
        ["E5", 1], ["G5", 1], ["A#5", 1], ["E5", 1],     ["F5", 3], [null, 1],
        // verse B
        ["A5", 1.5], ["G5", .5], ["F5", 1], ["D5", 1],   ["C5", 1.5], ["D5", .5], ["F5", 2],
        ["G5", 1.5], ["A5", .5], ["A#5", 1], ["A5", 1],  ["G5", 1.5], ["E5", .5], ["C5", 2],
        ["A5", 1.5], ["C6", .5], ["D6", 1], ["C6", 1],   ["A#5", 1.5], ["A5", .5], ["G5", 1], ["F5", 1],
        ["G5", 1], ["A5", 1], ["G5", 1], ["E5", 1],      ["F5", 3], [null, 1] ] },
      { inst: "musicBox", vol: 0.05, oct: 0, notes: [
        ["A4", 2], ["C5", 2], ["G4", 2], ["E4", 2], ["F4", 2], ["A4", 2], ["G4", 2], ["E4", 2],
        ["A4", 2], ["C5", 2], ["F4", 2], ["A4", 2], ["C5", 2], ["G4", 2], ["A4", 3], [null, 1],
        ["F4", 2], ["A4", 2], ["E4", 2], ["G4", 2], ["D4", 2], ["F4", 2], ["E4", 2], ["G4", 2],
        ["F4", 2], ["A4", 2], ["D4", 2], ["F4", 2], ["C4", 2], ["E4", 2], ["F4", 3], [null, 1] ] },
      { inst: "drone", vol: 0.11, oct: 0, notes: line([
        ["F2", "hold"], ["C3", "hold"], ["D3", "hold"], ["C3", "hold"], ["F2", "hold"], ["D3", "hold"], ["C3", "hold"], ["F2", "hold"],
        ["D3", "hold"], ["F2", "hold"], ["A#2", "hold"], ["C3", "hold"], ["D3", "hold"], ["A#2", "hold"], ["C3", "hold"], ["F2", "hold"]]) }
    ] },

    // Crystal Cave: twinkly and eerie, A minor, marimba with a cave echo over a deep held tone
    cave: { bpm: 92, reverb: 0.4, echo: 0.3, level: 0.32, tracks: [
      { inst: "marimba", vol: 0.13, oct: 0, notes: arp(["Am", "F", "C", "G", "Am", "F", "E", "E", "Dm", "Am", "E", "Am", "F", "C", "E", "Am"]) },
      { inst: "musicBox", vol: 0.09, oct: 0, notes: [
        [null, 2], ["E5", 1], ["C5", 1], [null, 2], ["F5", 1], ["A5", 1],
        ["G5", 2], ["E5", 2], ["D5", 3], [null, 1],
        [null, 2], ["E5", 1], ["A5", 1], ["C6", 2], ["A5", 2],
        ["B5", 2], ["G#5", 2], ["E5", 3], [null, 1],
        // verse B
        [null, 2], ["D5", 1], ["F5", 1], ["A5", 2], ["E5", 2],
        ["G#5", 2], ["B5", 2], ["A5", 3], [null, 1],
        [null, 2], ["C6", 1], ["A5", 1], ["G5", 2], ["E5", 2],
        ["D5", 2], ["B4", 2], ["A4", 3], [null, 1] ] },
      { inst: "drone", vol: 0.11, oct: 0, notes: line([
        ["A2", "hold"], ["F2", "hold"], ["C3", "hold"], ["G2", "hold"], ["A2", "hold"], ["F2", "hold"], ["E2", "hold"], ["E2", "hold"],
        ["D3", "hold"], ["A2", "hold"], ["E2", "hold"], ["A2", "hold"], ["F2", "hold"], ["C3", "hold"], ["E2", "hold"], ["A2", "hold"]]) }
    ] },

    // Sweet Hills: bouncy and sugary, D major, marimba (long notes are rolled)
    sweet: { bpm: 126, reverb: 0.25, level: 0.39, tracks: [
      { inst: "marimba", vol: 0.17, oct: 0, notes: [
        ["D5", .5], ["F#5", .5], ["A5", .5], ["F#5", .5], ["B5", 1], ["A5", 1],
        ["B5", 3], ["A5", 1],
        ["E5", .5], ["G5", .5], ["B5", .5], ["G5", .5], ["C#6", 1], ["B5", 1],
        ["E5", 1], ["A5", 3],
        ["D5", .5], ["F#5", .5], ["A5", .5], ["F#5", .5], ["B5", 1], ["D6", 1],
        ["E6", 2], ["C#6", 2],
        ["G5", .5], ["B5", .5], ["A5", .5], ["F#5", .5], ["E5", 1], ["C#5", 1],
        ["D5", 4],
        // verse B
        ["B5", 2], ["D6", 2],
        ["A5", 1], ["F#5", 1], ["D5", 2],
        ["E5", 1], ["F#5", .5], ["G5", .5], ["A5", 1], ["B5", 1],
        ["A5", 4],
        ["B5", 1], ["C#6", .5], ["D6", .5], ["B5", 1], ["A5", 1],
        ["D6", 3], ["B5", 1],
        ["E5", .5], ["F#5", .5], ["G5", .5], ["E5", .5], ["A5", 1], ["C#5", 1],
        ["D5", 4] ] },
      { inst: "softBass", vol: 0.16, oct: 0, notes: line([
        ["D3", "bounce"], ["G2", "bounce"], ["E2", "bounce"], ["A2", "bounce"], ["D3", "sync"], ["A2", "sync"], ["A2", "sync"], ["D3", "hold"],
        ["G2", "half"], ["D3", "half"], ["E2", "half"], ["A2", "hold"], ["G2", "bounce"], ["G2", "bounce"], ["A2", "bounce"], ["D3", "hold"]]) }
    ] },

    // Spooky Castle (and the Dark Tower): tiptoe-spooky but silly, D minor, plucked strings (long notes are bowed)
    castle: { bpm: 108, reverb: 0.4, level: 0.51, tracks: [
      { inst: "pluck", vol: 0.15, oct: 0, notes: [
        ["D5", .5], [null, .5], ["A4", .5], ["D5", .5], ["F5", 1], ["E5", 1],
        ["D5", .5], [null, .5], ["A4", .5], ["D5", .5], ["E5", 2],
        ["F5", .5], [null, .5], ["C5", .5], ["F5", .5], ["A5", 1], ["G5", 1],
        ["E5", 4],
        ["D5", .5], [null, .5], ["A4", .5], ["D5", .5], ["F5", 1], ["A5", 1],
        ["A#5", 3], ["A5", 1],
        ["F5", .5], ["G5", .5], ["A5", .5], ["F5", .5], ["E5", .5], ["F5", .5], ["D5", 1],
        ["C#5", 1], ["E5", 1], ["A4", 2],
        // verse B
        ["A5", 1], ["D6", 3],
        ["A#5", .5], [null, .5], ["G5", .5], ["A#5", .5], ["A5", 2],
        ["G5", 2], ["E5", 2],
        ["C#5", 4],
        ["D5", .5], [null, .5], ["F5", .5], [null, .5], ["A#5", 1], ["A5", 1],
        ["C6", 3], ["A5", 1],
        ["A#5", .5], ["A5", .5], ["G5", .5], ["F5", .5], ["E5", 1], ["C#5", 1],
        ["D5", 4] ] },
      { inst: "softBass", vol: 0.17, oct: 0, notes: line([
        ["D3", "tiptoe"], ["D3", "tiptoe"], ["F2", "tiptoe"], ["A2", "hold"], ["D3", "walk"], ["A#2", "walk"], ["F2", "walk"], ["A2", "half"],
        ["D3", "hold"], ["G2", "hold"], ["C3", "half"], ["A2", "hold"], ["A#2", "tiptoe"], ["F2", "tiptoe"], ["A2", "walk"], ["D3", "hold"]]) }
    ] },

    // Holiday mode: jingly and cheerful, G major, music box with sleigh bells (title screen and holiday visitors)
    holiday: { bpm: 132, reverb: 0.3, level: 0.33, tracks: [
      { inst: "musicBox", vol: 0.13, oct: 0, notes: [
        ["D5", .5], ["G5", .5], ["B5", 1], ["A5", .5], ["G5", .5], ["E5", 1],
        ["E5", .5], ["G5", .5], ["C6", 1], ["B5", 2],
        ["A5", .5], ["F#5", .5], ["D5", 1], ["F#5", .5], ["A5", .5], ["C6", 1],
        ["B5", 1], ["G5", 1], ["D5", 2],
        ["D5", .5], ["G5", .5], ["B5", 1], ["A5", .5], ["G5", .5], ["E5", 1],
        ["E5", .5], ["G5", .5], ["C6", 1], ["E6", 2],
        ["D6", 1], ["C6", .5], ["B5", .5], ["A5", 1], ["F#5", 1],
        ["G5", 4],
        // verse B
        ["B5", 1], ["G5", .5], ["B5", .5], ["E6", 2],
        ["C6", 1], ["B5", .5], ["A5", .5], ["G5", 2],
        ["A5", 1], ["C6", .5], ["A5", .5], ["E5", 1], ["A5", 1],
        ["F#5", 1], ["A5", 1], ["D6", 2],
        ["B5", .5], ["A5", .5], ["G5", 1], ["D5", 1], ["G5", 1],
        ["E5", .5], ["F#5", .5], ["G5", 1], ["C6", 2],
        ["A5", 1], ["B5", .5], ["C6", .5], ["D6", 1], ["F#5", 1],
        ["G5", 4] ] },
      { inst: "flute", vol: 0.06, oct: 0, notes: [
        ["B4", 2], ["D5", 2], ["C5", 2], ["E5", 2], ["A4", 2], ["D5", 2], ["B4", 2], ["G4", 2],
        ["B4", 2], ["D5", 2], ["C5", 2], ["G5", 2], ["A4", 2], ["F#4", 2], ["G4", 4],
        ["B4", 2], ["G4", 2], ["E5", 2], ["C5", 2], ["C5", 2], ["E5", 2], ["D5", 2], ["F#5", 2],
        ["B4", 2], ["D5", 2], ["C5", 2], ["E5", 2], ["D5", 2], ["C5", 2], ["B4", 4] ] },
      { inst: "softBass", vol: 0.16, oct: 0, notes: line([
        ["G2", "sync"], ["C3", "sync"], ["D3", "walk"], ["G2", "half"], ["G2", "sync"], ["C3", "sync"], ["D3", "walk"], ["G2", "hold"],
        ["E2", "half"], ["C3", "half"], ["A2", "walk"], ["D3", "walk"], ["G2", "sync"], ["C3", "sync"], ["D3", "walk"], ["G2", "hold"]]) },
      { inst: "sleighBells", vol: 0.035, oct: 0, notes: Array(64).fill(0).flatMap(() => [["C5", .5], ["C4", .5]]) }
    ] },

    // !!!SUPER RARE!!!: bright, fast and exciting, A major: warm brass fanfare over twinkling music-box arpeggios
    rare: { bpm: 152, reverb: 0.3, level: 0.33, tracks: [
      { inst: "brass", vol: 0.12, oct: -1, notes: [
        ["A5", .5], ["C#6", .5], ["E6", 1], ["C#6", .5], ["E6", .5], ["A6", 1],
        ["F#6", 1], ["E6", .5], ["D6", .5], ["C#6", 1], ["B5", 1],
        ["B5", .5], ["C#6", .5], ["D6", 1], ["E6", 1], ["G#5", 1],
        ["A5", 3], [null, 1],
        ["F#5", .5], ["A5", .5], ["C#6", 1], ["A5", .5], ["C#6", .5], ["F#6", 1],
        ["E6", 1], ["D6", .5], ["C#6", .5], ["B5", 1], ["A5", 1],
        ["G#5", 1], ["B5", 1], ["E6", 2],
        ["D6", 1], ["C#6", 1], ["B5", 2],
        // verse B
        ["E6", 1], ["C#6", .5], ["E6", .5], ["A6", 2],
        ["F#6", 1], ["A6", .5], ["F#6", .5], ["D6", 2],
        ["E6", .5], ["F#6", .5], ["G#6", 1], ["B6", 1], ["G#6", 1],
        ["A6", 2], ["E6", 2],
        ["C#6", .5], ["D6", .5], ["E6", 1], ["F#6", 1], ["A6", 1],
        ["F#6", 1], ["E6", 1], ["D6", 1], ["F#6", 1],
        ["E6", 1], ["B5", .5], ["C#6", .5], ["D6", 1], ["G#5", 1],
        ["A5", 4] ] },
      { inst: "musicBox", vol: 0.06, oct: 0, notes: [["A5", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["E6", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["F#5", .5], ["A5", .5], ["D6", .5], ["F#6", .5], ["D6", .5], ["A5", .5], ["D6", .5], ["F#6", .5], ["G#5", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["E6", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["A5", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["E6", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["F#5", .5], ["A5", .5], ["C#6", .5], ["F#6", .5], ["C#6", .5], ["A5", .5], ["C#6", .5], ["F#6", .5], ["F#5", .5], ["A5", .5], ["D6", .5], ["F#6", .5], ["D6", .5], ["A5", .5], ["D6", .5], ["F#6", .5], ["G#5", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["E6", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["G#5", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["E6", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["A5", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["E6", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["F#5", .5], ["A5", .5], ["D6", .5], ["F#6", .5], ["D6", .5], ["A5", .5], ["D6", .5], ["F#6", .5], ["G#5", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["E6", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["A5", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["E6", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["F#5", .5], ["A5", .5], ["C#6", .5], ["F#6", .5], ["C#6", .5], ["A5", .5], ["C#6", .5], ["F#6", .5], ["F#5", .5], ["A5", .5], ["D6", .5], ["F#6", .5], ["D6", .5], ["A5", .5], ["D6", .5], ["F#6", .5], ["G#5", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["E6", .5], ["B5", .5], ["E6", .5], ["G#6", .5], ["A5", .5], ["C#6", .5], ["E6", .5], ["A6", .5], ["E6", .5], ["C#6", .5], ["E6", .5], ["A6", .5]] },
      { inst: "softBass", vol: 0.19, oct: 0, notes: line([
        ["A2", "bounce"], ["D3", "bounce"], ["E2", "bounce"], ["A2", "sync"], ["F#2", "bounce"], ["D3", "bounce"], ["E2", "walk"], ["E2", "hold"],
        ["A2", "bounce"], ["D3", "bounce"], ["E2", "bounce"], ["A2", "sync"], ["F#2", "walk"], ["D3", "walk"], ["E2", "walk"], ["A2", "hold"]]) }
    ] },

    // World bosses: faster and driving, E minor, warm brass
    boss: { bpm: 144, reverb: 0.25, level: 0.29, tracks: [
      { inst: "brass", vol: 0.12, oct: -1, notes: [
        ["E5", .5], ["E5", .5], ["G5", .5], ["E5", .5], ["A5", .5], ["G5", .5], ["E5", .5], ["D5", .5],
        ["E5", .5], ["E5", .5], ["G5", .5], ["E5", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["A5", .5],
        ["C6", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["A5", .5], ["G5", .5], ["E5", .5], ["D5", .5],
        ["E5", 1], ["B4", 1], ["D5", 1], ["D#5", 1],
        ["G5", .5], ["G5", .5], ["B5", .5], ["G5", .5], ["C6", .5], ["B5", .5], ["A5", .5], ["G5", .5],
        ["F#5", .5], ["G5", .5], ["A5", .5], ["F#5", .5], ["D5", 1], ["F#5", 1],
        ["E5", .5], ["F#5", .5], ["G5", .5], ["A5", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["F#5", .5],
        ["E5", 2], ["B4", 1], ["D#5", 1],
        // verse B
        ["B5", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["F#5", .5], ["G5", .5], ["A5", 1],
        ["G5", .5], ["F#5", .5], ["E5", .5], ["F#5", .5], ["G5", 2],
        ["C6", .5], ["C6", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["A5", .5], ["B5", 1],
        ["A5", 1], ["G5", 1], ["F#5", 1], ["D#5", 1],
        ["E5", .5], ["G5", .5], ["B5", .5], ["E6", .5], ["D6", 1], ["B5", 1],
        ["C6", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["F#5", 2],
        ["G5", .5], ["A5", .5], ["B5", .5], ["A5", .5], ["G5", 1], ["F#5", 1],
        ["E5", 3], [null, 1] ] },
      { inst: "softBass", vol: 0.2, oct: 0, notes: bass([["E2", "E3"], ["E2", "E3"], ["C3", "C2"], ["B2", "B1"], ["G2", "G3"], ["D2", "D3"], ["C3", "C2"], ["B2", "B1"],
        ["E2", "E3"], ["E2", "E3"], ["A2", "A1"], ["B2", "B1"], ["E2", "E3"], ["D2", "D3"], ["C3", "C2"], ["B2", "B1"]], "drive") }
    ] },

    // THE BAD GUY: dramatic and villainous, C minor, warm brass
    villain: { bpm: 132, reverb: 0.3, level: 0.29, tracks: [
      { inst: "brass", vol: 0.12, oct: -1, notes: [
        ["C5", .5], ["C5", .5], ["D#5", .5], ["C5", .5], ["G5", 1], ["F#5", 1],
        ["F5", .5], ["D#5", .5], ["D5", .5], ["D#5", .5], ["C5", 2],
        ["G#4", .5], ["C5", .5], ["D#5", .5], ["G#5", .5], ["G5", 1], ["D#5", 1],
        ["F5", .5], ["G5", .5], ["F5", .5], ["D#5", .5], ["D5", 1], ["B4", 1],
        ["C5", .5], ["C5", .5], ["D#5", .5], ["C5", .5], ["G5", 1], ["G#5", 1],
        ["G5", .5], ["F5", .5], ["D#5", .5], ["F5", .5], ["G5", 2],
        ["G#5", 1], ["G5", 1], ["F5", 1], ["D#5", 1],
        ["D5", 1], ["B4", 1], ["C5", 2],
        // verse B
        ["G5", 1], ["G#5", .5], ["G5", .5], ["F5", 1], ["D#5", 1],
        ["D5", .5], ["D#5", .5], ["F5", .5], ["D5", .5], ["B4", 2],
        ["C5", .5], ["D#5", .5], ["G5", .5], ["C6", .5], ["B5", 1], ["G5", 1],
        ["G#5", .5], ["G5", .5], ["F5", .5], ["D#5", .5], ["D5", 2],
        ["D#5", .5], ["F5", .5], ["G5", 1], ["G#5", .5], ["G5", .5], ["F5", 1],
        ["D#5", .5], ["D5", .5], ["C5", 1], ["D5", .5], ["D#5", .5], ["F5", 1],
        ["G5", 1], ["G#5", 1], ["B5", 1], ["D6", 1],
        ["C6", 3], [null, 1] ] },
      { inst: "softBass", vol: 0.21, oct: 0, notes: bass([["C2", "C3"], ["C2", "C3"], ["G#2", "G#1"], ["G2", "G1"], ["C2", "C3"], ["D#2", "D#3"], ["F2", "F3"], ["G2", "G1"],
        ["C2", "C3"], ["G2", "G1"], ["C2", "C3"], ["G#2", "G#1"], ["C2", "C3"], ["F2", "F3"], ["G2", "G1"], ["C2", "C3"]], "drive") }
    ] }
  };
  const lengthOf = tune => Math.max(...tune.tracks.map(tr => tr.notes.reduce((s, n) => s + n[1], 0)));

  // A soft room (reverb) and an optional echo, shared by the music.
  function roomImpulse(ctx) {
    const len = Math.floor(ctx.sampleRate * 2.2), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    return buf;
  }
  // Builds the effects chain for one tune; returns the input node to play notes into.
  function chain(ctx, tune, dest) {
    const input = ctx.createGain(); input.gain.value = tune.level || 1; input.connect(dest);
    if (tune.reverb) { const conv = ctx.createConvolver(); conv.buffer = roomImpulse(ctx); const wet = ctx.createGain(); wet.gain.value = tune.reverb; input.connect(conv); conv.connect(wet); wet.connect(dest); }
    if (tune.echo) {
      const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), send = ctx.createGain();
      d.delayTime.value = 60 / tune.bpm * 0.75; fb.gain.value = 0.28; lp.frequency.value = 2500; send.gain.value = tune.echo;
      input.connect(send); send.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(dest);
    }
    return input;
  }
  // Schedules every note of one track that starts before beat `toBeat`.
  function scheduleTrack(ctx, tune, tr, startTime, cursor, toBeat, out) {
    const beat = 60 / tune.bpm, play = INST[tr.inst];
    while (cursor.t < toBeat) {
      const [n, len] = tr.notes[cursor.i % tr.notes.length];
      if (n) play(ctx, freq(n) * Math.pow(2, tr.oct || 0), startTime + cursor.t * beat, len * beat * 0.92, out, tr.vol);
      cursor.t += len; cursor.i++;
    }
  }

  // ---------- live playback ----------
  let ctx = null, bus = null, current = null, timer = null, enabled = true, volume = 0.36;
  function ensure(audioCtx) {
    if (ctx) return true;
    try {
      ctx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      bus = ctx.createGain(); bus.gain.value = volume; bus.connect(ctx.destination); // the music volume knob
      return true;
    } catch { return false; }
  }
  function play(name, audioCtx) {
    if (!enabled) { current = { name, waiting: true }; return; }
    if (current && current.name === name && !current.waiting) return;
    stop();
    if (!audioCtx && !ctx) { current = { name, waiting: true }; return; } // no sound system yet (before the first tap)
    if (!ensure(audioCtx)) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const tune = TUNES[name];
    const fade = ctx.createGain(); fade.gain.value = 0; fade.connect(bus);
    fade.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2); // gentle fade-in
    const input = chain(ctx, tune, fade), beat = 60 / tune.bpm;
    const state = { name, gain: fade, start: ctx.currentTime + 0.15, cursors: tune.tracks.map(() => ({ i: 0, t: 0 })) };
    current = state;
    const tick = () => {
      if (current !== state) return;
      const toBeat = (ctx.currentTime + 0.5 - state.start) / beat;
      tune.tracks.forEach((tr, k) => scheduleTrack(ctx, tune, tr, state.start, state.cursors[k], toBeat, input));
    };
    tick(); timer = setInterval(tick, 120);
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
  // A fresh sound system replaced a stuck one: move the music over and keep playing the same tune.
  function useContext(c) {
    const name = current && current.name;
    stop(); ctx = null; bus = null;
    if (name && c) play(name, c);
  }
  function setVolume(v) {
    volume = v;
    if (bus && ctx) { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(v, ctx.currentTime, 0.05); }
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    try { document.hidden ? ctx.suspend() : ctx.resume().catch(() => {}); } catch {} // if iOS refuses here, the next tap wakes it (index.html)
  });

  // ---------- offline render (used to make preview clips; same code as live playback) ----------
  async function render(name, loops = 1) {
    const tune = TUNES[name], beats = lengthOf(tune) * loops, secs = beats * 60 / tune.bpm + 2.5;
    const off = new OfflineAudioContext(2, Math.ceil(secs * 44100), 44100);
    const input = chain(off, tune, off.destination);
    tune.tracks.forEach(tr => scheduleTrack(off, tune, tr, 0.1, { i: 0, t: 0 }, beats, input));
    return off.startRendering();
  }

  return { play, stop, setEnabled, setVolume, useContext, render, TUNES, INST, lengthOf, get context() { return ctx; }, get playing() { return current && !current.waiting ? current.name : null; } };
})();
