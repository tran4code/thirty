/* field.js: the front of Thirty. Every memory in the deck floats in a dark field as a soft
   round picture. Pressing one opens that memory (the deck's slide, with Keith's voice);
   leaving it returns to the field, where the memory now wears a gold ring. */
(() => {
  "use strict";
  const L = JSON.parse(document.getElementById("deck-labels").textContent);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const slides = [...document.querySelectorAll("#deck .slide")];
  const field = el("div", "field"), dust = el("canvas", "field-dust"), head = el("div", "field-head"), count = el("p", "field-count"), fin = el("p", "field-end", L.fieldEnd);
  head.append(el("h1", "", L.fieldTitle), el("p", "", L.fieldSub), count);
  const back = el("button", "field-back", L.fieldBack); back.type = "button";
  for (let i = 0; i < 7; i++) field.append(el("div", "cloud c" + i));
  field.append(dust, head, fin); document.body.append(field, back);
  const seen = new Set(); let rnd = 7;
  const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;

  const mems = slides.map((s, i) => {
    const b = el("button", "mem"), img = s.querySelector("img.bleed, img.inset, .w img"), title = s.dataset.title || "";
    b.type = "button";
    const orb = el("span", "mem-orb");
    if (img) { const pic = el("img"); pic.src = img.getAttribute("src"); pic.alt = ""; orb.append(pic); }
    else { orb.classList.add("words"); orb.style.setProperty("--hue", (i * 47) % 360); orb.append(el("span", "", title)); }
    b.append(orb, el("span", "mem-name", title)); field.append(b);
    const m = { b, s, d: 0.7 + rand() * 0.5, p1: rand() * 6.28, p2: rand() * 6.28, f1: 0.05 + rand() * 0.07, f2: 0.04 + rand() * 0.07, x: 0, y: 0 };
    b.addEventListener("click", () => open(m));
    return m;
  });

  /* Thirty in all: the ones not told here are forgotten. They drift as empty haze, come and
     go, and do not open. They are scattered among the rest. */
  const all = mems.slice();
  for (let i = 0; i < 30 - mems.length; i++) {
    const b = el("button", "mem lost"); b.type = "button"; b.append(el("span", "mem-orb"), el("span", "mem-name", L.fieldLost)); field.append(b);
    all.splice(Math.min(all.length, 2 + i * 3), 0, { b, lost: true, d: 0.6 + rand() * 0.4, p1: rand() * 6.28, p2: rand() * 6.28, f1: 0.04 + rand() * 0.05, f2: 0.03 + rand() * 0.05, x: 0, y: 0 });
  }
  /* Each one comes and goes: it surfaces, stays a while, sinks away, and is gone for a few
     seconds. While it is gone it may trade places with another that is gone, so a memory
     can come back somewhere else. */
  for (const m of all) { m.per = (m.lost ? 14 : 26) + rand() * 22; m.off = rand() * m.per; m.gone = (m.lost ? 0.45 : 0.16) + rand() * 0.08; m.turn = -1; }
  const ease = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);

  /* A jittered grid under the heading, so no two memories start on top of each other. */
  let W = 0, H = 0, size = 0;
  function place() {
    W = innerWidth; H = innerHeight; dust.width = W; dust.height = H;
    const top = Math.max(130, H * 0.18), n = all.length, rows = Math.max(1, Math.round(Math.sqrt(n * (H - top) / W))), cols = Math.ceil(n / rows);
    const cw = W / cols, ch = (H - top - 30) / rows; size = Math.min(cw, ch) * 1.12; rnd = 11;
    all.forEach((m, i) => { const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), c = i - r * cols;
      m.x = W * 0.04 + ((W - inRow * cw) / 2 + (c + 0.5) * cw) * 0.92 + (rand() - 0.5) * cw * 0.25; m.y = top + (r + 0.5) * ch + (rand() - 0.5) * ch * 0.25;
      m.ax = cw * 0.12; m.ay = ch * 0.14; const px = size * m.d; m.b.style.width = px + "px"; m.b.style.zIndex = Math.round(m.d * 10); m.b.style.setProperty("--blur", Math.max(0, (1 - m.d) * 5) + "px"); m.b.style.setProperty("--dim", 0.55 + m.d * 0.4); });
  }
  const motes = Array.from({ length: 90 }, () => ({ x: rand(), y: rand(), r: 0.4 + rand() * 1.6, v: 0.002 + rand() * 0.006, a: 0.15 + rand() * 0.5 }));
  const g = dust.getContext("2d");
  function frame(ms) {
    requestAnimationFrame(frame);
    if (field.classList.contains("away")) return;
    const t = ms / 1000;
    for (const m of all) { const x = m.x + Math.sin(t * m.f1 * 6.28 + m.p1) * m.ax, y = m.y + Math.cos(t * m.f2 * 6.28 + m.p2) * m.ay;
      m.b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-50%)";
      const u = ((t + m.off) % m.per) / m.per, turn = Math.floor((t + m.off) / m.per), fade = 3.5 / m.per;
      const o = ease(u / fade) * ease((1 - m.gone - u) / fade);       // in, held, out, then gone
      if (o === 0 && m.turn !== turn) { m.turn = turn; const other = all[Math.floor(rand() * all.length)];
        if (other !== m && other.o === 0) { const x0 = m.x, y0 = m.y; m.x = other.x; m.y = other.y; other.x = x0; other.y = y0; } }
      m.o = o; m.b.style.opacity = (m.lost ? o * 0.7 : o).toFixed(2); m.b.style.pointerEvents = o < 0.2 ? "none" : ""; }
    g.clearRect(0, 0, W, H);
    for (const p of motes) { const y = ((p.y - t * p.v) % 1 + 1) % 1, x = p.x + Math.sin(t * 0.2 + p.y * 9) * 0.01;
      g.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t + p.x * 20)); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x * W, y * H, p.r, 0, 7); g.fill(); }
  }
  function tally() { count.textContent = L.fieldCount.replace("{n}", seen.size).replace("{of}", all.length); field.classList.toggle("all", seen.size === mems.length); }
  function open(m) {
    seen.add(m); m.b.classList.add("seen"); tally();
    location.hash = "#" + m.s.id; field.classList.add("away"); document.body.classList.add("in-memory");
    /* Sent inside the tap itself, with the memory's id: iPhone Safari only lets sound start
       from the tap, not a moment after it. */
    document.dispatchEvent(new CustomEvent("thirty-open", { detail: m.s.id }));
  }
  function home() {
    if (field.classList.contains("away")) document.dispatchEvent(new Event("thirty-home"));
  }
  document.addEventListener("thirty-home", () => {
    field.classList.remove("away"); document.body.classList.remove("in-memory");
    document.querySelectorAll("audio, video").forEach(v => v.pause());
  });
  back.addEventListener("click", home);
  addEventListener("keydown", e => { if (e.key === "Escape") home(); });
  /* While the field is up the deck underneath must not page. */
  for (const type of ["keydown", "touchstart", "touchend"]) field.addEventListener(type, e => e.stopPropagation());
  addEventListener("resize", place);
  place(); tally(); requestAnimationFrame(frame);
})();
