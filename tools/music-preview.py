"""Make MP3 previews of a game's music and report loudness and brightness. See MUSIC-GUIDE.md.

Usage:  python3 tools/music-preview.py [game-folder] [tune ...] [--out DIR] [--suffix " v2"]
  e.g.  python3 tools/music-preview.py number-knights sweet castle --suffix " v3"
Needs: playwright (Chromium) and ffmpeg. Runs offline; nothing is uploaded.
"""
import argparse, base64, pathlib, subprocess, tempfile, wave
import numpy as np
from playwright.sync_api import sync_playwright

TARGET_RMS = 0.0245  # about 70% of the old chiptune; see MUSIC-GUIDE.md

ap = argparse.ArgumentParser()
ap.add_argument("game", nargs="?", default="number-knights")
ap.add_argument("tunes", nargs="*")
ap.add_argument("--out", default="music-previews")
ap.add_argument("--suffix", default="")
a = ap.parse_args()

root = pathlib.Path(__file__).resolve().parent.parent
page_url = (root / "tools" / "music-preview.html").as_uri() + f"?src=../{a.game}/music.js"
out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(args=["--allow-file-access-from-files"])
    pg = b.new_page(); pg.goto(page_url); pg.wait_for_function("typeof MUSIC !== 'undefined'")
    tunes = a.tunes or pg.evaluate("Object.keys(MUSIC.TUNES)")
    for name in tunes:
        lengths = pg.evaluate("n => MUSIC.TUNES[n].tracks.map(t => t.notes.reduce((s, x) => s + x[1], 0))", name)
        level = pg.evaluate("n => MUSIC.TUNES[n].level || 1", name)
        raw = pg.evaluate("n => go(n, 1, false).then(r => r.rms)", name)
        r = pg.evaluate("n => go(n, 1, true)", name)
        pcm = base64.b64decode(r["data"])
        x = np.frombuffer(pcm, dtype=np.int16).reshape(-1, 2).astype(float).mean(1) / 32768
        spec = np.abs(np.fft.rfft(x)); fr = np.fft.rfftfreq(len(x), 1 / 44100)
        highs = 100 * spec[fr > 4000].sum() / spec.sum()
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            with wave.open(tmp.name, "wb") as w:
                w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(pcm)
            mp3 = out / f"{name}{a.suffix}.mp3"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-codec:a", "libmp3lame", "-b:a", "128k", str(mp3)], check=True)
        same = "ok" if len(set(lengths)) == 1 else "TRACK LENGTHS DIFFER"
        print(f"{name:10} beats {lengths} {same} | {len(x)/44100:4.1f}s | rms {raw:.4f} "
              f"(level for target: {level * TARGET_RMS / raw:.2f}) | highs >4kHz {highs:.1f}% | peak {r['peak']:.2f} -> {mp3}")
    b.close()
