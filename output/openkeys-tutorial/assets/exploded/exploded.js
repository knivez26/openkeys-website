// "Taken apart" section: the real iPad mixer (The Red Piano) comes apart part by part as you scroll.
// Needs the markup in index.html (section.xv) and exploded.css. PARTS_DIR is where the part images live.
(() => {
  const root = document.querySelector(".xv");
  if (!root) return;
  const PARTS_DIR = root.dataset.parts || "parts/";

  // rect = fraction of the screen [x, y, w, h]; dx/dy/z = where the part floats when apart (px of a 1000 px tablet);
  // anchor = where its dot sits. The order is the order they come off.
  const PARTS = [
    { id: "topbar", rect: [0, 0, 1, .05503], dx: 0, dy: -170, z: 90, side: "right", anchor: [.88, .5],
      title: "TOP BAR", text: "Live status line, setlist, Output EQ and settings, always in reach.", stat: "STATUS · SETLIST · EQ · SETTINGS" },
    { id: "rail", rect: [.94042, .05503, .05958, .67917], dx: 90, dy: -40, z: 70, side: "right", anchor: [.5, .12],
      title: "QUICK RAIL", text: "Pads, patch, volume and tempo, with pitch and mod wheels.", stat: "PADS · PATCH · VOL · BPM · PITCH · MOD" },
    { id: "performance", rect: [.70958, .05503, .23083, .67917], dx: 45, dy: -40, z: 50, side: "right", anchor: [.85, .86],
      title: "PERFORMANCE", text: "CPU and RAM meters, transpose, master, pad key and chord, OpenLive, Lock, Undo and Panic.", stat: "48 kHz · 64 FRAMES" },
    { id: "tracks", rect: [0, .05503, .70958, .67917], dx: -45, dy: -40, z: 30, side: "left", anchor: [.06, .45],
      title: "TRACKS", text: "Eight tracks, each with its own sound, setup, FX, mute, solo, arm and fader.", stat: "T1 – T8" },
    { id: "keyboard", rect: [0, .81926, 1, .18074], dx: 0, dy: 190, z: 60, side: "left", anchor: [.04, .7],
      title: "KEYBOARD", text: "Play and audition sounds without a MIDI controller.", stat: "E1 – G7" },
    { id: "scenes", rect: [0, .73421, 1, .08505], dx: 0, dy: 95, z: 40, side: "left", anchor: [.05, .5],
      title: "SCENES", text: "Switch between the sections of a song in one tap.", stat: "VERSE · SCENE 2 · SCENE 3 · +" },
  ];
  const BODY = { title: "THE TABLET", text: "One app for iPad and Android tablets.", stat: "IPAD · ANDROID", side: "right", anchor: [.97, .93] };

  const DEV_W = 1000, DEV_H = 681, BEZEL = 22, SCREEN_W = DEV_W - 2 * BEZEL, SCREEN_H = DEV_H - 2 * BEZEL;
  const TILT = 12, SPREAD_W = 180, RISE = 170, DROP = 190;
  const $ = s => root.querySelector(s);
  const stack = $(".xv-stack"), bodyEl = $(".xv-body"), logo = $(".xv-glass img");
  const labelsEl = $(".xv-labels"), leaders = $(".xv-leaders"), cap = $(".xv-caption"), count = $(".xv-count b"), head = $(".xv-head");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Review aid: ?at=0.5 freezes the animation at that point of the scroll (0 = whole tablet, 1 = fully apart).
  const fixedAt = parseFloat(new URLSearchParams(location.search).get("at"));

  const dot = (host, [ax, ay]) => {
    const d = document.createElement("i"); d.className = "xv-dot";
    d.style.left = ax * 100 + "%"; d.style.top = ay * 100 + "%"; host.appendChild(d); return d;
  };
  const label = p => {
    const l = document.createElement("div"); l.className = "xv-label " + p.side;
    l.innerHTML = `<h3>${p.title}</h3><div class="xv-rule"></div><p>${p.text}</p><small>${p.stat}</small>`;
    labelsEl.appendChild(l); return l;
  };
  for (const p of PARTS) {
    const el = document.createElement("div"); el.className = "xv-part";
    const [x, y, w, h] = p.rect;
    Object.assign(el.style, { left: BEZEL + x * SCREEN_W + "px", top: BEZEL + y * SCREEN_H + "px", width: w * SCREEN_W + "px", height: h * SCREEN_H + "px" });
    el.innerHTML = `<img src="${PARTS_DIR}${p.id}.webp" alt="">`;
    stack.appendChild(el);
    p.el = el; p.dot = dot(el, p.anchor); p.label = label(p);
  }
  BODY.el = bodyEl; BODY.dot = dot(bodyEl, BODY.anchor); BODY.label = label(BODY);
  const STEPS = [...PARTS, BODY];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const T_TILT = [.05, .15], T_PARTS = [.15, .94];
  const span = (T_PARTS[1] - T_PARTS[0]) / STEPS.length;
  const labelWidth = () => (labelsEl.firstChild ? labelsEl.firstChild.offsetWidth : 200);

  let shown = 0, smooth = 0;
  function frame() {
    const max = root.offsetHeight - innerHeight;
    const frozen = Number.isFinite(fixedAt);
    const target = frozen ? clamp(fixedAt) : reduced ? 1 : clamp(-root.getBoundingClientRect().top / max);
    // A little inertia, so the parts glide instead of tracking the wheel step by step.
    smooth = frozen || Math.abs(target - smooth) < .0004 ? target : smooth + (target - smooth) * .14;
    const p = smooth, narrow = innerWidth <= 760;
    const tilt = ease(clamp((p - T_TILT[0]) / (T_TILT[1] - T_TILT[0])));

    const rad = TILT * Math.PI / 180;
    const apartH = (DEV_H + RISE + DROP) * Math.cos(rad) + 80, apartW = DEV_W + SPREAD_W;
    const room = narrow ? 0 : 2 * (labelWidth() + 60);
    // Whole tablet: it fits in the space under the headline (and under a sticky site header).
    const xvTop = parseFloat(getComputedStyle(root).getPropertyValue("--xv-top")) || 0;
    const headBottom = head.offsetTop + head.offsetHeight + 28, frontRoom = innerHeight - headBottom - 24;
    const sFront = Math.min(frontRoom / DEV_H, innerWidth * (narrow ? .92 : .64) / DEV_W);
    const frontY = headBottom + frontRoom / 2 - innerHeight / 2;
    const sApart = Math.min(innerHeight * (narrow ? .62 : .8) / apartH, (innerWidth * (narrow ? .94 : 1) - room) / apartW);
    const s = lerp(sFront, sApart, tilt);
    stack.style.transform = `translateY(${lerp(frontY, xvTop / 2 + innerHeight * .03, tilt)}px) scale(${s}) rotateX(${TILT * tilt}deg)`;

    let now = 0, current = null, gone = 0;
    STEPS.forEach((st, i) => {
      const a = T_PARTS[0] + i * span, t = clamp((p - a) / span);
      const m = ease(clamp(t / .7));
      if (st !== BODY) { st.el.style.transform = `translate3d(${st.dx * m}px,${st.dy * m}px,${st.z * m}px)`; gone += m; }
      const vis = clamp((t - .55) / .3);
      st.vis = vis; st.label.style.opacity = vis; st.dot.style.opacity = vis;
      if (vis > 0) { now = i + 1; current = st; }
    });
    logo.style.opacity = (gone / PARTS.length * .55).toFixed(3);
    if (now !== shown) { shown = now; count.textContent = String(now).padStart(2, "0"); }
    head.style.opacity = 1 - clamp(p / .06);
    cap.style.opacity = current ? 1 : 0;
    if (current) { cap.firstChild.textContent = current.title; cap.lastChild.textContent = current.text; }
    if (!narrow) placeLabels();
    requestAnimationFrame(frame);
  }

  // Labels sit in a column beside the parts, level with their dot. When two would overlap, the lower one moves down
  // and its leader bends once, so lines never cross a label.
  function placeLabels() {
    const boxes = STEPS.map(st => st.el.getBoundingClientRect());
    const left = Math.min(...boxes.map(b => b.left)), right = Math.max(...boxes.map(b => b.right));
    const lw = labelWidth(), top = root.querySelector(".xv-sticky").getBoundingClientRect().top;
    // Labels start below the part counter (and below a sticky site header, --xv-top).
    const minY = (parseFloat(getComputedStyle(root).getPropertyValue("--xv-top")) || 0) + 118;
    let paths = "";
    for (const side of ["left", "right"]) {
      const items = STEPS.filter(st => st.side === side).map(st => {
        const d = st.dot.getBoundingClientRect();
        return { st, x: d.left + d.width / 2, y: d.top + d.height / 2 - top };
      }).sort((a, b) => a.y - b.y);
      let last = -Infinity;
      for (const it of items) {
        const h = it.st.label.offsetHeight || 90;
        it.ly = Math.max(it.y, last + 58, minY);
        last = it.ly + h - 26;
        it.bottom = it.ly - 22 + h;
      }
      // A column that would run off the bottom of the screen moves up as a whole (never above the top margin).
      const over = items.length ? items[items.length - 1].bottom - (innerHeight - 16) : 0;
      const lift = Math.max(0, Math.min(over, (items[0] ? items[0].ly : minY) - minY));
      for (const it of items) {
        const ly = it.ly - lift;
        const colX = side === "left" ? Math.max(16, left - lw - 40) : Math.min(innerWidth - lw - 16, right + 40);
        it.st.label.style.left = colX + "px"; it.st.label.style.top = (ly - 22) + "px";
        if (it.st.vis <= 0) continue;
        const edge = side === "left" ? colX + lw : colX, knee = side === "left" ? edge + 26 : edge - 26;
        paths += `<path d="M${it.x},${it.y} L${knee},${it.y} L${knee + (side === "left" ? -10 : 10)},${ly} L${edge},${ly}"
          fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1" opacity="${it.st.vis.toFixed(2)}"/>`;
      }
    }
    leaders.innerHTML = paths;
  }
  requestAnimationFrame(frame);
})();
