/* Thirty, slide 3: the shipping container. A small walk in three scenes:
   outside (walk to the doors, open them), inside (the racks, green), and
   inside again after being away (the racks, brown). Drawn on one canvas.
   Its words are in the slide's data-words attribute, written by build_deck.py
   from slides.json. Recorded as a divergence in SECOND-ORDER.md (R1.2): the
   walk's rules are here in the page, not in the core. */
(function () {
  "use strict";
  const root = document.querySelector("[data-game=container]");
  if (!root) return;
  const W = JSON.parse(root.dataset.words);
  const cv = root.querySelector("canvas");
  const g = cv.getContext("2d");
  const say = root.querySelector(".g-say");
  const act = root.querySelector(".g-act");
  const VW = 800, VH = 450, GROUND = 360, DOOR_X = 560;

  const st = { scene: "out", x: 90, dir: 1, walk: 0, door: 0, opening: false, move: 0, fade: 0, next: null, water: 0, t: 0, yaw: 0.5 };

  /* ---- a box with a lit top and a shaded side, for the blocky look ---- */
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    return "rgb(" + c.join(",") + ")";
  }
  function box(x, y, w, h, d, col) {
    g.fillStyle = col; g.fillRect(x, y, w, h);
    g.fillStyle = shade(col, 1.25); g.beginPath();
    g.moveTo(x, y); g.lineTo(x + d, y - d); g.lineTo(x + w + d, y - d); g.lineTo(x + w, y); g.closePath(); g.fill();
    g.fillStyle = shade(col, 0.68); g.beginPath();
    g.moveTo(x + w, y); g.lineTo(x + w + d, y - d); g.lineTo(x + w + d, y + h - d); g.lineTo(x + w, y + h); g.closePath(); g.fill();
  }

  /* ---- figures: smooth models, in the manner of a clay render ----
     A model faces +z (toward the viewer) with y up, about 122 units tall, and is made of
     balls and round-ended limbs. Each is turned by the figure's yaw, shaded from one light
     up and to the left, and painted back to front. The face is drawn on the front of the
     head ball and turns with it. Rules (journal 2026-12-22-figures): a head about two
     fifths of the height, and three things that tell each person apart. */
  const PITCH = 0.16, CP = Math.cos(PITCH), SP = Math.sin(PITCH);
  const COLTON = { skin: "#eec4a2", hair: "#6f4728", beard: "#7b4f2d", top: "#666c72", collar: "#74202d", legs: "#6f6e50", shoe: "#2a2623", frame: "#2b3a52", lens: [7.4, 5.2], pow: 4 };
  const KEITH = { skin: "#e6b48c", hair: "#191511", beard: null, top: "#22305a", collar: null, legs: "#c2ad83", shoe: "#2a2623", frame: "#17140f", lens: [6.8, 6.4], pow: 2 };
  function figure(look, sx, sy, scale, yaw, phase, wave) {
    const cy = Math.cos(yaw), sn = Math.sin(yaw), items = [];
    const T = (x, y, z) => { const x2 = x * cy + z * sn, z2 = -x * sn + z * cy; return [sx + x2 * scale, sy - (y * CP - z2 * SP) * scale, z2]; };
    const ball = (x, y, z, rx, ry, rz, col, bias) => {
      const c = T(x, y, z), px = Math.hypot(rx * cy, rz * sn) * scale, py = ry * scale;
      items.push({ z: c[2] + (bias || 0), draw() {
        const gr = g.createRadialGradient(c[0] - px * 0.38, c[1] - py * 0.42, px * 0.08, c[0], c[1], Math.max(px, py) * 1.15);
        gr.addColorStop(0, shade(col, 1.32)); gr.addColorStop(0.42, col); gr.addColorStop(1, shade(col, 0.5));
        g.fillStyle = gr; g.beginPath(); g.ellipse(c[0], c[1], px, py, 0, 0, 7); g.fill();
      } });
    };
    const limb = (a, b, r, col, bias) => {
      const p = T(a[0], a[1], a[2]), q = T(b[0], b[1], b[2]), w = r * scale;
      items.push({ z: (p[2] + q[2]) / 2 + (bias || 0), draw() {
        g.lineCap = "round";
        for (const [k, off, c] of [[2, 0, shade(col, 0.6)], [1.5, -0.2, col], [0.55, -0.48, shade(col, 1.28)]]) {
          g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(p[0] + off * w, p[1] + off * w); g.lineTo(q[0] + off * w, q[1] + off * w); g.stroke();
        }
      } });
    };
    const sw = Math.sin(phase) * 0.55;
    for (const side of [-1, 1]) {
      const la = sw * side, fy = 36 - 30 * Math.cos(la), fz = 30 * Math.sin(la);
      limb([side * 7.5, 36, 0], [side * 7.5, fy, fz], 6.6, look.legs);
      ball(side * 7.5, fy - 2.5, fz + 4, 7, 5, 10.5, look.shoe);
      const waving = side === 1 && wave != null, aa = -sw * side * 0.9;
      const hand = waving ? [27 + Math.sin(wave) * 5, 98, 5] : [side * 21.5, 70 - 27 * Math.cos(aa), 27 * Math.sin(aa)];
      limb([side * 18.5, 70, 0], hand, 5.2, look.top, 1);
      ball(hand[0], hand[1], hand[2], 5.6, 5.6, 5.6, look.skin, 1.5);
    }
    ball(0, 53, 0, 19.5, 25, 14, look.top);
    if (look.collar) ball(0, 76, 3, 9.5, 5, 9.5, look.collar, 0.5);
    const HY = 97, R = 24;
    ball(0, HY + 6, -4.5, 25.5, 21.5, 25, look.hair, -6);                 // hair, behind and above
    for (const side of [-1, 1]) {
      ball(side * 24, HY - 2, -4, 4, 5.5, 4, look.skin, -0.5);                 // ears
      ball(side * 21, HY + 10, -1, 6.5, 11, 15, look.hair, 0.5);              // hair down the side, to the ear
    }
    ball(0, HY, 0, R, R, R, look.skin);                                     // head
    ball(look.pow === 4 ? -4 : 3, HY + 18.5, 10, 18, 9, 13, look.hair, 3);  // the top, swept to one side
    if (look.beard) {
      /* A short, trimmed beard: one smooth shell over the lower face, sitting just proud of
         the skin and a little forward so the nape stays bare. Its top edge runs up to the
         sideburns at each side and across under the nose. */
      const c = T(0, HY - 1, 4), hc = T(0, HY, 0), u = scale, px = Math.hypot((R - 0.5) * cy, (R - 1.5) * sn) * u, py = (R + 0.8) * u, sh = sn * 9 * u, col = look.beard;
      const edge = [[-R - 4, -9, 0], [-R * 0.74, -7, 0.3], [-R * 0.5, 3.5, 1], [0, 4.5, 1], [R * 0.5, 3.5, 1], [R * 0.74, -7, 0.3], [R + 4, -9, 0], [R + 4, R + 8, 0], [-R - 4, R + 8, 0]];
      items.push({ z: c[2] + 2, draw() {
        g.save(); g.beginPath(); edge.forEach((q, i) => { const X = hc[0] + q[0] * u + sh * q[2], Y = hc[1] + q[1] * u; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.clip();
        const gr = g.createRadialGradient(c[0] - px * 0.38, c[1] - py * 0.2, px * 0.08, c[0], c[1], Math.max(px, py) * 1.15);
        gr.addColorStop(0, shade(col, 1.25)); gr.addColorStop(0.45, col); gr.addColorStop(1, shade(col, 0.55));
        g.fillStyle = gr; g.beginPath(); g.ellipse(c[0], c[1], px, py, 0, 0, 7); g.fill(); g.restore();
      } });
    }
    items.sort((a, b) => a.z - b.z);
    g.fillStyle = "rgba(0,0,0,.36)"; g.beginPath(); g.ellipse(sx, sy + 3 * scale, 30 * scale, 8 * scale, 0, 0, 7); g.fill();
    for (const it of items) it.draw();
    /* the face, on the front of the head */
    const F = (hx, hy, out) => { const zz = Math.sqrt(Math.max(1, R * R - hx * hx - hy * hy)) + (out || 0); return T(hx, HY + hy, zz); };
    const path = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); };
    g.lineCap = "round"; g.lineJoin = "round";
    if (cy > 0.25) {                                 // an open smile, teeth showing
      const up = [], lo = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1; up.push(F(u * 7, -9 - (1 - u * u) * 0.8, 1)); lo.unshift(F(u * 7, -9 - (1 - u * u) * 5.2, 1)); }
      path(up.concat(lo)); g.closePath(); g.fillStyle = "#fffaf0"; g.fill(); g.strokeStyle = look.beard ? "#4a2c18" : "#8a3f2c"; g.lineWidth = 1.3 * scale; g.stroke();
    }
    for (const side of [-1, 1]) {
      const ex = side * 9, ey = 3, c = F(ex, ey, 0.4);
      if (c[2] < 6) continue;                                    // this eye has turned out of sight
      const squash = Math.max(0.3, Math.abs(Math.cos(yaw + Math.atan2(ex, 22) * -1)));
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(c[0], c[1], 4.1 * scale * squash, 4.9 * scale, 0, 0, 7); g.fill();
      g.fillStyle = "#231a14"; g.beginPath(); g.ellipse(c[0] + sn * 1.2 * scale, c[1] + 0.4 * scale, 2.5 * scale * squash, 3.3 * scale, 0, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(c[0] + (sn * 1.2 - 0.9) * scale, c[1] - 1 * scale, 0.9 * scale, 0, 7); g.fill();
      path([F(ex - 5, ey + 9.2, 0.6), F(ex, ey + 10.4, 0.6), F(ex + 5, ey + 9.2, 0.6)]); g.strokeStyle = look.hair; g.lineWidth = 2.2 * scale; g.stroke();
      const ring = [];
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, co = Math.cos(a), si = Math.sin(a), e = 2 / look.pow;
        ring.push(F(ex + look.lens[0] * Math.sign(co) * Math.pow(Math.abs(co), e), ey + look.lens[1] * Math.sign(si) * Math.pow(Math.abs(si), e), 2.2)); }
      path(ring); g.closePath(); g.fillStyle = "rgba(255,255,255,.14)"; g.fill(); g.strokeStyle = look.frame; g.lineWidth = 2 * scale; g.stroke();
    }
    if (cy > 0.4) { path([F(-9 + look.lens[0], 3.6, 2.2), F(9 - look.lens[0], 3.6, 2.2)]); g.strokeStyle = look.frame; g.lineWidth = 1.8 * scale; g.stroke(); }
  }
  function colton(x, feet, s) { figure(COLTON, x, feet, s, st.yaw, st.walk); }
  function keith(x, feet, s, waving) { figure(KEITH, x, feet, s, -0.5 + Math.sin(st.t / 1700) * 0.08, 0, waving ? st.t / 170 : null); }

  /* Outside. The container is drawn door end on, its long side running off to the right:
     a 40 ft high-cube insulated box, 8 ft wide and 9.5 ft tall, so the end is about one
     and a half Coltons high. Its white body and green mark, and The Bay's brick and roll-up
     doors, are guesses: no source read for this described either (SECOND-ORDER R1.4). */
  function outside() {
    const sky = g.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, "#1a1730"); sky.addColorStop(0.7, "#6b3d4d"); sky.addColorStop(1, "#e19a54");
    g.fillStyle = sky; g.fillRect(0, 0, VW, GROUND);
    g.fillStyle = "#f4ecd8";
    for (let i = 0; i < 26; i++) g.fillRect((i * 137) % VW, (i * 71) % 130, 2, 2);
    // The Bay: an old warehouse along the back of the lot
    const by = 196, bh = GROUND - by;
    box(-20, by, 400, bh, 16, "#7c4a3c");
    g.fillStyle = "rgba(0,0,0,.14)"; for (let r = 0; r < 9; r++) g.fillRect(-20, by + 10 + r * 18, 400, 2);
    g.fillStyle = "#3b3f45"; g.fillRect(-20, by, 400, 9);
    for (const dx of [36, 136]) {                       // roll-up bay doors
      g.fillStyle = "#9aa1a8"; g.fillRect(dx, by + 58, 78, bh - 58);
      g.fillStyle = "rgba(0,0,0,.2)"; for (let r = 0; r < 9; r++) g.fillRect(dx, by + 64 + r * 12, 78, 2);
    }
    g.fillStyle = "#ffcf66"; g.fillRect(262, by + 62, 40, bh - 62); g.fillRect(314, by + 62, 46, 44);   // the coffee bar's door and window
    g.fillStyle = "#2a1d18"; g.fillRect(280, by + 62, 3, bh - 62);
    g.fillStyle = "#17130f"; g.fillRect(58, by + 16, 150, 34);
    g.fillStyle = "#f5c518"; g.font = "800 24px 'Public Sans', sans-serif"; g.textAlign = "center"; g.fillText(W.bay, 133, by + 42);
    // the lot
    g.fillStyle = "#2a2622"; g.fillRect(0, GROUND, VW, VH - GROUND);
    g.fillStyle = "#b9b29f"; for (let i = 0; i < 7; i++) { g.save(); g.translate(40 + i * 120, GROUND + 22); g.transform(1, 0, -0.5, 1, 0, 0); g.fillRect(0, 0, 4, 64); g.restore(); }
    // the container
    const ex = DOOR_X - 112, ew = 224, eh = 262, ey = GROUND - 8 - eh, dx = 340, dy = -92, body = "#e9ecea", rib = "#cfd4d1";
    g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.moveTo(ex - 8, GROUND + 2); g.lineTo(ex + ew, GROUND + 2); g.lineTo(ex + ew + dx, GROUND + dy + 8); g.lineTo(ex + ew + dx, GROUND + 14); g.lineTo(ex - 8, GROUND + 14); g.fill();
    g.fillStyle = "#5b5b58"; g.fillRect(ex + 6, GROUND - 8, 26, 10); g.fillRect(ex + ew - 32, GROUND - 8, 26, 10);   // blocks
    g.fillStyle = shade(body, 0.8); g.beginPath();                                   // the long side
    g.moveTo(ex + ew, ey); g.lineTo(ex + ew + dx, ey + dy); g.lineTo(ex + ew + dx, ey + dy + eh); g.lineTo(ex + ew, ey + eh); g.fill();
    g.strokeStyle = shade(body, 0.66); g.lineWidth = 5;
    for (let i = 1; i < 22; i++) { const t = i / 22; g.beginPath(); g.moveTo(ex + ew + dx * t, ey + dy * t + 8); g.lineTo(ex + ew + dx * t, ey + dy * t + eh - 8); g.stroke(); }
    g.fillStyle = "#2f9a4c"; g.beginPath();                                          // a green band along the side
    g.moveTo(ex + ew, ey + 34); g.lineTo(ex + ew + dx, ey + dy + 34); g.lineTo(ex + ew + dx, ey + dy + 52); g.lineTo(ex + ew, ey + 52); g.fill();
    g.fillStyle = shade(body, 1.06); g.beginPath();                                  // the roof
    g.moveTo(ex, ey); g.lineTo(ex + dx, ey + dy); g.lineTo(ex + ew + dx, ey + dy); g.lineTo(ex + ew, ey); g.fill();
    g.fillStyle = "#b9bfbc"; g.fillRect(ex, ey, ew, eh);                              // the end frame
    const ix = ex + 12, iw = ew - 24, iy = ey + 14, ih = eh - 26;
    g.fillStyle = "#140a1c"; g.fillRect(ix, iy, iw, ih);
    if (st.door > 0) {                                                               // what the doors let out
      const glow = g.createRadialGradient(DOOR_X, iy + ih / 2, 10, DOOR_X, iy + ih / 2, 170);
      glow.addColorStop(0, "rgba(240,96,225," + 0.9 * st.door + ")"); glow.addColorStop(1, "rgba(240,96,225,0)");
      g.fillStyle = glow; g.fillRect(ix, iy, iw, ih);
      for (let c = 0; c < 4; c++) {
        g.fillStyle = "rgba(225,228,230," + st.door + ")"; g.fillRect(ix + 26 + c * 46, iy + 12, 7, ih - 30);
        g.fillStyle = "rgba(90,205,115," + st.door + ")"; for (let r = 0; r < 8; r++) { g.beginPath(); g.ellipse(ix + 29 + c * 46, iy + 28 + r * 26, 11, 6, 0, 0, 7); g.fill(); }
      }
    }
    const leaf = (iw / 2) * (1 - st.door * 0.88);                                    // two cargo doors with locking bars
    for (const sd of [0, 1]) {
      const lx = sd ? ix + iw - leaf : ix;
      g.fillStyle = body; g.fillRect(lx, iy, leaf, ih);
      g.strokeStyle = "#8d9491"; g.lineWidth = 2; g.strokeRect(lx, iy, leaf, ih);
      g.fillStyle = rib; for (let r = 0; r < 5; r++) g.fillRect(lx + 3, iy + 22 + r * 46, Math.max(0, leaf - 6), 6);
      g.fillStyle = "#7b8380"; for (const f of [0.3, 0.7]) g.fillRect(lx + leaf * f - 2, iy + 4, 4, ih - 8);
      g.fillStyle = "#4d5451"; for (const f of [0.3, 0.7]) g.fillRect(lx + leaf * f - 6, iy + ih * 0.56, Math.min(12, leaf), 5);
    }
    if (st.door < 0.5) { g.fillStyle = "#2f9a4c"; g.beginPath(); g.ellipse(ix + iw * 0.25, iy + 40, 13, 7, -0.6, 0, 7); g.fill(); }
    keith(DOOR_X + 170, GROUND + 24, 1.3, st.door < 1);
    colton(st.x, GROUND + 34, 1.4);
  }

  function inside(dead) {
    g.fillStyle = dead ? "#15130f" : "#1b0f22"; g.fillRect(0, 0, VW, VH);
    // corrugated back wall and floor
    g.fillStyle = dead ? "#221f19" : "#2a1733";
    for (let i = 0; i < 40; i++) g.fillRect(i * 20, 30, 11, 300);
    g.fillStyle = dead ? "#1b1814" : "#241229"; g.fillRect(0, 330, VW, 120);
    // grow lights
    for (let i = 0; i < 4; i++) {
      const lx = 70 + i * 190;
      g.fillStyle = dead ? "#3a3832" : "#ff7ae6"; g.fillRect(lx, 34, 130, 7);
      if (!dead) {
        const cone = g.createLinearGradient(0, 40, 0, 330);
        cone.addColorStop(0, "rgba(255,110,230,.30)"); cone.addColorStop(1, "rgba(255,110,230,0)");
        g.fillStyle = cone; g.beginPath(); g.moveTo(lx, 41); g.lineTo(lx + 130, 41); g.lineTo(lx + 170, 330); g.lineTo(lx - 40, 330); g.fill();
      }
    }
    // the growing walls: hanging towers, planted top to bottom
    for (let i = 0; i < 17; i++) {
      const px = 36 + i * 36;
      g.fillStyle = dead ? "#3b382f" : "#9aa0a6"; g.fillRect(px - 1, 44, 2, 26);
      box(px - 5, 70, 10, 250, 3, dead ? "#4a463d" : "#dfe2e4");
      for (let j = 0; j < 8; j++) {
        const y = 92 + j * 30, k = (i * 7 + j * 3) % 5, sway = dead ? 0 : Math.sin(st.t / 520 + i + j) * 1.2;
        if (dead) {
          g.strokeStyle = "#7a5a2e"; g.lineWidth = 3; g.beginPath();
          g.moveTo(px, y); g.quadraticCurveTo(px + 10, y + 2, px + 9 + k, y + 15); g.stroke();
          g.fillStyle = "#5c4320"; g.beginPath(); g.ellipse(px + 9 + k, y + 17, 5, 3, 0.6, 0, 7); g.fill();
        } else {
          g.fillStyle = i % 4 === 1 ? "#2f9a4c" : i % 4 === 3 ? "#8fe08a" : "#57cf73";  // basil, lettuce, cilantro
          g.beginPath(); g.ellipse(px - 8 + sway, y + 2, 9, 5, -0.5, 0, 7); g.ellipse(px + 9 + sway, y - 1, 9, 5, 0.5, 0, 7);
          g.ellipse(px + sway, y - 5, 6, 6, 0, 0, 7); g.fill();
          if (i % 4 === 2) { g.fillStyle = "#e2475f"; g.beginPath(); g.arc(px + 1, y + 5, 3.2, 0, 7); g.fill(); }  // radishes
        }
      }
    }
    // the nursery station: a steel worktable, seedling troughs under it, its own light bar
    box(640, 262, 140, 8, 5, dead ? "#55524a" : "#c9ced2");
    for (const lx of [646, 768]) box(lx, 270, 6, 70, 3, dead ? "#45423b" : "#a3a9ae");
    box(652, 300, 116, 7, 4, dead ? "#3a372f" : "#8e959b");
    g.fillStyle = dead ? "#3a3832" : "#ff7ae6"; g.fillRect(652, 244, 116, 4);
    for (let i = 0; i < 9; i++) { g.fillStyle = dead ? "#6a4e27" : "#7be08f"; g.beginPath(); g.ellipse(660 + i * 12.5, dead ? 298 : 294, 4, dead ? 2 : 5, 0, 0, 7); g.fill(); }
    // water that changes nothing
    if (dead && st.water > 0) {
      g.fillStyle = "rgba(120,190,255," + Math.min(1, st.water / 400) + ")";
      for (let i = 0; i < 30; i++) g.fillRect(st.x + 30 * st.dir + ((i * 37) % 60) - 30, 150 + ((i * 53 + st.t / 4) % 170), 2, 8);
    }
    keith(690, 404, 1.35, false);
    colton(st.x, 412, 1.45);
  }

  function label() {
    if (st.scene === "out") return st.door >= 1 ? W.walkIn : W.open;
    if (st.scene === "in") return W.away;
    return st.water ? W.again : W.water;
  }
  function near() { return st.scene !== "out" || st.door >= 1 || Math.abs(st.x - (DOOR_X - 70)) < 46; }
  function line() {
    if (st.scene === "out") return st.door >= 1 ? W.sayOpen : near() ? W.sayDoor : W.sayWalk;
    if (st.scene === "in") return W.sayIn;
    return st.water ? W.sayWater : W.sayDead;
  }
  function go(scene) { st.next = scene; }
  function doAct() {
    if (st.next || !near()) return;
    if (st.scene === "out") { if (st.door >= 1) go("in"); else st.opening = true; }
    else if (st.scene === "in") go("dead");
    else if (!st.water) st.water = 1;
    else { st.door = 0; st.opening = false; st.water = 0; go("out"); }
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(50, now - last || 16); last = now; st.t = now;
    if (st.move && !st.next) {
      const max = st.scene === "out" ? (st.door >= 1 ? DOOR_X : DOOR_X - 70) : 740;
      st.x = Math.max(40, Math.min(max, st.x + st.move * dt * 0.2));
      st.dir = st.move; st.walk += dt * 0.012;
    } else st.walk = 0;
    const aim = st.move && !st.next ? st.move * 1.25 : st.dir * 0.5;   // side on to walk, three-quarters to stand
    st.yaw += (aim - st.yaw) * Math.min(1, dt / 140);
    if (st.opening && st.door < 1) st.door = Math.min(1, st.door + dt / 900);
    if (st.water) st.water += dt;
    if (st.next) {
      st.fade = Math.min(1, st.fade + dt / 450);
      if (st.fade >= 1) { st.scene = st.next; st.next = null; st.x = st.scene === "out" ? 90 : 80; st.dir = 1; }
    } else if (st.fade > 0) st.fade = Math.max(0, st.fade - dt / 450);
    if (st.scene === "out") outside(); else inside(st.scene === "dead");
    if (st.fade > 0) { g.fillStyle = "rgba(0,0,0," + st.fade + ")"; g.fillRect(0, 0, VW, VH); }
    const l = label(); if (act.textContent !== l) act.textContent = l;
    act.disabled = !near();
    const s = line(); if (say.textContent !== s) say.textContent = s;
    requestAnimationFrame(frame);
  }

  function hold(btn, dir) {
    const on = e => { e.preventDefault(); st.move = dir; }, off = () => { if (st.move === dir) st.move = 0; };
    btn.addEventListener("pointerdown", on); btn.addEventListener("pointerup", off);
    btn.addEventListener("pointerleave", off); btn.addEventListener("pointercancel", off);
  }
  hold(root.querySelector(".g-left"), -1); hold(root.querySelector(".g-right"), 1);
  act.addEventListener("click", doAct);
  // Keys work once the game has focus, and do not page the deck while it has it.
  const KEYS = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
  root.addEventListener("keydown", e => {
    if (e.key in KEYS) { st.move = KEYS[e.key]; e.stopPropagation(); e.preventDefault(); }
    else if (e.key === " " || e.key === "Enter") { if (e.target === cv) doAct(); e.stopPropagation(); if (e.target === cv) e.preventDefault(); }
  });
  root.addEventListener("keyup", e => { if (e.key in KEYS && st.move === KEYS[e.key]) st.move = 0; });
  root.addEventListener("focusout", () => { st.move = 0; });
  ["touchstart", "touchend"].forEach(t => root.addEventListener(t, e => e.stopPropagation(), { passive: true }));
  cv.addEventListener("pointerdown", () => cv.focus());
  requestAnimationFrame(frame);
})();
