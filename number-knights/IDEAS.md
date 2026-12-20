# Number Knights: ideas to consider later

## Hints (added December 2026)
What's in the game now:
- **Hints teach on a twin.** The 💡 hint works through a question of the same kind with different numbers, then says "Now you try yours".
- **A hinted answer counts as "needed help".** It doesn't count toward moving up a skill, and enough of them ease the difficulty back (3 of the last 5). It also does a softer hit (half damage).
- **"Show me you've got it!"** One or two questions after a hint, a twin of that question comes back with the hint locked. Getting it right shows "✨ Learned it!" and does 1½ damage. A hint plus its check adds up to the same damage as two plain answers, so hinting is never the faster way to catch monsters.

If that isn't enough:
- **A "Work it out" button, separate from the hint.** It opens the same tools (ten-frames, number line, base-ten blocks, arrays) on *the question itself*, but it never finishes with the answer. The kid moves the pieces, then types or taps their answer at the end. It's a scratchpad and doesn't count as a hint (full credit), because the kid did the thinking. The tools in hints.js would need a "no reveal" mode that skips the final `ui.done()` sentence and the auto-filled steps.
- A limited supply of hints, e.g. 3 💡 per world, refilled by answers made without a hint. Pair it with the "needed help" rule so a truly stuck kid still gets easier questions.
- A grown-ups view of hints used per skill (the counts are already saved per hero as `hinted`).
- Only a hint-free winning hit catches a monster, or counts for its Monster Book entry or golden version.
