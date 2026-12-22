// Treasure Dig training ground: builds the data lessons in tools/train-lessons.js.
//   node tools/train-build.js plant <id,id,...> <out.json>   plant the gardens for those lessons (tries several seeds)
//   node tools/train-build.js write <a.json> [b.json ...]   write planted lessons into treasure-dig/training.js (replacing old copies)
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const LESSONS = require("./train-lessons.js");
const [mode, ...args] = process.argv.slice(2);
const PLANT = path.join(__dirname, "train-plant.js");

function plantOne(spec, slot, label) {
  const tmp = path.join(require("os").tmpdir(), `spec-${process.pid}-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(tmp, JSON.stringify({ ...spec, W: slot.W, H: slot.H, turns: slot.turns, want: 1, tries: slot.tries || 600000 }));
  for (let s = 1; s <= 12; s++) {
    const out = execFileSync("node", [PLANT, tmp, String(s * 7919 + 13)], { encoding: "utf8", maxBuffer: 1 << 24 }).trim().split("\n").pop();
    const o = JSON.parse(out);
    if (!o.none) { console.log(`  ${label}: found (seed ${s}, turn ${o.turn})`); fs.unlinkSync(tmp); return { rows: o.rows, roles: o.roles }; }
    console.log(`  ${label}: seed ${s} found nothing, trying another`);
  }
  fs.unlinkSync(tmp);
  throw new Error("no garden for " + label);
}

if (mode === "plant") {
  const ids = args[0].split(","), out = {};
  for (const id of ids) {
    const L = LESSONS.find(l => l.id === id); if (!L) throw new Error("no lesson " + id);
    console.log(id);
    out[id] = { guided: plantOne(L.guided.spec || L.spec, L.guided, id + " guided"), practice: L.practice.map((slot, i) => plantOne(slot.spec || L.spec, slot, `${id} practice ${i + 1}`)) };
    fs.writeFileSync(args[1], JSON.stringify(out));
  }
} else if (mode === "write") {
  const planted = Object.assign({}, ...args.map(f => JSON.parse(fs.readFileSync(f, "utf8"))));
  const file = path.join(__dirname, "..", "treasure-dig", "training.js");
  let s = fs.readFileSync(file, "utf8");
  s = s.split("\n").filter(line => !/^  \{"id":"/.test(line)).join("\n");   // drop old copies of built lessons
  const lines = LESSONS.filter(L => planted[L.id]).map(L => {
    const { spec, guided, practice, after, ...rest } = L;
    return "  " + JSON.stringify({ ...rest, guided: planted[L.id].guided, practice: planted[L.id].practice }) + ",";
  });
  const end = "];\nif (typeof module !== \"undefined\") module.exports = { TRAIN, LESSONS };";
  if (!s.includes(end)) throw new Error("can't find the end of LESSONS");
  s = s.replace(end, lines.join("\n") + "\n" + end);
  fs.writeFileSync(file, s);
  console.log(`wrote ${lines.length} lessons`);
}
