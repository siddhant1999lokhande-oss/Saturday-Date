/* ============================================================
   One Saturday, Just You & Me  —  script.js
   HTML + CSS + Vanilla JS. No frameworks. No images.
   ------------------------------------------------------------
   HOW TO PERSONALISE  (search for the word  EDIT  )
   1. PERSON  -> her name + your name
   2. MEMORIES -> the 15 little memories in chapter 3
   3. LETTER  -> the lines of your letter in chapter 4
   4. DATE    -> the Saturday you are aiming for (countdown + ticket)
   Everything else just works.
   ============================================================ */

"use strict";

/* ============================================================
   1. PERSONALISE ME  (EDIT this whole block)
   ============================================================ */
const CONFIG = {
  herName: "Anna",         // Anna K Jacob
  myName:  "Siddhant",

  // This Saturday, 4 July 2026. (Her time-picker choice sets the hour.)
  targetSaturday: "2026-07-04T19:00",

  // Our memories, as the floating orbs.
  memories: [
    "Our first date, at Sidewalk.",
    "Staying up all night in 1102.",
    "Our first kiss, on the Nature Walk.",
    "That trip to Orchha.",
    "404. Our favourite kind of trouble. 😏",
    "Every fight about giving each other space… and finding our way back.",
    "The day we stood in front of the Taj Mahal.",
    "Our cycling date in Bharatpur.",
    "That Beep cocktail.",
    "Cuddling, with nowhere else we needed to be.",
  ],

  // EDIT: your letter, one sentence per line.
  letter: [
    "Hi Anna,",
    "Distance is a strange thing.",
    "It postpones the small moments: the late nights, the lazy afternoons, the hand to hold.",
    "But it also taught me something.",
    "It taught me what an ordinary day with you is actually worth.",
    "So I'm stealing us a Saturday anyway: somewhere between Orchha and here.",
    "We can't close the distance yet. So let's shrink it: one call, one long evening, the whole of Saturday just ours.",
    "So…",
    "Would you let me steal one Saturday from the universe?",
  ],
};

/* ============================================================
   2. TINY UTILITIES
   ============================================================ */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand  = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp  = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const HAS_HOVER = window.matchMedia("(hover: hover)").matches;
const announce = (m) => { const l = $("#live"); if (l) l.textContent = m; };

let toastTimer;
function toast(msg, ms = 3200) {
  const t = $("#toast");
  t.hidden = false; t.textContent = msg;
  requestAnimationFrame(() => t.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => (t.hidden = true), 600);
  }, ms);
}

/* small localStorage wrapper that never throws */
const store = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

/* ============================================================
   3. SKY CANVAS — stars, shooting stars, fireflies, parallax
   ============================================================ */
const Sky = (() => {
  const cv = $("#sky"), ctx = cv.getContext("2d");
  let W, H, DPR, stars = [], fireflies = [], shooting = [], t = 0;
  let mouse = { x: 0, y: 0, px: 0, py: 0 };
  let shootChance = 0.012;
  const catchers = [];          // for the "catch shooting stars" easter egg

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.width = innerWidth * DPR;
    H = cv.height = innerHeight * DPR;
    cv.style.width = innerWidth + "px";
    cv.style.height = innerHeight + "px";
    build();
  }
  function build() {
    const count = Math.round((innerWidth * innerHeight) / 6000);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: rand(0.4, 1.6) * DPR, base: rand(0.2, 0.9),
      tw: rand(0.5, 2), ph: rand(0, TAU),
      depth: rand(0.2, 1),
    }));
    fireflies = [];
  }
  function addFireflies(n = 18) {
    for (let i = 0; i < n; i++) fireflies.push({
      x: Math.random() * W, y: rand(H * 0.3, H), r: rand(1.5, 3) * DPR,
      vx: rand(-0.2, 0.2) * DPR, vy: rand(-0.3, -0.05) * DPR,
      life: rand(200, 600), age: 0, ph: rand(0, TAU),
    });
  }
  function spawnShooting() {
    const fromLeft = Math.random() > 0.5;
    shooting.push({
      x: fromLeft ? rand(0, W * 0.4) : rand(W * 0.6, W),
      y: rand(0, H * 0.4),
      vx: (fromLeft ? 1 : -1) * rand(5, 9) * DPR,
      vy: rand(3, 6) * DPR, len: rand(80, 160) * DPR, life: 1, caught: false,
    });
  }
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }

  function frame() {
    t += 0.016;
    ctx.clearRect(0, 0, W, H);
    const aCol = css("--star-a") || "#88a";
    const bCol = css("--star-b") || "#f9d";

    // parallax target from mouse
    const ox = (mouse.x - innerWidth / 2) * 0.01 * DPR;
    const oy = (mouse.y - innerHeight / 2) * 0.01 * DPR;

    for (const s of stars) {
      const tw = s.base + Math.sin(t * s.tw + s.ph) * 0.3;
      ctx.globalAlpha = clamp(tw, 0, 1);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(s.x - ox * s.depth, s.y - oy * s.depth, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // fireflies
    for (let i = fireflies.length - 1; i >= 0; i--) {
      const f = fireflies[i];
      f.age++; f.x += f.vx; f.y += f.vy; f.ph += 0.05;
      const a = Math.sin(f.age / f.life * Math.PI) * (0.5 + Math.sin(f.ph) * 0.5);
      if (f.age > f.life) { fireflies.splice(i, 1); continue; }
      ctx.globalAlpha = clamp(a, 0, 1);
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 5);
      g.addColorStop(0, bCol); g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 5, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // shooting stars
    if (!REDUCED && Math.random() < shootChance) spawnShooting();
    for (let i = shooting.length - 1; i >= 0; i--) {
      const sh = shooting[i];
      sh.x += sh.vx; sh.y += sh.vy; sh.life -= 0.012;
      const grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 6, sh.y - sh.vy * 6);
      grad.addColorStop(0, "rgba(255,255,255," + clamp(sh.life, 0, 1) + ")");
      grad.addColorStop(1, "transparent");
      ctx.strokeStyle = grad; ctx.lineWidth = 2 * DPR; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x - sh.vx * 6, sh.y - sh.vy * 6); ctx.stroke();
      if (sh.life <= 0 || sh.x < -200 || sh.x > W + 200 || sh.y > H + 200) shooting.splice(i, 1);
    }

    mouse.px = lerp(mouse.px, mouse.x, 0.1);
    mouse.py = lerp(mouse.py, mouse.y, 0.1);
    requestAnimationFrame(frame);
  }

  // expose a way for the easter egg to test clicks against shooting stars
  function tryCatch(cx, cy) {
    const x = cx * DPR, y = cy * DPR;
    for (const sh of shooting) {
      if (sh.caught) continue;
      const d = Math.hypot(sh.x - x, sh.y - y);
      if (d < 60 * DPR) { sh.caught = true; sh.life = 0; return true; }
    }
    return false;
  }

  addEventListener("resize", resize, { passive: true });
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  resize();
  requestAnimationFrame(frame);
  return { addFireflies, spawnShooting, tryCatch, setShootChance: (v) => (shootChance = v) };
})();

/* ============================================================
   4. FX CANVAS — mouse particles, hearts, confetti, comet
   ============================================================ */
const FX = (() => {
  const cv = $("#fx"), ctx = cv.getContext("2d");
  let W, H, DPR, parts = [];
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR;
    cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
  }
  function css(v){ return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }

  function add(p) { parts.push(p); }
  function hearts(n = 24) {
    for (let i = 0; i < n; i++) add({
      type: "heart", x: rand(0, W), y: H + rand(0, H * 0.4),
      vy: -rand(1.2, 3) * DPR, vx: rand(-0.5, 0.5) * DPR,
      s: rand(10, 22) * DPR, a: 1, rot: rand(-0.3, 0.3),
      col: Math.random() > 0.5 ? css("--star-a") : css("--star-b"),
    });
  }
  function confetti(n = 120) {
    for (let i = 0; i < n; i++) add({
      type: "conf", x: W / 2 + rand(-60, 60) * DPR, y: H / 2,
      vx: rand(-7, 7) * DPR, vy: rand(-12, -3) * DPR, g: 0.18 * DPR,
      s: rand(4, 9) * DPR, a: 1, rot: rand(0, TAU), vr: rand(-0.2, 0.2),
      col: [css("--star-a"), css("--star-b"), css("--accent"), "#fff"][i % 4],
    });
  }
  function spark(x, y) {
    add({ type: "spark", x: x * DPR, y: y * DPR, vx: rand(-1, 1) * DPR, vy: rand(-1, 1) * DPR, s: rand(2, 4) * DPR, a: 1, col: css("--glow") });
  }
  // comet that draws a heart trail across the sky
  function comet() {
    const y0 = innerHeight * 0.3 * DPR;
    add({ type: "comet", x: -50, y: y0, vx: 6 * DPR, trail: [], col: css("--star-b"), a: 1 });
  }

  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.3);
    c.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
    c.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
    c.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
    c.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
    c.closePath();
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p.type === "heart") {
        p.y += p.vy; p.x += p.vx; p.a -= 0.004;
        ctx.globalAlpha = clamp(p.a, 0, 1); ctx.fillStyle = p.col;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        heartPath(ctx, 0, 0, p.s); ctx.fill(); ctx.restore();
        if (p.a <= 0 || p.y < -50) parts.splice(i, 1);
      } else if (p.type === "conf") {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.a -= 0.006;
        ctx.globalAlpha = clamp(p.a, 0, 1); ctx.fillStyle = p.col;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); ctx.restore();
        if (p.a <= 0 || p.y > H + 60) parts.splice(i, 1);
      } else if (p.type === "spark") {
        p.x += p.vx; p.y += p.vy; p.a -= 0.03;
        ctx.globalAlpha = clamp(p.a, 0, 1); ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill();
        if (p.a <= 0) parts.splice(i, 1);
      } else if (p.type === "comet") {
        p.x += p.vx; p.trail.push({ x: p.x, y: p.y, a: 1 });
        if (p.trail.length > 120) p.trail.shift();
        for (const tr of p.trail) { tr.a -= 0.01; }
        ctx.fillStyle = p.col;
        for (let k = 0; k < p.trail.length; k += 6) {
          const tr = p.trail[k]; if (tr.a <= 0) continue;
          ctx.globalAlpha = tr.a; heartPath(ctx, tr.x, tr.y, 10 * DPR); ctx.fill();
        }
        ctx.globalAlpha = 1;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 30 * DPR);
        g.addColorStop(0, "#fff"); g.addColorStop(1, "transparent");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 30 * DPR, 0, TAU); ctx.fill();
        if (p.x > W + 80) parts.splice(i, 1);
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  addEventListener("resize", resize, { passive: true });
  resize();
  requestAnimationFrame(frame);
  return { hearts, confetti, spark, comet };
})();

/* ============================================================
   5. CURSOR — glowing star + sparkle trail
   ============================================================ */
(() => {
  if (!HAS_HOVER) return;
  const c = $("#cursor"); let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, last = 0;
  addEventListener("pointermove", (e) => {
    x = e.clientX; y = e.clientY;
    const hot = e.target.closest("button, .orb, a, input, [role='button']");
    c.classList.toggle("is-hot", !!hot);
    const now = performance.now();
    if (now - last > 40 && !REDUCED) {
      FX.spark(x, y);
      if (Math.random() < 0.06) heartSpark(x, y);
      last = now;
    }
  }, { passive: true });
  function heartSpark(px, py) {
    const el = document.createElement("div");
    el.textContent = "♥"; el.style.cssText =
      `position:fixed;left:${px}px;top:${py}px;z-index:9998;pointer-events:none;color:var(--star-b);font-size:12px;transition:all .9s ease;opacity:.9`;
    document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.transform = "translateY(-26px)"; el.style.opacity = "0"; });
    setTimeout(() => el.remove(), 900);
  }
  (function loop() { cx = lerp(cx, x, 0.35); cy = lerp(cy, y, 0.35); c.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
})();

/* ============================================================
   6. AUDIO ENGINE — procedural ambience via Web Ambience API
   No audio files needed: piano / rain / ocean / forest / lo-fi
   are all synthesised live, so it ships clean to GitHub Pages.
   ============================================================ */
const Ambience = (() => {
  let ctx, master, current = null, nodes = [], timers = [], started = false;
  const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

  function ensure() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = (store.get("vol", 55) / 100) * 0.6;
    master.connect(ctx.destination);
  }
  function noiseBuffer(seconds = 2) {
    const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = b.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < d.length; i++) {       // brown-ish noise (softer than white)
      const white = Math.random() * 2 - 1;
      d[i] = (lastOut + 0.02 * white) / 1.02; lastOut = d[i]; d[i] *= 3.0;
    }
    return b;
  }
  function stopAll() {
    timers.forEach(clearInterval); timers = [];
    nodes.forEach((n) => { try { n.stop && n.stop(); } catch {} try { n.disconnect(); } catch {} });
    nodes = [];
  }

  /* --- individual ambiences --- */
  function piano() {
    const delay = ctx.createDelay(); delay.delayTime.value = 0.34;
    const fb = ctx.createGain(); fb.gain.value = 0.35;
    const wet = ctx.createGain(); wet.gain.value = 0.5;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
    nodes.push(delay, fb, wet);
    const playNote = () => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = PENTA[Math.floor(Math.random() * PENTA.length)] / (Math.random() < 0.3 ? 2 : 1);
      const t0 = ctx.currentTime;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.18, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3);
      o.connect(g); g.connect(master); g.connect(delay);
      o.start(t0); o.stop(t0 + 3.2); nodes.push(o);
    };
    playNote();
    timers.push(setInterval(() => { if (Math.random() < 0.7) playNote(); }, 1400));
  }
  function rain() {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(3); src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
    const g = ctx.createGain(); g.gain.value = 0.5;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(master);
    src.start(); nodes.push(src, hp, lp, g);
    // gentle flutter
    timers.push(setInterval(() => { g.gain.setTargetAtTime(rand(0.4, 0.6), ctx.currentTime, 0.5); }, 700));
  }
  function ocean() {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(4); src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500;
    const g = ctx.createGain(); g.gain.value = 0.25;
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(); nodes.push(src, lp, g);
    // slow wave swell
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.22;
    lfo.connect(lfoG); lfoG.connect(g.gain); lfo.start(); nodes.push(lfo, lfoG);
  }
  function forest() {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(3); src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 350;
    const g = ctx.createGain(); g.gain.value = 0.18;
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(); nodes.push(src, lp, g);
    const chirp = () => {
      const o = ctx.createOscillator(), cg = ctx.createGain();
      o.type = "sine";
      const f = rand(1800, 3200), t0 = ctx.currentTime;
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(f * 1.3, t0 + 0.08);
      o.frequency.exponentialRampToValueAtTime(f * 0.9, t0 + 0.16);
      cg.gain.setValueAtTime(0, t0);
      cg.gain.linearRampToValueAtTime(0.08, t0 + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
      o.connect(cg); cg.connect(master); o.start(t0); o.stop(t0 + 0.3); nodes.push(o);
    };
    timers.push(setInterval(() => { if (Math.random() < 0.6) chirp(); }, 1600));
  }
  function lofi() {
    // warm sustained pad (a gentle Cmaj7-ish stack) + vinyl crackle
    const freqs = [130.81, 164.81, 196.0, 246.94];
    const padG = ctx.createGain(); padG.gain.value = 0.0;
    padG.connect(master);
    padG.gain.setTargetAtTime(0.12, ctx.currentTime, 2);
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? "sine" : "triangle";
      o.frequency.value = f; o.detune.value = rand(-6, 6);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
      o.connect(lp); lp.connect(padG); o.start(); nodes.push(o, lp);
    });
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(2); src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 4000;
    const cg = ctx.createGain(); cg.gain.value = 0.04;
    src.connect(hp); hp.connect(cg); cg.connect(master); src.start(); nodes.push(src, hp, cg);
  }
  const BANK = { piano, rain, ocean, forest, lofi };

  function play(kind) {
    ensure();
    if (ctx.state === "suspended") ctx.resume();
    stopAll(); current = kind; started = true;
    (BANK[kind] || piano)();
    store.set("sound", kind);
  }
  function stop() { stopAll(); current = null; }
  function setVol(p) {
    store.set("vol", p);
    if (master) master.gain.setTargetAtTime((p / 100) * 0.6, ctx.currentTime, 0.1);
  }
  return {
    play, stop, setVol,
    get current() { return current; },
    get on() { return !!current; },
  };
})();

/* ============================================================
   7. CHAPTER MANAGER — cinematic transitions + progress dots
   ============================================================ */
const Chapters = (() => {
  const total = 8;
  let active = 1;
  const onEnter = {};               // hooks registered by each chapter

  // build progress dots
  const prog = $("#progress");
  for (let i = 1; i <= total; i++) {
    const d = document.createElement("span");
    d.className = "dot" + (i === 1 ? " active" : "");
    prog.appendChild(d);
  }
  const dots = $$(".dot", prog);

  function go(n) {
    n = clamp(n, 1, total);
    if (n === active) return;
    const cur = $(`#ch${active}`), next = $(`#ch${n}`);
    cur.classList.remove("is-active");
    setTimeout(() => { cur.hidden = true; }, 1100);
    next.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => next.classList.add("is-active")));
    active = n;
    dots.forEach((d, i) => d.classList.toggle("active", i === n - 1));
    announce(`Chapter ${n}`);
    if (onEnter[n]) onEnter[n]();
    // scroll-type chapters should start at top
    if (next.classList.contains("chapter--scroll")) next.scrollTop = 0;
  }
  function register(n, fn) { onEnter[n] = fn; }

  // wire any [data-next] button
  $$("[data-next]").forEach((b) => b.addEventListener("click", () => go(+b.dataset.next)));

  return { go, register, get active() { return active; } };
})();

/* ============================================================
   8. CHAPTER 1 — typing intro
   ============================================================ */
(() => {
  const lines = [
    "Hi, Anna.",
    "Distance is strange.",
    "It postpones hugs…",
    "…but somehow makes every call more precious.",
    "So…",
    "Can I borrow one Saturday from the universe?",
  ];
  const box = $("#ch1lines"), begin = $("#beginBtn");
  let i = 0;

  function typeLine(text) {
    return new Promise((res) => {
      const span = document.createElement("span");
      span.className = "type-line caret show";
      box.appendChild(span);
      if (REDUCED) { span.textContent = text; span.classList.remove("caret"); return res(); }
      let c = 0;
      const iv = setInterval(() => {
        span.textContent = text.slice(0, ++c);
        if (c >= text.length) { clearInterval(iv); span.classList.remove("caret"); setTimeout(res, 650); }
      }, 45);
    });
  }
  async function run() {
    await new Promise((r) => setTimeout(r, REDUCED ? 200 : 2600));
    for (const l of lines) { await typeLine(l); }
    begin.classList.add("cta--show");
    begin.focus({ preventScroll: true });
  }
  begin.addEventListener("click", () => {
    // zoom into space, then advance
    const ch = $("#ch1");
    ch.style.transition = "transform 1.2s cubic-bezier(.7,0,.3,1), opacity 1.2s";
    ch.style.transform = "scale(2.4)"; ch.style.opacity = "0";
    Sky.addFireflies(10);
    setTimeout(() => { ch.style.transform = ""; ch.style.transition = ""; Chapters.go(2); }, 1000);
  });
  run();
})();

/* ============================================================
   9. CHAPTER 2 — two stars drift together
   ============================================================ */
Chapters.register(2, () => {
  const cv = $("#skiesCanvas"), ctx = cv.getContext("2d");
  const cap = $("#ch2cap");
  cap.innerHTML = ""; ["Different skies.", "Same moon.", "Same us."].forEach((t) => {
    const s = document.createElement("span"); s.textContent = t; cap.appendChild(s);
  });
  const spans = $$("span", cap);
  spans.forEach((s, i) => setTimeout(() => s.classList.add("show"), 700 + i * 1100));

  let W, H, raf, t = 0;
  function resize() { W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight; }
  resize(); addEventListener("resize", resize, { passive: true });
  const cssv = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  function frame() {
    t += 0.01; ctx.clearRect(0, 0, W, H);
    const prog = clamp((t - 1.5) / 6, 0, 1);
    const aX = lerp(W * 0.18, W * 0.4, prog), aY = H * 0.42;
    const bX = lerp(W * 0.82, W * 0.6, prog), bY = H * 0.58;
    // dotted constellation line
    ctx.setLineDash([2, 10]); ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255,255,255," + (0.25 * prog) + ")";
    ctx.beginPath(); ctx.moveTo(aX, aY); ctx.lineTo(bX, bY); ctx.stroke();
    ctx.setLineDash([]);
    // travelling hearts
    if (prog > 0.2) {
      const hp = (t * 0.25) % 1;
      const hx = lerp(aX, bX, hp), hy = lerp(aY, bY, hp);
      ctx.fillStyle = cssv("--star-b"); ctx.font = "16px serif"; ctx.textAlign = "center";
      ctx.fillText("♥", hx, hy);
    }
    star(ctx, aX, aY, cssv("--star-a"), 8 + Math.sin(t * 2) * 2);
    star(ctx, bX, bY, cssv("--star-b"), 8 + Math.cos(t * 2) * 2);
    raf = requestAnimationFrame(frame);
  }
  function star(c, x, y, col, r) {
    const g = c.createRadialGradient(x, y, 0, x, y, r * 4);
    g.addColorStop(0, "#fff"); g.addColorStop(0.4, col); g.addColorStop(1, "transparent");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 4, 0, TAU); c.fill();
  }
  cancelAnimationFrame(raf); t = 0; frame();
});

/* ============================================================
   10. CHAPTER 3 — floating memory orbs
   ============================================================ */
Chapters.register(3, () => {
  const wrap = $("#orbs");
  if (wrap.dataset.built) return; wrap.dataset.built = "1";
  const pop = $("#memPop"), txt = $("#memText");
  // scatter orbs in a soft grid with jitter
  CONFIG.memories.forEach((mem, idx) => {
    const o = document.createElement("button");
    o.className = "orb"; o.setAttribute("aria-label", "A memory");
    o.style.setProperty("--d", rand(0, 3) + "s");
    const cols = 5, row = Math.floor(idx / cols), col = idx % cols;
    o.style.left = (col / (cols - 1) * 86 + rand(-4, 4)) + "%";
    o.style.top = (row / 2 * 80 + rand(-6, 6)) + "%";
    o.addEventListener("click", () => {
      txt.textContent = mem; pop.hidden = false;
      requestAnimationFrame(() => pop.classList.add("show"));
      o.classList.add("seen"); FX.spark(innerWidth / 2, innerHeight / 2);
      announce(mem);
      clearTimeout(pop._t);
      pop._t = setTimeout(() => { pop.classList.remove("show"); }, 3600);
    });
    wrap.appendChild(o);
  });
  pop.addEventListener("click", () => pop.classList.remove("show"));
});

/* ============================================================
   11. CHAPTER 4 — paper plane → envelope → letter
   ============================================================ */
Chapters.register(4, () => {
  const plane = $("#plane"), env = $("#envelope"), letter = $("#letter");
  const lines = $("#letterLines"), next = $("#letterNext");
  if (env.dataset.done) return; env.dataset.done = "1";

  plane.classList.add("fly");
  setTimeout(() => {
    env.hidden = false; requestAnimationFrame(() => env.classList.add("show"));
  }, REDUCED ? 100 : 2200);

  function openLetter() {
    if (env.classList.contains("open")) return;
    env.classList.add("open");
    setTimeout(() => {
      env.style.transition = "opacity .6s, transform .6s";
      env.style.opacity = "0"; env.style.transform = "translateY(-20px) scale(.9)";
      setTimeout(() => { env.hidden = true; }, 600);
      letter.hidden = false;
      lines.innerHTML = "";
      CONFIG.letter.forEach((l) => { const s = document.createElement("span"); s.textContent = l; lines.appendChild(s); });
      const ss = $$("span", lines);
      ss.forEach((s, i) => setTimeout(() => s.classList.add("show"), 500 + i * 1300));
      setTimeout(() => next.hidden = false, 600 + ss.length * 1300);
    }, 700);
  }
  env.addEventListener("click", openLetter);
  env.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLetter(); } });
});

/* ============================================================
   12. CHAPTER 5 — build our date + galaxy time picker
   ============================================================ */
const DATE_CHOICES = {};   // collected selections for the ticket
Chapters.register(5, () => {
  const builder = $("#builder");
  if (builder.dataset.built) { return; } builder.dataset.built = "1";

  const QUESTIONS = [
    ["Dinner",       ["Pizza", "Ramen", "Burgers", "Sushi", "Pasta", "Breakfast for dinner", "Surprise me"]],
    ["Dessert",      ["Ice cream", "Brownie", "Cheesecake", "Cookies", "Hot chocolate", "Coffee date"]],
    ["Movie",        ["Disney", "Romance", "Anime", "Comedy", "Mystery", "Classic", "You choose ❤️"]],
    ["Games",        ["Chess", "UNO", "GeoGuessr", "Escape room", "Skribbl", "Minecraft", "Nothing"]],
    ["Conversation", ["Dream house", "Future trips", "Books & big ideas", "Childhood stories", "Random questions", "Conspiracy theories", "Everything"]],
    ["Music",        ["Lo-fi", "Taylor Swift", "Bollywood", "Indie", "Jazz", "Anything"]],
    ["After the movie", ["Watch the same moon", "Talk till sunrise", "Read together", "Plan our next Orchha", "Laugh about nonsense", "Fall asleep on call"]],
  ];

  QUESTIONS.forEach(([label, opts]) => {
    const g = document.createElement("div"); g.className = "qgroup";
    const h = document.createElement("p"); h.className = "qgroup__label"; h.textContent = label;
    const cards = document.createElement("div"); cards.className = "cards";
    opts.forEach((opt) => {
      const c = document.createElement("button"); c.className = "optcard"; c.textContent = opt;
      c.style.setProperty("--d", rand(0, 2) + "s");
      c.addEventListener("click", () => {
        $$(".optcard", cards).forEach((x) => x.classList.remove("sel"));
        c.classList.add("sel"); DATE_CHOICES[label] = opt;
        // launch tiny stars into the sky
        if (!REDUCED) { Sky.spawnShooting(); FX.spark(innerWidth / 2, innerHeight * 0.3); }
        announce(`${label}: ${opt}`);
      });
      cards.appendChild(c);
    });
    g.append(h, cards); builder.appendChild(g);
  });

  /* ---- galaxy time picker: drag the orbit to pick an hour ---- */
  const cv = $("#clockCanvas"), ctx = cv.getContext("2d"), readout = $("#timeReadout");
  let angle = -Math.PI / 2 + (TAU * (19 / 24));   // default ~7 PM
  let dragging = false, t = 0;
  const cssv = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = 320 * DPR; cv.height = 320 * DPR; ctx.scale(DPR, DPR);
  cv.style.width = "320px"; cv.style.height = "320px";

  function angleToTime(a) {
    let frac = ((a + Math.PI / 2) / TAU) % 1; if (frac < 0) frac += 1;
    let h = Math.round(frac * 24) % 24;
    DATE_CHOICES._hour = h;
    const ampm = h < 12 ? "AM" : "PM"; let hh = h % 12; if (hh === 0) hh = 12;
    return `${hh}:00 ${ampm}`;
  }
  function draw() {
    t += 0.01; const cx = 160, cy = 160;
    ctx.clearRect(0, 0, 320, 320);
    // orbit rings
    for (let r = 50; r <= 130; r += 26) {
      ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    }
    // little orbiting planets
    for (let i = 0; i < 4; i++) {
      const r = 50 + i * 26, pa = t * (0.3 + i * 0.1) + i;
      const px = cx + Math.cos(pa) * r, py = cy + Math.sin(pa) * r;
      ctx.fillStyle = i % 2 ? cssv("--star-a") : cssv("--star-b");
      ctx.globalAlpha = .6; ctx.beginPath(); ctx.arc(px, py, 2.5, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
    // glowing core
    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
    cg.addColorStop(0, "#fff"); cg.addColorStop(.5, cssv("--glow")); cg.addColorStop(1, "transparent");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, TAU); ctx.fill();
    // selector handle
    const hr = 130, hx = cx + Math.cos(angle) * hr, hy = cy + Math.sin(angle) * hr;
    ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(hx, hy); ctx.stroke();
    const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 16);
    hg.addColorStop(0, "#fff"); hg.addColorStop(.4, cssv("--star-b")); hg.addColorStop(1, "transparent");
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, 16, 0, TAU); ctx.fill();
    requestAnimationFrame(draw);
  }
  function setFromEvent(e) {
    const rect = cv.getBoundingClientRect();
    const px = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left - rect.width / 2;
    const py = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top - rect.height / 2;
    angle = Math.atan2(py, px);
    readout.textContent = angleToTime(angle);
  }
  cv.addEventListener("pointerdown", (e) => { dragging = true; setFromEvent(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => { if (dragging) setFromEvent(e); });
  cv.addEventListener("pointerup", () => dragging = false);
  readout.textContent = angleToTime(angle);
  draw();
});

/* ============================================================
   13. CHAPTER 6 — tiny promises
   ============================================================ */
Chapters.register(6, () => {
  const wrap = $("#promises"), next = $("#toFinal");
  if (wrap.dataset.built) return; wrap.dataset.built = "1";
  const proms = [
    "I'll be fully present.",
    "No distractions: just you, on the other side of the screen.",
    "I'll make you laugh.",
    "I'll probably still lose at UNO.",
    "I'll forgive the bad wifi. Not you leaving early.",
    "I'll stay on the call till you're sleepy.",
    "I'll wish the night lasted longer.",
  ];
  proms.forEach((p, i) => {
    const el = document.createElement("div"); el.className = "promise"; el.textContent = p;
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add("show"); if (!REDUCED) FX.spark(innerWidth / 2, innerHeight / 2); }, 500 + i * 900);
  });
  setTimeout(() => next.hidden = false, 700 + proms.length * 900);
});

/* ============================================================
   14. CHAPTER 7 — the final question + dodging button
   ============================================================ */
Chapters.register(7, () => {
  const yes = $("#yesBtn"), no = $("#convinceBtn");
  if (yes.dataset.wired) return; yes.dataset.wired = "1";
  const lines = ["Almost.", "Nope.", "Persistence looks good on you.", "You'll catch me eventually.", "I know you're going to say yes."];
  let dodges = 0;

  function dodge() {
    dodges++;
    if (dodges >= lines.length + 1) {     // give up gracefully → become "Absolutely"
      no.classList.remove("dodging");
      no.textContent = "❤️ Absolutely"; no.classList.add("cta--yes");
      no.style.position = ""; no.style.left = ""; no.style.top = "";
      no.removeEventListener("pointerenter", dodge);
      no.addEventListener("click", accept);
      return;
    }
    no.textContent = lines[(dodges - 1) % lines.length];
    no.classList.add("dodging");
    const pad = 90;
    const x = clamp(rand(pad, innerWidth - pad), pad, innerWidth - pad);
    const y = clamp(rand(innerHeight * 0.3, innerHeight - pad), pad, innerHeight - pad);
    no.style.left = x + "px"; no.style.top = y + "px";
  }
  no.addEventListener("pointerenter", () => { if (HAS_HOVER) dodge(); });
  no.addEventListener("click", (e) => { if (!HAS_HOVER) { e.preventDefault(); dodge(); } });
  yes.addEventListener("click", accept);
});

/* the big yes */
function accept() {
  Chapters.go(8);
}

/* ============================================================
   15. CHAPTER 8 — acceptance, ticket, countdown
   ============================================================ */
Chapters.register(8, () => {
  // the universe breathes, then celebrates
  Sky.addFireflies(30);
  if (!REDUCED) {
    setTimeout(() => FX.confetti(140), 400);
    setTimeout(() => FX.hearts(30), 700);
    if (Ambience.on) {
      let swell = +($("#vol").value || 60);
      const iv = setInterval(() => { Ambience.setVol(swell = Math.min(85, swell + 4)); if (swell >= 85) clearInterval(iv); }, 200);
    }
  }
  toast("Best decision ever ❤️", 4000);

  buildTicket();
  startCountdown();
  scheduleEnding();
});

/* ---- compute the chosen Saturday ---- */
function chosenDate() {
  let base;
  if (CONFIG.targetSaturday) base = new Date(CONFIG.targetSaturday);
  else {
    base = new Date();
    const day = base.getDay();           // 0 Sun .. 6 Sat
    const add = ((6 - day) + 7) % 7 || 7; // next Saturday (never today)
    base.setDate(base.getDate() + add);
  }
  const hour = DATE_CHOICES._hour;
  if (typeof hour === "number") base.setHours(hour, 0, 0, 0);
  else if (!CONFIG.targetSaturday) base.setHours(19, 0, 0, 0);
  return base;
}
function prettyDate(d) {
  return d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}
function prettyTime(d) {
  let h = d.getHours(); const ampm = h < 12 ? "AM" : "PM"; h = h % 12 || 12;
  return `${h}:00 ${ampm}`;
}

/* ---- draw the premium ticket on canvas ---- */
function buildTicket() {
  const cv = $("#ticketCanvas"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const cssv = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const d = chosenDate();

  ctx.clearRect(0, 0, W, H);
  // background gradient
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, cssv("--aurora1") || "#444"); g.addColorStop(0.5, cssv("--bg-solid") || "#111"); g.addColorStop(1, cssv("--aurora2") || "#222");
  roundRect(ctx, 0, 0, W, H, 24); ctx.fillStyle = g; ctx.fill();
  // sprinkle stars
  ctx.fillStyle = "rgba(255,255,255,.7)";
  for (let i = 0; i < 60; i++) { ctx.globalAlpha = Math.random() * 0.8; ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.6, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  // perforation divider
  const stubX = W * 0.66;
  ctx.setLineDash([6, 8]); ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(stubX, 20); ctx.lineTo(stubX, H - 20); ctx.stroke(); ctx.setLineDash([]);

  // header
  ctx.fillStyle = "#fff"; ctx.textAlign = "left";
  ctx.font = "600 34px 'Cormorant Garamond', serif";
  ctx.fillText("Saturday Date Ticket", 40, 60);
  ctx.font = "500 16px Inter, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.fillText(`For ${CONFIG.herName}, from ${CONFIG.myName} · one call, two cities`, 40, 88);

  // details
  const rows = [
    ["Date", prettyDate(d)],
    ["Time", prettyTime(d)],
    ["Dinner", DATE_CHOICES["Dinner"] || "Surprise me"],
    ["Dessert", DATE_CHOICES["Dessert"] || "Ice cream"],
    ["Movie", DATE_CHOICES["Movie"] || "You choose ❤️"],
    ["Games", DATE_CHOICES["Games"] || "UNO"],
    ["Talk about", DATE_CHOICES["Conversation"] || "Everything"],
  ];
  let y = 130;
  rows.forEach(([k, v]) => {
    ctx.font = "500 12px Inter, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fillText(k.toUpperCase(), 40, y);
    ctx.font = "600 19px 'Cormorant Garamond', serif"; ctx.fillStyle = "#fff";
    ctx.fillText(v, 40, y + 22); y += 34;
  });

  // status
  ctx.font = "600 16px Inter, sans-serif"; ctx.fillStyle = cssv("--star-b") || "#f9d";
  ctx.fillText("Status: Confirmed ❤️", 40, H - 30);

  // stub: fake QR + label
  ctx.save(); ctx.translate(stubX, 0);
  const sw = W - stubX;
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  ctx.font = "500 13px Inter, sans-serif";
  ctx.fillText("ADMIT TWO", sw / 2, 50);
  // pseudo-random QR
  const qz = 130, qx = sw / 2 - qz / 2, qy = 70, cells = 13, cs = qz / cells;
  ctx.fillStyle = "#fff"; roundRect(ctx, qx - 8, qy - 8, qz + 16, qz + 16, 8); ctx.fill();
  ctx.fillStyle = "#0a0a14";
  let seed = (CONFIG.herName + d.toDateString()).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const rng = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let r = 0; r < cells; r++) for (let c2 = 0; c2 < cells; c2++) {
    const corner = (r < 4 && c2 < 4) || (r < 4 && c2 > cells - 5) || (r > cells - 5 && c2 < 4);
    if (corner ? ((r === 0 || c2 === 0 || r === 3 || c2 === 3 || (r < 4 && c2 < 4 && r > 0 && c2 > 0 && r < 3 && c2 < 3)) ) : rng() > 0.5)
      ctx.fillRect(qx + c2 * cs, qy + r * cs, cs, cs);
  }
  ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "500 11px Inter, sans-serif";
  ctx.fillText("scan to fall in love again", sw / 2, qy + qz + 26);
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
$("#downloadTicket").addEventListener("click", () => {
  const cv = $("#ticketCanvas");
  const a = document.createElement("a");
  a.download = "our-saturday-ticket.png";
  a.href = cv.toDataURL("image/png");
  a.click();
  toast("Saved. See you Saturday ❤️");
});

/* ---- live countdown ---- */
let cdTimer;
function startCountdown() {
  const target = chosenDate().getTime();
  const D = $("#cdD"), Hh = $("#cdH"), M = $("#cdM"), S = $("#cdS");
  clearInterval(cdTimer);
  function tick() {
    let diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    const p = (n) => String(n).padStart(2, "0");
    D.textContent = p(d); Hh.textContent = p(h); M.textContent = p(m); S.textContent = p(s);
  }
  tick(); cdTimer = setInterval(tick, 1000);
}

/* ---- final fade-to-black ending ---- */
let endingDone = false;
function scheduleEnding() {
  if (endingDone) return;
  setTimeout(() => {
    const b = document.createElement("div"); b.className = "blackout";
    b.innerHTML = `<p class="blackout__star">
      <span>In a universe with billions of stars…</span>
      <span>I'd still choose you.</span>
      <span>Every single Saturday. ❤️</span></p>`;
    document.body.appendChild(b);
    requestAnimationFrame(() => b.classList.add("show"));
    const ss = $$("span", b);
    ss.forEach((s, i) => setTimeout(() => s.classList.add("show"), 1200 + i * 1600));
    // a way back: tap to return
    setTimeout(() => {
      b.addEventListener("click", () => { b.classList.remove("show"); setTimeout(() => b.remove(), 2400); endingDone = false; });
      toast("(tap anywhere to stay a little longer)", 5000);
    }, 1200 + ss.length * 1600 + 1500);
    endingDone = true;
  }, 30000);   // 30s after acceptance
}

/* ============================================================
   16. DOCK — music + theme controls
   ============================================================ */
(() => {
  const mBtn = $("#musicToggle"), mPanel = $("#musicPanel");
  const tBtn = $("#themeToggle"), tPanel = $("#themePanel");
  const vol = $("#vol");

  // restore preferences
  vol.value = store.get("vol", 55);
  const savedSound = store.get("sound", "piano");
  const savedTheme = store.get("theme", "moonlight");
  document.documentElement.setAttribute("data-theme", savedTheme);
  highlight(tPanel, "data-theme", savedTheme);
  highlight(mPanel, "data-sound", savedSound);

  function highlight(panel, attr, val) {
    $$(".chip", panel).forEach((c) => c.classList.toggle("active", c.getAttribute(attr) === val));
  }
  function togglePanel(panel, btn) {
    const open = panel.hidden;
    [mPanel, tPanel].forEach((p) => (p.hidden = true));
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  }

  mBtn.addEventListener("click", () => {
    if (!Ambience.on) {            // first press: start ambience
      Ambience.play(store.get("sound", "piano"));
      mBtn.setAttribute("aria-pressed", "true");
      mBtn.querySelector(".dock__icon").textContent = "♫";
      togglePanel(mPanel, mBtn);
    } else {                    // toggle panel when already playing
      togglePanel(mPanel, mBtn);
    }
  });
  // long-press / second control: a tiny mute via right area — keep simple: panel has the sounds
  $$(".chip[data-sound]").forEach((c) => c.addEventListener("click", () => {
    const snd = c.getAttribute("data-sound");
    Ambience.play(snd); highlight(mPanel, "data-sound", snd);
    mBtn.setAttribute("aria-pressed", "true");
    mBtn.querySelector(".dock__icon").textContent = "♫";
  }));
  vol.addEventListener("input", () => Ambience.setVol(+vol.value));

  // add a mute toggle by double-clicking the music button
  mBtn.addEventListener("dblclick", () => {
    if (Ambience.on) { Ambience.stop(); mBtn.setAttribute("aria-pressed", "false"); mBtn.querySelector(".dock__icon").textContent = "♪"; toast("Muted"); }
  });

  tBtn.addEventListener("click", () => togglePanel(tPanel, tBtn));
  const SOUND_FOR_THEME = { moonlight: "piano", galaxy: "lofi", sunset: "ocean", rainy: "rain", aurora: "forest" };
  $$(".chip[data-theme]").forEach((c) => c.addEventListener("click", () => {
    const th = c.getAttribute("data-theme");
    document.documentElement.setAttribute("data-theme", th);
    store.set("theme", th); highlight(tPanel, "data-theme", th);
    toast(`Theme: ${c.textContent.trim()} · try ${SOUND_FOR_THEME[th]} ambience`);
  }));

  // close panels on outside click
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".dock")) { mPanel.hidden = true; tPanel.hidden = true; mBtn.setAttribute("aria-expanded", "false"); tBtn.setAttribute("aria-expanded", "false"); }
  });
})();

/* ============================================================
   17. EASTER EGGS
   ============================================================ */
(() => {
  /* --- type LOVE → heart rain ; ANNA → her name glows ; ORCHHA → our place --- */
  let buf = "";
  addEventListener("keydown", (e) => {
    if (e.key.length !== 1) return;
    buf = (buf + e.key).toUpperCase().slice(-8);
    if (buf.endsWith("LOVE"))   { FX.hearts(40); toast("❤️"); buf = ""; }
    if (buf.endsWith("ANNA"))   { glowName("Anna"); buf = ""; }
    if (buf.endsWith("ORCHHA")) { FX.comet(); toast("Same skies as Orchha. 🌌", 4000); buf = ""; }
  });
  function glowName(name) {
    FX.hearts(20);
    const el = document.createElement("div");
    el.textContent = name;
    el.style.cssText = `position:fixed;left:50%;top:42%;transform:translate(-50%,-50%) scale(.6);z-index:420;pointer-events:none;color:#fff;font-family:var(--font-display);font-size:clamp(3rem,16vw,8rem);text-shadow:0 0 50px var(--glow);opacity:0;transition:all 1s var(--ease)`;
    document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = "1"; el.style.transform = "translate(-50%,-50%) scale(1)"; });
    setTimeout(() => { el.style.opacity = "0"; setTimeout(() => el.remove(), 1000); }, 3200);
  }

  /* --- Konami code → I LOVE YOU --- */
  const KON = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let ki = 0;
  addEventListener("keydown", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    ki = (k === KON[ki]) ? ki + 1 : (k === KON[0] ? 1 : 0);
    if (ki === KON.length) { ki = 0; secretUniverse(); }
  });
  function secretUniverse() {
    toast("Our secret universe ✦", 4000);
    // spell I LOVE YOU with floating letters
    const word = "I LOVE YOU";
    word.split("").forEach((ch, i) => {
      if (ch === " ") return;
      const el = document.createElement("div");
      el.textContent = ch;
      el.style.cssText = `position:fixed;z-index:400;pointer-events:none;color:#fff;font-family:var(--font-display);font-size:clamp(2rem,8vw,4rem);text-shadow:0 0 30px var(--glow);left:${10 + i * 8}%;top:50%;opacity:0;transform:translateY(40px);transition:all 1s var(--ease) ${i * 0.12}s`;
      document.body.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = "1"; el.style.transform = "translateY(-50%)"; });
      setTimeout(() => { el.style.opacity = "0"; setTimeout(() => el.remove(), 1000); }, 4500);
    });
    if (!REDUCED) FX.confetti(80);
  }

  /* --- click moon 5× → "I miss you" ; triple-click → comet heart --- */
  const moon = $("#moon"); let moonClicks = 0, moonTimer, tripleBuf = [];
  function moonHit() {
    moonClicks++; clearTimeout(moonTimer);
    moonTimer = setTimeout(() => (moonClicks = 0), 1500);
    if (moonClicks === 5) { toast("I miss you. 🌙", 4000); moonClicks = 0; }
    // triple-click detection
    const now = Date.now(); tripleBuf.push(now); tripleBuf = tripleBuf.filter((t) => now - t < 600);
    if (tripleBuf.length >= 3) { tripleBuf = []; FX.comet(); }
  }
  if (moon) {
    moon.addEventListener("click", moonHit);
    moon.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); moonHit(); } });
  }

  /* --- catch 10 shooting stars → achievement --- */
  let caught = 0;
  addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, input, .orb, .dock, .ticket")) return;
    if (Sky.tryCatch(e.clientX, e.clientY)) {
      caught++; FX.spark(e.clientX, e.clientY);
      if (caught === 10) toast("Achievement: Professional Long-Distance Couple 🏆", 4500);
    }
  });

  /* --- double-click anywhere → fireflies multiply --- */
  addEventListener("dblclick", (e) => { if (e.target.closest(".dock")) return; Sky.addFireflies(20); });

  /* --- stay 5 minutes → gentle popup --- */
  setTimeout(() => toast("Still here? I like spending time with you too. ❤️", 6000), 5 * 60 * 1000);

  /* --- opened at 11:11 → make a wish --- */
  const n = new Date();
  if (n.getHours() % 12 === 11 && n.getMinutes() === 11) setTimeout(() => toast("11:11 — make a wish. ✨", 6000), 2500);
  // also catch the moment if they linger until 11:11
  const wishWatch = setInterval(() => {
    const t = new Date();
    if ((t.getHours() % 12 === 11) && t.getMinutes() === 11 && t.getSeconds() < 2) { toast("11:11 — make a wish. ✨", 6000); clearInterval(wishWatch); }
  }, 1000);
})();

/* ============================================================
   18. INIT — first-paint niceties
   ============================================================ */
(() => {
  Sky.addFireflies(8);
  if (REDUCED) toast("Reduced-motion is on — the calm version. ❤️", 4000);
  // nudge to turn on sound (audio can't autoplay without a gesture)
  setTimeout(() => { if (!Ambience.on) toast("Tip: tap ♪ (top-right) for ambience 🎧", 4500); }, 6000);
})();
