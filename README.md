# Fable-5 — Interactive MRI Physics Platform

An interactive web platform for learning MRI physics, pulse sequence weighting, k-space reconstruction, artifact analysis, and multi-sequence clinical protocol planning — powered by a pure Python + NumPy simulation engine that runs either locally or directly in the browser via Pyodide.

## Folder Structure

- `engine/` — Pure Python + NumPy MRI physics engine (single source of truth)
  - `tissues.py`, `phantom.py`, `volume3d.py` — 1.5T / 3T tissue constants, 2D synthetic phantom, and 3D multi-plane atlas slicing with 3-plane scouts
  - `signal.py`, `dixon.py`, `qmri.py` — SE, FSE, GRE, bSSFP, IR (FLAIR/STIR), DWI/ADC, two-point Dixon fat–water separation, and quantitative T1/T2 maps
  - `contrast.py` — Brain pathologies (MS plaques, acute infarct, enhancing tumour, microhaemorrhage), Gadolinium T1 shortening, and CHESS fat suppression
  - `kspace.py`, `artifacts.py`, `b0.py` — 2D FFT k-space pipeline, Hamming filter, SENSE/GRAPPA parallel imaging, Partial Fourier, Rician noise, NEX, FOV wraparound, motion ghosting, chemical shift, and B0 inhomogeneity / bSSFP banding
  - `metrics.py`, `protocols.py`, `simulator.py`, `api.py` — Scan time / contrast / SNR metrics, clinical exam protocols, unified `simulate(params)` orchestrator, and zero-dependency HTTP bridge (port `8000`)
  - `data/` — 3D anatomical atlases (`brainweb_sub04_anat.npy`, `spine_atlas.npy`, `knee_atlas.npy`, `abdomen_atlas.npy`)
- `client/` — Vanilla HTML, CSS, and JavaScript frontend
  - `simulator.html` / `simulator.js` — Pinned 3-zone MRI scanner console with tabbed controls (`Scan`, `Contrast`, `Quality`, `Tissues`), direct canvas Window/Level drag, ROI measurement, A/B compare, Pixel Inspector, live equation readout, shareable URL state, and toggleable `3-Plane`, `k-space`, `Curve`, and `PSD` (`psd.js`) drawer panels
  - `protocol.html` / `protocol.js` — Pinned 3-zone Protocol Planner console with exam worklist queues (`Brain`, `Spine`, `Knee`, `Abdomen`), 3-plane scout prescription, and `Apply & Acquire`
  - `course.html` / `courses.html` — 10 guided lessons with deep links (`Try in Simulator`) into exact simulator presets
  - `quiz.html` / `quiz-play.html` — 8 interactive scan-reading questions powered by live engine renders (with static image fallback)
  - `reference.html`, `login.html`, `register.html`, `index.html` — Reference library, auth pages, and landing page
  - `engine-worker.js` — Pyodide + NumPy Web Worker for zero-backend in-browser simulation
  - `splash.js` — Canvas2D Spin Echo boot animation synced to engine startup progress
- `server/` — Express 5 REST API integrated with Supabase Auth and Swagger UI (port `5000`)

## Tech Stack

- **Physics Engine:** Pure Python 3 + NumPy (runs locally via `http.server` or in-browser via Pyodide)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript, HTML Canvas2D
- **Auth Backend:** Node.js, Express 5, Supabase Auth (`@supabase/supabase-js`), Swagger UI (`swagger-ui-express`)

## Quick Start

### 1. Run the MRI Physics Engine (Recommended — fastest)

Requires Python 3 and `numpy`:

```bash
python engine/api.py
```

The physics bridge listens on `http://127.0.0.1:8000`. Open `client/index.html` or `client/simulator.html` (via Live Server or directly).

### 2. In-Browser Pyodide Mode (Zero Python Install)

Serve the repository root over HTTP so the Web Worker can load `engine/*.py` and `engine/data/*.npy`:

```bash
npx serve .
```

Then open `http://localhost:3000/client/simulator.html`. When the local Python engine is offline, the console automatically boots Pyodide + NumPy in the browser.

### 3. Run the Auth Backend (Optional — Login & Register)

1. Copy `server/.env.example` to `server/.env` and set:
   - `PORT=5000`
   - `SUPABASE_URL=your_supabase_project_url`
   - `SUPABASE_ANON_KEY=your_supabase_anon_key`
2. Start the Express server:
   ```bash
   cd server
   npm install
   npm run dev
   ```
   Interactive Swagger docs are available at `http://localhost:5000/api-docs`.

## API Endpoints

### Physics Engine (`http://127.0.0.1:8000`)

- `GET /api/engine/health` — Engine availability check
- `GET /api/engine/phantom` — 2D/3D tissue label slice and tissue constants
- `GET /api/engine/simulate` — Full MRI physics simulation (`signal`, `kspace`, `labels`, `metrics`)
- `GET /api/engine/scouts` — 3-plane orthogonal scout images (`axial`, `coronal`, `sagittal`)
- `GET /api/engine/protocols` — Predefined clinical exam protocol queues

### Auth Server (`http://localhost:5000`)

- `GET /api/health` — Server and Supabase config status
- `GET /api/health/supabase` — Live Supabase connection check
- `POST /api/auth/register` — Create an account via Supabase Auth
- `POST /api/auth/login` — Sign in with email and password via Supabase Auth
- `GET /api/courses` — Courses endpoint
