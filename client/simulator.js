const ENGINE_URL = "http://127.0.0.1:8000";
const LABEL_SHADES = {
  0: 0,
  1: 70,
  2: 145,
  3: 205,
  4: 245,
  5: 35,
  6: 115,
  7: 135,
  8: 165,
  9: 155,
  11: 225,
  13: 30,
  14: 185,
  15: 90,
  16: 170,
  17: 120,
  18: 45,
  19: 130,
  20: 150,
  21: 125,
  22: 60,
  23: 175,
  24: 195,
  25: 55,
  26: 215,
};
const DEFAULT_ORIENT = {
  brain3d: "axial",
  spine3d: "sagittal",
  knee3d: "sagittal",
  abdomen3d: "axial",
  phantom2d: "axial",
};
const REGION_TAG = {
  brain3d: "BRAIN",
  spine3d: "SPINE",
  knee3d: "KNEE",
  abdomen3d: "ABDOMEN",
  phantom2d: "2D PHANTOM",
};
const PATHOLOGY_IDS = { ms: 23, stroke: 24, hemorrhage: 25, tumor: 26 };
const ORIENT_LABELS = {
  axial: ["A", "P", "R", "L"],
  coronal: ["S", "I", "R", "L"],
  sagittal: ["S", "I", "A", "P"],
};
const TISSUE_COLORS = {
  1: [0, 200, 255, 0.38],
  2: [255, 140, 0, 0.35],
  3: [255, 220, 50, 0.35],
  4: [255, 255, 80, 0.32],
  5: [190, 190, 190, 0.35],
  6: [220, 60, 60, 0.35],
  7: [180, 100, 30, 0.38],
  8: [160, 80, 200, 0.38],
  9: [255, 145, 110, 0.38],
  11: [255, 30, 30, 0.42],
  13: [200, 200, 200, 0.35],
  14: [255, 185, 185, 0.35],
  15: [100, 200, 255, 0.35],
  16: [50, 230, 100, 0.38],
  17: [200, 165, 100, 0.35],
  18: [150, 200, 150, 0.32],
  19: [255, 200, 100, 0.38],
  20: [255, 100, 150, 0.38],
  21: [200, 150, 210, 0.35],
  22: [90, 120, 130, 0.40],
  23: [56, 189, 248, 0.48],
  24: [250, 204, 21, 0.48],
  25: [248, 113, 113, 0.48],
  26: [74, 222, 128, 0.48],
};

const canvas = document.getElementById("mri-canvas");
const simCaption = document.getElementById("sim-caption");
const viewportTools = document.getElementById("viewport-tools");
const wlControls = document.getElementById("wl-controls");
const overlayBtn = document.getElementById("overlay-btn");
const roiBtn = document.getElementById("roi-btn");
const compareBtn = document.getElementById("compare-btn");
const wlResetBtn = document.getElementById("wl-reset-btn");
const wlWindow = document.getElementById("wl-window");
const wlLevel = document.getElementById("wl-level");
const wlWindowVal = document.getElementById("wl-window-val");
const wlLevelVal = document.getElementById("wl-level-val");
const compareCard = document.getElementById("compare-card");
const compareCanvas = document.getElementById("compare-canvas");
const compareMeta = document.getElementById("compare-meta");
const kspaceCard = document.getElementById("kspace-card");
const kspaceCanvas = document.getElementById("kspace-canvas");
const kspaceMeta = document.getElementById("kspace-meta");
const curveCard = document.getElementById("curve-card");
const curveCanvas = document.getElementById("curve-canvas");
const curveCtx = curveCanvas.getContext("2d");
const curveAxis = document.getElementById("curve-axis");
const curveMeta = document.getElementById("curve-meta");
const metricTime = document.getElementById("metric-time");
const metricContrast = document.getElementById("metric-contrast");
const metricSnr = document.getElementById("metric-snr");
const metaEl = document.getElementById("sim-meta");
const statusEl = document.getElementById("engine-status");
const viewSelect = document.getElementById("view-mode");
const fieldSelect = document.getElementById("field-select");
const anatomyControls = document.getElementById("anatomy-controls");
const anatomySelect = document.getElementById("anatomy-select");
const orientField = document.getElementById("orient-field");
const orientSelect = document.getElementById("orient-select");
const pathologyField = document.getElementById("pathology-field");
const pathologySelect = document.getElementById("pathology-select");
const sliceGroup = document.getElementById("slice-group");
const sliceSlider = document.getElementById("slice-slider");
const sliceVal = document.getElementById("slice-val");
const seControls = document.getElementById("se-controls");
const seqSelect = document.getElementById("seq-select");
const trSlider = document.getElementById("tr-slider");
const teSlider = document.getElementById("te-slider");
const faGroup = document.getElementById("fa-group");
const tiGroup = document.getElementById("ti-group");
const etlGroup = document.getElementById("etl-group");
const dwimodeField = document.getElementById("dwimode-field");
const bvalGroup = document.getElementById("bval-group");
const faSlider = document.getElementById("fa-slider");
const tiSlider = document.getElementById("ti-slider");
const etlSlider = document.getElementById("etl-slider");
const dwimodeSelect = document.getElementById("dwimode-select");
const bvalSlider = document.getElementById("bval-slider");
const gdSelect = document.getElementById("gd-select");
const fatsatSelect = document.getElementById("fatsat-select");
const trVal = document.getElementById("tr-val");
const teVal = document.getElementById("te-val");
const faVal = document.getElementById("fa-val");
const tiVal = document.getElementById("ti-val");
const etlVal = document.getElementById("etl-val");
const bvalVal = document.getElementById("bval-val");
const presetButtons = document.querySelectorAll(".sim-preset-btn");
const matrixSelect = document.getElementById("matrix-select");
const kmaskSelect = document.getElementById("kmask-select");
const kfilterSelect = document.getElementById("kfilter-select");
const nexSelect = document.getElementById("nex-select");
const noiseSlider = document.getElementById("noise-slider");
const fovSlider = document.getElementById("fov-slider");
const motionSlider = document.getElementById("motion-slider");
const chemSelect = document.getElementById("chem-select");
const bwSelect = document.getElementById("bw-select");
const noiseVal = document.getElementById("noise-val");
const fovVal = document.getElementById("fov-val");
const motionVal = document.getElementById("motion-val");
const tissueFieldLabel = document.getElementById("tissue-field-label");
const tissueTableBody = document.getElementById("tissue-table-body");

const inspXY = document.getElementById("insp-xy");
const inspName = document.getElementById("insp-name");
const inspId = document.getElementById("insp-id");
const inspT12 = document.getElementById("insp-t12");
const inspT2Star = document.getElementById("insp-t2star");
const inspPd = document.getElementById("insp-pd");
const inspAdc = document.getElementById("insp-adc");
const inspSig = document.getElementById("insp-sig");

let currentLabels = null;
let currentSignal = null;
let currentDisplayValues = null;
let currentOrientation = "axial";
let currentSize = 256;
let currentTissues = null;
let seTimer = null;
let requestId = 0;
let useCenterSlice = true;
let showOverlay = false;
let roiMode = false;
let roiDragStart = null;
let roiBox = null;
let windowWidth = 1.0;
let windowLevel = 0.5;
let engineMode = null;
let engineDetectPromise = null;
let pyWorker = null;
let workerSeq = 0;
const workerPending = new Map();

function renderFloatToCanvas(targetCanvas, values, size) {
  targetCanvas.width = size;
  targetCanvas.height = size;
  const targetCtx = targetCanvas.getContext("2d");
  const imgData = targetCtx.createImageData(size, size);
  const out = imgData.data;

  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < values.length; i++) {
    if (values[i] < min) min = values[i];
    if (values[i] > max) max = values[i];
  }
  const span = max - min || 1;

  for (let i = 0; i < values.length; i++) {
    const shade = Math.round(((values[i] - min) / span) * 255);
    const p = i * 4;
    out[p] = shade;
    out[p + 1] = shade;
    out[p + 2] = shade;
    out[p + 3] = 255;
  }
  targetCtx.putImageData(imgData, 0, 0);
}

function computeRoiStats(box, values, size) {
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  const ra = Math.max(Math.abs(box.x1 - box.x0) / 2, 1);
  const rb = Math.max(Math.abs(box.y1 - box.y0) / 2, 1);

  const yStart = Math.max(0, Math.floor(cy - rb));
  const yEnd = Math.min(size - 1, Math.ceil(cy + rb));
  const xStart = Math.max(0, Math.floor(cx - ra));
  const xEnd = Math.min(size - 1, Math.ceil(cx + ra));

  let n = 0;
  let sum = 0;
  let sumSq = 0;
  for (let y = yStart; y <= yEnd; y++) {
    const dy = (y - cy) / rb;
    for (let x = xStart; x <= xEnd; x++) {
      const dx = (x - cx) / ra;
      if (dx * dx + dy * dy <= 1.0) {
        const v = values[y * size + x];
        sum += v;
        sumSq += v * v;
        n++;
      }
    }
  }
  if (n === 0) return null;
  const mean = sum / n;
  const sd = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
  return { n, mean, sd, snr: sd > 1e-9 ? mean / sd : 0 };
}

function drawOrientationLetters(ctx, size, orient) {
  const letters = ORIENT_LABELS[orient];
  if (!letters) return;
  const [top, bottom, left, right] = letters;
  ctx.save();
  ctx.font = "bold 12px monospace";
  ctx.fillStyle = "rgba(224, 242, 254, 0.9)";
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 3;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(top, size / 2, 5);
  ctx.textBaseline = "bottom";
  ctx.fillText(bottom, size / 2, size - 5);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(left, 6, size / 2);
  ctx.textAlign = "right";
  ctx.fillText(right, size - 6, size / 2);
  ctx.restore();
}

function redrawMainViewport() {
  if (!currentDisplayValues) return;
  const size = currentSize;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const out = imgData.data;

  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < currentDisplayValues.length; i++) {
    if (currentDisplayValues[i] < min) min = currentDisplayValues[i];
    if (currentDisplayValues[i] > max) max = currentDisplayValues[i];
  }
  const span = max - min || 1;
  const low = windowLevel - windowWidth / 2;
  const invWin = 1 / Math.max(windowWidth, 1e-6);
  const useOverlay = showOverlay && currentLabels && viewSelect.value === "simulate";

  for (let i = 0; i < currentDisplayValues.length; i++) {
    const norm = (currentDisplayValues[i] - min) / span;
    const scaled = Math.max(0, Math.min(1, (norm - low) * invWin));
    const base = Math.round(scaled * 255);
    let r = base;
    let g = base;
    let b = base;

    if (useOverlay) {
      const tint = TISSUE_COLORS[currentLabels[i]];
      if (tint) {
        const a = tint[3];
        r = Math.round(r * (1 - a) + tint[0] * a);
        g = Math.round(g * (1 - a) + tint[1] * a);
        b = Math.round(b * (1 - a) + tint[2] * a);
      }
    }

    const p = i * 4;
    out[p] = r;
    out[p + 1] = g;
    out[p + 2] = b;
    out[p + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  drawOrientationLetters(ctx, size, currentOrientation);

  if (roiBox && viewSelect.value !== "gradient") {
    const cx = (roiBox.x0 + roiBox.x1) / 2;
    const cy = (roiBox.y0 + roiBox.y1) / 2;
    const ra = Math.max(Math.abs(roiBox.x1 - roiBox.x0) / 2, 1);
    const rb = Math.max(Math.abs(roiBox.y1 - roiBox.y0) / 2, 1);

    ctx.save();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, ra, rb, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const stats = computeRoiStats(roiBox, currentSignal || currentDisplayValues, size);
    if (stats) {
      simCaption.textContent = `ROI (${stats.n} px): Mean ${stats.mean.toFixed(3)} • SD ${stats.sd.toFixed(3)} • SNR ${stats.snr.toFixed(1)}`;
    }
  } else {
    simCaption.textContent = "Hover over the brain to inspect tissue T1 / T2 / PD values.";
  }
}

function renderTestGradient() {
  const size = 256;
  const buf = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      buf[y * size + x] = x + y;
    }
  }
  currentLabels = null;
  currentSignal = null;
  currentDisplayValues = null;
  roiBox = null;
  roiDragStart = null;
  currentSize = size;
  renderFloatToCanvas(canvas, buf, size);
  metaEl.textContent = `TEST GRADIENT • ${size}×${size}`;
  simCaption.textContent = "Gradient test pattern (offline / diagnostic mode).";
  resetInspector("Gradient test mode");
}

function decodeBase64Uint8(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i);
  }
  return arr;
}

function decodeBase64Float32(b64) {
  return new Float32Array(decodeBase64Uint8(b64).buffer);
}

function renderTissueTable(tissues, field) {
  const activeId = PATHOLOGY_IDS[pathologySelect.value];
  const present = currentLabels ? new Set(currentLabels) : null;
  tissueFieldLabel.textContent = field;
  tissueTableBody.innerHTML = Object.keys(tissues)
    .map(Number)
    .filter((id) => (present ? present.has(id) : id < 23 || id === activeId))
    .sort((a, b) => a - b)
    .map((id) => {
      const t = tissues[String(id)];
      return `<tr>
        <td>${id}</td>
        <td>${t.name}</td>
        <td>${t.T1}</td>
        <td>${t.T2}</td>
        <td>${t.PD.toFixed(2)}</td>
      </tr>`;
    })
    .join("");
}

function resetInspector(labelText) {
  inspXY.textContent = "--";
  inspName.textContent = labelText;
  inspId.textContent = "--";
  inspT12.textContent = "--";
  inspT2Star.textContent = "--";
  inspPd.textContent = "--";
  inspAdc.textContent = "--";
  inspSig.textContent = "--";
}

function formatScanTime(sec) {
  if (sec < 60) return `${sec.toFixed(1)} s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

function renderMetrics(m) {
  if (!m) {
    metricTime.textContent = "--";
    metricContrast.textContent = "--";
    metricSnr.textContent = "--";
    return;
  }
  metricTime.textContent = formatScanTime(m.scan_time_sec);
  metricContrast.textContent = m.wm_gm_contrast.toFixed(3);
  metricSnr.textContent = m.rel_snr.toFixed(1);
}

function syncSliceControls(data) {
  if (typeof data.max_slice === "number" && data.max_slice > 0) {
    sliceSlider.max = String(data.max_slice);
    sliceSlider.value = String(data.slice_idx);
    sliceVal.textContent = `${data.slice_idx} / ${data.max_slice}`;
  }
  useCenterSlice = false;
}

function formatPlaneTag(data) {
  const region = REGION_TAG[data.anatomy] || "BRAIN";
  if (data.anatomy === "phantom2d") return region;
  return `${region} ${data.orientation.toUpperCase()} ${data.slice_idx}/${data.max_slice}`;
}

function evalTissueSignal(t, seq, tr, te, fa, ti, bval) {
  if (seq === "GRE") {
    const a = (fa * Math.PI) / 180;
    const e1 = Math.exp(-tr / t.T1);
    const denom = 1 - Math.cos(a) * e1;
    if (Math.abs(denom) < 1e-12) return 0;
    return ((t.PD * Math.sin(a) * (1 - e1)) / denom) * Math.exp(-te / t.T2_star);
  }
  if (seq === "BSSFP") {
    const a = (fa * Math.PI) / 180;
    const e1 = Math.exp(-tr / Math.max(t.T1, 1e-6));
    const e2 = Math.exp(-tr / Math.max(t.T2, 1e-6));
    const denom = 1 - (e1 - e2) * Math.cos(a) - e1 * e2;
    if (Math.abs(denom) < 1e-9) return 0;
    return ((t.PD * Math.sin(a) * (1 - e1)) / denom) * Math.exp(-te / Math.max(t.T2, 1e-6));
  }
  if (seq === "IR") {
    return t.PD * Math.abs(1 - 2 * Math.exp(-ti / t.T1) + Math.exp(-tr / t.T1)) * Math.exp(-te / t.T2);
  }
  const se = t.PD * (1 - Math.exp(-tr / t.T1)) * Math.exp(-te / t.T2);
  if (seq === "DWI") {
    return se * Math.exp(-bval * (t.ADC || 0) * 1e-3);
  }
  return se;
}

function drawSignalCurve() {
  if (!currentTissues || viewSelect.value !== "simulate") return;

  const seq = seqSelect.value;
  const tr = Number(trSlider.value);
  const te = Number(teSlider.value);
  const fa = Number(faSlider.value);
  const ti = Number(tiSlider.value);
  const bval = Number(bvalSlider.value);

  let xMin = 5;
  let xMax = 200;
  let activeX = te;
  let unit = "ms";

  if (seq === "GRE" || seq === "BSSFP") {
    xMin = 5;
    xMax = 90;
    activeX = fa;
    unit = "°";
    curveAxis.hidden = true;
    curveMeta.hidden = false;
    curveMeta.textContent = seq === "BSSFP" ? "bSSFP vs Flip Angle" : "Signal vs Flip Angle";
  } else if (seq === "IR") {
    xMin = 50;
    xMax = 3500;
    activeX = ti;
    curveAxis.hidden = true;
    curveMeta.hidden = false;
    curveMeta.textContent = "Signal vs TI";
  } else if (seq === "DWI") {
    xMin = 0;
    xMax = 2000;
    activeX = bval;
    unit = "s/mm²";
    curveAxis.hidden = true;
    curveMeta.hidden = false;
    curveMeta.textContent = "DWI Signal vs b-value";
  } else if (curveAxis.value === "tr") {
    xMin = 20;
    xMax = 9000;
    activeX = tr;
    curveAxis.hidden = false;
    curveMeta.hidden = true;
  } else {
    curveAxis.hidden = false;
    curveMeta.hidden = true;
  }

  const cs = getComputedStyle(document.documentElement);
  const bg = cs.getPropertyValue("--bg-viewport").trim();
  const grid = cs.getPropertyValue("--border-subtle").trim();
  const muted = cs.getPropertyValue("--text-muted").trim();
  const cWm = cs.getPropertyValue("--text-primary").trim();
  const cGm = cs.getPropertyValue("--accent-cyan").trim();
  const cCsf = cs.getPropertyValue("--text-secondary").trim();
  const cMark = cs.getPropertyValue("--accent-indigo").trim();

  const w = curveCanvas.width;
  const h = curveCanvas.height;
  const pad = { left: 36, right: 16, top: 24, bottom: 26 };
  const pw = w - pad.left - pad.right;
  const ph = h - pad.top - pad.bottom;

  curveCtx.fillStyle = bg;
  curveCtx.fillRect(0, 0, w, h);

  curveCtx.strokeStyle = grid;
  curveCtx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (ph * i) / 4;
    curveCtx.beginPath();
    curveCtx.moveTo(pad.left, y);
    curveCtx.lineTo(w - pad.right, y);
    curveCtx.stroke();
  }

  const curves = [
    { id: "3", name: "WM", color: cWm, dash: [] },
    { id: "2", name: "GM", color: cGm, dash: [] },
    { id: "1", name: "CSF", color: cCsf, dash: [5, 4] },
  ];

  const isSeLike = seq === "SE" || seq === "FSE";
  const steps = 100;
  for (const item of curves) {
    const tissue = currentTissues[item.id];
    if (!tissue) continue;
    curveCtx.strokeStyle = item.color;
    curveCtx.lineWidth = 2;
    curveCtx.setLineDash(item.dash);
    curveCtx.beginPath();

    for (let i = 0; i <= steps; i++) {
      const xVal = xMin + ((xMax - xMin) * i) / steps;
      const pTr = isSeLike && curveAxis.value === "tr" ? xVal : tr;
      const pTe = isSeLike && curveAxis.value === "te" ? xVal : te;
      const pFa = seq === "GRE" || seq === "BSSFP" ? xVal : fa;
      const pTi = seq === "IR" ? xVal : ti;
      const pBval = seq === "DWI" ? xVal : bval;
      const sig = Math.min(1, Math.max(0, evalTissueSignal(tissue, seq, pTr, pTe, pFa, pTi, pBval)));
      const px = pad.left + (pw * i) / steps;
      const py = pad.top + ph * (1 - sig);
      if (i === 0) curveCtx.moveTo(px, py);
      else curveCtx.lineTo(px, py);
    }
    curveCtx.stroke();
  }
  curveCtx.setLineDash([]);

  const rawMarkX = pad.left + ((activeX - xMin) / (xMax - xMin)) * pw;
  const markX = Math.max(pad.left, Math.min(pad.left + pw, rawMarkX));
  curveCtx.strokeStyle = cMark;
  curveCtx.lineWidth = 1.5;
  curveCtx.setLineDash([4, 3]);
  curveCtx.beginPath();
  curveCtx.moveTo(markX, pad.top);
  curveCtx.lineTo(markX, pad.top + ph);
  curveCtx.stroke();
  curveCtx.setLineDash([]);

  curveCtx.fillStyle = muted;
  curveCtx.font = "11px monospace";
  curveCtx.fillText("1.0", 8, pad.top + 4);
  curveCtx.fillText("0.0", 8, pad.top + ph);
  curveCtx.fillText(`${xMin} ${unit}`, pad.left, h - 7);
  const maxTxt = `${xMax} ${unit}`;
  curveCtx.fillText(maxTxt, w - pad.right - curveCtx.measureText(maxTxt).width, h - 7);

  let lx = pad.left;
  for (const item of curves) {
    curveCtx.fillStyle = item.color;
    curveCtx.fillText(item.name, lx, 14);
    lx += 36;
  }
}

function syncParamLabels() {
  const isGradient = viewSelect.value === "gradient";
  const is3d = anatomySelect.value !== "phantom2d";
  const isBrain = anatomySelect.value === "brain3d" || anatomySelect.value === "phantom2d";
  const seq = seqSelect.value;

  anatomyControls.hidden = isGradient;
  orientField.hidden = isGradient || !is3d;
  pathologyField.hidden = isGradient || !isBrain;
  sliceGroup.hidden = isGradient || !is3d;
  viewportTools.hidden = isGradient;
  wlControls.hidden = isGradient;
  overlayBtn.hidden = viewSelect.value !== "simulate";
  wlWindowVal.textContent = windowWidth.toFixed(2);
  wlLevelVal.textContent = windowLevel.toFixed(2);

  sliceVal.textContent = `${sliceSlider.value} / ${sliceSlider.max}`;
  trVal.textContent = `${trSlider.value} ms`;
  teVal.textContent = `${teSlider.value} ms`;
  faVal.textContent = `${faSlider.value}°`;
  tiVal.textContent = `${tiSlider.value} ms`;
  etlVal.textContent = etlSlider.value;
  bvalVal.textContent = `${bvalSlider.value} s/mm²`;
  noiseVal.textContent = Number(noiseSlider.value) === 0 ? "0 (Off)" : noiseSlider.value;
  fovVal.textContent = `${fovSlider.value}%`;
  motionVal.textContent = Number(motionSlider.value) === 0 ? "0 (Off)" : motionSlider.value;
  bwSelect.disabled = chemSelect.value !== "on";
  faGroup.hidden = seq !== "GRE" && seq !== "BSSFP";
  tiGroup.hidden = seq !== "IR";
  etlGroup.hidden = seq !== "FSE";
  dwimodeField.hidden = seq !== "DWI";
  bvalGroup.hidden = seq !== "DWI" || dwimodeSelect.value !== "dwi";
}

async function detectEngine() {
  if (engineMode) return engineMode;
  if (engineDetectPromise) return engineDetectPromise;

  engineDetectPromise = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 700);
    try {
      const res = await fetch(`${ENGINE_URL}/api/engine/health`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        engineMode = "http";
        return engineMode;
      }
    } catch (err) {
      clearTimeout(timer);
    }
    engineMode = "pyodide";
    return engineMode;
  })();

  return engineDetectPromise;
}

function ensureWorker() {
  if (pyWorker) return pyWorker;
  pyWorker = new Worker("engine-worker.js");
  pyWorker.onmessage = (e) => {
    const msg = e.data;
    if (msg.type === "progress") {
      statusEl.className = "sim-status";
      statusEl.textContent = msg.msg;
      return;
    }
    if (msg.type === "ready") return;
    const pending = workerPending.get(msg.id);
    if (!pending) return;
    workerPending.delete(msg.id);
    if (msg.error) pending.reject(new Error(msg.error));
    else pending.resolve(msg.result);
  };
  pyWorker.onerror = (err) => {
    for (const pending of workerPending.values()) {
      pending.reject(new Error(err.message || "Pyodide worker failed"));
    }
    workerPending.clear();
  };
  return pyWorker;
}

async function callEngine(kind, payload) {
  const mode = await detectEngine();
  if (mode === "http") {
    const qs = new URLSearchParams(payload).toString();
    const res = await fetch(`${ENGINE_URL}/api/engine/${kind}?${qs}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  const worker = ensureWorker();
  const id = ++workerSeq;
  return new Promise((resolve, reject) => {
    workerPending.set(id, { resolve, reject });
    worker.postMessage({ id, type: kind, payload });
  });
}

function currentAnatomyPayload() {
  return {
    size: 256,
    field: fieldSelect.value,
    anatomy: anatomySelect.value,
    pathology: pathologySelect.value,
    orientation: orientSelect.value,
    slice: useCenterSlice ? -1 : Number(sliceSlider.value),
  };
}

async function loadSimulation() {
  const req = ++requestId;
  const seq = seqSelect.value;
  statusEl.className = "sim-status";
  statusEl.textContent =
    engineMode === "pyodide"
      ? `Simulating ${seq} in browser (Pyodide)...`
      : `Simulating ${seq} on Python engine...`;

  try {
    const payload = {
      ...currentAnatomyPayload(),
      sequence: seq,
      TR: trSlider.value,
      TE: teSlider.value,
      FA: faSlider.value,
      TI: tiSlider.value,
      etl: etlSlider.value,
      bval: bvalSlider.value,
      dwimode: dwimodeSelect.value,
      gd: gdSelect.value,
      fatsat: fatsatSelect.value,
      matrix: matrixSelect.value,
      kmask: kmaskSelect.value,
      kfilter: kfilterSelect.value,
      nex: nexSelect.value,
      noise: noiseSlider.value,
      fov: fovSlider.value,
      motion: motionSlider.value,
      chem: chemSelect.value,
      bw: bwSelect.value,
    };
    const data = await callEngine("simulate", payload);
    if (req !== requestId) return;

    currentSize = data.size;
    currentTissues = data.tissues;
    currentLabels = decodeBase64Uint8(data.labels);
    currentSignal = decodeBase64Float32(data.signal);
    currentDisplayValues = currentSignal;
    currentOrientation = data.orientation || "axial";

    syncSliceControls(data);
    redrawMainViewport();
    if (data.kspace) {
      renderFloatToCanvas(kspaceCanvas, decodeBase64Float32(data.kspace), currentSize);
      const maskTag = data.kmask !== "full" ? ` • ${data.kmask.toUpperCase()}` : "";
      kspaceMeta.textContent = `LOG |K| • ${data.matrix}×${data.matrix}${maskTag}`;
    }
    renderTissueTable(currentTissues, data.field);
    renderMetrics(data.metrics);
    drawSignalCurve();

    const planeTag = formatPlaneTag(data);
    if (data.sequence === "GRE") {
      metaEl.textContent = `${data.field} • ${planeTag} • GRE • TR ${data.TR} • TE ${data.TE} • FA ${data.FA}°`;
    } else if (data.sequence === "BSSFP") {
      metaEl.textContent = `${data.field} • ${planeTag} • bSSFP • TR ${data.TR} • TE ${data.TE} • FA ${data.FA}°`;
    } else if (data.sequence === "FSE") {
      metaEl.textContent = `${data.field} • ${planeTag} • FSE • ETL ${data.etl} • TR ${data.TR} • TE ${data.TE} ms`;
    } else if (data.sequence === "IR") {
      metaEl.textContent = `${data.field} • ${planeTag} • IR • TR ${data.TR} • TE ${data.TE} • TI ${data.TI} ms`;
    } else if (data.sequence === "DWI") {
      metaEl.textContent =
        data.dwi_mode === "adc"
          ? `${data.field} • ${planeTag} • ADC MAP`
          : `${data.field} • ${planeTag} • DWI • b=${data.bval} s/mm²`;
    } else {
      metaEl.textContent = `${data.field} • ${planeTag} • SE • TR ${data.TR} • TE ${data.TE} ms`;
    }
    if (data.gd_dose > 0) {
      metaEl.textContent += " • +Gd";
    }
    if (data.fatsat === "on") {
      metaEl.textContent += " • FatSat";
    }
    if (data.chem === "on") {
      metaEl.textContent += ` • Shift ${data.chem_shift_px} px`;
    }

    statusEl.className = "sim-status is-online";
    statusEl.textContent = `Engine ready (${data.source})`;
    resetInspector("Hover canvas");
  } catch (err) {
    if (req !== requestId) return;
    statusEl.className = "sim-status is-offline";
    statusEl.textContent = "Engine offline — run python engine/api.py or serve repo root with npx serve .";
    renderTestGradient();
  }
}

async function loadPhantom() {
  const req = ++requestId;
  currentSignal = null;
  statusEl.className = "sim-status";
  statusEl.textContent =
    engineMode === "pyodide"
      ? "Loading phantom in browser (Pyodide)..."
      : "Loading phantom from Python engine...";

  try {
    const data = await callEngine("phantom", currentAnatomyPayload());
    if (req !== requestId) return;

    currentSize = data.size;
    currentTissues = data.tissues;
    currentLabels = decodeBase64Uint8(data.labels);

    const shades = new Float32Array(currentLabels.length);
    for (let i = 0; i < currentLabels.length; i++) {
      shades[i] = LABEL_SHADES[currentLabels[i]] ?? 128;
    }

    syncSliceControls(data);
    currentDisplayValues = shades;
    currentOrientation = data.orientation || "axial";
    redrawMainViewport();
    renderTissueTable(currentTissues, data.field);
    metaEl.textContent = `${data.field} • ${formatPlaneTag(data)} • LABELS`;
    statusEl.className = "sim-status is-online";
    statusEl.textContent = `Engine ready (${data.source})`;
    resetInspector("Hover canvas");
  } catch (err) {
    if (req !== requestId) return;
    statusEl.className = "sim-status is-offline";
    statusEl.textContent = "Engine offline — run python engine/api.py or serve repo root with npx serve .";
    renderTestGradient();
  }
}

function loadActiveView() {
  if (viewSelect.value === "simulate") loadSimulation();
  else if (viewSelect.value === "phantom") loadPhantom();
}

function refreshView() {
  const isSim = viewSelect.value === "simulate";
  seControls.hidden = !isSim;
  kspaceCard.hidden = !isSim;
  curveCard.hidden = !isSim;
  if (!isSim) renderMetrics(null);
  syncParamLabels();
  if (viewSelect.value === "gradient") {
    requestId++;
    renderTestGradient();
  } else {
    loadActiveView();
  }
}

function scheduleSimulation() {
  syncParamLabels();
  if (viewSelect.value !== "simulate") return;
  drawSignalCurve();
  clearTimeout(seTimer);
  seTimer = setTimeout(loadSimulation, 40);
}

function scheduleSliceChange() {
  useCenterSlice = false;
  syncParamLabels();
  if (viewSelect.value === "gradient") return;
  clearTimeout(seTimer);
  seTimer = setTimeout(loadActiveView, 30);
}

function canvasPixelCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(currentSize - 1, Math.floor(((e.clientX - rect.left) / rect.width) * currentSize))),
    y: Math.max(0, Math.min(currentSize - 1, Math.floor(((e.clientY - rect.top) / rect.height) * currentSize))),
  };
}

function resetWindowLevel() {
  windowWidth = 1.0;
  windowLevel = 0.5;
  wlWindow.value = "1.0";
  wlLevel.value = "0.5";
  syncParamLabels();
  redrawMainViewport();
}

canvas.addEventListener("mousedown", (e) => {
  if (!roiMode || !currentDisplayValues || viewSelect.value === "gradient") return;
  const pt = canvasPixelCoords(e);
  roiDragStart = pt;
  roiBox = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y };
  redrawMainViewport();
});

window.addEventListener("mouseup", () => {
  roiDragStart = null;
});

canvas.addEventListener("dblclick", resetWindowLevel);

canvas.addEventListener("mousemove", (e) => {
  const pt = canvasPixelCoords(e);
  if (roiMode && roiDragStart) {
    roiBox = { x0: roiDragStart.x, y0: roiDragStart.y, x1: pt.x, y1: pt.y };
    redrawMainViewport();
  }
  if (!currentLabels || !currentTissues) return;
  const idx = pt.y * currentSize + pt.x;
  const label = currentLabels[idx];
  const info = currentTissues[String(label)];
  if (!info) return;

  inspXY.textContent = `(${pt.x}, ${pt.y})`;
  inspName.textContent = info.name;
  inspId.textContent = String(label);
  inspT12.textContent = `${info.T1} / ${info.T2} ms`;
  inspT2Star.textContent = `${info.T2_star} ms`;
  inspPd.textContent = info.PD.toFixed(2);
  inspAdc.textContent = info.ADC != null ? `${info.ADC.toFixed(2)} ×10⁻³` : "--";
  inspSig.textContent = currentSignal ? currentSignal[idx].toFixed(3) : "--";
});

canvas.addEventListener("mouseleave", () => {
  resetInspector(currentLabels ? "Hover canvas" : "Gradient test mode");
});

canvas.addEventListener(
  "wheel",
  (e) => {
    if (viewSelect.value === "gradient" || anatomySelect.value === "phantom2d") return;
    e.preventDefault();
    const max = Number(sliceSlider.max) || 0;
    const step = e.deltaY < 0 ? 1 : -1;
    const next = Math.max(0, Math.min(max, Number(sliceSlider.value) + step));
    if (next === Number(sliceSlider.value)) return;
    sliceSlider.value = String(next);
    scheduleSliceChange();
  },
  { passive: false }
);

overlayBtn.addEventListener("click", () => {
  showOverlay = !showOverlay;
  overlayBtn.classList.toggle("is-active", showOverlay);
  redrawMainViewport();
});

roiBtn.addEventListener("click", () => {
  roiMode = !roiMode;
  roiBtn.classList.toggle("is-active", roiMode);
  if (!roiMode) {
    roiBox = null;
    roiDragStart = null;
    redrawMainViewport();
  }
});

compareBtn.addEventListener("click", () => {
  if (!compareCard.hidden) {
    compareCard.hidden = true;
    compareBtn.classList.remove("is-active");
    compareBtn.textContent = "Pin A (Compare)";
    return;
  }
  compareCanvas.width = canvas.width;
  compareCanvas.height = canvas.height;
  compareCanvas.getContext("2d").drawImage(canvas, 0, 0);
  compareMeta.textContent = metaEl.textContent;
  compareCard.hidden = false;
  compareBtn.classList.add("is-active");
  compareBtn.textContent = "Clear A";
});

wlResetBtn.addEventListener("click", resetWindowLevel);

wlWindow.addEventListener("input", () => {
  windowWidth = Number(wlWindow.value);
  syncParamLabels();
  redrawMainViewport();
});

wlLevel.addEventListener("input", () => {
  windowLevel = Number(wlLevel.value);
  syncParamLabels();
  redrawMainViewport();
});

viewSelect.addEventListener("change", refreshView);
fieldSelect.addEventListener("change", refreshView);
anatomySelect.addEventListener("change", () => {
  orientSelect.value = DEFAULT_ORIENT[anatomySelect.value] || "axial";
  useCenterSlice = true;
  refreshView();
});
orientSelect.addEventListener("change", () => {
  useCenterSlice = true;
  refreshView();
});
pathologySelect.addEventListener("change", loadActiveView);
gdSelect.addEventListener("change", () => {
  if (viewSelect.value === "simulate") loadSimulation();
});
fatsatSelect.addEventListener("change", () => {
  if (viewSelect.value === "simulate") loadSimulation();
});
sliceSlider.addEventListener("input", scheduleSliceChange);
matrixSelect.addEventListener("change", () => {
  if (viewSelect.value === "simulate") loadSimulation();
});
kmaskSelect.addEventListener("change", () => {
  if (viewSelect.value === "simulate") loadSimulation();
});
kfilterSelect.addEventListener("change", () => {
  if (viewSelect.value === "simulate") loadSimulation();
});
nexSelect.addEventListener("change", () => {
  if (viewSelect.value === "simulate") loadSimulation();
});
chemSelect.addEventListener("change", () => {
  syncParamLabels();
  if (viewSelect.value === "simulate") loadSimulation();
});
bwSelect.addEventListener("change", () => {
  if (viewSelect.value === "simulate") loadSimulation();
});
curveAxis.addEventListener("change", drawSignalCurve);
seqSelect.addEventListener("change", () => {
  syncParamLabels();
  if (viewSelect.value === "simulate") loadSimulation();
});
trSlider.addEventListener("input", scheduleSimulation);
teSlider.addEventListener("input", scheduleSimulation);
faSlider.addEventListener("input", scheduleSimulation);
tiSlider.addEventListener("input", scheduleSimulation);
etlSlider.addEventListener("input", scheduleSimulation);
bvalSlider.addEventListener("input", scheduleSimulation);
dwimodeSelect.addEventListener("change", () => {
  syncParamLabels();
  if (viewSelect.value === "simulate") loadSimulation();
});
noiseSlider.addEventListener("input", scheduleSimulation);
fovSlider.addEventListener("input", scheduleSimulation);
motionSlider.addEventListener("input", scheduleSimulation);

presetButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    seqSelect.value = btn.dataset.seq;
    trSlider.value = btn.dataset.tr;
    teSlider.value = btn.dataset.te;
    if (btn.dataset.fa) faSlider.value = btn.dataset.fa;
    if (btn.dataset.ti) tiSlider.value = btn.dataset.ti;
    if (btn.dataset.etl) etlSlider.value = btn.dataset.etl;
    if (btn.dataset.bval) bvalSlider.value = btn.dataset.bval;
    if (btn.dataset.dwimode) dwimodeSelect.value = btn.dataset.dwimode;
    syncParamLabels();
    loadSimulation();
  });
});

refreshView();
