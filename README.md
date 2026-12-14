# Mistri Print

**AI-Powered Mobile Reverse Engineering & 3D Repair Manufacturing Platform**

Mistri Print transforms an ordinary smartphone into a repair-part scanning, calibrated measurement, parametric CAD generation, and 3D-printing assistant built for local Indian repair workers (*mistris*), furniture workshops, and makerspaces.

---

## Core Architecture

- **Frontend (`frontend/`)**: Next.js 15+, React 19, TypeScript, Tailwind CSS v4, Three.js (`OrbitControls`), Lucide Icons, Web Speech API (Hindi/English voice commands), English / हिंदी / मराठी localization.
- **Backend (`backend/`)**: Python FastAPI, Pydantic, SQLAlchemy (SQLite for zero-config local development, PostgreSQL-ready via `DATABASE_URL`).
- **Computer Vision (`backend/app/cv_engine.py`)**: OpenCV (`cv2.aruco` `DICT_4X4_50` marker detection, 4-point perspective warp, Canny + morphological contour segmentation, geometric shape descriptors, image quality checks).
- **Parametric CAD Generator (`backend/app/cad_generator.py`)**: Procedural watertight mesh generation with constraint validation, exporting real binary **STL** and **3MF** files for 4 templates:
  1. `cabinet_knob` (Round Cabinet Knob with screw bore)
  2. `cylindrical_cap` (Cylindrical Cap)
  3. `plastic_clip` (U-Channel Plastic Clip)
  4. `mechanical_latch` (Basic Mechanical Latch)
- **Safety Engine (`backend/app/safety_engine.py`)**: Conservative rule-based gate rejecting gas, electrical safety, flame/high-temp, pressure-bearing, critical load-bearing, vehicle safety, and medical equipment parts.

---

## Quick Start (Local Development)

### 1. Start the Backend (FastAPI + OpenCV)
```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs available at `http://localhost:8000/docs`.

### 2. Start the Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## End-to-End Demo Workflow (Broken Cabinet Knob)

1. **Sign In**: Click **Continue as Ramesh Mistri (Demo)** on the login screen.
2. **New Scan**: Navigate to **New Scan** and click **Load ArUco Sample Knob** (or upload/capture a photo on a 4-marker ArUco mat).
3. **Computer Vision & Measurements**: OpenCV detects the 4 ArUco markers, performs perspective correction, segments the knob, and estimates dimensions in millimeters (`Head Diameter`, `Total Height`, `Base Diameter`, `Screw Hole`).
4. **3D Studio**: Click **Generate Parametric 3D Model** to inspect the live Three.js 3D mesh, tweak sliders if needed, and click **Generate 3D Model** on the left panel to build the binary `.stl` and `.3mf` files.
5. **Download & Print**: Click **Download STL** or **Download 3MF**, and optionally save a print profile (PETG, 0.20mm layer height, 40% infill).
6. **Fit Verification**: Open **Fit Verify**, enter the printed part's measured dimensions, and generate a tolerance report.

---

## Running Tests

```bash
cd backend
.\.venv\Scripts\pytest -v
```

---

## Production Deployment (Docker Compose + PostgreSQL)

```bash
docker compose up --build -d
```
