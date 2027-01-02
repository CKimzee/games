// Checks the Kitchen Lab recipe web: every item can be made, nothing is made two ways by the same tool and inputs,
// and lists items that lead nowhere (fine for finished treats, worth a look for anything else).
// Run: node kitchen-lab/tools/check-recipes.js
const K = require("../recipes.js");
let problems = 0;
const seen = new Map();
for (const [t, ins, out] of K.RECIPES) {
  if (!K.TOOLS[t]) { console.log("unknown tool", t); problems++; }
  for (const i of [...ins, out]) if (!K.ITEMS[i]) { console.log("unknown item", i); problems++; }
  const k = K.key(t, ins); if (seen.has(k)) { console.log("same inputs twice:", k, seen.get(k), out); problems++; } seen.set(k, out);
}
// reachability, following the unlock order
const have = new Set(K.START.pantry), tools = new Set(K.START.tools); let found = 0, steps = [];
for (let round = 0; round < 50; round++) {
  for (const u of K.UNLOCKS) if (found >= u.at) { u.pantry && u.pantry.forEach(x => have.add(x)); u.tools && u.tools.forEach(x => tools.add(x)); }
  let grew = false;
  for (const [t, ins, out] of K.RECIPES) if (tools.has(t) && ins.every(i => have.has(i)) && !have.has(out)) { have.add(out); found++; grew = true; steps.push(out); }
  if (!grew && K.UNLOCKS.every(u => found < u.at || (u.pantry || []).every(x => have.has(x)))) break;
}
const made = new Set(K.RECIPES.map(r => r[2]));
const unreachable = [...made].filter(x => !have.has(x));
if (unreachable.length) { console.log("can't be reached:", unreachable.join(", ")); problems++; }
const used = new Set(K.RECIPES.flatMap(r => r[1]));
const leaves = Object.keys(K.ITEMS).filter(i => !used.has(i));
const byGroup = {}; Object.entries(K.ITEMS).forEach(([id, [e, n, g]]) => (byGroup[g] = byGroup[g] || []).push(id));
console.log(`${Object.keys(K.ITEMS).length} items, ${K.RECIPES.length} recipes, ${Object.keys(K.TOOLS).length} tools`);
console.log("per group:", Object.entries(byGroup).map(([g, l]) => `${g} ${l.length}`).join(", "));
console.log("recipes per tool:", Object.keys(K.TOOLS).map(t => `${t} ${K.RECIPES.filter(r => r[0] === t).length}`).join(", "));
console.log("finished things (lead nowhere):", leaves.map(i => K.ITEMS[i][1]).join(", "));
const oddLeaves = leaves.filter(i => ["pantry", "mixes"].includes(K.ITEMS[i][2]));
if (oddLeaves.length) { console.log("mixes or pantry items that lead nowhere:", oddLeaves.join(", ")); problems++; }
console.log(problems ? problems + " problems" : "all good");

// every discovery sits in exactly one chapter of the book
{ const K = require("../recipes.js"), all = K.CHAPTERS.flatMap(c => c.ids), lost = K.GOALS.filter(g => !all.includes(g)), extra = all.filter((i, n) => !K.GOALS.includes(i) || all.indexOf(i) !== n);
  console.log(lost.length || extra.length ? `BOOK PROBLEM: not in a chapter: ${lost}; twice or unknown: ${extra}` : `book: ${K.CHAPTERS.length} chapters, every discovery in one`); }
