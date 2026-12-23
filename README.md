# AI-Assisted Interactive Engineering Simulation and Virtual Laboratory Platform

A zero-budget, full-stack virtual engineering laboratory featuring **48 labs & workshops** (**144 interactive experiments**) across Years 1–4 (`CSE`, `CSE (AI&ML)`, `AI&ML`, `CSD`, `IT`, `ECE`, `EEE`), live multi-language coding sandboxes, interactive 3D Chemistry & Physics benches, student authentication with an LMS dashboard, and a state-aware AI Lab Tutor (`Simu-Bot`).

## Features
- **48 Labs × 3 Experiments (144 total):** Deterministic pure-Python solvers with real-time sliders, waveforms, telemetry, and step validation.
- **Interactive 3D Science Bench:** 3D burette/flask/indicator titration lab (Chemistry) and optical lens bench + wave tank (Physics).
- **Live Code Sandboxes (5 languages):** Python 3, SQL (SQLite), HTML/CSS/JS (live preview + console bridge), C (`gcc`), and Java (`javac` / JDK).
- **Student Auth & LMS Dashboard:** Register/sign in via email or roll number, automatic progress save/resume (`saved_inputs`, `saved_code`, `current_step`), active streak, year-wise progress bars, and recent activity feed.
- **Context-Aware AI Tutor (`Simu-Bot`):** Reads active experiment sliders, outputs, warnings, and pasted code. Powered by Groq AI (with smart offline fallback).

## Run Locally
```powershell
.\venv\Scripts\activate
uvicorn backend.main:app --reload
```
Open localhost port `8000` in your browser.

To enable live Groq AI replies, create a `.env` file in the project root:
```env
GROQ_API_KEY=your_groq_api_key_here
```

## Deploy Free (Render)
1. Push this folder to a **GitHub** repository (`.env` and `venv/` are automatically excluded by `.gitignore`).
2. In Render, choose **New +** → **Blueprint** (or **Web Service** → **Docker**).
3. Select your GitHub repo (`render.yaml` configures the free Singapore Docker service automatically).
4. Add `GROQ_API_KEY` in the Render **Environment** tab.
5. Click **Deploy** — you'll get a live HTTPS link with Python, SQL, HTML/CSS/JS, C (`gcc`), and Java (`javac`) all working.

> **Note:** On Render's free tier, the local SQLite database file (`simuweb.db`) resets when the container redeploys or restarts. The 48 labs auto-seed on startup, so the app always boots cleanly.
