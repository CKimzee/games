# Music guide: read this before making or changing game music

This guide is for whoever (person or AI agent) adds music to these games. It records what this family liked and didn't like. It also explains how the music engine works and the steps that got good results quickly. Number Knights' `number-knights/music.js` is the working example.

## House rules still apply
- The music is **played live by the device** (Web Audio). It isn't recordings, so there are no audio files to download and no outside libraries.
- Nothing connects to the internet, and the music needs no permissions or sign-ins.
- **Write only original melodies.** Don't copy or closely imitate real songs, theme tunes or game music.
- Music starts only after the first tap, because iPads block sound before a tap.

## What this family likes (taste notes)
**Sound**
- **No shrill chiptune.** Square-wave "8-bit" sound was too harsh. The test is the share of sound above 4 kHz: keep it under about 5%. The old chiptune was about 23%.
- Instruments they liked: **music box, marimba, soft flute**, **warm rounded brass** (a favorite for boss fights) and **plucked strings**. Soft electric piano was "just okay".
- **A different instrument for each world** helps each place feel distinct.

**Song shape**
- Give every song **two verses, where the second answers the first**. That doubles the length so loops feel less repetitive. 64 beats (16 measures of 4) runs about 27–42 seconds.
- Don't let the songs sound the same. The biggest cause of sameness was the **bass**: the same "dum-dum" root-fifth two-step in every song. Vary the bass from section to section and from song to song.
- **Deep or eerie places** (sea, caves) sound best with **one deep held tone per measure** under the melody. Don't put a bouncing bass there.
- Mix quick runs with **long held notes** at the ends of phrases, rather than trilling all the time.
- **If they already like a tune, leave it alone.** Change only what they ask about. After one round of changes they asked for the earlier Meadow back. Keep old versions so you can restore one in seconds.

**Holding notes on instruments that can't hold them**
- **Music box:** let long notes ring longer (the decay grows with the note's length).
- **Marimba:** roll long notes (quick repeated soft strikes). The roll must **fade away** as it holds, with every other strike a bit softer like two mallets. A roll at steady volume sounded "iffy".
- **Plucked strings:** a sudden switch from pluck to bow sounded discordant. What worked: start with the **same pluck**, let a soft bow **fade in underneath** (about 0.35 s), give the bow the **same mellow tone as the end of the pluck**, then add a slight vibrato and a **gentle tremolo**.

**The favorite so far: "Digital Rain"** (`hacker-defense/music.js`, Hacker Defense title). The parent called it "by far the best song" yet and asked to keep doing what made it work. What was different from the earlier tunes:
- **Start from one picture and a mood** (falling code, calm, a bit mysterious), not from an instrument. Every part serves it: the trickling "rain" notes are the idea, and the melody sits on top.
- **Leave space.** The melody often begins with a beat of rest and ends phrases on long notes. The backing fills the gaps, not the tune.
- **A small idea that answers itself:** the same rhythm returns every two measures with new notes.
- **Three or four sections with a clear change in texture** (hushed, brighter, sparse), so a loop lasts over a minute. Each section has its own bass pattern.
- **Richer chords:** sevenths and ninths, plus one surprising chord (F major in E minor) for color.
- **Soft old-chip sound is fine here:** pulse and triangle waves with few volume steps, filtered so under about 2% is above 4 kHz.
- **Echo in time with the beat** on the melody and rain only.
- **Always preview the tune twice:** alone, and under real sound effects. That second one showed Digital Rain was too dreamy for battles, so it became the title tune.
- **Check by machine before sending:** beats add up, long melody notes belong to their chord, each part's loudness, and how much sits below 150 Hz (an iPad can't play it).

**Loudness**
- Music sits in the background under the sound effects. Number Knights sets each tune about 30% quieter than the old chiptune (see "Balancing loudness" below). Boss and villain music sits about 15% above the others.
- Volume sliders: music defaults to 60 and sound effects to 80. Both curve as (slider/100)² so low settings are truly quiet.

## How the engine works (`music.js`)
- **API:** `MUSIC.play(name, audioCtx)`, `stop()`, `setEnabled(on, audioCtx)`, `setVolume(gain)`, `playing`, `TUNES`, `lengthOf(tune)` and `render(name, loops)`. `render` makes an offline copy using the exact same note code, for previews.
- **A tune** is `{ bpm, reverb, echo?, level, tracks: [...] }`. Each track is `{ inst, vol, oct, notes }`, and notes are `[name, beats]`, for example `["C5", 1]`. `null` is a rest.
- **Instruments (`INST`):** `musicBox`, `marimba` (rolls long notes), `flute`, `pluck` (plucks short notes; long notes get pluck, then bow and tremolo), `brass`, `softBass` and `drone` (deep held tone with a slow shimmer).
- **Bass helper:** `line([[root, pattern], ...])` takes one entry per measure. The patterns are `hold` (one long tone), `half` (two half notes), `walk` (walks up into the next chord), `sync` (3-3-2 lilt), `bounce` (octave eighths), `tiptoe` (sneaky, with gaps) and `drive` (via the older `bass()` helper, used for bosses). Mix patterns across sections.
- **`arp([...chord names])`** gives a broken-chord accompaniment (used in Crystal Cave).
- **Effects:** every tune gets a soft generated room reverb (`reverb` 0.25–0.45), and `echo` adds a cave-style delay. Playback looks ahead 0.5 s and checks every 120 ms. Music pauses when the app is hidden.
- **Wiring in a game:** call `MUSIC.play(...)` when the screen changes (title, each world, boss, final boss). Start the title music on the first `pointerdown`. Hook the slider to `setVolume` and `setEnabled`.

To reuse the engine in another game, copy `music.js`, replace the `TUNES`, and add it to that game's `sw.js` file list.

## Steps that work
1. **Plan in a short table** (place, instrument, mood, key, tempo) and agree it with the parent before writing notes.
2. **Write both verses.** Every track of a tune must add up to the **same number of beats** (64). Check with a quick script, for example `node` with stand-in `document` and `window` objects, printing the beat count of each track.
3. **Balance loudness.** Render each tune once without normalizing and measure its RMS. Set `level` so the RMS is about **0.0245**, which is about 70% of the old chiptune's 0.0351. Boss and villain go about 15% higher.
4. **Check brightness.** Keep the share of sound above 4 kHz under about 5%. Make sure nothing clips.
5. **Make previews** with `tools/music-preview.py`. It renders one full loop per tune with the game's own code and saves MP3s with clear names, such as "Sweet Hills v3.mp3". Previews are raised in volume so they're easy to hear. Tell the parent the game plays them softer.
6. **Test in the game:** each world plays its tune, switching is clean, music off and on resumes the right tune, sliders work, a full battle plays with no errors, and there are **no network requests**.
7. **Publish:** bump `VERSION` in that game's `sw.js` (otherwise iPads keep the old music), then commit and push. Tell the parent to close and reopen the app.
8. **Iterate one song at a time** based on what they hear, and keep the previous version handy.

### Battle music for busy games: "Breach"
The first version had a melody; the parent's favorite part was the running arpeggios, so the melody went. For action games full of sound effects: no tune on top, just arpeggios (chords played one note at a time) over bass and a light beat, with a new pattern every eight measures. Music sits about 5 dB under the sound effects overall: 7.4 was too faint, 2.5 a bit too loud.
