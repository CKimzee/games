// Finds Solitaire Garden deals that can be won, for deals.js.
// Usage: node tools/solitaire-deals.js <draw 1|3> <how many> <first deal number> <out file>
// A deal is kept only if the solver (klondike.js) finds a way to win it.
const K = require("../klondike.js"), fs = require("fs");
const [draw, want, first, out] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]];
const found = [];
for (let seed = first; found.length < want; seed++) {
  if (K.solve(K.deal(seed), draw, 150000) === true) { found.push(seed); fs.writeFileSync(out, JSON.stringify(found)); }
}
