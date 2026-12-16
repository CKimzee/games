// Interactive hints for Number Knights, using the models Georgia's K-3 standards teach:
// ten-frames, number lines, base-ten blocks, arrays, equal groups and sharing.
// HINTS.render(stage, hint, ui) builds one hint inside `stage`.
//   ui.say(text)  - set the instruction line      ui.buttons([{label, onClick}]) - action buttons
//   ui.tap()      - play a tap sound              ui.done(text) - show the finishing sentence
const HINTS = (() => {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  // ---------- Ten-frames ----------
  // cells: array of { kind: "a" | "b" | "c" | "empty" | "hidden", label?, crossed?, onTap? }
  function drawFrames(stage, cells) {
    stage.innerHTML = "";
    const wrap = el("div", "frames");
    for (let f = 0; f < cells.length / 10; f++) {
      const fr = el("div", "frame");
      for (let i = f * 10; i < f * 10 + 10; i++) {
        const c = cells[i], cell = el("div", "cell" + (c.kind === "hidden" ? " off" : ""));
        if (c.kind !== "empty" && c.kind !== "hidden") {
          const d = el("div", `dot ${c.kind}${c.crossed ? " crossed" : ""}${c.glow ? " glow" : ""}`, c.label ?? "");
          cell.appendChild(d);
        }
        if (c.onTap) { cell.classList.add("tappable"); cell.onclick = c.onTap; }
        fr.appendChild(cell);
      }
      wrap.appendChild(fr);
    }
    stage.appendChild(wrap);
  }
  const framesFor = n => Math.max(10, Math.ceil(n / 10) * 10);

  function frameCount(stage, { n }, ui) {
    let k = 0; const counted = new Array(n).fill(null);
    const draw = () => drawFrames(stage, Array.from({ length: framesFor(n) }, (_, i) => i < n
      ? { kind: "a", label: counted[i] ?? "", glow: counted[i] === null, onTap: counted[i] === null ? () => tap(i) : null } : { kind: "empty" }));
    const tap = i => { counted[i] = ++k; ui.tap(); draw(); if (k === n) ui.done(`You counted ${n}!`); else ui.say(`${k}… keep going!`); };
    ui.say("Tap each dot to count it!"); draw();
  }

  function frameAdd(stage, { a, b }, ui) {
    let k = a; const labels = {};
    const draw = () => drawFrames(stage, Array.from({ length: framesFor(a + b) }, (_, i) => {
      if (i < a) return { kind: "a", label: i === a - 1 ? a : "" };
      if (i < a + b) return { kind: "b", label: labels[i] ?? "", glow: labels[i] === undefined, onTap: labels[i] === undefined ? () => tap(i) : null };
      return { kind: "empty" };
    }));
    const tap = i => { labels[i] = ++k; ui.tap(); draw(); if (k === a + b) ui.done(`${a} + ${b} = ${a + b}`); else ui.say(`${k}… keep counting on!`); };
    ui.say(`Start at ${a}. Tap the blue dots to count on!`); draw();
  }

  function makeTen(stage, { a, b }, ui) {
    const top = Array(10).fill(null).map((_, i) => i < a ? "a" : null), bottom = Array(10).fill(null).map((_, i) => i < b ? "b" : null);
    const need = 10 - a;
    let moved = 0, busy = false;
    const draw = () => {
      const cells = [];
      top.forEach(k => cells.push(k ? { kind: k } : { kind: "empty" }));
      bottom.forEach((k, i) => cells.push(k ? { kind: k, glow: moved < need, onTap: moved < need ? () => tap(i) : null } : { kind: "empty" }));
      drawFrames(stage, cells);
    };
    const tap = i => {
      if (busy || moved >= need) return;
      busy = true; ui.tap();
      const cellsEl = stage.querySelectorAll(".frame .cell"), target = top.indexOf(null);
      const fromDot = cellsEl[10 + i].firstChild;
      fly(stage, fromDot, cellsEl[target], "b", () => {
        bottom[i] = null; top[target] = "b"; moved++; busy = false; draw();
        if (moved === need) ui.done(`The first frame is full: 10! And ${a + b - 10} more. 10 + ${a + b - 10} = ${a + b}`);
        else ui.say(`${need - moved} more to fill the first ten-frame!`);
      });
      fromDot.style.visibility = "hidden";
    };
    ui.say(`Let's make a ten! Tap blue dots to move them up until the first frame is full.`); draw();
  }

  function frameSub(stage, { a, b }, ui) {
    let k = 0; const crossed = {};
    const draw = () => drawFrames(stage, Array.from({ length: framesFor(a) }, (_, i) => i < a
      ? { kind: "a", crossed: crossed[i], onTap: !crossed[i] && k < b ? () => tap(i) : null } : { kind: "empty" }));
    const tap = i => { crossed[i] = true; k++; ui.tap(); draw(); if (k === b) ui.done(`${a} take away ${b} leaves ${a - b} dot${a - b === 1 ? "" : "s"}. ${a} − ${b} = ${a - b}`); else ui.say(`Take away ${b - k} more.`); };
    ui.say(`Tap ${b} dots to take them away.`); draw();
  }

  function frameFill(stage, { a, target, thinkSub }, ui) {
    let added = 0; const filled = {};
    const draw = () => drawFrames(stage, Array.from({ length: framesFor(target) }, (_, i) => {
      if (i < a) return { kind: "a" };
      if (i < target) return filled[i] ? { kind: "c", label: filled[i] } : { kind: "empty", onTap: () => tap(i) };
      return { kind: "hidden" };
    }));
    const tap = i => {
      // fill the next empty spot in order so the picture stays tidy
      const next = Array.from({ length: target }, (_, j) => j).find(j => j >= a && !filled[j]);
      filled[next] = ++added; ui.tap(); draw();
      if (a + added === target) ui.done(thinkSub ? `From ${a} up to ${target} is ${added}. ${a} + ${added} = ${target}, so ${target} − ${a} = ${added}` : `You added ${added}! ${a} + ${added} = ${target}`);
      else ui.say(`${a + added}… keep going to ${target}!`);
    };
    ui.say(thinkSub ? `${target} − ${a}: think addition! Start at ${a} and add dots until there are ${target}.` : `There are ${a}. Tap the empty spaces to add dots until there are ${target}.`); draw();
  }

  // ---------- Number lines ----------
  function drawLine(stage, { min, max, step, labels, marks = {}, hops = [], marker, markerFrom, pins = [], open = false, points = [] }) {
    stage.innerHTML = "";
    const box = el("div", "nline" + (open ? " open" : ""));
    const pos = v => ((v - min) / (max - min)) * 100;
    box.appendChild(el("div", "nl-axis"));
    if (!open) for (let v = min; v <= max + 1e-9; v += step) {
      const t = el("div", "nl-tick" + (marks[v] ? " " + marks[v] : "")); t.style.left = pos(v) + "%";
      if (labels(v)) t.appendChild(el("span", "", String(v)));
      box.appendChild(t);
    }
    points.forEach(([v, cls]) => { const t = el("div", "nl-tick " + (cls || "")); t.style.left = pos(v) + "%"; t.appendChild(el("span", "", String(v))); box.appendChild(t); });
    const lineW = Math.max(200, stage.clientWidth - 44);
    hops.forEach(([from, to, label], i) => {
      // a label only shows if its jump is wide enough to hold it (the newest jump always shows)
      const quiet = i !== hops.length - 1 && Math.abs(pos(to) - pos(from)) / 100 * lineW < 40;
      const h = el("div", "nl-hop" + (to < from ? " back" : "") + (quiet ? " quiet" : "")); const l = Math.min(pos(from), pos(to)), w = Math.abs(pos(to) - pos(from));
      h.style.left = l + "%"; h.style.width = w + "%";
      h.appendChild(el("span", "", label ?? ((to > from ? "+" : "−") + Math.abs(to - from))));
      box.appendChild(h);
    });
    pins.forEach(([v, text, cls]) => { const p = el("div", "nl-pin " + (cls || ""), text); p.style.left = pos(v) + "%"; box.appendChild(p); });
    if (marker !== undefined) {
      const m = el("div", "nl-marker", "🐸"); m.style.left = pos(markerFrom ?? marker) + "%"; box.appendChild(m);
      if (markerFrom !== undefined && markerFrom !== marker) requestAnimationFrame(() => requestAnimationFrame(() => { m.style.left = pos(marker) + "%"; m.classList.add("hopping"); }));
    }
    stage.appendChild(box);
  }

  function numberLine(stage, { start, hops, min, max, intro, outro, labelEven, target }, ui) {
    const end = start + hops.reduce((s, h) => s + h, 0);
    min = Math.max(min ?? 0, Math.min(start, end) - 3); max = Math.min(max ?? 20, Math.max(start, end) + 3);
    let at = start, done = 0, from = start; const made = [];
    const marks = { [start]: "start" }; if (target !== undefined) marks[target] = "mid";
    const draw = () => drawLine(stage, { min, max, step: 1, labels: v => !labelEven || v % 2 === 0 || v === target, marks, hops: made, marker: at, markerFrom: from });
    const label = h => `🐸 Hop ${h > 0 ? "+" : "−"}${Math.abs(h)}`;
    const hop = () => {
      const h = hops[done++]; from = at; at += h; made.push([from, at]); ui.tap(); draw();
      if (done === hops.length) { ui.buttons([]); ui.done(outro || `${start} ${end >= start ? "+" : "−"} ${Math.abs(end - start)} = ${end}`); return; }
      ui.say(`You're on ${at}.${at === 10 && hops.length === 2 ? " A ten! Easy to jump from here." : ""} Keep hopping!`);
      ui.buttons([{ label: label(hops[done]), onClick: hop }]);
    };
    ui.say(intro || (hops.length === 2 && start + hops[0] === 10 ? `Start at ${start}. First hop to 10, then the rest!` : `Start at ${start}. Tap the Hop button!`));
    ui.buttons([{ label: label(hops[0]), onClick: hop }]);
    draw();
  }

  function skipCount(stage, { groups, size }, ui) {
    let at = 0, done = 0, from = 0; const made = [];
    const draw = () => drawLine(stage, { min: 0, max: groups * size, step: size, labels: () => true, hops: made, marker: at, markerFrom: from });
    const hop = () => {
      from = at; made.push([at, at + size]); at += size; done++; ui.tap(); draw();
      if (done === groups) ui.done(`${groups} jump${groups === 1 ? "" : "s"} of ${size} land${groups === 1 ? "s" : ""} on ${groups * size}. ${groups} × ${size} = ${groups * size}`);
      else ui.say(`${done} jump${done > 1 ? "s" : ""}: ${at}. Keep skip counting!`);
      ui.buttons(done < groups ? [{ label: `🐸 Jump +${size}`, onClick: hop }] : []);
    };
    ui.say(`${groups} × ${size} means ${groups} jump${groups === 1 ? "" : "s"} of ${size}. Tap Jump!`);
    ui.buttons([{ label: `🐸 Jump +${size}`, onClick: hop }]); draw();
  }

  function roundLine(stage, { n, lo, hi }, ui) {
    const step = (hi - lo) / 10, mid = (lo + hi) / 2;
    const base = { min: lo, max: hi, step, labels: v => v === lo || v === hi || v === mid, marks: { [mid]: "mid" } };
    const dLo = n - lo, dHi = hi - n, ans = dLo >= dHi ? hi : lo;
    drawLine(stage, { ...base, pins: [[n, String(n), "here"]], hops: [[lo, n, `${dLo} away`], [n, hi, `${dHi} away`]] });
    ui.say(`${n} is ${dLo} away from ${lo} and ${dHi} away from ${hi}. Which is it closer to? Tap it!`);
    const pickIt = v => {
      if (v !== ans && n !== mid) { ui.tap(); ui.say(`Look again: ${dLo} away or ${dHi} away. Which is smaller?`); return; }
      ui.tap(); ui.buttons([]);
      ui.done(n === mid ? `${n} is right in the middle. The rule: round up! ${n} rounds to ${hi}` : `${n} is closer to ${ans}. ${n} rounds to ${ans}`);
    };
    ui.buttons([{ label: `Closer to ${lo}`, onClick: () => pickIt(lo) }, { label: `Closer to ${hi}`, onClick: () => pickIt(hi) }]);
  }

  // ---------- Base-ten blocks ----------
  // items: { h: [...], t: [...], o: [...] } where each item is { c: "a"|"b"|"new", sel?, crossed?, onTap? }
  function drawBlocks(stage, items, showH, title) {
    stage.innerHTML = "";
    if (title) stage.appendChild(el("div", "blk-title", title));
    const mat = el("div", "mat");
    const cols = showH ? [["h", "Hundreds"], ["t", "Tens"], ["o", "Ones"]] : [["t", "Tens"], ["o", "Ones"]];
    cols.forEach(([k, name]) => {
      const col = el("div", "col " + k);
      const live = items[k].filter(x => !x.crossed).length;
      col.appendChild(el("div", "col-head", `${name}: ${live}`));
      const body = el("div", "col-body");
      items[k].forEach(it => {
        const b = el("div", `blk ${k} ${it.c}${it.sel ? " sel" : ""}${it.crossed ? " crossed" : ""}${it.onTap ? " tappable" : ""}`);
        if (it.onTap) b.onclick = it.onTap;
        body.appendChild(b);
      });
      col.appendChild(body); mat.appendChild(col);
    });
    stage.appendChild(mat);
  }
  const split = n => ({ h: Math.floor(n / 100), t: Math.floor(n / 10) % 10, o: n % 10 });
  const make = (n, c) => ({ h: Array.from({ length: split(n).h }, () => ({ c })), t: Array.from({ length: split(n).t }, () => ({ c })), o: Array.from({ length: split(n).o }, () => ({ c })) });
  const value = it => it.h.filter(x => !x.crossed).length * 100 + it.t.filter(x => !x.crossed).length * 10 + it.o.filter(x => !x.crossed).length;

  function blocksAdd(stage, { a, b }, ui) {
    const showH = a + b >= 100 || a >= 100;
    const A = make(a, "a"), B = make(b, "b");
    const items = { h: [...A.h, ...B.h], t: [...A.t, ...B.t], o: [...A.o, ...B.o] };
    let phase = "o";
    const finish = () => {
      items.o.forEach(x => delete x.onTap); items.t.forEach(x => delete x.onTap);
      draw();
      const s = split(value(items));
      const pl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
      ui.done(`${showH ? pl(s.h, "hundred") + ", " : ""}${pl(s.t, "ten")} and ${pl(s.o, "one")} makes ${a + b}. ${a} + ${b} = ${a + b}`);
    };
    const bundle = (from, to, label) => {
      const pick = items[from].filter(x => x.sel);
      if (pick.length < 10) return;
      items[from] = items[from].filter(x => !x.sel);
      items[to].push({ c: "new" });
      ui.tap(); next();
    };
    const setTaps = from => items[from].forEach(x => { x.onTap = () => { x.sel = !x.sel; ui.tap(); const s = items[from].filter(y => y.sel).length; if (s === 10) bundle(from, from === "o" ? "t" : "h"); else { ui.say(`${s} picked… tap ${10 - s} more!`); draw(); } }; });
    const next = () => {
      items.o.forEach(x => delete x.onTap); items.t.forEach(x => delete x.onTap);
      if (items.o.length >= 10) { phase = "o"; setTaps("o"); ui.say(`${items.o.length} ones is too many for the ones place! Tap 10 ones to bundle them into a ten.`); draw(); return; }
      if (showH && items.t.length >= 10) { phase = "t"; setTaps("t"); ui.say(`${items.t.length} tens! Tap 10 tens to bundle them into a hundred.`); draw(); return; }
      finish();
    };
    ui.say(`Here are ${a} (blue) and ${b} (green) together.`);
    draw();
    function draw() { drawBlocks(stage, items, showH); }
    ui.buttons([{ label: "Put them together ➜", onClick: () => { ui.buttons([]); ui.tap(); next(); } }]);
  }

  function blocksSub(stage, { a, b }, ui) {
    const showH = a >= 100;
    const items = make(a, "a"), take = split(b);
    const order = showH ? ["o", "t", "h"] : ["o", "t"];
    const names = { o: "ones", t: "tens", h: "hundreds" }, bigger = { o: "t", t: "h" };
    let i = 0, taken = 0;
    const draw = () => drawBlocks(stage, items, showH, `${a} − ${b}`);
    const clearTaps = () => ["h", "t", "o"].forEach(k => items[k].forEach(x => delete x.onTap));
    const step = () => {
      clearTaps();
      if (i >= order.length) { draw(); return ui.done(`What's left: ${value(items)}. ${a} − ${b} = ${a - b}`); }
      const k = order[i], need = take[k];
      if (need === 0) { i++; return step(); }
      const live = items[k].filter(x => !x.crossed);
      if (live.length < need) {
        let up = bigger[k];
        if (items[up].filter(x => !x.crossed).length === 0 && bigger[up]) {
          // nothing to break in the next place: break the one above it first
          const top = bigger[up];
          items[top].filter(x => !x.crossed).forEach(x => x.onTap = () => {
            x.gone = true; items[top] = items[top].filter(y => !y.gone);
            for (let j = 0; j < 10; j++) items[up].push({ c: "new" });
            ui.tap(); step();
          });
          ui.say(`We need more ${names[k]}, but there are no ${names[up]} to break! Tap one of the ${names[top]} to break it into 10 ${names[up]} first.`);
          return draw();
        }
        items[up].filter(x => !x.crossed).forEach(x => x.onTap = () => {
          x.crossed = true; x.gone = true; items[up] = items[up].filter(y => !y.gone);
          for (let j = 0; j < 10; j++) items[k].push({ c: "new" });
          ui.tap(); step();
        });
        ui.say(`We need to take away ${need} ${names[k]}, but there are only ${live.length}. Tap one of the ${names[up]} to break it into 10 ${names[k]}!`);
        return draw();
      }
      taken = 0;
      live.forEach(x => x.onTap = () => {
        x.crossed = true; delete x.onTap; taken++; ui.tap();
        if (taken === need) { i++; step(); } else { ui.say(`Take away ${need - taken} more ${names[k]}.`); draw(); }
      });
      ui.say(`${b} has ${need} ${names[k]}. Tap ${need} ${names[k]} to take them away.`);
      draw();
    };
    step();
  }

  function placeValue(stage, { n }, ui) {
    const showH = n >= 100, s = split(n), items = make(n, "a"), seen = {};
    const draw = () => drawBlocks(stage, items, showH);
    const reveal = () => {
      const parts = (showH ? ["h", "t", "o"] : ["t", "o"]);
      if (parts.every(k => seen[k])) ui.done(`${parts.map(k => s[k] * { h: 100, t: 10, o: 1 }[k]).join(" + ")} = ${n}`);
    };
    ui.say("Tap each column to see what it's worth!");
    draw();
    const hook = () => stage.querySelectorAll(".col").forEach(col => {
      const k = col.classList.contains("h") ? "h" : col.classList.contains("t") ? "t" : "o";
      col.classList.add("tappable"); col.appendChild(el("div", "worth", ""));
      col.onclick = () => {
        seen[k] = true; ui.tap();
        col.classList.remove("tappable"); col.onclick = null;
        const v = s[k] * { h: 100, t: 10, o: 1 }[k];
        col.querySelector(".worth").textContent = `= ${v}`;
        reveal();
      };
    });
    hook();
  }

  function plusTen(stage, { n, delta }, ui) {
    const unit = Math.abs(delta) === 100 ? "h" : "t", word = unit === "h" ? "hundred" : "ten";
    const showH = n >= 100 || n + delta >= 100;
    const items = make(n, "a");
    const draw = () => drawBlocks(stage, items, showH, delta > 0 ? `${n} + ${delta}` : `${n} − ${-delta}`);
    if (delta > 0) {
      ui.say(`Here is ${n}. Tap the button to add one ${word}.`);
      ui.buttons([{ label: `➕ Add a ${word}`, onClick: () => { items[unit].push({ c: "new" }); ui.tap(); ui.buttons([]); draw(); ui.done(`One more ${word}. Only the ${word}s digit changes! ${n} + ${delta} = ${n + delta}`); } }]);
    } else {
      items[unit].forEach(x => x.onTap = () => { x.crossed = true; items[unit].forEach(y => delete y.onTap); ui.tap(); draw(); ui.done(`One less ${word}. Only the ${word}s digit changes! ${n} − ${-delta} = ${n + delta}`); });
      ui.say(`Here is ${n}. Tap one ${word} to take it away.`);
    }
    draw();
  }

  function compareBlocks(stage, { a, b }, ui) {
    stage.innerHTML = "";
    const row = el("div", "cmp"); stage.appendChild(row);
    const left = el("div", "cmp-side tappable"), right = el("div", "cmp-side tappable"); row.append(left, right);
    drawBlocks(left, make(a, "a"), false, String(a)); drawBlocks(right, make(b, "b"), false, String(b));
    const ta = Math.floor(a / 10), tb = Math.floor(b / 10), oa = a % 10, ob = b % 10;
    const sym = a > b ? ">" : a < b ? "<" : "=";
    let phase = "t";
    const finish = text => { phase = "done"; left.classList.remove("tappable"); right.classList.remove("tappable"); ui.buttons([]); ui.done(text); };
    const choose = side => {
      if (phase === "done") return;
      ui.tap();
      const [x, y] = phase === "t" ? [ta, tb] : [oa, ob], word = phase === "t" ? "tens" : "ones";
      if (side === "same") {
        if (x !== y) return ui.say(`Not the same: ${a} has ${x} ${word} and ${b} has ${y} ${word}. Tap the one with more!`);
        if (phase === "t") { phase = "o"; ui.say(`Same tens! So compare the ones. Which has more ones? Tap it!`); ui.buttons([{ label: "Same ones", onClick: () => choose("same") }]); return; }
        return finish(`Same tens and same ones! ${a} = ${b}`);
      }
      const pickedMore = side === "a" ? x > y : y > x;
      if (x === y) return ui.say(`They have the same number of ${word}! Tap "Same ${word}".`);
      if (!pickedMore) return ui.say(`Count again: ${a} has ${x} ${word}, ${b} has ${y} ${word}. Which is more?`);
      finish(`${side === "a" ? a : b} has more ${word}, so it's bigger. ${a} ${sym} ${b}`);
    };
    left.onclick = () => choose("a"); right.onclick = () => choose("b");
    ui.say(`Compare the tens first! ${a} has ${ta} tens and ${b} has ${tb} tens. Tap the number with more tens.`);
    ui.buttons([{ label: "Same tens", onClick: () => choose("same") }]);
  }

  // ---------- Dots: comparing, pairs, arrays, groups ----------
  function compareRows(stage, { a, b, more }, ui) {
    const draw = lined => {
      stage.innerHTML = "";
      const box = el("div", "rows" + (lined ? " lined" : ""));
      [[a, "a"], [b, "b"]].forEach(([n, c], r) => {
        const row = el("div", "row");
        row.appendChild(el("div", "row-n", String(n)));
        for (let i = 0; i < n; i++) row.appendChild(el("div", `dot ${c}${lined && i >= Math.min(a, b) ? " glow" : ""}`));
        box.appendChild(row);
      });
      stage.appendChild(box);
    };
    draw(false);
    ui.say("Let's line them up and match them in pairs!");
    ui.buttons([{ label: "Line them up!", onClick: () => {
      draw(true); ui.tap(); ui.buttons([]);
      const big = Math.max(a, b), small = Math.min(a, b);
      ui.done(`${big} has ${big - small} extra (glowing), so ${big} is more and ${small} is less. The answer is ${more ? big : small}.`);
    } }]);
  }

  function pairUp(stage, { n }, ui) {
    let moved = 0, busy = false;
    stage.classList.add("fixed-stage");
    const spots = buildPile(stage, n, () => tap());
    const pairs = el("div", "pairs2"); stage.appendChild(pairs);
    function tap() {
      if (busy || moved >= n) return;
      busy = true; ui.tap();
      const col = el("div", "pair2"), s1 = el("div", "pslot"), s2 = el("div", "pslot");
      col.append(s1, s2); pairs.appendChild(col);
      const take = Math.min(2, n - moved); moved += take;
      let landed = 0;
      [s1, s2].slice(0, take).forEach((slot, j) => {
        const i = nextFull(spots), dot = spots[i].firstChild; dot.dataset.going = "1";
        setTimeout(() => fly(stage, dot, slot, "b", () => {
          dot.remove(); slot.appendChild(el("div", "dot b"));
          if (++landed === take) {
            busy = false;
            if (take === 1) { s2.appendChild(el("div", "lonely", "?")); }
            if (moved === n) { ui.buttons([]); ui.done(n % 2 ? `One dot has no partner, so ${n} is odd.` : `Every dot has a partner, so ${n} is even! ${n / 2} + ${n / 2} = ${n}`); }
            else ui.say(`${moved / 2} pair${moved === 2 ? "" : "s"} so far. Keep going!`);
          }
        }), j * 90);
      });
    }
    ui.say("Tap the dots to put them in pairs. Does every dot get a partner?");
    ui.buttons([{ label: "Make a pair ➜", onClick: tap }]);
  }

  function array(stage, { r, c, times }, ui) {
    let done = 0;
    const draw = () => {
      stage.innerHTML = "";
      const grid = el("div", "arr");
      for (let i = 0; i < r; i++) {
        const row = el("div", "arr-row" + (i < done ? " on" : "") + (i === done ? " tappable" : ""));
        for (let j = 0; j < c; j++) row.appendChild(el("div", "dot " + (i < done ? "b" : "a") + (r * c > 40 ? " small" : "")));
        row.appendChild(el("div", "arr-sum", i < done ? String((i + 1) * c) : ""));
        if (i === done) row.onclick = tap;
        grid.appendChild(row);
      }
      stage.appendChild(grid);
    };
    const tap = () => {
      done++; ui.tap(); draw();
      if (done === r) ui.done(times ? `${r} rows of ${c}: ${r} × ${c} = ${r * c}` : `${Array(r).fill(c).join(" + ")} = ${r * c}`);
      else ui.say(`${done * c} so far. Tap the next row!`);
    };
    ui.say(`${r} rows with ${c} in each row. Tap the rows one at a time to count by ${c}s!`); draw();
  }

  function groupsTens(stage, { a, m }, ui) {
    let done = 0;
    const draw = () => {
      stage.innerHTML = "";
      const box = el("div", "groups");
      for (let i = 0; i < a; i++) {
        const g = el("div", "group" + (i < done ? " on" : "") + (i === done ? " tappable" : ""));
        for (let j = 0; j < m / 10; j++) g.appendChild(el("div", "blk t " + (i < done ? "new" : "a")));
        g.appendChild(el("div", "group-n", i < done ? String((i + 1) * m) : String(m)));
        if (i === done) g.onclick = tap;
        box.appendChild(g);
      }
      stage.appendChild(box);
    };
    const tap = () => {
      done++; ui.tap(); draw();
      if (done === a) ui.done(`${a} groups of ${m / 10} tens = ${a * m / 10} tens = ${a * m}. ${a} × ${m} = ${a * m}`);
      else ui.say(`${done * m} so far. Tap the next group!`);
    };
    ui.say(`${a} groups of ${m}. Each ${m} is ${m / 10} ten${m > 10 ? "s" : ""}. Tap each group to count!`); draw();
  }

  // A dot that glides from one spot to another (so she can see it's the same dot moving).
  function fly(stage, fromEl, toEl, cls, then) {
    const sr = stage.getBoundingClientRect(), a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    const d = el("div", "dot flying " + cls);
    d.style.left = (a.left - sr.left) + "px"; d.style.top = (a.top - sr.top) + "px";
    d.style.width = a.width + "px"; d.style.height = a.height + "px";
    stage.appendChild(d);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      d.style.left = (b.left - sr.left) + "px"; d.style.top = (b.top - sr.top) + "px";
      d.style.width = b.width + "px"; d.style.height = b.height + "px";
    }));
    setTimeout(() => { d.remove(); then(); }, 380);
  }

  // Keep room for all the plates/groups up front, so adding them never pushes the buttons down.
  function reserveRows(box, count) {
    const probe = el("div", box.classList.contains("groups2") ? "grp2" : "plate2"); box.appendChild(probe);
    const w = probe.getBoundingClientRect().width, h = probe.getBoundingClientRect().height; probe.remove();
    const gap = 14, perRow = Math.max(1, Math.floor((box.clientWidth + gap) / (w + gap)));
    box.style.minHeight = (Math.ceil(count / perRow) * (h + 22)) + "px";
  }

  // The pile: one fixed spot per dot, so nothing shifts as dots leave.
  function buildPile(stage, p, onTap) {
    const pile = el("div", "pile2");
    const spots = [];
    for (let i = 0; i < p; i++) {
      const spot = el("div", "spot"), d = el("div", "dot b tappable");
      d.onclick = () => onTap(i); spot.appendChild(d); pile.appendChild(spot); spots.push(spot);
    }
    stage.appendChild(pile);
    return spots;
  }
  const nextFull = spots => spots.findIndex(sp => sp.firstChild && !sp.firstChild.dataset.going);

  // Division, meaning 1: share p dots equally among g plates. Tap a dot and it goes to the next plate.
  function share(stage, { p, g }, ui) {
    const each = p / g;
    let next = 0, dealt = 0, done = false;
    stage.classList.add("fixed-stage");
    const plates = el("div", "plates2");
    const plateSlots = [], badges = [];
    const spots = buildPile(stage, p, i => deal(i));
    for (let k = 0; k < g; k++) {
      const pl = el("div", "plate2"), badge = el("div", "badge", "0"), inner = el("div", "plate-in");
      inner.style.gridTemplateColumns = `repeat(${Math.min(3, each)}, auto)`;
      const slots = [];
      for (let j = 0; j < each; j++) { const sl = el("div", "pslot"); inner.appendChild(sl); slots.push(sl); }
      pl.append(badge, inner); plates.appendChild(pl); plateSlots.push(slots); badges.push(badge);
    }
    stage.appendChild(plates);
    reserveRows(plates, g);
    const glowNext = () => [...plates.children].forEach((pl, k) => pl.classList.toggle("next", !done && k === next));
    glowNext();
    function deal(i) {
      if (done || i === undefined || i < 0) return;
      const dot = spots[i].firstChild;
      if (!dot || dot.dataset.going) return;
      dot.dataset.going = "1";
      const k = next, slot = plateSlots[k].find(sl => !sl.dataset.taken);
      slot.dataset.taken = "1";
      next = (next + 1) % g; dealt++; glowNext();
      ui.tap();
      fly(stage, dot, slot, "b", () => {
        dot.remove(); slot.appendChild(el("div", "dot b"));
        badges[k].textContent = plateSlots[k].filter(sl => sl.firstChild).length;
        if (!done && dealt === p && plateSlots.every(sl => sl.every(x => x.firstChild))) finish();
      });
      if (dealt < p) ui.say(`${p - dealt} left to share. Tap a dot for plate ${next + 1}!`);
    }
    function finish() {
      done = true; glowNext(); ui.buttons([]);
      ui.done(`Every plate got ${each}. ${g} groups of ${each} is ${p}. ${p} ÷ ${g} = ${each}`);
    }
    ui.say(`Share ${p} dots so all ${g} plates get the same. Tap a dot to deal it to the glowing plate!`);
    ui.buttons([{ label: "Deal a round ➜", onClick: () => {
      const n = Math.min(g - next, p - dealt);
      for (let r = 0; r < n; r++) setTimeout(() => deal(nextFull(spots)), r * 140);
    } }]);
  }

  // Division, meaning 2: how many groups of `size` can we make from p? Tap and a whole group moves out.
  function makeGroups(stage, { p, size }, ui) {
    const total = p / size;
    let made = 0, moving = false;
    stage.classList.add("fixed-stage");
    const spots = buildPile(stage, p, () => group());
    const area = el("div", "groups2");
    stage.appendChild(area);
    reserveRows(area, total);
    function group() {
      if (moving || made === total) return;
      moving = true; made++; ui.tap();
      const box = el("div", "grp2"), inner = el("div", "plate-in"), badge = el("div", "badge", String(made));
      inner.style.gridTemplateColumns = `repeat(${Math.min(3, size)}, auto)`;
      const slots = []; for (let j = 0; j < size; j++) { const sl = el("div", "pslot"); inner.appendChild(sl); slots.push(sl); }
      box.append(badge, inner); area.appendChild(box);
      let landed = 0;
      for (let j = 0; j < size; j++) {
        const i = nextFull(spots), dot = spots[i].firstChild; dot.dataset.going = "1";
        setTimeout(() => fly(stage, dot, slots[j], "b", () => {
          dot.remove(); slots[j].appendChild(el("div", "dot b"));
          if (++landed === size) {
            moving = false;
            if (made === total) { ui.buttons([]); ui.done(`We made ${total} groups of ${size}. ${p} ÷ ${size} = ${total}`); }
            else ui.say(`${made} group${made === 1 ? "" : "s"} of ${size} so far, ${p - made * size} dots left. Make another group!`);
          }
        }), j * 90);
      }
    }
    ui.say(`How many groups of ${size} can we make from ${p}? Tap the dots to scoop up a group of ${size}!`);
    ui.buttons([{ label: `Make a group of ${size} ➜`, onClick: group }]);
  }

  // Division, way 3: repeated subtraction. Start at p and jump back by `size` until reaching 0; count the jumps.
  function repeatSub(stage, { p, size }, ui) {
    const total = p / size;
    let at = p, jumps = 0, from = p; const made = [];
    stage.classList.add("fixed-stage");
    const draw = () => drawLine(stage, { min: 0, max: p, step: size, labels: () => true, marks: { [p]: "start" }, hops: made, marker: at, markerFrom: from });
    const hop = () => {
      if (at === 0) return;
      from = at; made.push([at, at - size]); at -= size; jumps++; ui.tap(); draw();
      const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
      if (at === 0) { ui.buttons([]); ui.done(`We took away ${size} ${total === 1 ? "once" : total === 2 ? "twice" : (WORDS[total] || total) + " times"} to get to 0. ${p} ÷ ${size} = ${total}`); }
      else ui.say(`${from} − ${size} = ${at}. That's ${jumps} jump${jumps === 1 ? "" : "s"} so far. Keep going to 0!`);
    };
    ui.say(`How many times can we take ${size} away from ${p}? Start at ${p} and jump back by ${size}s until you reach 0!`);
    ui.buttons([{ label: `🐸 Jump back −${size}`, onClick: hop }]);
    draw();
  }

  // Open number line (2nd-3rd grade): jump by hundreds, tens, then ones. Only the landing spots are marked.
  function openLine(stage, { start, hops, intro, outro }, ui) {
    const pts = [start]; hops.forEach(h => pts.push(pts[pts.length - 1] + h));
    const lo = Math.min(...pts), hi = Math.max(...pts), pad = Math.max(1, (hi - lo) * 0.08);
    const end = pts[pts.length - 1];
    let done = 0, from = start;
    const draw = () => drawLine(stage, { min: lo - pad, max: hi + pad, open: true, points: pts.slice(0, done + 1).map((v, i) => [v, i === 0 ? "start" : ""]),
      hops: pts.slice(0, done).map((v, i) => [v, pts[i + 1]]), marker: pts[done], markerFrom: from });
    const label = h => `🐸 Jump ${h > 0 ? "+" : "−"}${Math.abs(h)}`;
    const hop = () => {
      from = pts[done]; done++; ui.tap(); draw();
      if (done === hops.length) { ui.buttons([]); ui.done(outro || `${start} ${end >= start ? "+" : "−"} ${Math.abs(end - start)} = ${end}`); return; }
      ui.say(`Now you're at ${pts[done]}. Next jump!`);
      ui.buttons([{ label: label(hops[done]), onClick: hop }]);
    };
    ui.say(intro || `Start at ${start}. Jump the big parts first, then the small parts!`);
    ui.buttons([{ label: label(hops[0]), onClick: hop }]);
    draw();
  }

  // Hundred chart (1st grade): 10 more is one row down, 10 less is one row up. She finds and taps it.
  function hundredChart(stage, { n, delta }, ui) {
    stage.innerHTML = "";
    const target = n + delta, grid = el("div", "hchart");
    let done = false;
    for (let v = 1; v <= 100; v++) {
      const c = el("div", "hc" + (v === n ? " start" : ""), String(v));
      c.onclick = () => {
        if (done) return; ui.tap();
        if (v === target) { done = true; c.classList.add("found"); ui.done(`${delta > 0 ? "One row down" : "One row up"} from ${n} is ${target}. ${n} ${delta > 0 ? "+" : "−"} 10 = ${target}`); }
        else { c.classList.remove("nope"); void c.offsetWidth; c.classList.add("nope"); ui.say(`Not that one. Start at ${n} and go straight ${delta > 0 ? "down" : "up"} one row.`); }
      };
      grid.appendChild(c);
    }
    stage.appendChild(grid);
    ui.say(`Find ${n} (it's glowing). 10 ${delta > 0 ? "more is the number right below it" : "less is the number right above it"}. Tap it!`);
  }

  // Equal groups (2nd-3rd grade): circles of dots; tap each group to count by that number.
  function equalGroups(stage, { groups, size }, ui) {
    let done = 0;
    stage.innerHTML = "";
    const box = el("div", "eqg");
    const circles = [];
    for (let i = 0; i < groups; i++) {
      const c = el("div", "eqc"), inner = el("div", "plate-in"), badge = el("div", "badge", "");
      inner.style.gridTemplateColumns = `repeat(${size > 4 ? Math.ceil(Math.sqrt(size)) : size}, auto)`;
      for (let j = 0; j < size; j++) inner.appendChild(el("div", "dot a small"));
      c.append(badge, inner); c.onclick = () => { if (i === done) tap(); };
      box.appendChild(c); circles.push(c);
    }
    stage.appendChild(box);
    const mark = () => circles.forEach((c, i) => { c.classList.toggle("next", i === done); c.classList.toggle("tappable", i === done); c.classList.toggle("on", i < done); c.querySelector(".badge").textContent = i < done ? String((i + 1) * size) : ""; c.querySelectorAll(".dot").forEach(d => d.className = "dot small " + (i < done ? "b" : "a")); });
    const tap = () => {
      done++; ui.tap(); mark();
      if (done === groups) ui.done(`${groups} groups of ${size} makes ${groups * size}. ${groups} × ${size} = ${groups * size}`);
      else ui.say(`${done * size} so far. Tap the next group!`);
    };
    mark();
    ui.say(`${groups} groups with ${size} in each. Tap the glowing group to count by ${size}s!`);
  }

  // Doubles (1st grade): 6 + 7 is a double plus one more.
  function nearDoubles(stage, { a, b }, ui) {
    const s = Math.min(a, b), extra = Math.abs(a - b);
    let found = false;
    stage.innerHTML = "";
    const box = el("div", "rows lined");
    [[a, "a"], [b, "b"]].forEach(([n, c]) => {
      const row = el("div", "row"); row.appendChild(el("div", "row-n", String(n)));
      for (let i = 0; i < n; i++) {
        const d = el("div", `dot ${c}` + (i >= s ? " glow tappable" : ""));
        if (i >= s) d.onclick = () => {
          if (found) return; found = true; ui.tap();
          d.classList.remove("glow");
          ui.done(`${s} + ${s} = ${s * 2} is a double. Plus ${extra} more: ${s * 2} + ${extra} = ${a + b}. ${a} + ${b} = ${a + b}`);
        };
        row.appendChild(d);
      }
      box.appendChild(row);
    });
    stage.appendChild(box);
    ui.say(`${a} + ${b} is almost a double: ${s} + ${s}! Tap the extra dot that isn't part of the double.`);
  }

  // Comparing on a number line (1st grade): the number further right is bigger.
  function compareLine(stage, { a, b }, ui) {
    const sym = a > b ? ">" : a < b ? "<" : "=";
    drawLine(stage, { min: 0, max: 100, step: 10, labels: () => true, pins: a === b ? [[a, String(a), "here"]] : [[a, String(a), "here"], [b, String(b), "here b"]] });
    const pickIt = v => {
      ui.tap();
      if (a !== b && v !== Math.max(a, b)) return ui.say(`Look again: which one is further to the right?`);
      ui.buttons([]);
      ui.done(a === b ? `They're in the same spot! ${a} = ${b}` : `${Math.max(a, b)} is further right, so it's bigger. ${a} ${sym} ${b}`);
    };
    ui.say(a === b ? `Both numbers are in the same spot!` : `On a number line, numbers get bigger as you go right. Which is further right?`);
    ui.buttons(a === b ? [{ label: "Same spot!", onClick: () => pickIt(a) }] : [{ label: String(a), onClick: () => pickIt(a) }, { label: String(b), onClick: () => pickIt(b) }]);
  }

  const TYPES = { openLine, hundredChart, equalGroups, nearDoubles, compareLine, repeatSub, makeGroups, frameCount, frameAdd, makeTen, frameSub, frameFill, numberLine, skipCount, roundLine, blocksAdd, blocksSub, placeValue, plusTen, compareBlocks, compareRows, pairUp, array, groupsTens, share };

  const TITLES = { share: "Sharing", makeGroups: "Making groups", repeatSub: "Taking away again and again",
    frameAdd: "Ten-frames", frameSub: "Ten-frames", frameFill: "Ten-frames", makeTen: "Making ten", numberLine: "Number line",
    nearDoubles: "Doubles", openLine: "Open number line", hundredChart: "Hundred chart", blocksAdd: "Base-ten blocks",
    blocksSub: "Base-ten blocks", plusTen: "Base-ten blocks", compareBlocks: "Base-ten blocks", compareLine: "Number line",
    pairUp: "Making pairs", array: "Rows (an array)", equalGroups: "Equal groups", skipCount: "Skip counting", groupsTens: "Groups of tens" };
  function render(stage, hint, ui) {
    stage.innerHTML = ""; stage.className = "hint-stage"; ui.buttons([]);
    if (ui.title) ui.title(hint && hint.showWay ? (hint.thinkSub ? "Think addition" : hint.wayName || TITLES[hint.type] || "") : "");
    const fn = TYPES[hint && hint.type];
    if (!fn) { ui.say("Take your time and try your best!"); return; }
    fn(stage, hint, ui);
  }

  return { render, TYPES };
})();
