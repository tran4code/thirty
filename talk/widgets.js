/* Thirty: the moving parts of the try-out slides. Each is a <div class="w" data-w="TYPE"
   data-d="JSON">, written by build_deck.py from slides.json; every word shown comes from
   that JSON. A widget keeps its own keys and touches from paging the deck. */
(function () {
  "use strict";
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text) => { const b = el("button", cls, text); b.type = "button"; return b; };
  const clock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const onShow = (root, fn) => {                      // run fn each time the widget's slide is shown
    const slide = root.closest(".slide");
    new MutationObserver(() => { if (slide.classList.contains("cur")) fn(); }).observe(slide, { attributes: true, attributeFilter: ["class"] });
    if (slide.classList.contains("cur")) fn();
  };

  const W = {
    /* Title A: two balloon numerals. All CSS. */
    balloons(root, d) { for (const ch of d.text) root.append(el("span", "bal", ch)); },

    /* Title B: a counter that runs to the last number and holds. */
    counter(root, d) {
      const n = el("div", "cnt-n", "1"), cap = el("div", "cnt-cap", d.caption); root.append(n, cap);
      let t; onShow(root, () => { clearInterval(t); let k = 1; n.textContent = k; root.classList.remove("done");
        t = setInterval(() => { n.textContent = ++k; if (k >= d.to) { clearInterval(t); root.classList.add("done"); } }, d.ms); });
    },

    /* Voicemail A: a phone's voicemail list. */
    vmlist(root, d) {
      const phone = el("div", "vm-phone"); phone.append(el("div", "vm-head", d.head)); root.append(phone);
      const rows = d.items.map(it => {
        const a = new Audio(it.src); a.preload = "metadata";
        const row = btn("vm-row"), time = el("span", "vm-time", it.len), bar = el("span", "vm-bar"), fill = el("span", "vm-fill");
        const who = el("span", "vm-who"); who.append(el("b", "", it.who), el("small", "", it.sub)); bar.append(fill);
        row.append(el("span", "vm-dot"), who, time, bar); phone.append(row);
        a.addEventListener("timeupdate", () => { fill.style.width = (a.currentTime / (a.duration || 1) * 100) + "%"; time.textContent = clock(a.currentTime) + " / " + it.len; });
        a.addEventListener("ended", () => { row.classList.remove("on"); fill.style.width = "0"; time.textContent = it.len; });
        row.addEventListener("click", () => {
          rows.forEach(r => { if (r.a !== a) { r.a.pause(); r.row.classList.remove("on"); } });
          if (a.paused) { a.play(); row.classList.add("on"); } else { a.pause(); row.classList.remove("on"); }
        });
        return { a, row };
      });
      onShow(root, () => rows.forEach(r => { r.a.pause(); r.row.classList.remove("on"); }));
    },

    /* Voicemail B: one line across the slide that fills as the recording plays. */
    wave(root, d) {
      const bars = el("div", "wv-bars"), ctl = el("div", "wv-ctl"); root.append(bars, ctl);
      const N = 96, bs = []; let seed = 7;
      for (let i = 0; i < N; i++) { seed = (seed * 1103515245 + 12345) % 2147483648; const b = el("i"); b.style.height = (14 + (seed % 86) * Math.abs(Math.sin(i / 7)) + (seed % 9)) + "%"; bars.append(b); bs.push(b); }
      let cur = null;
      const all = d.items.map(it => {
        const a = new Audio(it.src), b = btn("wv-btn", it.label); ctl.append(b);
        a.addEventListener("timeupdate", () => { if (cur !== a) return; const k = a.currentTime / (a.duration || 1) * N; bs.forEach((x, i) => x.classList.toggle("on", i < k)); });
        a.addEventListener("ended", () => { b.classList.remove("on"); root.classList.remove("playing"); });
        b.addEventListener("click", () => {
          all.forEach(o => { if (o.a !== a) { o.a.pause(); o.a.currentTime = 0; o.b.classList.remove("on"); } });
          cur = a; if (a.paused) { a.play(); b.classList.add("on"); root.classList.add("playing"); } else { a.pause(); b.classList.remove("on"); root.classList.remove("playing"); }
        });
        return { a, b };
      });
      onShow(root, () => all.forEach(o => { o.a.pause(); o.b.classList.remove("on"); root.classList.remove("playing"); }));
    },

    /* Thread A: a transit line; each press lights the next stop. */
    transit(root, d) {
      const line = el("div", "tr-line"), go = btn("w-go", d.next); root.append(line, go);
      const stops = d.stops.map(s => { const st = el("div", "tr-stop"); st.append(el("span", "tr-dot"), el("b", "", s.name), el("small", "", s.sub)); line.append(st); return st; });
      let k = 0; const draw = () => { stops.forEach((s, i) => s.classList.toggle("on", i < k)); line.style.setProperty("--k", Math.max(0, k - 1) / (stops.length - 1)); go.textContent = k >= stops.length ? d.again : d.next; };
      go.addEventListener("click", () => { k = k >= stops.length ? 0 : k + 1; draw(); }); onShow(root, () => { k = 1; draw(); });
    },

    /* Thread B: dominoes that fall in turn. */
    dominoes(root, d) {
      const row = el("div", "dm-row"), go = btn("w-go", d.push); root.append(row, go);
      d.tiles.forEach((t, i) => { const x = el("div", "dm"); x.style.transitionDelay = (i * 0.38) + "s"; x.append(el("span", "", t)); row.append(x); });
      const end = el("p", "dm-end", d.end); root.append(end);
      go.addEventListener("click", () => { root.classList.toggle("fallen"); go.textContent = root.classList.contains("fallen") ? d.again : d.push; });
      onShow(root, () => { root.classList.remove("fallen"); go.textContent = d.push; });
    },

    /* Mill A: a cup from above that empties a sip at a time. */
    cup(root, d) {
      const cup = el("div", "cup"), coffee = el("div", "cup-coffee"), say = el("p", "cup-say"), go = btn("w-go", d.sip);
      cup.append(coffee, el("div", "cup-handle")); root.append(cup, say, go);
      let k = 0; const draw = () => { coffee.style.transform = "scale(" + (1 - k / (d.lines.length + 0.6)) + ")"; say.textContent = d.lines[Math.max(0, k - 1)] || d.start; go.textContent = k >= d.lines.length ? d.refill : d.sip; };
      go.addEventListener("click", () => { k = k >= d.lines.length ? 0 : k + 1; draw(); }); onShow(root, () => { k = 0; draw(); });
    },

    /* Mill B: a till receipt. */
    receipt(root, d) {
      const r = el("div", "rc"); r.append(el("h4", "", d.shop), el("p", "rc-sub", d.sub));
      d.items.forEach(it => { const li = el("div", "rc-li"); li.append(el("span", "", it[0]), el("span", "", it[1])); r.append(li); });
      const tot = el("div", "rc-li rc-tot"); tot.append(el("span", "", d.total[0]), el("span", "", d.total[1])); r.append(tot, el("p", "rc-foot", d.foot)); root.append(r);
    },

    /* Philosophy A: one question at a time. */
    bigq(root, d) {
      const q = el("p", "bq"), n = el("span", "bq-n"), go = btn("w-go", d.next); root.append(n, q, go);
      let k = 0; const draw = () => { q.textContent = d.qs[k]; n.textContent = (k + 1) + " / " + d.qs.length; q.classList.remove("in"); void q.offsetWidth; q.classList.add("in"); };
      go.addEventListener("click", () => { k = (k + 1) % d.qs.length; draw(); }); onShow(root, () => { k = 0; draw(); });
    },

    /* Philosophy B: a stack of cards; a press takes the top one away. */
    cards(root, d) {
      const stack = el("div", "cd-stack"); root.append(stack, el("p", "cd-hint", d.hint));
      const deal = () => { stack.textContent = ""; d.qs.slice().reverse().forEach((t, i) => { const c = btn("cd", t); c.style.setProperty("--r", ((i * 37) % 9 - 4) + "deg"); c.addEventListener("click", () => { c.classList.add("gone"); if (!stack.querySelector(".cd:not(.gone)")) setTimeout(deal, 700); }); stack.append(c); }); };
      onShow(root, deal);
    },

    /* Metaphors A: A ___ IS A ___, the blanks changing. */
    blanks(root, d) {
      const a = el("span", "bl-x"), b = el("span", "bl-x"), line = el("p", "bl"), go = btn("w-go", d.next);
      line.append(el("span", "", d.w1), a, el("span", "", d.w2), b); root.append(line, go);
      let k = 0; const draw = () => { [a, b].forEach((x, i) => { x.classList.remove("in"); void x.offsetWidth; x.textContent = d.pairs[k][i]; x.classList.add("in"); }); root.classList.toggle("last", k === d.pairs.length - 1); };
      go.addEventListener("click", () => { k = (k + 1) % d.pairs.length; draw(); }); onShow(root, () => { k = 0; draw(); });
    },

    /* Metaphors B: two reels. */
    slot(root, d) {
      const mk = () => { const w = el("div", "sl-win"), s = el("div", "sl-strip"); w.append(s); return { w, s }; };
      const A = mk(), B = mk(), row = el("div", "sl-row"), go = btn("w-go", d.pull);
      row.append(el("span", "sl-word", d.w1), A.w, el("span", "sl-word", d.w2), B.w); root.append(row, go);
      const fill = (r, i) => { r.s.textContent = ""; d.pairs.forEach(p => r.s.append(el("div", "", p[i]))); };
      fill(A, 0); fill(B, 1); let k = 0, spins = 0;
      const land = () => { spins += d.pairs.length; [A, B].forEach((r, i) => { r.s.style.transitionDuration = (0.9 + i * 0.5) + "s"; r.s.style.transform = "translateY(-" + (k * 100 / d.pairs.length) + "%)"; }); };
      go.addEventListener("click", () => { k = (k + 1) % d.pairs.length; land(); }); onShow(root, () => { k = 0; land(); });
    },

    /* BCT A: the table from above, with things to press. */
    hotspots(root, d) {
      const box = el("div", "hs-box"), img = el("img"), say = el("p", "hs-say", d.hint); img.src = d.src; img.alt = d.alt; box.append(img);
      d.spots.forEach(s => { const b = btn("hs"); b.style.left = s[0] + "%"; b.style.top = s[1] + "%"; b.setAttribute("aria-label", s[2]);
        b.addEventListener("click", () => { box.querySelectorAll(".hs").forEach(x => x.classList.remove("on")); b.classList.add("on"); say.textContent = s[2]; }); box.append(b); });
      root.append(box, say);
    },

    /* BCT B: the lecture posters as a wall of tiles. */
    tiles(root, d) { d.tiles.forEach((t, i) => { const x = el("div", "tl tl" + (i % 4)); x.append(el("small", "", t[0]), el("b", "", t[1])); root.append(x); }); },

    /* Stands A: the slide split in two. */
    split(root, d) { d.halves.forEach(h => { const x = el("div", "sp"), img = el("img"); img.src = h.src; img.alt = h.alt; x.append(img, el("b", "", h.text)); root.append(x); }); },

    /* Stands B: drag to wipe from one photo to the other. */
    wipe(root, d) {
      const a = el("img", "wp-a"), b = el("img", "wp-b"), r = el("input", "wp-range"), la = el("b", "wp-la", d.a.text), lb = el("b", "wp-lb", d.b.text);
      a.src = d.a.src; a.alt = d.a.alt; b.src = d.b.src; b.alt = d.b.alt; r.type = "range"; r.min = 0; r.max = 100; r.value = 50; r.setAttribute("aria-label", d.label);
      const draw = () => { b.style.clipPath = "inset(0 0 0 " + r.value + "%)"; root.style.setProperty("--x", r.value + "%"); };
      r.addEventListener("input", draw); root.append(a, b, la, lb, el("i", "wp-bar"), r); draw();
    },

    /* The thread: the Mill experiment run on one meeting. Two worlds, a row at a time. */
    worlds(root, d) {
      const grid = el("div", "wd"), go = btn("w-go", d.start), end = el("p", "wd-end", d.end);
      const cols = [d.a, d.b].map((w, i) => { const c = el("div", "wd-col wd-" + "ab"[i]); c.append(el("b", "wd-name", w.name), el("small", "", w.sub)); grid.append(c); return c; });
      const cells = d.rows.map(r => r.map((t, i) => { const x = el("div", "wd-cell", t); cols[i].append(x); return x; }));
      root.append(grid, end, go);
      let k = 0; const draw = () => { cells.forEach((r, i) => r.forEach(x => x.classList.toggle("on", i < k))); const fin = k >= cells.length; end.classList.toggle("on", fin); go.textContent = fin ? d.again : k ? d.next : d.start; };
      go.addEventListener("click", () => { k = k >= cells.length ? 0 : k + 1; draw(); }); onShow(root, () => { k = 0; draw(); });
    },

    /* The end: the terms, to accept. */
    agree(root, d) {
      const lab = el("label", "ag-check"), box = el("input"), go = btn("w-go ag-go", d.accept), done = el("p", "ag-done", d.done), sub = el("p", "ag-sub", d.sub);
      box.type = "checkbox"; lab.append(box, el("span", "", d.check)); root.append(lab, go, done, sub);
      const draw = () => { go.disabled = !box.checked; };
      box.addEventListener("change", draw); go.addEventListener("click", () => root.classList.add("agreed"));
      onShow(root, () => { box.checked = false; root.classList.remove("agreed"); draw(); });
    },

    /* The container's control panel: one button promised, then the film of what there was. */
    onebutton(root, d) {
      const go = btn("ob-btn", d.button), say = el("p", "ob-say", d.before), v = el("video", "ob-vid"), back = btn("w-go ob-back", d.again);
      v.src = d.src; v.muted = true; v.loop = true; v.playsInline = true; v.preload = "metadata"; v.setAttribute("aria-label", d.alt);
      root.append(go, v, say, back);
      const set = on => { root.classList.toggle("pressed", on); say.textContent = on ? d.after : d.before; if (on) { v.currentTime = 0; v.play(); } else v.pause(); };
      go.addEventListener("click", () => set(true)); back.addEventListener("click", () => set(false)); onShow(root, () => set(false));
    },

    /* PhD A: a name tag that flips. */
    nametag(root, d) {
      const tag = btn("nt"), inner = el("span", "nt-in"), f = el("span", "nt-face nt-front"), bk = el("span", "nt-face nt-back");
      [f, bk].forEach((x, i) => x.append(el("small", "", d.hello), el("b", "", i ? d.after : d.before))); inner.append(f, bk); tag.append(inner);
      const img = el("img", "nt-img"); img.src = d.src; img.alt = d.alt; root.append(tag, img, el("p", "nt-hint", d.hint));
      tag.addEventListener("click", () => root.classList.toggle("flipped")); onShow(root, () => root.classList.remove("flipped"));
    }
  };

  /* Keith's voice: a slide with a recording at audio/voice/<slide id>.m4a plays it when shown.
     build_deck.py writes data-voice for each one it finds. One button turns the voice off. */
  const voiced = [...document.querySelectorAll(".slide[data-voice]")];
  if (voiced.length) {
    const L = JSON.parse(document.getElementById("deck-labels").textContent);
    /* A clip plays once and stops. A line across the top fills while Keith talks; when he
       has finished, a chip says so and takes the deck to the next slide when pressed. */
    const player = new Audio(), tog = btn("voice-tog", L.voiceOn), bar = el("div", "voice-bar"), fin = btn("voice-done", L.voiceDone); let on = true;
    document.body.append(tog, bar, fin);
    const mark = f => { bar.style.transform = "scaleX(" + f + ")"; };
    player.addEventListener("timeupdate", () => { if (player.duration) mark(player.currentTime / player.duration); });
    player.addEventListener("ended", () => { mark(1); fin.classList.add("on"); });
    fin.addEventListener("click", () => document.dispatchEvent(new Event("thirty-home")));
    document.addEventListener("thirty-home", () => { player.pause(); mark(0); fin.classList.remove("on"); last = null; });
    document.addEventListener("thirty-open", e => { last = null; play(e.detail ? document.getElementById(e.detail) : null); });
    let last = null;
    const play = forced => { const cur = forced || document.querySelector(".slide.cur"); if (cur === last) return; last = cur;
      player.pause(); mark(0); fin.classList.remove("on");
      if (on && cur && cur.dataset.voice) { player.src = cur.dataset.voice; player.play().catch(() => {}); } };
    tog.addEventListener("click", () => { on = !on; tog.textContent = on ? L.voiceOn : L.voiceOff; tog.classList.toggle("off", !on); last = null; play(); tog.blur(); });
    if (0) new MutationObserver(play).observe(document.getElementById("deck"), { attributes: true, attributeFilter: ["class"], subtree: true });
  }

  document.querySelectorAll(".w[data-w]").forEach(root => {
    const make = W[root.dataset.w]; if (!make) return;
    make(root, JSON.parse(root.dataset.d));
    root.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter" || e.key.startsWith("Arrow")) e.stopPropagation(); });
    ["touchstart", "touchend"].forEach(t => root.addEventListener(t, e => e.stopPropagation(), { passive: true }));
  });
})();
