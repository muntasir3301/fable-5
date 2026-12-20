# Fable-5 — Interactive MRI Physics Learning Platform

A web-based learning platform for MRI physics, pulse sequence weighting, k-space reconstruction, artifact analysis, and clinical safety standards.

## Folder Structure

- `client/` — Frontend pages (`index.html`, `courses.html`, `course.html`, `quiz.html`, `quiz-play.html`, `reference.html`, `login.html`, `register.html`), `style.css`, `auth.js`, and MRI scan assets in `client/img/`.
- `server/` — Express 5 REST API integrated with Supabase Auth and Swagger UI.
- `ref/` — Design references and SVG exports.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch`)
- **Backend:** Node.js, Express 5, Supabase Auth (`@supabase/supabase-js`), Swagger UI (`swagger-ui-express`)

## Quick Start

### 1. Configure & Run the Backend

1. Copy `server/.env.example` to `server/.env` and set your environment values:
   - `PORT=5000`
   - `SUPABASE_URL=your_supabase_project_url`
   - `SUPABASE_ANON_KEY=your_supabase_anon_key`
2. Install dependencies and start the server:
   ```bash
   cd server
   npm install
   npm run dev
   ```
   The API runs at `http://localhost:5000` and interactive Swagger docs are available at `http://localhost:5000/api-docs`.

### 2. Run the Frontend

Serve the `client/` directory using VS Code **Live Server** or any static file server (for example `npx serve client`) and open `index.html`.

### 3. Run the MRI Physics Simulator

The simulator supports two modes automatically:
- **Local Python Engine (fastest):** Run `python engine/api.py` (requires `numpy`), then open `client/simulator.html`.
- **In-Browser Pyodide (zero Python install):** Serve the repository root (for example `npx serve .`) and open `http://localhost:3000/client/simulator.html` — when the local API is offline, the page boots `client/engine-worker.js` with Pyodide + NumPy directly in the browser.

## API Endpoints

- `GET /api/health` — Server and Supabase config status
- `GET /api/health/supabase` — Live Supabase connection check
- `POST /api/auth/register` — Create an account via Supabase Auth
- `POST /api/auth/login` — Sign in with email and password via Supabase Auth
- `GET /api/courses` — Courses endpoint
