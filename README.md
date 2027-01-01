# games
iPad Games

Kid-friendly puzzle games with enough strategy for grown-ups. They run in Safari and can be added to the Home Screen.

Live at **https://www.kimzeegames.com** (this repo, served by GitHub Pages; the `CNAME` file holds the address).

## Games
The homepage (`index.html`) shows a tile for each game. Add a tile there for every new game.

- [Potion Pour](https://www.kimzeegames.com/potion-pour/) — sort the colored potions so each vial holds one color.
- [Number Knights](https://www.kimzeegames.com/number-knights/) — beat pixel-art monsters by answering math questions; gets harder as you improve.
- [Color Pipes](https://www.kimzeegames.com/color-pipes/) — connect matching dots with pipes and fill every square.
- [Garage Getaway](https://www.kimzeegames.com/garage-getaway/) — slide cars and trucks to get each colored ride out through a gate and pick up its passengers.
- [Word Garden](https://www.kimzeegames.com/word-garden/) — swipe across the letters on a flower to spell words and fill in the crossword. Five flower sizes (3 to 7 letters, 50 puzzles each): kid words on the small ones, everyday grown-up words on the big ones. Bonus words earn hints.
- [Treasure Dig](https://www.kimzeegames.com/treasure-dig/) — dig up the garden without waking the moles (a Minesweeper-style logic game). Every board can be solved without guessing; four sizes and a hint button. 🧠 Expert switch in the size menu: every garden needs exact reasoning (chains, boxes, counting) 1–3 times, still with no guessing (DIG.exact and DIG.makeExpert in logic.js). 🧩 Puzzles (puzzles.html, puzzles.js, built by tools/puzzle-build.js): 60 positions from real gardens in six chapters, graded by how many numbers you must think about together. 🎓 Training ground (training.html, training.js): guided lessons for B1, B2, 1-1, 1-1+, 1-2, 1-2+, 1-2C, 1-2C+, 1-2-1, 1-2-2-1, 1-1R, 1-2R, 1-2-1R, notches H1–H3, triangles T1–T5, 1-3-1 corner, 2-2-2 corner, 1>2<1, T-pattern, chains (short and long), the 4-square box, donut logic (hypothesis testing), mine counting (with a moles-left counter) and combinations, each with a walk-through and two practice gardens; an exact checker proves every lesson square, and tools/train-gardens.js searches for new lesson gardens.
- [Solitaire Garden](https://www.kimzeegames.com/solitaire-garden/) — classic Klondike solitaire with big cards, tap or drag, Draw 1 or Draw 3, unlimited undo. Every deal was checked by a solver to make sure it can be won.
- [Merge Bakery](https://www.kimzeegames.com/merge-bakery/) — a pixel-art café recipe puzzle with up to four bakeries on one device (each picks a baker: Maple, Coco, Ginger or Basil, and keeps its own progress under mb:p0: … mb:p3:): tap pantry sources (flour sack, sugar jar, coffee grinder, and a fridge with a shelf each for eggs, milk and butter), mix two ingredients into the first treat of a chain (flour + egg = dough, sugar + butter = cookie, flour + milk = batter, milk + beans = coffee), merge up (3 side by side make 2), and serve customers, some in a hurry. Treats are 16×16 pixel art (icons.js). From level 25 every level has a showpiece order (a step-6 or step-7 treat). Relaxed baking: a 6×7 board, every machine, no ⚡ limit, no stars or coins, endless patient customers, and a recipe book that shows which treats you've found. 60 levels; par is the fewest ⚡ found by solver.js; tools/mb-levels.js keeps levels where looking ahead pays off and eases off whenever a new recipe arrives.
- [Creative Kitchen](https://www.kimzeegames.com/creative-kitchen/) — a pixel-art cooking playground with no levels or scores: open the pantry, fridge, freezer and spice shelf, tap ingredients onto the counter, and drag them into the mixing bowl, frying pan, oven, blender, freezer or toaster (or onto each other) to discover 263 things, including silly surprises. New ingredients and tools unlock as you discover more. An order board on the wall gives clues. Up to four kitchens on one device, one per baker (Maple, Coco, Ginger or Basil, from Merge Bakery), each saved under ck:p0: … ck:p3:, with Recently deleted for 30 days; the baker walks behind the counter to whatever you use. Recipes live in recipes.js (tools/check-recipes.js checks every one can be reached); the 16×16 icons are drawn by tools/icon-art.py into icons.js.
- [Hacker Defense](https://www.kimzeegames.com/hacker-defense/) — a pixel-art tower defense game: build Purge (splash), Ping (quick) and Trace (sniper) defenses to stop computer viruses over 15 waves, on a straight or winding pipe. The best run on each pipe (waves cleared, hearts left) is saved on the device under hd:best:<pipe>. Rules live in engine.js, separate from the drawing, so tools/balance.js can play thousands of games to check the difficulty; tools/sound-preview.js makes sound previews. The plain-shapes version for trying new rules is at tower-lab/.
- [Gem Cascade](https://www.kimzeegames.com/gem-cascade/) — swap gems to match 3 or more; 4 in a row makes a flame gem, an L or T a lightning gem, 5 a rainbow gem. Classic (ends when no moves are left) or Zen (never ends).

## House rules (every game, every change)
- No personal information anywhere in this repository.
- No sign-ins, and never ask for real personal information (real names, ages, schools, locations, email).
- In-game text boxes are fine (naming a hero, pet or save file): labeled as part of the game, autofill off, kept on the device, shown with textContent.
- Art is drawn in code or is family-made image files in the game's folder, with hidden metadata (such as GPS location) stripped. No photos of real people or places.
- No ads, analytics, trackers or outside scripts.
- No connections to the internet after a game loads; progress is saved only on the device.

## For whoever builds next
- Contributing: work in your own fork and open a pull request; nothing is merged without the owner's approval. Ask the owner for the Design Bible and Contributor Guide.
- [Music guide](MUSIC-GUIDE.md) — what this family likes in game music, how the music engine works, and the steps that work.

Test pages (not on the homepage): word-lab/ is a reading version of Number Knights battles. words.js holds the skills (tools/check-words.js checks every question is fair; tools/lines.js lists every spoken line), voice.js reads aloud. It borrows sprites, monsters and music from number-knights/ without changing them, and saves under wl:.
