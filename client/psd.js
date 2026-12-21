/* Live Pulse Sequence Diagram (PSD) renderer for Fable-5 MRI simulator. */

(function () {
  function drawSinc(ctx, cx, y0, halfW, amp, color, label) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 2 - 1;
      const x = cx + t * halfW;
      const u = t * Math.PI * 2.5;
      const sinc = Math.abs(u) < 1e-4 ? 1 : Math.sin(u) / u;
      const win = 0.54 + 0.46 * Math.cos(Math.PI * t);
      const y = y0 - amp * sinc * win;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (label) {
      ctx.fillStyle = color;
      ctx.font = "10px monospace";
      const tw = ctx.measureText(label).width;
      const ly = amp >= 0 ? y0 - amp - 4 : y0 - amp + 11;
      ctx.fillText(label, cx - tw / 2, ly);
    }
  }

  function drawTrap(ctx, x0, x1, y0, amp, color, label) {
    const w = x1 - x0;
    if (w <= 2) return;
    const ramp = Math.min(5, w * 0.25);

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + ramp, y0 - amp);
    ctx.lineTo(x1 - ramp, y0 - amp);
    ctx.lineTo(x1, y0);
    ctx.closePath();

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (label) {
      ctx.fillStyle = color;
      ctx.font = "9.5px monospace";
      const tw = ctx.measureText(label).width;
      const ly = amp >= 0 ? y0 - amp - 3 : y0 - amp + 10;
      ctx.fillText(label, (x0 + x1) / 2 - tw / 2, ly);
    }
  }

  function drawPhaseLadder(ctx, x0, x1, y0, maxAmp, color) {
    const w = x1 - x0;
    if (w <= 2) return;
    const ramp = Math.min(4, w * 0.22);
    const levels = [-1, -0.6, -0.2, 0.2, 0.6, 1];

    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    levels.forEach((lv, idx) => {
      const amp = lv * maxAmp;
      ctx.save();
      ctx.globalAlpha = idx === 5 || idx === 0 ? 0.95 : 0.48;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + ramp, y0 - amp);
      ctx.lineTo(x1 - ramp, y0 - amp);
      ctx.lineTo(x1, y0);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawEcho(ctx, cx, y0, halfW, amp, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const steps = 44;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 2 - 1;
      const x = cx + t * halfW;
      const env = Math.exp(-t * t * 6.5);
      const y = y0 - amp * env * Math.cos(t * Math.PI * 5);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawBracket(ctx, x0, x1, y, label, color) {
    if (x1 - x0 < 14) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y - 4);
    ctx.lineTo(x0, y + 4);
    ctx.moveTo(x1, y - 4);
    ctx.lineTo(x1, y + 4);
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "10px monospace";
    const tw = ctx.measureText(label).width;
    ctx.fillText(label, (x0 + x1) / 2 - tw / 2, y - 3);
  }

  function drawPulseSequenceDiagram(canvas, params) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue("--bg-viewport").trim();
    const grid = cs.getPropertyValue("--border-subtle").trim();
    const axis = cs.getPropertyValue("--border-strong").trim();
    const muted = cs.getPropertyValue("--text-muted").trim();
    const cRf = cs.getPropertyValue("--accent-cyan").trim();
    const cGrad = cs.getPropertyValue("--text-secondary").trim();
    const cEcho = cs.getPropertyValue("--text-primary").trim();
    const cTiming = cs.getPropertyValue("--accent-indigo").trim();

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const xLeft = 42;
    const xRight = w - 16;
    const span = xRight - xLeft;
    const ys = { rf: 46, gz: 84, gy: 120, gx: 156, echo: 194 };
    const trackNames = [
      ["RF", ys.rf],
      ["Gz", ys.gz],
      ["Gy", ys.gy],
      ["Gx", ys.gx],
      ["Echo", ys.echo],
    ];

    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    ctx.fillStyle = muted;
    ctx.font = "10.5px monospace";
    for (const [name, y] of trackNames) {
      ctx.beginPath();
      ctx.moveTo(xLeft, y);
      ctx.lineTo(xRight, y);
      ctx.stroke();
      ctx.fillText(name, 8, y + 3);
    }

    const seq = params.sequence || "SE";
    const tr = Number(params.TR || 500);
    const te = Number(params.TE || 15);
    const fa = Number(params.FA || 30);
    const ti = Number(params.TI || 2550);
    const etl = Math.max(1, Number(params.etl || 16));
    const bval = Number(params.bval || 0);
    const faAmp = 10 + 11 * Math.min(1, fa / 90);
    const xAt = (f) => xLeft + f * span;

    if (seq === "GRE") {
      const teFrac = 0.28 + 0.34 * Math.min(1, Math.max(0, (te - 2) / 140));
      const xEx = xAt(0.11);
      const xEcho = xAt(0.11 + teFrac);
      const xEnd = xAt(0.95);

      drawSinc(ctx, xEx, ys.rf, 14, faAmp, cRf, `${fa}°`);
      drawTrap(ctx, xEx - 16, xEx + 16, ys.gz, 11, cGrad, "SS");
      drawTrap(ctx, xEx + 16, xEx + 27, ys.gz, -7, cGrad);
      drawPhaseLadder(ctx, xEx + 26, Math.min(xEcho - 54, xEx + 68), ys.gy, 11, cGrad);
      drawTrap(ctx, xEcho - 50, xEcho - 28, ys.gx, -9, cGrad);
      drawTrap(ctx, xEcho - 28, xEcho + 28, ys.gx, 11, cGrad, "RO");
      drawEcho(ctx, xEcho, ys.echo, 24, 15, cEcho);
      drawBracket(ctx, xEx, xEcho, 16, `TE ${te}ms`, cTiming);
      drawBracket(ctx, xEx, xEnd, 28, `TR ${tr}ms`, axis);
      return;
    }

    if (seq === "BSSFP") {
      const x1 = xAt(0.12);
      const x2 = xAt(0.84);
      const xEcho = (x1 + x2) / 2;

      drawSinc(ctx, x1, ys.rf, 13, faAmp, cRf, `+${fa}°`);
      drawSinc(ctx, x2, ys.rf, 13, -faAmp, cRf, `−${fa}°`);

      // Balanced (net-zero area) gradients across TR
      drawTrap(ctx, x1 - 15, x1 + 15, ys.gz, 10, cGrad, "SS");
      drawTrap(ctx, x1 + 15, x1 + 30, ys.gz, -10, cGrad);
      drawTrap(ctx, x2 - 30, x2 - 15, ys.gz, -10, cGrad);
      drawTrap(ctx, x2 - 15, x2 + 15, ys.gz, 10, cGrad);

      drawPhaseLadder(ctx, x1 + 26, x1 + 52, ys.gy, 10, cGrad);
      drawPhaseLadder(ctx, x2 - 52, x2 - 26, ys.gy, -10, cGrad);

      drawTrap(ctx, xEcho - 68, xEcho - 40, ys.gx, -10, cGrad);
      drawTrap(ctx, xEcho - 40, xEcho + 40, ys.gx, 10, cGrad, "RO");
      drawTrap(ctx, xEcho + 40, xEcho + 68, ys.gx, -10, cGrad);

      drawEcho(ctx, xEcho, ys.echo, 26, 15, cEcho);
      drawBracket(ctx, x1, xEcho, 16, `TE ${te}ms`, cTiming);
      drawBracket(ctx, x1, x2, 28, `TR ${tr}ms`, axis);
      return;
    }

    if (seq === "IR") {
      const tiGap = 0.17 + 0.25 * Math.min(1, Math.max(0, (ti - 50) / 3450));
      const xInv = xAt(0.08);
      const xEx = xAt(0.08 + tiGap);
      const xEcho = xAt(Math.min(0.9, 0.08 + tiGap + 0.36));
      const xRef = (xEx + xEcho) / 2;

      drawSinc(ctx, xInv, ys.rf, 14, 21, cRf, "180°");
      drawTrap(ctx, xInv - 15, xInv + 15, ys.gz, 11, cGrad, "SS");
      drawSinc(ctx, xEx, ys.rf, 12, 16, cRf, "90°");
      drawTrap(ctx, xEx - 13, xEx + 13, ys.gz, 10, cGrad);
      drawPhaseLadder(ctx, xEx + 16, xRef - 20, ys.gy, 10, cGrad);
      drawSinc(ctx, xRef, ys.rf, 12, 20, cRf, "180°");
      drawTrap(ctx, xRef - 13, xRef + 13, ys.gz, 10, cGrad);
      drawTrap(ctx, xEcho - 22, xEcho + 22, ys.gx, 11, cGrad, "RO");
      drawEcho(ctx, xEcho, ys.echo, 20, 14, cEcho);
      drawBracket(ctx, xInv, xEx, 16, `TI ${ti}ms`, cTiming);
      drawBracket(ctx, xEx, xEcho, 16, `TE ${te}ms`, cTiming);
      drawBracket(ctx, xInv, xAt(0.95), 28, `TR ${tr}ms`, axis);
      return;
    }

    if (seq === "FSE") {
      const xEx = xAt(0.08);
      const nShown = Math.min(etl, 5);
      const spacing = (xAt(0.91) - xEx) / (nShown + 0.35);

      drawSinc(ctx, xEx, ys.rf, 12, 16, cRf, "90°");
      drawTrap(ctx, xEx - 13, xEx + 13, ys.gz, 10, cGrad, "SS");

      for (let i = 0; i < nShown; i++) {
        const xRef = xEx + spacing * (i + 0.6);
        const xEcho = xRef + spacing * 0.45;
        const decay = Math.pow(0.84, i);
        drawSinc(ctx, xRef, ys.rf, 10, 19, cRf, "180°");
        drawTrap(ctx, xRef - 10, xRef + 10, ys.gz, 9, cGrad);
        drawTrap(ctx, xRef + 10, xEcho - 14, ys.gy, 10 - i * 3.5, cGrad);
        drawTrap(ctx, xEcho - 13, xEcho + 13, ys.gx, 10, cGrad);
        drawEcho(ctx, xEcho, ys.echo, 12, 14 * decay, cEcho);
      }
      if (etl > nShown) {
        ctx.fillStyle = muted;
        ctx.font = "9.5px monospace";
        ctx.fillText(`+${etl - nShown} more`, xAt(0.81), ys.echo + 13);
      }
      drawBracket(ctx, xEx, xEx + spacing * 1.05, 16, `ETL ${etl}`, cTiming);
      drawBracket(ctx, xEx, xAt(0.95), 28, `TR ${tr}ms`, axis);
      return;
    }

    if (seq === "DWI") {
      const xEx = xAt(0.09);
      const xRef = xAt(0.46);
      const xEcho = xAt(0.82);
      const diffScale = Math.min(1, bval / 2000);
      const dAmp = 6 + 9 * diffScale;
      const dW = 20 + 28 * diffScale;

      drawSinc(ctx, xEx, ys.rf, 13, 16, cRf, "90°");
      drawTrap(ctx, xEx - 15, xEx + 15, ys.gz, 11, cGrad, "SS");
      drawSinc(ctx, xRef, ys.rf, 13, 21, cRf, "180°");
      drawTrap(ctx, xRef - 15, xRef + 15, ys.gz, 11, cGrad);

      if (bval > 0) {
        drawTrap(ctx, xRef - 24 - dW, xRef - 24, ys.gx, dAmp, cTiming, `b=${bval}`);
        drawTrap(ctx, xRef + 24, xRef + 24 + dW, ys.gx, dAmp, cTiming);
      }
      drawPhaseLadder(ctx, xEcho - 52, xEcho - 30, ys.gy, 10, cGrad);
      drawTrap(ctx, xEcho - 26, xEcho + 26, ys.gx, 11, cGrad, "RO");
      const echoAmp = Math.max(4, 15 * Math.exp(-diffScale * 1.1));
      drawEcho(ctx, xEcho, ys.echo, 22, echoAmp, cEcho);
      drawBracket(ctx, xEx, xEcho, 16, `TE ${te}ms`, cTiming);
      drawBracket(ctx, xEx, xAt(0.95), 28, `TR ${tr}ms`, axis);
      return;
    }

    if (seq === "DIXON") {
      const xEx = xAt(0.11);
      const xOp = xAt(0.42);
      const xIp = xAt(0.76);

      drawSinc(ctx, xEx, ys.rf, 13, faAmp, cRf, `${fa}°`);
      drawTrap(ctx, xEx - 15, xEx + 15, ys.gz, 11, cGrad, "SS");
      drawTrap(ctx, xEx + 15, xEx + 25, ys.gz, -7, cGrad);
      drawPhaseLadder(ctx, xEx + 24, xOp - 44, ys.gy, 10, cGrad);
      drawTrap(ctx, xOp - 40, xOp - 24, ys.gx, -9, cGrad);
      drawTrap(ctx, xOp - 24, xOp + 24, ys.gx, 10, cGrad, "OP");
      drawTrap(ctx, xIp - 24, xIp + 24, ys.gx, -10, cGrad, "IP");
      drawEcho(ctx, xOp, ys.echo, 18, 13, cEcho);
      drawEcho(ctx, xIp, ys.echo, 18, 15, cEcho);
      drawBracket(ctx, xEx, xOp, 16, "OP", cTiming);
      drawBracket(ctx, xOp, xIp, 16, "IP", cTiming);
      drawBracket(ctx, xEx, xAt(0.95), 28, `TR ${tr}ms`, axis);
      return;
    }

    if (seq === "QMRI") {
      const qmode = params.qmri_mode || "t1_map";
      if (qmode === "t2_map") {
        const xEx = xAt(0.08);
        const spacing = (xAt(0.91) - xEx) / 4.35;
        drawSinc(ctx, xEx, ys.rf, 12, 16, cRf, "90°");
        drawTrap(ctx, xEx - 13, xEx + 13, ys.gz, 10, cGrad, "SS");
        for (let i = 0; i < 4; i++) {
          const xRef = xEx + spacing * (i + 0.55);
          const xEcho = xRef + spacing * 0.45;
          drawSinc(ctx, xRef, ys.rf, 10, 19, cRf, "180°");
          drawTrap(ctx, xRef - 10, xRef + 10, ys.gz, 9, cGrad);
          drawTrap(ctx, xEcho - 12, xEcho + 12, ys.gx, 10, cGrad, `E${i + 1}`);
          drawEcho(ctx, xEcho, ys.echo, 11, 14 * Math.pow(0.76, i), cEcho);
        }
        drawBracket(ctx, xEx, xAt(0.95), 28, "4-Echo T2 Fit", axis);
        return;
      }
      const x1 = xAt(0.16);
      const x2 = xAt(0.62);
      drawSinc(ctx, x1, ys.rf, 13, 10, cRf, "5°");
      drawTrap(ctx, x1 - 14, x1 + 14, ys.gz, 10, cGrad, "SS");
      drawTrap(ctx, x1 + 36, x1 + 78, ys.gx, 10, cGrad, "RO");
      drawEcho(ctx, x1 + 57, ys.echo, 18, 12, cEcho);
      drawSinc(ctx, x2, ys.rf, 13, 19, cRf, "25°");
      drawTrap(ctx, x2 - 14, x2 + 14, ys.gz, 10, cGrad, "SS");
      drawTrap(ctx, x2 + 36, x2 + 78, ys.gx, 10, cGrad, "RO");
      drawEcho(ctx, x2 + 57, ys.echo, 18, 15, cEcho);
      drawBracket(ctx, x1, x2, 16, "VFA Pair", cTiming);
      drawBracket(ctx, x1, xAt(0.95), 28, "T1 Fit", axis);
      return;
    }

    // Default: Spin Echo (SE)
    const teFrac = 0.34 + 0.38 * Math.min(1, Math.max(0, (te - 5) / 180));
    const xEx = xAt(0.10);
    const xEcho = xAt(0.10 + teFrac);
    const xRef = (xEx + xEcho) / 2;

    drawSinc(ctx, xEx, ys.rf, 14, 16, cRf, "90°");
    drawTrap(ctx, xEx - 16, xEx + 16, ys.gz, 11, cGrad, "SS");
    drawTrap(ctx, xEx + 16, xEx + 26, ys.gz, -7, cGrad);
    drawPhaseLadder(ctx, xEx + 22, Math.min(xRef - 22, xEx + 64), ys.gy, 11, cGrad);
    drawTrap(ctx, xRef - 44, xRef - 24, ys.gx, 9, cGrad);

    drawSinc(ctx, xRef, ys.rf, 14, 21, cRf, "180°");
    drawTrap(ctx, xRef - 16, xRef + 16, ys.gz, 11, cGrad, "SS");
    drawTrap(ctx, xEcho - 28, xEcho + 28, ys.gx, 11, cGrad, "RO");
    drawEcho(ctx, xEcho, ys.echo, 24, 15, cEcho);

    drawBracket(ctx, xEx, xEcho, 16, `TE ${te}ms`, cTiming);
    drawBracket(ctx, xEx, xAt(0.95), 28, `TR ${tr}ms`, axis);
  }

  window.drawPulseSequenceDiagram = drawPulseSequenceDiagram;
})();
