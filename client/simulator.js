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
const copyLinkBtn = document.getElementById("copy-link-btn");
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
const psdCard = document.getElementById("psd-card");
const psdCanvas = document.getElementById("psd-canvas");
const psdMeta = document.getElementById("psd-meta");
const localizerCard = document.getElementById("localizer-card");
const scoutTabs = document.querySelectorAll(".sim-scout-tab");
const scoutCanvases = {
  axial: document.getElementById("scout-axial"),
  coronal: document.getElementById("scout-coronal"),
  sagittal: document.getElementById("scout-sagittal"),
};
const scoutVals = {
  axial: document.getElementById("scout-val-axial"),
  coronal: document.getElementById("scout-val-coronal"),
  sagittal: document.getElementById("scout-val-sagittal"),
};
const metricTime = document.getElementById("metric-time");
const metricContrast = document.getElementById("metric-contrast");
const metricSnr = document.getElementById("metric-snr");
const metaEl = document.getElementById("sim-meta");
const statusEl = document.getElementById("engine-status");
const simContextBar = document.getElementById("sim-context-bar");
const simDrawer = document.getElementById("sim-drawer");
const simTabBtns = document.querySelectorAll("[data-sim-tab]");
const simTabPanes = document.querySelectorAll("[data-sim-pane]");
const simOnlyBlocks = document.querySelectorAll(".sim-sim-only");
const simOnlyNotes = document.querySelectorAll("[data-sim-note]");
const panelToggleBtns = document.querySelectorAll("[data-panel]");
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
const dixonmodeField = document.getElementById("dixonmode-field");
const qmrimodeField = document.getElementById("qmrimode-field");
const bvalGroup = document.getElementById("bval-group");
const faSlider = document.getElementById("fa-slider");
const tiSlider = document.getElementById("ti-slider");
const etlSlider = document.getElementById("etl-slider");
const dwimodeSelect = document.getElementById("dwimode-select");
const dixonmodeSelect = document.getElementById("dixonmode-select");
const qmrimodeSelect = document.getElementById("qmrimode-select");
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
const accelSelect = document.getElementById("accel-select");
const accelMethodSelect = document.getElementById("accel-method-select");
const pfSelect = document.getElementById("pf-select");
const nexSelect = document.getElementById("nex-select");
const noiseSlider = document.getElementById("noise-slider");
const fovSlider = document.getElementById("fov-slider");
const motionSlider = document.getElementById("motion-slider");
const b0Slider = document.getElementById("b0-slider");
const chemSelect = document.getElementById("chem-select");
const bwSelect = document.getElementById("bw-select");
const noiseVal = document.getElementById("noise-val");
const fovVal = document.getElementById("fov-val");
const motionVal = document.getElementById("motion-val");
const b0Val = document.getElementById("b0-val");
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
const mathBox = document.getElementById("math-box");
const mathSeq = document.getElementById("math-seq");
const mathFormula = document.getElementById("math-formula");
const mathEval = document.getElementById("math-eval");

const URL_DEFAULTS = {
  view: "simulate",
  field: "3T",
  anatomy: "brain3d",
  orient: "axial",
  pathology: "none",
  seq: "SE",
  TR: "500",
  TE: "15",
  FA: "30",
  TI: "2550",
  etl: "16",
  bval: "1000",
  dwimode: "dwi",
  dixonmode: "water",
  qmrimode: "t1_map",
  gd: "0",
  fatsat: "off",
  matrix: "256",
  kmask: "full",
  kfilter: "none",
  accel: "1",
  accel_method: "SENSE",
  pf: "full",
  nex: "1",
  noise: "0",
  fov: "100",
  motion: "0",
  b0: "0",
  chem: "off",
  bw: "32",
};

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
let wlDrag = null;
let windowWidth = 1.0;
let windowLevel = 0.5;
const openPanels = { localizer: false, kspace: false, curve: false, psd: false };
let engineMode = null;
let engineDetectPromise = null;
let pyWorker = null;
let workerSeq = 0;
const workerPending = new Map();
const scoutState = {
  anatomy: null,
  size: 128,
  shape: [181, 217, 181],
  coords: { axial: 90, coronal: 108, sagittal: 90 },
  images: {},
  boxes: {},
};
let scoutDragPlane = null;
let scoutTimer = null;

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
  window.EngineSplash?.hide();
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
  renderMathEquation();
}

function getFormulaMeta() {
  const seq = seqSelect.value;
  if (seq === "GRE") {
    return {
      tag: "GRE",
      formula: "S = PD · sin(α) · (1 − e^(−TR/T1)) / (1 − cos(α)·e^(−TR/T1)) · e^(−TE/T2*)",
    };
  }
  if (seq === "BSSFP") {
    return {
      tag: "bSSFP",
      formula: "S = PD · sin(α) · (1 − E1) / (1 − (E1 − E2)·cos(α) − E1·E2) · e^(−TE/T2)",
    };
  }
  if (seq === "IR") {
    return {
      tag: "IR",
      formula: "S = PD · |1 − 2·e^(−TI/T1) + e^(−TR/T1)| · e^(−TE/T2)",
    };
  }
  if (seq === "DWI") {
    if (dwimodeSelect.value === "adc") {
      return { tag: "ADC Map", formula: "ADC = −ln(S(b) / S₀) / b  (×10⁻³ mm²/s)" };
    }
    return { tag: "DWI", formula: "S = S_SE(TR, TE) · e^(−b · ADC)" };
  }
  if (seq === "DIXON") {
    const dm = dixonmodeSelect.value;
    if (dm === "in_phase") return { tag: "Dixon IP", formula: "S_IP = |W + F|" };
    if (dm === "opposed_phase") return { tag: "Dixon OP", formula: "S_OP = |W − F|" };
    if (dm === "fat_fraction") return { tag: "Fat Fraction", formula: "FF = F / (W + F) × 100%" };
    if (dm === "fat") return { tag: "Dixon Fat", formula: "F = (S_IP − S_OP) / 2" };
    return { tag: "Dixon Water", formula: "W = (S_IP + S_OP) / 2" };
  }
  if (seq === "QMRI") {
    if (qmrimodeSelect.value === "t2_map") {
      return { tag: "T2 Map", formula: "ln S(TE) = ln S₀ − TE / T2  (ms)" };
    }
    return { tag: "T1 Map (VFA)", formula: "S/sin(α) = E1 · S/tan(α) + M₀(1 − E1),  T1 = −TR / ln(E1)" };
  }
  if (seq === "FSE") {
    return {
      tag: `FSE (ETL ${etlSlider.value})`,
      formula: "S = PD · (1 − e^(−TR/T1)) · e^(−TE/T2)",
    };
  }
  return { tag: "SE", formula: "S = PD · (1 − e^(−TR/T1)) · e^(−TE/T2)" };
}

function renderMathEquation(info = null, label = null) {
  const isSim = viewSelect.value === "simulate";
  mathBox.hidden = !isSim;
  if (!isSim) return;

  const { tag, formula } = getFormulaMeta();
  mathSeq.textContent = tag;
  mathFormula.textContent = formula;

  if (!info) {
    mathEval.textContent = "Hover over a tissue pixel to plug in values.";
    return;
  }
  if (!info.PD) {
    mathEval.textContent = `${info.name}: PD = 0 → S = 0.000`;
    return;
  }

  const seq = seqSelect.value;
  const tr = Number(trSlider.value);
  const te = Number(teSlider.value);
  const fa = Number(faSlider.value);
  const ti = Number(tiSlider.value);
  const bval = Number(bvalSlider.value);
  const t1 = Number(info.T1);
  const t2 = Number(info.T2);
  const t2s = Number(info.T2_star);
  const pd = Number(info.PD);
  const adc = Number(info.ADC || 0);
  const gdNote = Number(gdSelect.value) > 0 ? ` [+Gd T1=${t1}]` : "";
  const fatSatApplied = fatsatSelect.value === "on" && label === 4;

  if (seq === "DWI" && dwimodeSelect.value === "adc") {
    mathEval.textContent = `${info.name}: ADC = ${adc.toFixed(2)} ×10⁻³ mm²/s`;
    return;
  }
  if (seq === "QMRI") {
    if (qmrimodeSelect.value === "t2_map") {
      mathEval.textContent = `${info.name}${gdNote}: fitted T2 = ${t2.toFixed(1)} ms`;
    } else {
      mathEval.textContent = `${info.name}${gdNote}: fitted T1 = ${t1.toFixed(1)} ms`;
    }
    return;
  }
  if (seq === "DIXON") {
    const f = label === 4 ? 1.0 : label === 14 ? 0.65 : label === 7 ? 0.08 : 0.0;
    const base = evalTissueSignal(info, "GRE", tr, te, fa, ti, bval);
    const w = base * (1 - f);
    const fat = base * f;
    const dm = dixonmodeSelect.value;
    if (dm === "fat_fraction") {
      mathEval.textContent = `${info.name}: FF = ${(f * 100).toFixed(0)}% (W=${w.toFixed(3)}, F=${fat.toFixed(3)})`;
    } else if (dm === "fat") {
      mathEval.textContent = `${info.name}: F = ${fat.toFixed(3)} (fat frac ${(f * 100).toFixed(0)}%)`;
    } else if (dm === "in_phase") {
      mathEval.textContent = `${info.name}: |W + F| = ${(w + fat).toFixed(3)}`;
    } else if (dm === "opposed_phase") {
      mathEval.textContent = `${info.name}: |W − F| = ${Math.abs(w - fat).toFixed(3)}`;
    } else {
      mathEval.textContent = `${info.name}: W = ${w.toFixed(3)} (water frac ${((1 - f) * 100).toFixed(0)}%)`;
    }
    return;
  }

  let val = evalTissueSignal(info, seq, tr, te, fa, ti, bval);
  let text = "";

  if (seq === "GRE") {
    text = `S = ${pd.toFixed(2)}·sin(${fa}°)·(1−e^(−${tr}/${t1})) / (1−cos(${fa}°)·e^(−${tr}/${t1}))·e^(−${te}/${t2s})`;
  } else if (seq === "BSSFP") {
    const e1 = Math.exp(-tr / Math.max(t1, 1e-6));
    const e2 = Math.exp(-tr / Math.max(t2, 1e-6));
    text = `E1=${e1.toFixed(3)}, E2=${e2.toFixed(3)}, FA=${fa}°, TE=${te}/${t2}`;
  } else if (seq === "IR") {
    text = `S = ${pd.toFixed(2)}·|1 − 2·e^(−${ti}/${t1}) + e^(−${tr}/${t1})|·e^(−${te}/${t2})`;
  } else if (seq === "DWI") {
    const se = pd * (1 - Math.exp(-tr / t1)) * Math.exp(-te / t2);
    text = `S = ${se.toFixed(3)}·e^(−${bval}·${adc.toFixed(2)}e⁻³)`;
  } else {
    text = `S = ${pd.toFixed(2)}·(1 − e^(−${tr}/${t1}))·e^(−${te}/${t2})`;
  }

  if (fatSatApplied) {
    val *= 0.1;
    text += " × 0.1 (FatSat)";
  }
  mathEval.textContent = `${info.name}${gdNote}: ${text} = ${val.toFixed(3)}`;
}

function buildShareUrl() {
  const params = new URLSearchParams();
  const state = {
    view: viewSelect.value,
    field: fieldSelect.value,
    anatomy: anatomySelect.value,
    orient: orientSelect.value,
    pathology: pathologySelect.value,
    seq: seqSelect.value,
    TR: trSlider.value,
    TE: teSlider.value,
    FA: faSlider.value,
    TI: tiSlider.value,
    etl: etlSlider.value,
    bval: bvalSlider.value,
    dwimode: dwimodeSelect.value,
    dixonmode: dixonmodeSelect.value,
    qmrimode: qmrimodeSelect.value,
    gd: gdSelect.value,
    fatsat: fatsatSelect.value,
    matrix: matrixSelect.value,
    kmask: kmaskSelect.value,
    kfilter: kfilterSelect.value,
    accel: accelSelect.value,
    accel_method: accelMethodSelect.value,
    pf: pfSelect.value,
    nex: nexSelect.value,
    noise: noiseSlider.value,
    fov: fovSlider.value,
    motion: motionSlider.value,
    b0: b0Slider.value,
    chem: chemSelect.value,
    bw: bwSelect.value,
  };

  const defaultOrient = DEFAULT_ORIENT[state.anatomy] || "axial";
  for (const [key, val] of Object.entries(state)) {
    const def = key === "orient" ? defaultOrient : URL_DEFAULTS[key];
    if (val !== def) params.set(key, val);
  }
  if (state.anatomy !== "phantom2d" && !useCenterSlice) {
    params.set("slice", sliceSlider.value);
  }

  const base = window.location.href.split("?")[0].split("#")[0];
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

function applyUrlState() {
  const qs = new URLSearchParams(window.location.search);
  if (!qs.toString()) return;

  const setSelect = (el, val) => {
    if (val == null) return;
    if ([...el.options].some((o) => o.value === val)) el.value = val;
  };
  const setSlider = (el, val) => {
    if (val == null || val === "") return;
    const n = Number(val);
    if (!Number.isFinite(n)) return;
    const lo = Number(el.min);
    const hi = Number(el.max);
    el.value = String(Math.max(lo, Math.min(hi, n)));
  };

  const presetName = qs.get("preset");
  if (presetName) {
    const target = presetName.trim().toLowerCase();
    for (const btn of presetButtons) {
      if (btn.textContent.trim().toLowerCase() === target) {
        seqSelect.value = btn.dataset.seq;
        trSlider.value = btn.dataset.tr;
        teSlider.value = btn.dataset.te;
        if (btn.dataset.fa) faSlider.value = btn.dataset.fa;
        if (btn.dataset.ti) tiSlider.value = btn.dataset.ti;
        if (btn.dataset.etl) etlSlider.value = btn.dataset.etl;
        if (btn.dataset.bval) bvalSlider.value = btn.dataset.bval;
        if (btn.dataset.dwimode) dwimodeSelect.value = btn.dataset.dwimode;
        if (btn.dataset.dixonmode) dixonmodeSelect.value = btn.dataset.dixonmode;
        if (btn.dataset.qmrimode) qmrimodeSelect.value = btn.dataset.qmrimode;
        presetButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        break;
      }
    }
  }

  setSelect(viewSelect, qs.get("view"));
  setSelect(fieldSelect, qs.get("field"));
  setSelect(anatomySelect, qs.get("anatomy"));
  if (qs.has("anatomy") && !qs.has("orient")) {
    orientSelect.value = DEFAULT_ORIENT[anatomySelect.value] || "axial";
  }
  setSelect(orientSelect, qs.get("orient"));
  setSelect(pathologySelect, qs.get("pathology"));
  setSelect(seqSelect, qs.get("seq"));
  setSlider(trSlider, qs.get("TR"));
  setSlider(teSlider, qs.get("TE"));
  setSlider(faSlider, qs.get("FA"));
  setSlider(tiSlider, qs.get("TI"));
  setSlider(etlSlider, qs.get("etl"));
  setSlider(bvalSlider, qs.get("bval"));
  setSelect(dwimodeSelect, qs.get("dwimode"));
  setSelect(dixonmodeSelect, qs.get("dixonmode"));
  setSelect(qmrimodeSelect, qs.get("qmrimode"));
  setSelect(gdSelect, qs.get("gd"));
  setSelect(fatsatSelect, qs.get("fatsat"));
  setSelect(matrixSelect, qs.get("matrix"));
  setSelect(kmaskSelect, qs.get("kmask"));
  setSelect(kfilterSelect, qs.get("kfilter"));
  setSelect(accelSelect, qs.get("accel"));
  setSelect(accelMethodSelect, qs.get("accel_method"));
  setSelect(pfSelect, qs.get("pf"));
  setSelect(nexSelect, qs.get("nex"));
  setSlider(noiseSlider, qs.get("noise"));
  setSlider(fovSlider, qs.get("fov"));
  setSlider(motionSlider, qs.get("motion"));
  setSlider(b0Slider, qs.get("b0"));
  setSelect(chemSelect, qs.get("chem"));
  setSelect(bwSelect, qs.get("bw"));

  const rawSlice = qs.get("slice");
  if (rawSlice !== null && rawSlice !== "") {
    const n = Math.floor(Number(rawSlice));
    if (Number.isFinite(n) && n >= 0) {
      sliceSlider.max = String(Math.max(Number(sliceSlider.max), n));
      sliceSlider.value = String(n);
      useCenterSlice = false;
    }
  }

  const from = qs.get("from");
  if (simContextBar && from === "course") {
    const lessonId = qs.get("lesson") || "";
    if (/^[0-9.]+$/.test(lessonId)) {
      simContextBar.textContent = "";
      const label = document.createElement("span");
      label.textContent = `Loaded from Lesson ${lessonId}`;
      const back = document.createElement("a");
      back.href = `course.html?lesson=${encodeURIComponent(lessonId)}`;
      back.textContent = "← Back to Lesson";
      simContextBar.append(label, back);
      simContextBar.hidden = false;
    }
  } else if (simContextBar && from === "quiz") {
    const allowedTopics = ["all", "weighting", "ir", "diffusion", "artifacts"];
    const rawTopic = qs.get("topic") || "all";
    const safeTopic = allowedTopics.includes(rawTopic) ? rawTopic : "all";
    simContextBar.textContent = "";
    const label = document.createElement("span");
    label.textContent = "Loaded from Interactive Quiz";
    const back = document.createElement("a");
    back.href = `quiz-play.html?topic=${encodeURIComponent(safeTopic)}`;
    back.textContent = "← Back to Quiz";
    simContextBar.append(label, back);
    simContextBar.hidden = false;
  }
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
  if (data.anatomy && data.anatomy !== "phantom2d") {
    scoutState.coords[data.orientation] = data.slice_idx;
    if (scoutState.anatomy !== data.anatomy) {
      loadScouts(false);
    } else {
      redrawScouts();
    }
  }
}

function drawScoutPanel(plane) {
  const sc = scoutCanvases[plane];
  const img = scoutState.images[plane];
  const box = scoutState.boxes[plane];
  if (!sc || !img || !box) return;

  const size = scoutState.size;
  sc.width = size;
  sc.height = size;
  const sctx = sc.getContext("2d");
  const imgData = sctx.createImageData(size, size);
  const out = imgData.data;
  for (let i = 0; i < img.length; i++) {
    const v = img[i];
    const p = i * 4;
    out[p] = v;
    out[p + 1] = v;
    out[p + 2] = v;
    out[p + 3] = 255;
  }
  sctx.putImageData(imgData, 0, 0);

  const [nz, ny, nx] = scoutState.shape;
  const [bx, by, bw, bh] = box;
  const cz = scoutState.coords.axial;
  const cy = scoutState.coords.coronal;
  const cx = scoutState.coords.sagittal;

  let vx = 0;
  let hy = 0;
  let vPlane = "sagittal";
  let hPlane = "coronal";

  if (plane === "axial") {
    vx = (bx + (cx / Math.max(1, nx - 1)) * bw) * size;
    hy = (by + (1 - cy / Math.max(1, ny - 1)) * bh) * size;
    vPlane = "sagittal";
    hPlane = "coronal";
  } else if (plane === "coronal") {
    vx = (bx + (cx / Math.max(1, nx - 1)) * bw) * size;
    hy = (by + (1 - cz / Math.max(1, nz - 1)) * bh) * size;
    vPlane = "sagittal";
    hPlane = "axial";
  } else {
    vx = (bx + (1 - cy / Math.max(1, ny - 1)) * bw) * size;
    hy = (by + (1 - cz / Math.max(1, nz - 1)) * bh) * size;
    vPlane = "coronal";
    hPlane = "axial";
  }

  const cs = getComputedStyle(document.documentElement);
  const cActive = cs.getPropertyValue("--accent-cyan").trim();
  const cOther = cs.getPropertyValue("--text-muted").trim();
  const activeOrient = orientSelect.value;

  const drawLine = (x0, y0, x1, y1, isActive) => {
    sctx.save();
    sctx.strokeStyle = isActive ? cActive : cOther;
    sctx.lineWidth = isActive ? 1.5 : 1;
    sctx.setLineDash(isActive ? [] : [3, 3]);
    sctx.beginPath();
    sctx.moveTo(x0, y0);
    sctx.lineTo(x1, y1);
    sctx.stroke();
    sctx.restore();
  };

  drawLine(vx, 0, vx, size, activeOrient === vPlane);
  drawLine(0, hy, size, hy, activeOrient === hPlane);
}

function redrawScouts() {
  const [nz, ny, nx] = scoutState.shape;
  const maxes = { axial: nz - 1, coronal: ny - 1, sagittal: nx - 1 };
  const activeOrient = orientSelect.value;

  for (const plane of ["axial", "coronal", "sagittal"]) {
    drawScoutPanel(plane);
    if (scoutVals[plane]) {
      scoutVals[plane].textContent = `${scoutState.coords[plane]}/${maxes[plane]}`;
    }
  }
  scoutTabs.forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.plane === activeOrient);
  });
}

async function loadScouts(resetCoords = false) {
  const canShow =
    openPanels.localizer &&
    viewSelect.value !== "gradient" &&
    anatomySelect.value !== "phantom2d";
  syncDrawerPanels();
  if (!canShow) return;

  const anatomy = anatomySelect.value;
  const changing = resetCoords || scoutState.anatomy !== anatomy;
  const payload = {
    anatomy,
    size: 128,
    z: changing ? -1 : scoutState.coords.axial,
    y: changing ? -1 : scoutState.coords.coronal,
    x: changing ? -1 : scoutState.coords.sagittal,
  };
  if (!changing && !useCenterSlice) {
    const active = orientSelect.value;
    if (active === "axial") payload.z = Number(sliceSlider.value);
    else if (active === "coronal") payload.y = Number(sliceSlider.value);
    else payload.x = Number(sliceSlider.value);
  }

  try {
    const data = await callEngine("scouts", payload);
    if (anatomySelect.value !== data.anatomy) return;
    scoutState.anatomy = data.anatomy;
    scoutState.size = data.size;
    scoutState.shape = data.shape;
    scoutState.coords = { ...data.coords };
    for (const plane of ["axial", "coronal", "sagittal"]) {
      scoutState.images[plane] = decodeBase64Uint8(data.planes[plane].image);
      scoutState.boxes[plane] = data.planes[plane].box;
    }
    redrawScouts();
  } catch (err) {
    /* keep previous scout images if engine call fails */
  }
}

function scheduleScoutsRefresh() {
  clearTimeout(scoutTimer);
  scoutTimer = setTimeout(() => loadScouts(false), 80);
}

function applyScoutPointer(plane, e) {
  const sc = scoutCanvases[plane];
  const box = scoutState.boxes[plane];
  if (!sc || !box) return;

  const rect = sc.getBoundingClientRect();
  const fx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const fy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  const [bx, by, bw, bh] = box;
  const nx = Math.max(0, Math.min(1, (fx - bx) / (bw || 1)));
  const ny = Math.max(0, Math.min(1, (fy - by) / (bh || 1)));
  const [nz, hY, wX] = scoutState.shape;

  if (plane === "axial") {
    scoutState.coords.sagittal = Math.round(nx * (wX - 1));
    scoutState.coords.coronal = Math.round((1 - ny) * (hY - 1));
  } else if (plane === "coronal") {
    scoutState.coords.sagittal = Math.round(nx * (wX - 1));
    scoutState.coords.axial = Math.round((1 - ny) * (nz - 1));
  } else {
    scoutState.coords.coronal = Math.round((1 - nx) * (hY - 1));
    scoutState.coords.axial = Math.round((1 - ny) * (nz - 1));
  }

  redrawScouts();
  scheduleScoutsRefresh();

  const activeOrient = orientSelect.value;
  if (activeOrient !== plane) {
    sliceSlider.value = String(scoutState.coords[activeOrient]);
    useCenterSlice = false;
    syncParamLabels();
    clearTimeout(seTimer);
    seTimer = setTimeout(loadActiveView, 30);
  }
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
  if (!currentTissues || viewSelect.value !== "simulate" || !openPanels.curve) return;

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

  if (seq === "GRE" || seq === "BSSFP" || seq === "DIXON") {
    xMin = 5;
    xMax = 90;
    activeX = fa;
    unit = "°";
    curveAxis.hidden = true;
    curveMeta.hidden = false;
    curveMeta.textContent = seq === "BSSFP" ? "bSSFP vs Flip Angle" : "Signal vs Flip Angle";
  } else if (seq === "QMRI") {
    const isT2 = qmrimodeSelect.value === "t2_map";
    xMin = isT2 ? 5 : 20;
    xMax = isT2 ? 200 : 9000;
    activeX = isT2 ? te : tr;
    curveAxis.hidden = true;
    curveMeta.hidden = false;
    curveMeta.textContent = isT2 ? "T2 Decay (Multi-Echo Fit)" : "T1 Recovery (VFA Fit)";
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
  const curveSeq = seq === "DIXON" ? "GRE" : seq === "QMRI" ? "SE" : seq;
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
      const pTr = (isSeLike && curveAxis.value === "tr") || (seq === "QMRI" && qmrimodeSelect.value !== "t2_map") ? xVal : tr;
      const pTe = (isSeLike && curveAxis.value === "te") || (seq === "QMRI" && qmrimodeSelect.value === "t2_map") ? xVal : te;
      const pFa = seq === "GRE" || seq === "BSSFP" || seq === "DIXON" ? xVal : fa;
      const pTi = seq === "IR" ? xVal : ti;
      const pBval = seq === "DWI" ? xVal : bval;
      const sig = Math.min(1, Math.max(0, evalTissueSignal(tissue, curveSeq, pTr, pTe, pFa, pTi, pBval)));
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
  b0Val.textContent = Number(b0Slider.value) === 0 ? "0 (Off)" : `${Number(b0Slider.value).toFixed(2)}×`;
  accelMethodSelect.disabled = Number(accelSelect.value) <= 1;
  bwSelect.disabled = chemSelect.value !== "on";
  faGroup.hidden = seq !== "GRE" && seq !== "BSSFP" && seq !== "DIXON";
  tiGroup.hidden = seq !== "IR";
  etlGroup.hidden = seq !== "FSE";
  dwimodeField.hidden = seq !== "DWI";
  dixonmodeField.hidden = seq !== "DIXON";
  qmrimodeField.hidden = seq !== "QMRI";
  bvalGroup.hidden = seq !== "DWI" || dwimodeSelect.value !== "dwi";
  renderMathEquation();
  renderPsd();
}

function renderPsd() {
  if (
    viewSelect.value !== "simulate" ||
    !openPanels.psd ||
    typeof window.drawPulseSequenceDiagram !== "function"
  ) {
    return;
  }

  const seq = seqSelect.value;
  const tr = Number(trSlider.value);
  const te = Number(teSlider.value);
  const fa = Number(faSlider.value);
  const ti = Number(tiSlider.value);
  const etl = Number(etlSlider.value);
  const bval = Number(bvalSlider.value);

  if (seq === "GRE") psdMeta.textContent = `GRE • TR ${tr} • TE ${te} • FA ${fa}°`;
  else if (seq === "BSSFP") psdMeta.textContent = `bSSFP • TR ${tr} • TE ${te} • FA ${fa}°`;
  else if (seq === "IR") psdMeta.textContent = `IR • TR ${tr} • TE ${te} • TI ${ti} ms`;
  else if (seq === "FSE") psdMeta.textContent = `FSE • ETL ${etl} • TR ${tr} • TE ${te} ms`;
  else if (seq === "DWI") psdMeta.textContent = `DWI • TE ${te} ms • b=${bval} s/mm²`;
  else if (seq === "DIXON") psdMeta.textContent = `Dixon • TR ${tr} • FA ${fa}°`;
  else if (seq === "QMRI") psdMeta.textContent = qmrimodeSelect.value === "t2_map" ? "qMRI • 4-Echo T2 Fit" : "qMRI • VFA T1 Fit";
  else psdMeta.textContent = `SE • TR ${tr} • TE ${te} ms`;

  window.drawPulseSequenceDiagram(psdCanvas, {
    sequence: seq,
    TR: tr,
    TE: te,
    FA: fa,
    TI: ti,
    etl,
    bval,
    dixon_mode: dixonmodeSelect.value,
    qmri_mode: qmrimodeSelect.value,
  });
}

async function detectEngine() {
  if (engineMode) return engineMode;
  if (engineDetectPromise) return engineDetectPromise;

  window.EngineSplash?.setProgress(22, "Connecting to MRI engine...");
  engineDetectPromise = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 700);
    try {
      const res = await fetch(`${ENGINE_URL}/api/engine/health`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        engineMode = "http";
        window.EngineSplash?.setProgress(58, "Connected to local Python engine...");
        return engineMode;
      }
    } catch (err) {
      clearTimeout(timer);
    }
    engineMode = "pyodide";
    window.EngineSplash?.setProgress(28, "Booting in-browser Pyodide engine...");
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
      window.EngineSplash?.fromWorker(msg.msg);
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
      dixonmode: dixonmodeSelect.value,
      qmrimode: qmrimodeSelect.value,
      gd: gdSelect.value,
      fatsat: fatsatSelect.value,
      matrix: matrixSelect.value,
      kmask: kmaskSelect.value,
      kfilter: kfilterSelect.value,
      accel: accelSelect.value,
      accel_method: accelMethodSelect.value,
      pf: pfSelect.value,
      nex: nexSelect.value,
      noise: noiseSlider.value,
      fov: fovSlider.value,
      motion: motionSlider.value,
      b0: b0Slider.value,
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
    } else if (data.sequence === "DIXON") {
      const dmLabel = (data.dixon_mode || "water").replace("_", " ").toUpperCase();
      metaEl.textContent = `${data.field} • ${planeTag} • DIXON ${dmLabel}`;
    } else if (data.sequence === "QMRI") {
      const qLabel = data.qmri_mode === "t2_map" ? "T2 MAP (ms)" : "T1 MAP (ms)";
      metaEl.textContent = `${data.field} • ${planeTag} • qMRI ${qLabel}`;
    } else {
      metaEl.textContent = `${data.field} • ${planeTag} • SE • TR ${data.TR} • TE ${data.TE} ms`;
    }
    if (data.gd_dose > 0) {
      metaEl.textContent += " • +Gd";
    }
    if (data.fatsat === "on") {
      metaEl.textContent += " • FatSat";
    }
    if (data.accel > 1) {
      metaEl.textContent += ` • ${data.accel_method} ${data.accel}×`;
    }
    if (data.pf && data.pf !== "full") {
      metaEl.textContent += ` • PF ${data.pf}`;
    }
    if (data.b0 > 0 && (data.sequence === "GRE" || data.sequence === "BSSFP")) {
      metaEl.textContent += ` • B0 ${data.b0}×`;
    }
    if (data.chem === "on") {
      metaEl.textContent += ` • Shift ${data.chem_shift_px} px`;
    }

    statusEl.className = "sim-status is-online";
    statusEl.textContent = `Engine ready (${data.source})`;
    resetInspector("Hover canvas");
    window.EngineSplash?.hide();
  } catch (err) {
    if (req !== requestId) return;
    statusEl.className = "sim-status is-offline";
    statusEl.textContent = "Engine offline — run python engine/api.py or serve repo root with npx serve .";
    renderTestGradient();
    window.EngineSplash?.hide();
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
    window.EngineSplash?.hide();
  } catch (err) {
    if (req !== requestId) return;
    statusEl.className = "sim-status is-offline";
    statusEl.textContent = "Engine offline — run python engine/api.py or serve repo root with npx serve .";
    renderTestGradient();
    window.EngineSplash?.hide();
  }
}

function loadActiveView() {
  if (viewSelect.value === "simulate") loadSimulation();
  else if (viewSelect.value === "phantom") loadPhantom();
}

function syncDrawerPanels() {
  const isSim = viewSelect.value === "simulate";
  const canLocalizer =
    viewSelect.value !== "gradient" && anatomySelect.value !== "phantom2d";

  localizerCard.hidden = !(openPanels.localizer && canLocalizer);
  kspaceCard.hidden = !(openPanels.kspace && isSim);
  curveCard.hidden = !(openPanels.curve && isSim);
  psdCard.hidden = !(openPanels.psd && isSim);

  panelToggleBtns.forEach((btn) => {
    const name = btn.dataset.panel;
    const avail = name === "localizer" ? canLocalizer : isSim;
    btn.disabled = !avail;
    btn.classList.toggle("is-active", avail && !!openPanels[name]);
  });

  if (simDrawer) {
    simDrawer.hidden =
      localizerCard.hidden &&
      kspaceCard.hidden &&
      curveCard.hidden &&
      psdCard.hidden;
  }
}

function clearActivePreset() {
  presetButtons.forEach((b) => b.classList.remove("is-active"));
}

function refreshView() {
  const isSim = viewSelect.value === "simulate";
  seControls.hidden = !isSim;
  simOnlyBlocks.forEach((el) => {
    el.hidden = !isSim;
  });
  simOnlyNotes.forEach((el) => {
    el.hidden = isSim;
  });
  syncDrawerPanels();
  if (!isSim) renderMetrics(null);
  syncParamLabels();
  if (viewSelect.value === "gradient") {
    requestId++;
    renderTestGradient();
  } else {
    loadActiveView();
    if (openPanels.localizer && anatomySelect.value !== "phantom2d") {
      loadScouts(false);
    }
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
  if (anatomySelect.value !== "phantom2d") {
    scoutState.coords[orientSelect.value] = Number(sliceSlider.value);
    redrawScouts();
    scheduleScoutsRefresh();
  }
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
  if (!currentDisplayValues || viewSelect.value === "gradient") return;
  if (roiMode) {
    const pt = canvasPixelCoords(e);
    roiDragStart = pt;
    roiBox = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y };
    redrawMainViewport();
    return;
  }
  wlDrag = {
    x: e.clientX,
    y: e.clientY,
    w: windowWidth,
    l: windowLevel,
  };
});

window.addEventListener("mousemove", (e) => {
  if (!wlDrag) return;
  const dx = e.clientX - wlDrag.x;
  const dy = e.clientY - wlDrag.y;
  windowWidth = Math.max(0.1, Math.min(2.0, wlDrag.w + dx / 220));
  windowLevel = Math.max(0.0, Math.min(1.0, wlDrag.l + dy / 220));
  wlWindow.value = windowWidth.toFixed(2);
  wlLevel.value = windowLevel.toFixed(2);
  syncParamLabels();
  redrawMainViewport();
});

window.addEventListener("mouseup", () => {
  roiDragStart = null;
  wlDrag = null;
  scoutDragPlane = null;
});

for (const plane of ["axial", "coronal", "sagittal"]) {
  const sc = scoutCanvases[plane];
  if (!sc) continue;
  sc.addEventListener("mousedown", (e) => {
    scoutDragPlane = plane;
    applyScoutPointer(plane, e);
  });
  sc.addEventListener("mousemove", (e) => {
    if (scoutDragPlane === plane) applyScoutPointer(plane, e);
  });
}

scoutTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const plane = tab.dataset.plane;
    if (!plane || orientSelect.value === plane) return;
    orientSelect.value = plane;
    useCenterSlice = false;
    const [nz, ny, nx] = scoutState.shape;
    const maxMap = { axial: nz - 1, coronal: ny - 1, sagittal: nx - 1 };
    sliceSlider.max = String(maxMap[plane]);
    sliceSlider.value = String(scoutState.coords[plane]);
    refreshView();
  });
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
  if (!currentSignal) {
    inspSig.textContent = "--";
  } else if (seqSelect.value === "QMRI") {
    inspSig.textContent = `${currentSignal[idx].toFixed(1)} ms`;
  } else if (seqSelect.value === "DIXON" && dixonmodeSelect.value === "fat_fraction") {
    inspSig.textContent = `${(currentSignal[idx] * 100).toFixed(1)}% fat`;
  } else {
    inspSig.textContent = currentSignal[idx].toFixed(3);
  }
  renderMathEquation(info, label);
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
    compareBtn.textContent = "Compare";
    return;
  }
  compareCanvas.width = canvas.width;
  compareCanvas.height = canvas.height;
  compareCanvas.getContext("2d").drawImage(canvas, 0, 0);
  compareMeta.textContent = metaEl.textContent;
  compareCard.hidden = false;
  compareBtn.classList.add("is-active");
  compareBtn.textContent = "Exit Compare";
});

wlResetBtn.addEventListener("click", resetWindowLevel);

copyLinkBtn.addEventListener("click", async () => {
  const url = buildShareUrl();
  try {
    window.history.replaceState(null, "", url);
  } catch (err) {
    /* ignore history restrictions on file:// */
  }
  try {
    await navigator.clipboard.writeText(url);
    copyLinkBtn.textContent = "Copied!";
    setTimeout(() => {
      copyLinkBtn.textContent = "Copy Link";
    }, 1500);
  } catch (err) {
    window.prompt("Copy simulator link:", url);
  }
});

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
accelSelect.addEventListener("change", () => {
  syncParamLabels();
  if (viewSelect.value === "simulate") loadSimulation();
});
accelMethodSelect.addEventListener("change", () => {
  if (viewSelect.value === "simulate") loadSimulation();
});
pfSelect.addEventListener("change", () => {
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
  clearActivePreset();
  syncParamLabels();
  if (viewSelect.value === "simulate") loadSimulation();
});
trSlider.addEventListener("input", () => {
  clearActivePreset();
  scheduleSimulation();
});
teSlider.addEventListener("input", () => {
  clearActivePreset();
  scheduleSimulation();
});
faSlider.addEventListener("input", () => {
  clearActivePreset();
  scheduleSimulation();
});
tiSlider.addEventListener("input", () => {
  clearActivePreset();
  scheduleSimulation();
});
etlSlider.addEventListener("input", () => {
  clearActivePreset();
  scheduleSimulation();
});
bvalSlider.addEventListener("input", () => {
  clearActivePreset();
  scheduleSimulation();
});
dwimodeSelect.addEventListener("change", () => {
  clearActivePreset();
  syncParamLabels();
  if (viewSelect.value === "simulate") loadSimulation();
});
dixonmodeSelect.addEventListener("change", () => {
  clearActivePreset();
  syncParamLabels();
  if (viewSelect.value === "simulate") loadSimulation();
});
qmrimodeSelect.addEventListener("change", () => {
  clearActivePreset();
  syncParamLabels();
  if (viewSelect.value === "simulate") loadSimulation();
});
noiseSlider.addEventListener("input", scheduleSimulation);
fovSlider.addEventListener("input", scheduleSimulation);
motionSlider.addEventListener("input", scheduleSimulation);
b0Slider.addEventListener("input", scheduleSimulation);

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
    if (btn.dataset.dixonmode) dixonmodeSelect.value = btn.dataset.dixonmode;
    if (btn.dataset.qmrimode) qmrimodeSelect.value = btn.dataset.qmrimode;
    presetButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
    syncParamLabels();
    loadSimulation();
  });
});

simTabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.simTab;
    simTabBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    simTabPanes.forEach((pane) => {
      pane.hidden = pane.dataset.simPane !== target;
    });
  });
});

panelToggleBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const name = btn.dataset.panel;
    if (!name || btn.disabled) return;
    openPanels[name] = !openPanels[name];
    syncDrawerPanels();
    if (openPanels[name]) {
      if (name === "localizer") loadScouts(false);
      else if (name === "curve") drawSignalCurve();
      else if (name === "psd") renderPsd();
    }
  });
});

applyUrlState();
refreshView();
