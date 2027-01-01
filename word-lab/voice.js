// Reading aloud. Saved voice clips (files in this folder's voice/ directory) are used when every piece of a line has one; otherwise the device's own voice.
// To add clips: put the files in voice/ and list them here, for example "Find the word": "find-the-word.mp3". node tools/lines.js prints every line needed.
const VOICE_CLIPS = {};
const VOICE = (() => {
  let on = true, best = null, playing = null, turn = 0; const S = window.speechSynthesis;
  const novelty = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|fred|kathy)\b/i, good = /^(ava|samantha|allison|susan|zoe|nicky|evan|nathan|joelle|noelle|tom|alex|karen|daniel|moira|tessa|serena|kate|oliver|microsoft (aria|jenny|guy))/i;
  function pickVoice() {   // only voices that live on the device: nothing is ever sent away to be spoken
    try { const score = v => (/^en[-_]us/i.test(v.lang) ? 30 : 10) + (/enhanced|premium|natural/i.test(v.name) ? 40 : 0) + (good.test(v.name) ? 25 : 0) - (novelty.test(v.name) ? 200 : 0);
      best = S.getVoices().filter(v => /^en/i.test(v.lang) && v.localService).sort((a, b) => score(b) - score(a))[0] || null; } catch {}
  }
  if (S) { pickVoice(); if (S.addEventListener) S.addEventListener("voiceschanged", pickVoice); }
  function stop() { turn++; if (playing) { playing.pause(); playing = null; } try { if (S) S.cancel(); } catch {} }
  function say(pieces) {
    stop(); if (!on) return; const list = [].concat(pieces), my = turn;
    if (list.every(p => VOICE_CLIPS[p])) { let i = 0; const go = () => { if (my !== turn || i >= list.length) return; playing = new Audio("voice/" + VOICE_CLIPS[list[i++]]); playing.onended = () => setTimeout(go, 140); playing.play().catch(() => {}); }; go(); return; }
    if (!S) return; if (!best) pickVoice(); if (!best) return;
    try { list.forEach(p => { const u = new SpeechSynthesisUtterance(p); u.voice = best; u.lang = best.lang; u.rate = .85; S.speak(u); }); } catch {}
  }
  return { say, stop, canHear: () => on && (Object.keys(VOICE_CLIPS).length > 0 || !!best), get on() { return on; }, set on(v) { on = v; if (!v) stop(); } };
})();
