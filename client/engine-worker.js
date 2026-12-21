/* Fable-5 Pyodide Web Worker: runs the pure Python + NumPy MRI engine in-browser. */
"use strict";

importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js");

const ENGINE_MODULES = [
  "tissues.py",
  "phantom.py",
  "volume3d.py",
  "signal.py",
  "dixon.py",
  "qmri.py",
  "kspace.py",
  "artifacts.py",
  "b0.py",
  "metrics.py",
  "contrast.py",
  "protocols.py",
  "simulator.py",
];

const REGION_FILES = {
  brain3d: "brainweb_sub04_anat.npy",
  spine3d: "spine_atlas.npy",
  knee3d: "knee_atlas.npy",
  abdomen3d: "abdomen_atlas.npy",
};

let pyodide = null;
let bootPromise = null;
let runPhantomPy = null;
let runSimulatePy = null;
let runScoutsPy = null;
let runProtocolsPy = null;
const loadedRegions = new Set();

async function ensureRegionData(anatomy) {
  const file = REGION_FILES[anatomy];
  if (!file || loadedRegions.has(anatomy)) return;
  try {
    const res = await fetch(`../engine/data/${file}`);
    if (res.ok) {
      const bytes = new Uint8Array(await res.arrayBuffer());
      pyodide.FS.writeFile(`/engine/data/${file}`, bytes);
    }
  } catch (err) {
    /* Fall back to synthetic 3D phantom inside volume3d.py if offline/missing. */
  }
  loadedRegions.add(anatomy);
}

async function boot() {
  self.postMessage({ type: "progress", msg: "Loading Pyodide runtime..." });
  pyodide = await loadPyodide();

  self.postMessage({ type: "progress", msg: "Loading NumPy package..." });
  await pyodide.loadPackage(["numpy"]);

  self.postMessage({ type: "progress", msg: "Loading Python MRI engine..." });
  pyodide.FS.mkdirTree("/engine/data");
  for (const name of ENGINE_MODULES) {
    const res = await fetch(`../engine/${name}`);
    if (!res.ok) throw new Error(`Failed to fetch ../engine/${name} (${res.status})`);
    pyodide.FS.writeFile(`/engine/${name}`, await res.text());
  }

  self.postMessage({ type: "progress", msg: "Loading 3D brain atlas..." });
  await ensureRegionData("brain3d");

  pyodide.runPython(`
import base64
import json
import sys
sys.path.insert(0, "/engine")
from protocols import get_protocols
from simulator import get_anatomy_slice, simulate
from tissues import TISSUE_PROPERTIES, get_tissues
from volume3d import get_scout_triad

def _run_phantom(payload_json):
    q = json.loads(payload_json)
    size = max(64, min(512, int(q.get("size", 256))))
    field = q.get("field", "3T")
    if field not in TISSUE_PROPERTIES:
        field = "3T"
    raw_slice = int(q.get("slice", -1))
    slice_idx = None if raw_slice < 0 else raw_slice
    sl = get_anatomy_slice(
        q.get("anatomy", "brain3d"),
        q.get("orientation", "axial"),
        slice_idx,
        size,
        q.get("pathology", "none"),
    )
    tissues = get_tissues(field)
    return json.dumps({
        "size": size,
        "field": field,
        "anatomy": sl["anatomy"],
        "pathology": sl["pathology"],
        "source": f"{sl['source']} • Pyodide",
        "orientation": sl["orientation"],
        "slice_idx": sl["slice_idx"],
        "max_slice": sl["max_slice"],
        "tissues": {str(k): v for k, v in tissues.items()},
        "labels": base64.b64encode(sl["labels"].tobytes(order="C")).decode("ascii"),
    })

def _run_protocols():
    return json.dumps({"protocols": get_protocols()})

def _run_scouts(payload_json):
    q = json.loads(payload_json)
    triad = get_scout_triad(
        q.get("anatomy", "brain3d"),
        z=int(q.get("z", -1)),
        y=int(q.get("y", -1)),
        x=int(q.get("x", -1)),
        size=max(64, min(256, int(q.get("size", 128)))),
    )
    return json.dumps({
        "anatomy": triad["anatomy"],
        "source": f"{triad['source']} • Pyodide",
        "size": triad["size"],
        "shape": triad["shape"],
        "coords": triad["coords"],
        "planes": {
            plane: {
                "image": base64.b64encode(info["image"].tobytes(order="C")).decode("ascii"),
                "box": info["box"],
            }
            for plane, info in triad["planes"].items()
        },
    })

def _run_simulate(payload_json):
    q = json.loads(payload_json)
    raw_slice = int(q.get("slice", -1))
    res = simulate({
        "anatomy": q.get("anatomy", "brain3d"),
        "pathology": q.get("pathology", "none"),
        "orientation": q.get("orientation", "axial"),
        "slice_idx": None if raw_slice < 0 else raw_slice,
        "size": int(q.get("size", 256)),
        "field": q.get("field", "3T"),
        "sequence": q.get("sequence", "SE"),
        "TR": float(q.get("TR", 500)),
        "TE": float(q.get("TE", 15)),
        "FA": float(q.get("FA", 30)),
        "TI": float(q.get("TI", 2550)),
        "etl": int(q.get("etl", 16)),
        "bval": float(q.get("bval", 1000)),
        "dwi_mode": q.get("dwimode", "dwi"),
        "dixon_mode": q.get("dixonmode", "water"),
        "qmri_mode": q.get("qmrimode", "t1_map"),
        "gd_dose": float(q.get("gd", 0.0)),
        "fatsat": q.get("fatsat", "off"),
        "matrix": int(q.get("matrix", 256)),
        "kfilter": q.get("kfilter", "none"),
        "kmask": q.get("kmask", "full"),
        "accel": int(q.get("accel", 1)),
        "accel_method": q.get("accel_method", "SENSE"),
        "pf": q.get("pf", "full"),
        "nex": int(q.get("nex", 1)),
        "noise": float(q.get("noise", 0.0)),
        "fov": int(q.get("fov", 100)),
        "motion": float(q.get("motion", 0.0)),
        "b0": float(q.get("b0", 0.0)),
        "chem": q.get("chem", "off"),
        "bw": float(q.get("bw", 32.0)),
    })
    p = res["params"]
    return json.dumps({
        "size": p["size"],
        "field": p["field"],
        "anatomy": res["anatomy"],
        "pathology": res["pathology"],
        "source": f"{res['source']} • Pyodide",
        "orientation": res["orientation"],
        "slice_idx": res["slice_idx"],
        "max_slice": res["max_slice"],
        "tissues": {str(k): v for k, v in res["tissues"].items()},
        "labels": base64.b64encode(res["labels"].tobytes(order="C")).decode("ascii"),
        "sequence": p["sequence"],
        "TR": p["TR"],
        "TE": p["TE"],
        "FA": p["FA"],
        "TI": p["TI"],
        "etl": p["etl"],
        "bval": p["bval"],
        "dwi_mode": p["dwi_mode"],
        "dixon_mode": p["dixon_mode"],
        "qmri_mode": p["qmri_mode"],
        "gd_dose": p["gd_dose"],
        "fatsat": p["fatsat"],
        "matrix": p["matrix"],
        "kfilter": p["kfilter"],
        "kmask": p["kmask"],
        "accel": p["accel"],
        "accel_method": p["accel_method"],
        "pf": p["pf"],
        "nex": p["nex"],
        "noise": p["noise"],
        "fov": p["fov"],
        "motion": p["motion"],
        "b0": p["b0"],
        "chem": p["chem"],
        "bw": p["bw"],
        "chem_shift_px": res["chem_shift_px"],
        "signal": base64.b64encode(res["signal"].astype("<f4").tobytes(order="C")).decode("ascii"),
        "kspace": base64.b64encode(res["kspace"].astype("<f4").tobytes(order="C")).decode("ascii"),
        "metrics": res["metrics"],
    })
  `);

  runPhantomPy = pyodide.globals.get("_run_phantom");
  runSimulatePy = pyodide.globals.get("_run_simulate");
  runScoutsPy = pyodide.globals.get("_run_scouts");
  runProtocolsPy = pyodide.globals.get("_run_protocols");
  self.postMessage({ type: "ready" });
}

self.onmessage = async (e) => {
  const { id, type, payload } = e.data;
  try {
    if (!bootPromise) bootPromise = boot();
    await bootPromise;

    if (payload && payload.anatomy) {
      await ensureRegionData(payload.anatomy);
    }
    const jsonStr =
      type === "phantom"
        ? runPhantomPy(JSON.stringify(payload))
        : type === "scouts"
          ? runScoutsPy(JSON.stringify(payload))
          : type === "protocols"
            ? runProtocolsPy()
            : runSimulatePy(JSON.stringify(payload));
    self.postMessage({ id, result: JSON.parse(jsonStr) });
  } catch (err) {
    self.postMessage({ id, error: err && err.message ? err.message : String(err) });
  }
};
