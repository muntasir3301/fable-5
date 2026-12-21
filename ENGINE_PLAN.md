# Fable-5 — Minimal MRI Engine Step-by-Step Plan

A minimal, part-by-part plan to build and understand an MRI physics simulation engine inside **Fable-5**, adding one concept at a time and verifying it live in the browser.

## Hybrid Architecture (Locked In)

- **`engine/` — Pure Python + NumPy Physics (Single Source of Truth):**
  - Pure physics modules (`tissues.py`, `phantom.py`, `signal.py`, `kspace.py`, `artifacts.py`, `simulator.py`) with no web-framework coupling—so they run locally via `engine/api.py` now and can move to Pyodide later unchanged.
- **`client/` — Vanilla HTML/CSS/JS Canvas UI:**
  - Lightweight interactive viewport (`client/simulator.html`, `client/simulator.js`) for `<canvas>` rendering, pixel inspection, live curves, and parameter controls.

---

## Step-by-Step Build Checklist

### - [x] Part 0: Simulator Page & Canvas Shell
- **Goal:** Set up the simulator UI page and verify a 2D numeric buffer renders to grayscale pixels.
- **Files to add/edit:** `client/simulator.html`, `client/simulator.js`, nav links across `client/*.html`, and `.sim-*` styles in `client/style.css`.
- **What you learn:** How a 2D `Float32Array` normalizes into RGBA `ImageData` on an HTML `<canvas>`.
- **Reference (`mrisim`):** `web/simulator.html`, `web/mrisim_canvas.js`
- **Verify visually:** Open `simulator.html` (or select **Part 0: Test Gradient**) and see a 256x256 grayscale gradient test pattern inside the clinical viewport.

### - [x] Part 1: Tissue Database + 2D Synthetic Brain Phantom (`tissues` + `phantom`)
- **Goal:** Represent anatomy as an integer tissue label map paired with physical tissue constants.
- **Files to add/edit:** `engine/tissues.py`, `engine/phantom.py`, `engine/api.py`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** An MRI engine operates on tissue label IDs (`0=Background`, `1=CSF`, `2=Gray Matter`, `3=White Matter`, `4=Fat/Scalp`) mapped to `1.5T` / `3T` `T1`, `T2`, `T2*`, and `PD` values—not on pre-made photos.
- **Reference (`mrisim`):** `src/tissue_db.py`, `src/phantom.py`
- **Verify visually:** Run `python engine/api.py`, open `simulator.html`, see the concentric ellipse brain, switch `3.0 T` / `1.5 T`, and hover any pixel to inspect its tissue name and `T1 / T2 / T2* / PD`.

### - [x] Part 2: First Signal Equation — Spin Echo (`signal`)
- **Goal:** Compute voxel-wise MRI signal intensity from tissue properties and `TR` / `TE`.
- **Files to add/edit:** `engine/signal.py`, `engine/api.py`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** How the Spin Echo equation `S = PD * (1 - exp(-TR / T1)) * exp(-TE / T2)` produces T1, T2, and PD contrast from the exact same phantom.
- **Reference (`mrisim`):** `src/signal_engine.py` (`spin_echo_signal`)
- **Verify visually:** Sweep `TR` (200–5000 ms) and `TE` (5–200 ms):
  - `TR=500, TE=15` -> **T1-weighted** (White Matter bright, CSF dark)
  - `TR=4000, TE=100` -> **T2-weighted** (CSF bright)
  - `TR=3000, TE=15` -> **PD-weighted** (flat parenchymal contrast driven by proton density)

### - [x] Part 3: Gradient Echo (GRE) & Inversion Recovery (IR) (`signal`)
- **Goal:** Support sequence selection with Flip Angle (`FA`) and Inversion Time (`TI`).
- **Files to add/edit:** `engine/signal.py`, `engine/api.py`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** Steady-state spoiled GRE weighting (`FA`, `T2*`) and selective tissue nulling in IR (`S = PD * |1 - 2*exp(-TI/T1) + exp(-TR/T1)| * exp(-TE/T2)`, nulling around `TI ≈ 0.693 * T1`).
- **Reference (`mrisim`):** `src/signal_engine.py` (`gradient_echo_signal`, `inversion_recovery_signal`)
- **Verify visually:**
  - Switch to **IR** with `TI ≈ 2500 ms` -> CSF turns black (**FLAIR**).
  - Switch to **IR** with `TI ≈ 170–220 ms` -> Fat turns black (**STIR**).
  - Switch to **GRE** and sweep `Flip Angle` (5°–90°) to observe T1 contrast change.

### - [x] Part 4: Live Signal Curves & Metrics (`curves` + `metrics`)
- **Goal:** Plot live tissue signal curves in JS alongside calculated `Scan Time` and relative `SNR` from Python.
- **Files to add/edit:** `engine/metrics.py`, `engine/api.py`, second `<canvas>` in `client/simulator.html`, curve renderer in `client/simulator.js`.
- **What you learn:** Contrast between two tissues equals the vertical gap between their recovery/decay curves at the active `TR`/`TE`.
- **Reference (`mrisim`):** `src/signal_engine.py` (`calculate_snr`, `calculate_scan_time`), `src/app_curves.py`
- **Verify visually:** Dragging `TR` or `TE` moves a vertical marker across the WM/GM/CSF curves and updates `Scan Time` and relative `SNR` in real time.

### - [x] Part 5: 2D k-space Pipeline (`kspace`)
- **Goal:** Transform the signal image into spatial frequencies using `np.fft` and reconstruct it back.
- **Files to add/edit:** `engine/kspace.py`, `engine/api.py`, k-space `<canvas>` in `client/simulator.html`, `client/simulator.js`.
- **What you learn:** MRI scanners acquire frequency-domain k-space, not direct images: `Image -> 2D FFT -> Matrix Crop / Zero-Fill / Hamming Filter -> 2D IFFT -> Magnitude Image`.
- **Reference (`mrisim`):** `src/kspace.py` (`simulate_acquisition`)
- **Verify visually:**
  - View the log-magnitude k-space (`log(1 + |K|)`) next to the image.
  - Lower `Matrix Size` (`64 / 128 / 256`) to see blurring and Gibbs ringing.
  - Toggle center-only vs outer-only k-space masks to see contrast (center) vs edges (outer).

### - [x] Part 6: Noise & Acquisition Trade-offs (`noise` — Rician, NEX, FOV)
- **Goal:** Add realistic k-space noise, signal averaging (`NEX`), and field-of-view (`FOV`) aliasing.
- **Files to add/edit:** `engine/kspace.py`, `engine/api.py`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** Why magnitude MRI noise follows a Rician distribution (from complex Gaussian k-space noise), why `NEX` improves SNR by `sqrt(NEX)` at the cost of scan time, and how undersized `FOV` causes wraparound.
- **Reference (`mrisim`):** `src/rician.py`, `src/kspace.py`
- **Verify visually:** Increase noise / lower `NEX` to observe grain and background floor; increase `NEX` to smooth noise while scan time doubles; shrink `FOV` below object size to observe wraparound aliasing.

### - [x] Part 7: Classic Artifacts (`artifacts` — Motion & Chemical Shift)
- **Goal:** Generate physical MRI artifacts in the frequency/k-space domain rather than as image filters.
- **Files to add/edit:** `engine/artifacts.py`, `engine/api.py`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** Periodic phase errors along phase-encode k-space lines create motion ghosts, while fat's 3.5 ppm frequency offset shifts fat pixels along the frequency-encode axis inversely with receiver bandwidth.
- **Reference (`mrisim`):** `src/artifacts.py` (`add_motion_artifact`, `add_chemical_shift_artifact`)
- **Verify visually:** Toggle **Motion** to see discrete phase-encode ghost copies; toggle **Chemical Shift** and lower bandwidth to see bright/dark boundary rims around fat.

### - [x] Part 8: 3D Volume / Real Brain Slicing & `simulate(params)` Orchestrator
- **Goal:** Unify all modules behind a single `simulate(params)` entry point and swap in a real multi-slice or 3D brain label volume.
- **Files to add/edit:** `engine/simulator.py`, `engine/volume3d.py`, `engine/api.py`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** Clean separation between anatomy data and the physics pipeline—once `phantom` is decoupled, the same physics chain renders real MRI anatomy in Axial, Coronal, and Sagittal views.
- **Reference (`mrisim`):** `src/phantom3d.py`, `src/simulator.py` (`Simulator.simulate`)
- **Verify visually:** Switch orientation (`Axial / Coronal / Sagittal`) and scrub the slice slider to page through real brain anatomy using every sequence, k-space control, and artifact built in Parts 1–7.

---

## Phase 2: Clinical Sequences, Pathology & Viewer Tools

### - [x] Part 9: Advanced Clinical Sequences (FSE, bSSFP & DWI / ADC)
- **Goal:** Add Fast Spin Echo (EPG echo train + `ky` T2-blur + `ETL` scan-time speedup), Balanced SSFP (`T2/T1` bright-fluid steady state), and Diffusion MRI (`b-value` exponential decay + `ADC` map).
- **Files added/edited:** `engine/tissues.py`, `engine/signal.py`, `engine/kspace.py`, `engine/metrics.py`, `engine/simulator.py`, `engine/api.py`, `client/simulator.html`, `client/simulator.js`.
- **Reference (`mrisim`):** `src/fse.py`, `src/signal_engine.py` (`balanced_ssfp_signal`), `src/phantom3d_extended.py` (`simulate_diffusion_3d_slice`, `simulate_adc_map_3d`).
- **Verify visually:** Switch to **FSE T2** (`ETL=16`) to see `16×` faster scan time; switch to **bSSFP** (`TR=10, TE=5, FA=45°`) for bright CSF and vessels; switch between **DWI** (`b=1000`) and **ADC** map to see CSF attenuate on DWI while remaining highest on ADC.

### - [x] Part 10: Pathology Demo, Gadolinium Contrast & Fat Suppression
- **Goal:** Paint focal brain pathologies (MS plaques, acute infarct, enhancing tumour, microhaemorrhage) into the phantom, add Gadolinium `T1` shortening, and support spectral fat saturation (`CHESS`).
- **Files added/edited:** `engine/tissues.py`, `engine/contrast.py`, `engine/signal.py`, `engine/simulator.py`, `engine/api.py`, `client/simulator.html`, `client/simulator.js`.
- **Reference (`mrisim`):** `src/tissue_db.py`, `src/rendering.py` (`paint_brain_pathology`, `apply_gd`, `apply_fat_sat`).
- **Verify visually:** Pick **Enhancing Tumour** on `T1w` (`TR=500, TE=15`) then switch **Gadolinium** to `1×` / `2×` to watch the tumour light up; pick **Acute Infarct** and switch **DWI** vs **ADC**; pick **MS Plaques** on **FLAIR**; toggle **Fat Suppression** (`CHESS`) to null scalp fat without darkening CSF or brain.

### - [x] Part 11: Clinical Viewport Tools (Orientation Letters, Tissue Overlay, Window/Level, ROI & A/B Compare)
- **Goal:** Add radiological edge labels (`A/P/R/L`, `S/I`), translucent tissue-label overlay, interactive Window/Level contrast controls, elliptical ROI mean/SD/SNR readout, and side-by-side A/B comparison.
- **Files added/edited:** `client/simulator.html`, `client/simulator.js`, `client/style.css`.
- **Reference (`mrisim`):** `src/render_overlay.py`, `src/rendering.py` (`measure_stats`), `web/app.js`.
- **Verify visually:** Toggle **Tissue Overlay** to highlight brain structures/lesions; adjust **Window / Level** sliders (or double-click canvas to reset); toggle **ROI Measure** and drag on the brain to read mean/SD/SNR; click **Pin A (Compare)** then change TR/TE or add Gd to compare side-by-side.

### - [x] Part 12: Multi-Region Anatomy (Spine, Knee, Abdomen) & Pyodide Browser Build
- **Goal:** Support additional 3D anatomical regions and run `engine/` directly inside the browser via Pyodide with zero local backend required.
- **Files added/edited:** `engine/data/*_atlas.npy`, `engine/tissues.py`, `engine/contrast.py`, `engine/volume3d.py`, `engine/metrics.py`, `engine/simulator.py`, `client/engine-worker.js`, `client/simulator.html`, `client/simulator.js`, `README.md`.
- **Reference (`mrisim`):** `src/body_phantoms.py`, `src/nifti_region.py`, `src/web_adapter.py`, `web/worker.js`.
- **Verify visually:** Switch **Anatomy** between **Brain**, **Lumbar Spine**, **Knee**, and **Abdomen** (auto-selecting Sagittal for Spine/Knee and Axial for Brain/Abdomen); run either with `python engine/api.py` or directly in-browser via Pyodide by serving the repo root (`npx serve .` → `/client/simulator.html`).

---

## Phase 3: Teaching Visuals, Advanced Physics & Platform Integration

### - [x] Part 13: Show-the-Math Pixel Inspector & Shareable URL State
- **Goal:** Display the active sequence's exact signal equation with hovered pixel values (`T1`, `T2`, `T2*`, `PD`, `TR`, `TE`, `FA`, `TI`) plugged in, and serialize simulator setups into shareable URL query/hash links.
- **Files to add/edit:** `client/simulator.html`, `client/simulator.js`, `client/style.css`.
- **What you learn:** How closed-form MRI equations directly produce each pixel's intensity and how stateless URL parameters reproduce an exact scan configuration.
- **Reference (`mrisim`):** `web/app.js`
- **Verify visually:** Hover over White Matter, Gray Matter, or CSF to see the substituted formula and resulting intensity; click **Copy Link**, open it in a new tab, and confirm the exact anatomy, sequence, and parameters restore automatically.

### - [x] Part 14: Live Pulse Sequence Diagram (PSD)
- **Goal:** Render an interactive timing diagram showing RF pulses, slice/phase/frequency gradients, and echo readout for the active sequence (`SE`, `GRE`, `IR`, `FSE`, `BSSFP`, `DWI`).
- **Files to add/edit:** `client/psd.js`, `client/simulator.html`, `client/simulator.js`, `client/style.css`.
- **What you learn:** The physical event order inside a single `TR` (excitation -> inversion/refocusing/diffusion gradients -> readout at `TE`) and how changing timing parameters reshapes the diagram.
- **Reference (`mrisim`):** `src/psd.py`
- **Verify visually:** Switch between **SE**, **GRE**, **IR**, **FSE**, **bSSFP**, and **DWI** and verify each sequence draws its distinct pulse/gradient/echo timeline and updates when `TR`, `TE`, `TI`, or `ETL` change.

### - [ ] Part 15: Parallel Imaging (SENSE / GRAPPA) & Partial Fourier
- **Goal:** Add undersampled phase-encoding acceleration (`R = 2, 3, 4`) with `g · sqrt(R)` SNR penalty and Partial Fourier (`7/8`, `6/8`, `5/8`) k-space truncation with zero-fill / Hermitian symmetry.
- **Files to add/edit:** `engine/kspace.py`, `engine/metrics.py`, `engine/simulator.py`, `engine/api.py`, `client/engine-worker.js`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** How scanners cut scan time by skipping k-space lines, why acceleration amplifies noise by `g · sqrt(R)`, and how Partial Fourier trades resolution/symmetry for shorter `TR`/`TE`/scan time.
- **Reference (`mrisim`):** `src/acceleration.py`, `src/kspace.py`
- **Verify visually:** Increase **Acceleration (`R`)** from `1` to `4` (and toggle **SENSE / GRAPPA**) to watch scan time drop by `R×` while noise/SNR worsens; select **Partial Fourier `5/8`** and inspect the cropped k-space view.

### - [ ] Part 16: B0 Inhomogeneity, Susceptibility Dropout & bSSFP Banding
- **Goal:** Generate a simple 2D `B0` off-resonance field map to drive GRE `T2*` susceptibility dropout near air/bone boundaries and characteristic dark banding nulls on **bSSFP**.
- **Files to add/edit:** `engine/b0.py`, `engine/signal.py`, `engine/simulator.py`, `engine/api.py`, `client/engine-worker.js`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** Why magnetic field inhomogeneity (`ΔB0`) destroys signal in gradient-echo sequences and creates phase-null bands at `Δf = ±1 / (2·TR)` in balanced SSFP.
- **Reference (`mrisim`):** `src/b0.py`, `src/signal_engine.py`
- **Verify visually:** Enable **B0 Inhomogeneity** on **bSSFP** and sweep `TR` (`4–20 ms`) to watch dark off-resonance bands move and multiply; switch to **GRE** with long `TE` to see localized susceptibility signal loss.

### - [ ] Part 17: Dixon Fat–Water Separation & Quantitative MRI Maps (T1 / T2)
- **Goal:** Add two-point **Dixon** fat–water separation (in-phase / opposed-phase / water / fat / fat-fraction) and synthetic **qMRI** parameter maps (`T1 Map`, `T2 Map`) derived from multi-acquisition fitting.
- **Files to add/edit:** `engine/dixon.py`, `engine/qmri.py`, `engine/simulator.py`, `engine/api.py`, `client/engine-worker.js`, `client/simulator.html`, `client/simulator.js`.
- **What you learn:** How fat–water phase cycling separates water and fat signals cleanly, and how quantitative maps measure physical tissue values (ms) instead of arbitrary grayscale contrast.
- **Reference (`mrisim`):** `src/dixon.py`, `src/qmri.py`
- **Verify visually:** Switch to **Dixon** to inspect **Water**, **Fat**, and **In-/Opposed-Phase** images (note the dark India-ink boundary on opposed-phase); switch to **qMRI T1 / T2 Map** and hover tissues to verify recovered `T1`/`T2` ms values match the tissue table.

### - [ ] Part 18: Interactive 3-Plane Localizer (Axial + Coronal + Sagittal Sync)
- **Goal:** Add a compact 3-plane scout strip showing **Axial**, **Coronal**, and **Sagittal** reference slices simultaneously with cross-hair slice lines synced to the main viewport.
- **Files to add/edit:** `engine/volume3d.py`, `engine/api.py`, `client/engine-worker.js`, `client/simulator.html`, `client/simulator.js`, `client/style.css`.
- **What you learn:** How real MRI consoles link slice coordinates across all three orthogonal planes so clicking one plane moves the slice inside the 3D volume.
- **Reference (`mrisim`):** `src/scan_geometry.py`, `web/app.js`
- **Verify visually:** Load a 3D region (**Brain**, **Spine**, **Knee**, or **Abdomen**), click inside any scout panel, and watch both the crosshair lines and the main MRI viewport jump to the synced slice.

### - [ ] Part 19: Protocol Planner Workspace
- **Goal:** Build a lightweight scanner-console exam planner (`client/protocol.html`) with predefined clinical exam queues (Brain, Lumbar Spine, Knee, Abdomen), scout prescription, and **Apply & Acquire** powered by the existing engine.
- **Files to add/edit:** `engine/protocols.py`, `engine/api.py`, `client/protocol.html`, `client/protocol.js`, nav links in `client/*.html`, `client/style.css`.
- **What you learn:** How a full MRI exam chains multiple sequences together with per-series orientation, slice, FOV, scan time, and SNR tracking.
- **Reference (`mrisim`):** `src/protocols.py`, `web/protocol.html`, `web/protocol.js`
- **Verify visually:** Open `protocol.html`, select a **Brain** or **Knee** exam, pick a queued sequence, adjust plane/slice on the scout, click **Apply & Acquire**, and see the rendered series plus total scan time.

### - [ ] Part 20: Live Course & Quiz Integration
- **Goal:** Connect guided lessons in `course.html` to `simulator.html` via deep links and optionally power `quiz-play.html` questions with live images rendered by the Fable-5 engine.
- **Files to add/edit:** `client/course.html`, `client/quiz-play.html`, `client/simulator.js`.
- **What you learn:** Turning the standalone simulation engine into a unified learning platform where reading lessons and quizzes reuse the same live physics engine.
- **Reference (`mrisim`):** `web/course.js`, `web/quiz.js`
- **Verify visually:** Click **Try in Simulator** inside a lesson in `course.html` to launch `simulator.html` with that lesson's sequence/parameters pre-loaded; open a scan question in `quiz-play.html` and confirm the live-rendered MRI image displays and grades correctly.
