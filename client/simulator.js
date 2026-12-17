const ENGINE_URL = "http://127.0.0.1:8000";
const LABEL_SHADES = {
  0: 0,
  1: 70,
  2: 145,
  3: 205,
  4: 245,
  5: 35,
  6: 115,
  11: 225,
  14: 185,
  15: 90,
};

const canvas = document.getElementById("mri-canvas");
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
let currentSize = 256;
let currentTissues = null;
let seTimer = null;
let requestId = 0;
let useCenterSlice = true;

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
  currentSize = size;
  renderFloatToCanvas(canvas, buf, size);
  metaEl.textContent = `TEST GRADIENT • ${size}×${size}`;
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
  tissueFieldLabel.textContent = field;
  tissueTableBody.innerHTML = Object.keys(tissues)
    .sort((a, b) => Number(a) - Number(b))
    .map((key) => {
      const t = tissues[key];
      return `<tr>
        <td>${key}</td>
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
  if (data.anatomy === "brain3d") {
    return `${data.orientation.toUpperCase()} ${data.slice_idx}/${data.max_slice}`;
  }
  return "2D PHANTOM";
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
  const is3d = anatomySelect.value === "brain3d";
  const seq = seqSelect.value;

  anatomyControls.hidden = isGradient;
  orientField.hidden = isGradient || !is3d;
  sliceGroup.hidden = isGradient || !is3d;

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

function anatomyQueryParams() {
  const anatomy = anatomySelect.value;
  const orient = orientSelect.value;
  const slice = useCenterSlice ? -1 : sliceSlider.value;
  return `anatomy=${encodeURIComponent(anatomy)}&orientation=${encodeURIComponent(orient)}&slice=${encodeURIComponent(slice)}`;
}

async function loadSimulation() {
  const req = ++requestId;
  const field = fieldSelect.value;
  const seq = seqSelect.value;
  const tr = trSlider.value;
  const te = teSlider.value;
  const fa = faSlider.value;
  const ti = tiSlider.value;
  const etl = etlSlider.value;
  const bval = bvalSlider.value;
  const dwimode = dwimodeSelect.value;
  const matrix = matrixSelect.value;
  const kmask = kmaskSelect.value;
  const kfilter = kfilterSelect.value;
  const nex = nexSelect.value;
  const noise = noiseSlider.value;
  const fov = fovSlider.value;
  const motion = motionSlider.value;
  const chem = chemSelect.value;
  const bw = bwSelect.value;
  statusEl.className = "sim-status";
  statusEl.textContent = `Simulating ${seq} on Python engine...`;

  try {
    const url = `${ENGINE_URL}/api/engine/simulate?size=256&field=${encodeURIComponent(field)}&${anatomyQueryParams()}&sequence=${seq}&TR=${tr}&TE=${te}&FA=${fa}&TI=${ti}&etl=${etl}&bval=${bval}&dwimode=${dwimode}&matrix=${matrix}&kmask=${kmask}&kfilter=${kfilter}&nex=${nex}&noise=${noise}&fov=${fov}&motion=${motion}&chem=${chem}&bw=${bw}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (req !== requestId) return;

    currentSize = data.size;
    currentTissues = data.tissues;
    currentLabels = decodeBase64Uint8(data.labels);
    currentSignal = decodeBase64Float32(data.signal);

    syncSliceControls(data);
    renderFloatToCanvas(canvas, currentSignal, currentSize);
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
    if (data.chem === "on") {
      metaEl.textContent += ` • Shift ${data.chem_shift_px} px`;
    }

    statusEl.className = "sim-status is-online";
    statusEl.textContent = `Python engine connected (${data.source})`;
    resetInspector("Hover canvas");
  } catch (err) {
    if (req !== requestId) return;
    statusEl.className = "sim-status is-offline";
    statusEl.textContent = "Python engine offline — run: python engine/api.py";
    renderTestGradient();
  }
}

async function loadPhantom() {
  const req = ++requestId;
  const field = fieldSelect.value;
  currentSignal = null;
  statusEl.className = "sim-status";
  statusEl.textContent = "Loading phantom from Python engine...";

  try {
    const url = `${ENGINE_URL}/api/engine/phantom?size=256&field=${encodeURIComponent(field)}&${anatomyQueryParams()}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (req !== requestId) return;

    currentSize = data.size;
    currentTissues = data.tissues;
    currentLabels = decodeBase64Uint8(data.labels);

    const shades = new Float32Array(currentLabels.length);
    for (let i = 0; i < currentLabels.length; i++) {
      shades[i] = LABEL_SHADES[currentLabels[i]] ?? 128;
    }

    syncSliceControls(data);
    renderFloatToCanvas(canvas, shades, currentSize);
    renderTissueTable(currentTissues, data.field);
    metaEl.textContent = `${data.field} • ${formatPlaneTag(data)} • LABELS`;
    statusEl.className = "sim-status is-online";
    statusEl.textContent = `Python engine connected (${data.source})`;
    resetInspector("Hover canvas");
  } catch (err) {
    if (req !== requestId) return;
    statusEl.className = "sim-status is-offline";
    statusEl.textContent = "Python engine offline — run: python engine/api.py";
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

canvas.addEventListener("mousemove", (e) => {
  if (!currentLabels || !currentTissues) return;
  const rect = canvas.getBoundingClientRect();
  const x = Math.max(0, Math.min(currentSize - 1, Math.floor(((e.clientX - rect.left) / rect.width) * currentSize)));
  const y = Math.max(0, Math.min(currentSize - 1, Math.floor(((e.clientY - rect.top) / rect.height) * currentSize)));
  const idx = y * currentSize + x;
  const label = currentLabels[idx];
  const info = currentTissues[String(label)];
  if (!info) return;

  inspXY.textContent = `(${x}, ${y})`;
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
    if (viewSelect.value === "gradient" || anatomySelect.value !== "brain3d") return;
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

viewSelect.addEventListener("change", refreshView);
fieldSelect.addEventListener("change", refreshView);
anatomySelect.addEventListener("change", () => {
  useCenterSlice = true;
  refreshView();
});
orientSelect.addEventListener("change", () => {
  useCenterSlice = true;
  refreshView();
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
