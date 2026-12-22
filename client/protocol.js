/* Fable-5 Protocol Planner workspace (reuses local Python API or Pyodide worker). */
"use strict";

const ENGINE_URL = "http://127.0.0.1:8000";

const statusEl = document.getElementById("proto-status");
const examSelect = document.getElementById("exam-select");
const fieldSelect = document.getElementById("proto-field");
const queueEl = document.getElementById("proto-queue");
const countEl = document.getElementById("proto-count");
const totalTimeEl = document.getElementById("proto-total-time");
const seriesTimeEl = document.getElementById("proto-series-time");
const seriesSnrEl = document.getElementById("proto-series-snr");
const emptyHintEl = document.getElementById("proto-empty-hint");
const activeTitleEl = document.getElementById("proto-active-title");
const activeSeqEl = document.getElementById("proto-active-seq");
const orientSelect = document.getElementById("proto-orient");
const matrixSelect = document.getElementById("proto-matrix");
const accelSelect = document.getElementById("proto-accel");
const trInput = document.getElementById("proto-tr");
const teInput = document.getElementById("proto-te");
const sliceSlider = document.getElementById("proto-slice");
const sliceVal = document.getElementById("proto-slice-val");
const fovSlider = document.getElementById("proto-fov");
const fovVal = document.getElementById("proto-fov-val");
const acquireBtn = document.getElementById("proto-acquire-btn");
const openSimLink = document.getElementById("proto-open-sim");
const resultCanvas = document.getElementById("proto-result-canvas");
const resultMeta = document.getElementById("proto-result-meta");
const readoutEl = document.getElementById("proto-readout");
const scoutTabs = document.querySelectorAll(".sim-scout-tab");
const scoutCanvases = {
  axial: document.getElementById("pscout-axial"),
  coronal: document.getElementById("pscout-coronal"),
  sagittal: document.getElementById("pscout-sagittal"),
};
const scoutVals = {
  axial: document.getElementById("pscout-val-axial"),
  coronal: document.getElementById("pscout-val-coronal"),
  sagittal: document.getElementById("pscout-val-sagittal"),
};

let engineMode = null;
let engineDetectPromise = null;
let pyWorker = null;
let workerSeq = 0;
const workerPending = new Map();

let protocols = {};
let activeExamKey = "brain_routine";
let queue = [];
let activeIdx = 0;
let scoutDragPlane = null;
let scrollTimer = null;
const scoutState = {
  anatomy: null,
  size: 128,
  shape: [181, 217, 181],
  coords: { axial: 90, coronal: 108, sagittal: 90 },
  images: {},
  boxes: {},
};

function fmtTime(sec) {
  const s = Number(sec || 0);
  if (s < 60) return `${s.toFixed(1)} s`;
  const m = Math.floor(s / 60);
  const rem = Math.round(s % 60);
  return `${m}m ${String(rem).padStart(2, "0")}s`;
}

function decodeBase64Uint8(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

function decodeBase64Float32(b64) {
  return new Float32Array(decodeBase64Uint8(b64).buffer);
}

function renderFloatToCanvas(targetCanvas, values, size) {
  targetCanvas.width = size;
  targetCanvas.height = size;
  const ctx = targetCanvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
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
  ctx.putImageData(imgData, 0, 0);
}

function clearResultCanvas() {
  const ctx = resultCanvas.getContext("2d");
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--bg-viewport").trim();
  ctx.fillRect(0, 0, resultCanvas.width, resultCanvas.height);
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

async function callEngine(kind, payload = {}) {
  const mode = await detectEngine();
  if (mode === "http") {
    const qs = new URLSearchParams(payload).toString();
    const url = qs ? `${ENGINE_URL}/api/engine/${kind}?${qs}` : `${ENGINE_URL}/api/engine/${kind}`;
    const res = await fetch(url);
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

function maxSliceForPlane(plane) {
  const [nz, ny, nx] = scoutState.shape;
  if (plane === "coronal") return Math.max(0, ny - 1);
  if (plane === "sagittal") return Math.max(0, nx - 1);
  return Math.max(0, nz - 1);
}

function activeItem() {
  return queue[activeIdx] || null;
}

function buildSimulatorUrl(item) {
  const proto = protocols[activeExamKey];
  if (!proto || !item) return "simulator.html";
  const p = item.plan;
  const qs = new URLSearchParams({
    anatomy: proto.anatomy,
    field: fieldSelect.value,
    orient: p.orientation,
    seq: p.sequence,
    TR: String(p.TR),
    TE: String(p.TE),
    matrix: String(p.matrix),
    fov: String(p.fov),
    accel: String(p.accel),
  });
  if (p.slice != null && p.slice >= 0) qs.set("slice", String(p.slice));
  if (p.FA != null) qs.set("FA", String(p.FA));
  if (p.TI != null) qs.set("TI", String(p.TI));
  if (p.etl != null) qs.set("etl", String(p.etl));
  if (p.bval != null) qs.set("bval", String(p.bval));
  if (p.dwimode) qs.set("dwimode", p.dwimode);
  if (p.dixonmode) qs.set("dixonmode", p.dixonmode);
  if (p.fatsat) qs.set("fatsat", p.fatsat);
  return `simulator.html?${qs.toString()}`;
}

function renderQueue() {
  let done = 0;
  let totalSec = 0;
  queueEl.innerHTML = queue
    .map((item, idx) => {
      if (item.status === "acquired") {
        done++;
        totalSec += Number(item.metrics?.scan_time_sec || 0);
      }
      const cls = `proto-item${idx === activeIdx ? " is-active" : ""}${item.status === "acquired" ? " is-done" : ""}`;
      const badge = item.status === "acquired" ? fmtTime(item.metrics?.scan_time_sec) : item.plan.orientation.slice(0, 3).toUpperCase();
      return `<button type="button" class="${cls}" data-idx="${idx}">
        <span class="proto-item-name">${item.label}</span>
        <span class="proto-item-meta">${badge}</span>
      </button>`;
    })
    .join("");
  countEl.textContent = `${done} / ${queue.length}`;
  totalTimeEl.textContent = fmtTime(totalSec);

  queueEl.querySelectorAll(".proto-item").forEach((btn) => {
    btn.addEventListener("click", () => selectItem(Number(btn.dataset.idx)));
  });
}

function syncControlsFromActive() {
  const item = activeItem();
  if (!item) return;
  const p = item.plan;
  activeTitleEl.textContent = item.label;
  activeSeqEl.textContent = `${p.sequence}${p.fatsat === "on" ? " + FatSat" : ""}`;
  orientSelect.value = p.orientation;
  matrixSelect.value = String(p.matrix);
  accelSelect.value = String(p.accel);
  trInput.value = String(p.TR);
  teInput.value = String(p.TE);
  fovSlider.value = String(p.fov);
  fovVal.textContent = `${p.fov}%`;

  const maxSl = maxSliceForPlane(p.orientation);
  const curSl = p.slice == null || p.slice < 0 ? scoutState.coords[p.orientation] : Math.min(maxSl, p.slice);
  p.slice = curSl;
  sliceSlider.max = String(maxSl);
  sliceSlider.value = String(curSl);
  sliceVal.textContent = `${curSl} / ${maxSl}`;
  openSimLink.href = buildSimulatorUrl(item);

  if (item.image) {
    renderFloatToCanvas(resultCanvas, item.image, item.imageSize);
    if (emptyHintEl) emptyHintEl.hidden = true;
    resultMeta.textContent = `${fieldSelect.value} • ${item.label} • ${p.orientation.toUpperCase()} ${item.sliceIdx}/${item.maxSlice}`;
    const snr = item.metrics?.rel_snr != null ? ` • SNR ${item.metrics.rel_snr}` : "";
    readoutEl.textContent = `Acquired • ${fmtTime(item.metrics?.scan_time_sec)}${snr} — scroll wheel to page slices.`;
    if (seriesTimeEl) seriesTimeEl.textContent = fmtTime(item.metrics?.scan_time_sec);
    if (seriesSnrEl) seriesSnrEl.textContent = item.metrics?.rel_snr != null ? String(item.metrics.rel_snr) : "--";
  } else {
    clearResultCanvas();
    if (emptyHintEl) emptyHintEl.hidden = false;
    resultMeta.textContent = "Not acquired yet";
    readoutEl.textContent = "Adjust prescription on the scouts, then click Apply & Acquire.";
    if (seriesTimeEl) seriesTimeEl.textContent = "--";
    if (seriesSnrEl) seriesSnrEl.textContent = "--";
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
  const ctx = sc.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const out = imgData.data;
  for (let i = 0; i < img.length; i++) {
    const v = img[i];
    const p = i * 4;
    out[p] = v;
    out[p + 1] = v;
    out[p + 2] = v;
    out[p + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const item = activeItem();
  const activeOrient = item ? item.plan.orientation : "axial";
  const fovPct = item ? item.plan.fov : 100;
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

  const drawLine = (x0, y0, x1, y1, isActive) => {
    ctx.save();
    ctx.strokeStyle = isActive ? cActive : cOther;
    ctx.lineWidth = isActive ? 1.5 : 1;
    ctx.setLineDash(isActive ? [] : [3, 3]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  drawLine(vx, 0, vx, size, activeOrient === vPlane);
  drawLine(0, hy, size, hy, activeOrient === hPlane);

  if (plane === activeOrient) {
    const f = fovPct / 100;
    const fw = size * f;
    const ox = (size - fw) / 2;
    ctx.save();
    ctx.strokeStyle = cActive;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(ox, ox, fw, fw);
    ctx.restore();
  }
}

function redrawScouts() {
  const item = activeItem();
  const activeOrient = item ? item.plan.orientation : "axial";
  for (const plane of ["axial", "coronal", "sagittal"]) {
    drawScoutPanel(plane);
    if (scoutVals[plane]) {
      scoutVals[plane].textContent = `${scoutState.coords[plane]}/${maxSliceForPlane(plane)}`;
    }
  }
  scoutTabs.forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.plane === activeOrient);
  });
}

async function loadScouts(anatomy, reset = false) {
  try {
    const data = await callEngine("scouts", {
      anatomy,
      size: 128,
      z: reset ? -1 : scoutState.coords.axial,
      y: reset ? -1 : scoutState.coords.coronal,
      x: reset ? -1 : scoutState.coords.sagittal,
    });
    scoutState.anatomy = data.anatomy;
    scoutState.size = data.size;
    scoutState.shape = data.shape;
    scoutState.coords = { ...data.coords };
    for (const plane of ["axial", "coronal", "sagittal"]) {
      scoutState.images[plane] = decodeBase64Uint8(data.planes[plane].image);
      scoutState.boxes[plane] = data.planes[plane].box;
    }
    statusEl.className = "sim-status is-online";
    statusEl.textContent = `Engine ready (${data.source})`;
    syncControlsFromActive();
    redrawScouts();
    window.EngineSplash?.hide();
  } catch (err) {
    statusEl.className = "sim-status is-offline";
    statusEl.textContent = "Engine offline — run python engine/api.py or npx serve .";
    window.EngineSplash?.hide();
  }
}

function selectItem(idx) {
  activeIdx = idx;
  const item = activeItem();
  if (item && item.plan.slice != null && item.plan.slice >= 0) {
    scoutState.coords[item.plan.orientation] = item.plan.slice;
  }
  renderQueue();
  syncControlsFromActive();
  redrawScouts();
}

async function selectExam(examKey) {
  activeExamKey = examKey;
  const proto = protocols[examKey];
  if (!proto) return;
  queue = proto.sequences.map((seq, i) => ({
    id: i + 1,
    label: seq.label,
    status: "pending",
    plan: {
      sequence: seq.sequence,
      orientation: seq.orientation,
      TR: seq.TR,
      TE: seq.TE,
      FA: seq.FA ?? 30,
      TI: seq.TI ?? 2550,
      etl: seq.etl ?? 16,
      bval: seq.bval ?? 1000,
      dwimode: seq.dwimode || "dwi",
      dixonmode: seq.dixonmode || "water",
      fatsat: seq.fatsat || "off",
      matrix: seq.matrix || 256,
      fov: seq.fov || 100,
      accel: seq.accel || 1,
      slice: null,
    },
    image: null,
    imageSize: 256,
    metrics: null,
    sliceIdx: 0,
    maxSlice: 0,
  }));
  activeIdx = 0;
  renderQueue();
  await loadScouts(proto.anatomy, true);
}

async function acquireActive() {
  const proto = protocols[activeExamKey];
  const item = activeItem();
  if (!proto || !item) return;

  const p = item.plan;
  acquireBtn.disabled = true;
  readoutEl.textContent = `Acquiring ${item.label}...`;
  try {
    const data = await callEngine("simulate", {
      size: 256,
      field: fieldSelect.value,
      anatomy: proto.anatomy,
      orientation: p.orientation,
      slice: p.slice == null ? -1 : p.slice,
      sequence: p.sequence,
      TR: p.TR,
      TE: p.TE,
      FA: p.FA,
      TI: p.TI,
      etl: p.etl,
      bval: p.bval,
      dwimode: p.dwimode,
      dixonmode: p.dixonmode,
      fatsat: p.fatsat,
      matrix: p.matrix,
      fov: p.fov,
      accel: p.accel,
    });
    item.image = decodeBase64Float32(data.signal);
    item.imageSize = data.size;
    item.metrics = data.metrics;
    item.sliceIdx = data.slice_idx;
    item.maxSlice = data.max_slice;
    item.plan.slice = data.slice_idx;
    item.status = "acquired";
    scoutState.coords[p.orientation] = data.slice_idx;
    renderQueue();
    syncControlsFromActive();
    redrawScouts();
  } catch (err) {
    readoutEl.textContent = `Acquisition failed: ${err.message}`;
  } finally {
    acquireBtn.disabled = false;
  }
}

function applyScoutPointer(plane, e) {
  const sc = scoutCanvases[plane];
  const box = scoutState.boxes[plane];
  const item = activeItem();
  if (!sc || !box || !item) return;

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

  item.plan.slice = scoutState.coords[item.plan.orientation];
  sliceSlider.value = String(item.plan.slice);
  sliceVal.textContent = `${item.plan.slice} / ${maxSliceForPlane(item.plan.orientation)}`;
  openSimLink.href = buildSimulatorUrl(item);
  redrawScouts();
}

function bindEvents() {
  examSelect.addEventListener("change", () => selectExam(examSelect.value));
  fieldSelect.addEventListener("change", () => {
    const item = activeItem();
    if (item) openSimLink.href = buildSimulatorUrl(item);
  });
  orientSelect.addEventListener("change", () => {
    const item = activeItem();
    if (!item) return;
    item.plan.orientation = orientSelect.value;
    item.plan.slice = scoutState.coords[orientSelect.value];
    syncControlsFromActive();
    redrawScouts();
  });
  matrixSelect.addEventListener("change", () => {
    const item = activeItem();
    if (!item) return;
    item.plan.matrix = Number(matrixSelect.value);
    openSimLink.href = buildSimulatorUrl(item);
  });
  accelSelect.addEventListener("change", () => {
    const item = activeItem();
    if (!item) return;
    item.plan.accel = Number(accelSelect.value);
    openSimLink.href = buildSimulatorUrl(item);
  });
  trInput.addEventListener("change", () => {
    const item = activeItem();
    if (!item) return;
    item.plan.TR = Math.max(5, Math.min(12000, Number(trInput.value) || 500));
    openSimLink.href = buildSimulatorUrl(item);
  });
  teInput.addEventListener("change", () => {
    const item = activeItem();
    if (!item) return;
    item.plan.TE = Math.max(1, Math.min(300, Number(teInput.value) || 15));
    openSimLink.href = buildSimulatorUrl(item);
  });
  sliceSlider.addEventListener("input", () => {
    const item = activeItem();
    if (!item) return;
    const val = Number(sliceSlider.value);
    item.plan.slice = val;
    scoutState.coords[item.plan.orientation] = val;
    sliceVal.textContent = `${val} / ${maxSliceForPlane(item.plan.orientation)}`;
    openSimLink.href = buildSimulatorUrl(item);
    redrawScouts();
  });
  fovSlider.addEventListener("input", () => {
    const item = activeItem();
    if (!item) return;
    item.plan.fov = Number(fovSlider.value);
    fovVal.textContent = `${item.plan.fov}%`;
    openSimLink.href = buildSimulatorUrl(item);
    redrawScouts();
  });
  acquireBtn.addEventListener("click", acquireActive);

  window.addEventListener("mouseup", () => {
    scoutDragPlane = null;
  });
  scoutTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const plane = tab.dataset.plane;
      const item = activeItem();
      if (!plane || !item || item.plan.orientation === plane) return;
      item.plan.orientation = plane;
      item.plan.slice = scoutState.coords[plane];
      syncControlsFromActive();
      redrawScouts();
    });
  });
  for (const plane of ["axial", "coronal", "sagittal"]) {
    const sc = scoutCanvases[plane];
    sc.addEventListener("mousedown", (e) => {
      scoutDragPlane = plane;
      applyScoutPointer(plane, e);
    });
    sc.addEventListener("mousemove", (e) => {
      if (scoutDragPlane === plane) applyScoutPointer(plane, e);
    });
  }

  resultCanvas.addEventListener(
    "wheel",
    (e) => {
      const item = activeItem();
      if (!item || !item.image) return;
      e.preventDefault();
      const max = maxSliceForPlane(item.plan.orientation);
      const next = Math.max(0, Math.min(max, (item.plan.slice ?? 0) + (e.deltaY < 0 ? 1 : -1)));
      if (next === item.plan.slice) return;
      item.plan.slice = next;
      sliceSlider.value = String(next);
      sliceVal.textContent = `${next} / ${max}`;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(acquireActive, 60);
    },
    { passive: false }
  );
}

async function init() {
  bindEvents();
  clearResultCanvas();
  try {
    const res = await callEngine("protocols");
    protocols = res.protocols || {};
    const keys = Object.keys(protocols);
    examSelect.innerHTML = keys
      .map((k) => `<option value="${k}">${protocols[k].label}</option>`)
      .join("");
    await selectExam(keys[0]);
  } catch (err) {
    statusEl.className = "sim-status is-offline";
    statusEl.textContent = "Engine offline — run python engine/api.py or npx serve .";
    window.EngineSplash?.hide();
  }
}

init();
