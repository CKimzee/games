// Makes thousands of questions of every skill and checks that each one is fair: the answer is there once, options don't repeat, spelling tiles work,
// pictures exist, and nothing the child has to read alone is read aloud. Run: node word-lab/tools/check-words.js
const W = require("../words.js"); let bad = new Set(); const kinds = {};
W.SKILLS.forEach((s, i) => { const all = new Set();
  for (let n = 0; n < 4000; n++) { const q = s.gen(), why = m => bad.add(`${s.name}: ${m}: ${q.text || ""} ${q.pic || ""} -> ${q.answer} [${(q.options || q.tiles).join("|")}]`);
    all.add((q.text || "") + (q.pic || "") + q.answer);
    if (JSON.stringify(q).includes("undefined") || q.say.some(x => !x)) why("something missing"); if ("pic" in q && !q.pic) why("no picture");
    if (q.mode === "choice") { if (q.options.filter(o => o === q.answer).length !== 1) why("answer not there once"); if (new Set(q.options).size !== q.options.length) why("repeated option"); if (q.options.length < 2 || q.options.some(o => !o)) why("too few options"); }
    else { const t = q.tiles.slice(); for (const c of q.answer) { const k = t.indexOf(c); if (k < 0) why("tiles can't spell it"); t.splice(k, 1); } }
    if (q.quiet && q.say.join(" ").includes(q.quiet)) why("reads the question aloud"); }
  kinds[s.name] = all.size; });
for (const [w, d] of [...Object.entries(W.DATA.DIGRAPH), ...Object.entries(W.DATA.BLEND), ...Object.entries(W.DATA.TEAM), ...Object.entries(W.DATA.BOSSY)]) if (!w.includes(d)) bad.add(`${w} has no ${d}`);
console.log(Object.entries(kinds).map(([k, n], i) => `${i} ${k}: ${n}`).join("\n")); console.log(bad.size ? [...bad].slice(0, 30).join("\n") : "all fair");
