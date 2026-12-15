# Mistri Print

Turn a smartphone photo of a broken household part into a calibrated, printable 3D replacement model in minutes.

Built for our hackathon to help local Indian repair workers (*mistris*), furniture shops, and makerspaces replace small broken parts—like cabinet knobs, plastic clips, caps, and latches—that manufacturers don't sell separately.

---

## The Problem

When a ₹30 plastic clip or cabinet knob breaks, people often end up replacing an entire drawer, door, or appliance because exact spare parts aren't sold in local hardware stores. Local repair technicians need a simple, mobile-first tool that works in English, हिंदी, and मराठी without requiring CAD expertise.

---

## How Our Algorithm Works

Instead of guessing 3D geometry from a single uncalibrated photo, Mistri Print uses a 4-stage computer vision and parametric CAD pipeline:

1. **ArUco Mat Calibration & Perspective Correction (`backend/app/cv_engine.py`)**
   - The user places the broken part on a printable 140 × 140 mm mat with four `DICT_4X4_50` ArUco corner markers.
   - OpenCV detects the markers and applies a 4-point perspective warp (`cv2.getPerspectiveTransform` + `cv2.warpPerspective`) to flatten camera tilt and compute an exact `pixels_per_mm` scale.
   - If no mat is present, it falls back to an uncalibrated estimate and flags the user to verify with a ruler or caliper.

2. **Contour Segmentation & Shape Classification**
   - The flattened image is smoothed with a Gaussian blur, processed with Canny edge detection and morphological closing, and filtered for the main part contour.
   - Geometric descriptors—circularity (`4π × Area / Perimeter²`), bounding-box aspect ratio, and convex-hull solidity—classify the part into one of four repair categories (`cabinet_knob`, `cylindrical_cap`, `plastic_clip`, `simple_latch`).

3. **Parametric CAD & STL/3MF Export (`backend/app/cad_generator.py`)**
   - Dimensions (head diameter, height, base diameter, screw-hole bore, wall thickness) can be adjusted via sliders or numeric inputs while a live Three.js viewport updates in real time.
   - On export, the backend validates geometric constraints (such as minimum wall thickness) and builds a watertight triangle mesh via revolved lathe profiles or box primitives, writing both binary `.stl` and `.3mf` files.

4. **Safety Engine & Post-Print Fit Check (`backend/app/safety_engine.py`)**
   - A conservative rule check blocks parts tied to gas stoves/regulators, mains electricity, high heat/pressure, vehicles, or medical devices.
   - After printing, users can enter or scan the printed part's dimensions to verify it falls within tolerance (e.g., `±0.5 mm`).

---

## Why Use Mistri Print

- **Real printable files**: Generates watertight `.stl` and `.3mf` meshes ready for any FDM slicer (Creality, Bambu Lab, Prusa).
- **Made for local workshops**: Supports English, Hindi, and Marathi UI plus Hindi voice commands (`"Photo kheecho"`, `"Scan karo"`).
- **Offline-friendly core**: Runs locally with FastAPI + SQLite (or PostgreSQL in Docker) and requires no paid cloud AI keys.
- **Community 3D Library**: Workshops can browse, customize, and reuse verified repair-part templates.

---

## Run Locally

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Clone the repository
```bash
git clone https://github.com/mandalejayesh10-stack/mistri-print.git
cd mistri-print
```

### 2. Start the Backend (FastAPI + OpenCV)
```bash
cd backend
python -m venv .venv

# Windows:
.\.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Backend API docs: `http://localhost:8000/docs`

### 3. Start the Frontend (Next.js + Three.js)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev -- -p 3001
```
Open `http://localhost:3001` in your browser and click **Continue as Ramesh Mistri (Demo)** → **SCAN A BROKEN PART** → **Load ArUco Sample Knob** to test the full pipeline.

### Run Backend Tests
```bash
cd backend
.\.venv\Scripts\python -m pytest -v
```

### Run with Docker (PostgreSQL + Backend + Frontend)
```bash
docker compose up --build -d
```
