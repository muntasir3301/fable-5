/* Fable-5 engine boot animation: Spin Echo dephasing & refocusing with progress ring. */
"use strict";

(function () {
  const splash = document.getElementById("engine-splash");
  const canvas = document.getElementById("splash-canvas");
  const statusEl = document.getElementById("splash-status");

  if (!splash || !canvas) {
    window.EngineSplash = {
      setProgress() {},
      fromWorker() {},
      hide() {},
    };
    return;
  }

  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SIZE = 260;
  const MIN_SHOW_MS = 600;
  const startTime = performance.now();

  let targetPct = 8;
  let shownPct = 0;
  let hiding = false;
  let raf = 0;

  function parseHex(hex) {
    const clean = hex.trim().replace("#", "");
    if (clean.length !== 6) return [56, 189, 248];
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  const cs = getComputedStyle(document.documentElement);
  const CYAN = parseHex(cs.getPropertyValue("--accent-cyan") || "#38bdf8");
  const INDIGO = parseHex(cs.getPropertyValue("--accent-indigo") || "#818cf8");
  const INK = parseHex(cs.getPropertyValue("--text-primary") || "#f8fafc");

  const mix = (a, b, t) => [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  const N = 24;
  const spins = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    return { dw: (t - 0.5) * 2, hue: t };
  });

  const TE = 2400;
  let lastEcho = -1e9;

  function draw(now) {
    const cx = SIZE / 2;
    const cy = SIZE / 2;
    const R = 76;
    const ry = R * 0.34;

    shownPct += (targetPct - shownPct) * 0.14;
    if (Math.abs(targetPct - shownPct) < 0.2) shownPct = targetPct;

    const cyc = reduce ? 0 : (now % TE) / TE;
    const spread = cyc < 0.5 ? cyc * 2 : (1 - cyc) * 2;
    const spinPhase = reduce ? 0 : now / 850;
    const coherence = 1 - spread;

    if (!reduce && cyc > 0.94 && now - lastEcho > TE * 0.5) lastEcho = now;
    const sinceEcho = now - lastEcho;

    ctx.clearRect(0, 0, SIZE, SIZE);

    // B0 axis and transverse plane
    ctx.strokeStyle = rgba(CYAN, 0.2);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - R - 20);
    ctx.lineTo(cx, cy + R + 20);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Expanding echo ring when spins refocus
    if (sinceEcho < 850) {
      const p = sinceEcho / 850;
      ctx.strokeStyle = rgba(INK, (1 - p) * 0.4);
      ctx.lineWidth = 1.8 * (1 - p) + 0.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * (0.45 + p * 1.35), ry * (0.45 + p * 1.35), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Individual spin vectors
    let sx = 0;
    let sy = 0;
    for (const s of spins) {
      const ang = spinPhase + s.dw * spread * 2.9;
      const vx = Math.cos(ang);
      const vy = Math.sin(ang);
      sx += vx;
      sy += vy;

      const x = cx + vx * R;
      const y = cy + vy * ry;
      const col = mix(CYAN, INDIGO, s.hue);
      const depth = (vy + 1) / 2;
      const alpha = 0.38 + depth * 0.52;

      ctx.strokeStyle = rgba(col, alpha * (0.45 + coherence * 0.55));
      ctx.lineWidth = 1.4 + depth * 1.3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.fillStyle = rgba(col, Math.min(1, alpha + coherence * 0.35));
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + depth * 1.8 + coherence * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Resultant transverse magnetization vector (Mxy)
    sx /= N;
    sy /= N;
    const mag = Math.hypot(sx, sy);
    ctx.strokeStyle = rgba(INK, 0.3 + mag * 0.65);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + sx * R * 1.08, cy + sy * ry * 1.08);
    ctx.stroke();

    ctx.fillStyle = rgba(INK, 0.92);
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();

    // Outer progress ring
    const ring = R + 28;
    ctx.lineWidth = 3;
    ctx.strokeStyle = rgba(CYAN, 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy, ring, 0, Math.PI * 2);
    ctx.stroke();

    if (shownPct > 0) {
      const pct = Math.min(100, shownPct) / 100;
      const g = ctx.createLinearGradient(cx - ring, cy - ring, cx + ring, cy + ring);
      g.addColorStop(0, rgba(CYAN, 0.95));
      g.addColorStop(1, rgba(INDIGO, 0.95));
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, ring, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }
  }

  function loop(now) {
    draw(now);
    raf = requestAnimationFrame(loop);
  }

  if (reduce) draw(0);
  else raf = requestAnimationFrame(loop);

  function setProgress(pct, msg) {
    if (typeof pct === "number" && pct > targetPct) {
      targetPct = Math.min(100, pct);
    }
    if (msg && statusEl) statusEl.textContent = msg;
    if (reduce) {
      shownPct = targetPct;
      draw(0);
    }
  }

  function fromWorker(msg) {
    const text = String(msg || "");
    const lower = text.toLowerCase();
    let pct = targetPct;
    if (lower.includes("pyodide")) pct = 35;
    else if (lower.includes("numpy")) pct = 60;
    else if (lower.includes("python mri")) pct = 80;
    else if (lower.includes("atlas")) pct = 92;
    setProgress(pct, text);
  }

  function hide() {
    if (hiding) return;
    hiding = true;
    setProgress(100, "Engine ready");

    const wait = Math.max(0, MIN_SHOW_MS - (performance.now() - startTime));
    setTimeout(() => {
      splash.classList.add("is-leaving");
      setTimeout(() => {
        splash.hidden = true;
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      }, 280);
    }, wait);
  }

  window.EngineSplash = { setProgress, fromWorker, hide };
})();
