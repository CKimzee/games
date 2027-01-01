// Lists every piece of speech the page can say, one per line: the list of voice clips to make. Run: node word-lab/tools/lines.js
const W = require("../words.js"), L = new Set(); W.SKILLS.forEach(s => { for (let n = 0; n < 4000; n++) { const q = s.gen(); q.say.forEach(x => L.add(x)); L.add(q.tip); if (/^[a-z]+$/.test(q.show)) L.add(q.show); } });
console.log([...L].sort().join("\n"));
