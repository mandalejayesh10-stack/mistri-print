import hashlib
import os
import uuid
from typing import List, Optional

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from . import cad_generator, cv_engine, models, safety_engine, schemas
from .database import Base, engine, get_db
from .seed_samples import ensure_sample_images

STORAGE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "storage")
SAMPLES_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "samples")
os.makedirs(STORAGE_DIR, exist_ok=True)
os.makedirs(SAMPLES_DIR, exist_ok=True)

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Mistri Print API",
    description="AI-Powered Mobile Reverse Engineering & 3D Repair Manufacturing Platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode("utf-8")).hexdigest()


def _seed_initial_data(db: Session):
    ensure_sample_images(SAMPLES_DIR)
    if db.query(models.DesignLibraryItem).count() == 0:
        seeds = [
            models.DesignLibraryItem(
                title="Godrej-Style Wardrobe Round Knob (35mm)",
                category="cabinet_knob",
                template_id="cabinet_knob",
                measurements_json={"diameter": 35.2, "height": 28.4, "base_diameter": 22.0, "screw_hole_diameter": 4.2, "screw_length": 14.0},
                recommended_material="PETG",
                version="1.2",
                verification_status="verified",
                creator_name="Ramesh Vishwakarma",
                creator_city="Pune",
                license_type="CC-BY-4.0 (Repair Use)",
                downloads=142,
            ),
            models.DesignLibraryItem(
                title="Modular Kitchen Drawer Pull Cap (32mm)",
                category="cylindrical_cap",
                template_id="cylindrical_cap",
                measurements_json={"outer_diameter": 32.0, "inner_diameter": 27.6, "height": 18.0, "wall_thickness": 2.2},
                recommended_material="PLA+",
                version="1.0",
                verification_status="verified",
                creator_name="Suresh Mistri",
                creator_city="Nashik",
                license_type="CC0 (Public Domain)",
                downloads=89,
            ),
            models.DesignLibraryItem(
                title="Wardrobe Shelf Support Clip (18mm)",
                category="plastic_clip",
                template_id="plastic_clip",
                measurements_json={"width": 18.0, "length": 34.0, "height": 14.0, "slot_gap": 8.0, "wall_thickness": 2.8},
                recommended_material="PETG",
                version="1.1",
                verification_status="verified",
                creator_name="Anil Patil",
                creator_city="Nagpur",
                license_type="CC-BY-4.0 (Repair Use)",
                downloads=64,
            ),
            models.DesignLibraryItem(
                title="Wooden Cupboard Slide Latch",
                category="simple_latch",
                template_id="simple_latch",
                measurements_json={"length": 54.0, "width": 24.0, "thickness": 4.5, "hole_diameter": 4.5},
                recommended_material="ABS",
                version="1.0",
                verification_status="community",
                creator_name="Kiran Sharma",
                creator_city="Jaipur",
                license_type="CC-BY-SA-4.0",
                downloads=37,
            ),
        ]
        db.add_all(seeds)
        db.commit()

    if db.query(models.User).count() == 0:
        demo_user = models.User(
            name="Ramesh Mistri",
            phone="9876543210",
            workshop_name="Vishwakarma Furniture & Repair",
            city="Pune",
            preferred_language="en",
            password_hash=_hash_pw("1234"),
        )
        db.add(demo_user)
        db.commit()


@app.on_event("startup")
def on_startup():
    db = next(get_db())
    try:
        _seed_initial_data(db)
    finally:
        db.close()


@app.get("/health")
def health():
    return {"status": "ok", "service": "mistri-print-backend", "version": "1.0.0"}


# --- MODULE A: AUTH & DASHBOARD ---
@app.post("/api/auth/register", response_model=schemas.UserOut)
def register(payload: schemas.UserRegister, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.phone == payload.phone).first()
    if existing:
        raise HTTPException(status_code=400, detail="Phone number already registered")
    user = models.User(
        name=payload.name,
        phone=payload.phone,
        workshop_name=payload.workshop_name,
        city=payload.city,
        preferred_language=payload.preferred_language,
        password_hash=_hash_pw(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/api/auth/login", response_model=schemas.UserOut)
def login(payload: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.phone == payload.phone).first()
    if not user or user.password_hash != _hash_pw(payload.password):
        raise HTTPException(status_code=401, detail="Invalid phone number or PIN")
    return user


@app.get("/api/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db)):
    total_scans = db.query(models.ScanProject).count()
    generated_designs = db.query(models.ScanProject).filter(models.ScanProject.stl_filename.isnot(None)).count()
    verified_parts = db.query(models.FitVerification).filter(models.FitVerification.passed.is_(True)).count()
    saved_designs = db.query(models.DesignLibraryItem).count()
    recent_projects = (
        db.query(models.ScanProject)
        .order_by(models.ScanProject.created_at.desc())
        .limit(6)
        .all()
    )
    return {
        "total_scans": total_scans,
        "generated_designs": generated_designs,
        "verified_parts": verified_parts,
        "saved_designs": saved_designs,
        "recent_projects": [
            {
                "id": p.id,
                "title": p.title,
                "category": p.category,
                "status": p.status,
                "safety_status": p.safety_status,
                "stl_filename": p.stl_filename,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in recent_projects
        ],
    }


# --- MODULES B, C, D: SMART SCANNER & CV ---
@app.post("/api/scan/analyze", response_model=schemas.ScanAnalysisResult)
async def analyze_scan(
    file: UploadFile = File(...),
    capture_angle: str = Form("top"),
    part_hint: str = Form(""),
    manual_category: Optional[str] = Form(None),
):
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Empty file uploaded")
    try:
        return cv_engine.analyze_part_image(
            contents,
            capture_angle=capture_angle,
            part_hint=part_hint,
            manual_category=manual_category,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/scan/sample-image")
def get_sample_image():
    path = ensure_sample_images(SAMPLES_DIR)
    return FileResponse(path, media_type="image/png", filename="sample_cabinet_knob_aruco.png")


# --- MODULE G: SAFETY ENGINE ---
@app.post("/api/safety/check", response_model=schemas.SafetyCheckResponse)
def safety_check(payload: schemas.SafetyCheckRequest):
    return safety_engine.evaluate_safety(
        part_name=payload.part_name,
        description=payload.description,
        category=payload.category,
    )


# --- MODULES E & F: PARAMETRIC CAD GENERATOR & EXPORTS ---
@app.post("/api/cad/generate", response_model=schemas.CadGenerateResponse)
def generate_cad(payload: schemas.CadGenerateRequest, db: Session = Depends(get_db)):
    safety = safety_engine.evaluate_safety(payload.title, payload.part_description, payload.template_id)
    if not safety.allowed:
        raise HTTPException(status_code=403, detail=safety.message)

    tris, val_warnings = cad_generator.validate_and_generate_mesh(payload.template_id, payload.parameters)
    bbox, volume_cm3 = cad_generator.compute_mesh_stats(tris)

    file_id = uuid.uuid4().hex[:10]
    stl_filename = f"{payload.template_id}_{file_id}.stl"
    threemf_filename = f"{payload.template_id}_{file_id}.3mf"

    stl_path = os.path.join(STORAGE_DIR, stl_filename)
    threemf_path = os.path.join(STORAGE_DIR, threemf_filename)

    cad_generator.write_binary_stl(tris, stl_path)
    cad_generator.write_3mf(tris, threemf_path, part_name=payload.title)

    project = None
    if payload.project_id:
        project = db.query(models.ScanProject).filter(models.ScanProject.id == payload.project_id).first()

    if project is None:
        project = models.ScanProject(
            title=payload.title,
            category=payload.template_id,
            template_id=payload.template_id,
            status="modeled",
            measurements_json=payload.parameters,
            parameters_json=payload.parameters,
            safety_status=safety.status,
            safety_reason=safety.message,
            stl_filename=stl_filename,
            threemf_filename=threemf_filename,
        )
        db.add(project)
    else:
        project.title = payload.title
        project.template_id = payload.template_id
        project.parameters_json = payload.parameters
        project.stl_filename = stl_filename
        project.threemf_filename = threemf_filename
        project.status = "modeled"

    db.commit()
    db.refresh(project)

    return schemas.CadGenerateResponse(
        project_id=project.id,
        template_id=payload.template_id,
        stl_url=f"/api/cad/download/{stl_filename}",
        threemf_url=f"/api/cad/download/{threemf_filename}",
        stl_filename=stl_filename,
        threemf_filename=threemf_filename,
        triangle_count=len(tris),
        bounding_box_mm=bbox,
        estimated_volume_cm3=volume_cm3,
        safety_status=safety.status,
        validation_warnings=val_warnings,
    )


@app.get("/api/cad/download/{filename}")
def download_cad_file(filename: str):
    safe_name = os.path.basename(filename)
    path = os.path.join(STORAGE_DIR, safe_name)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="CAD file not found")
    media_type = "application/vnd.ms-package.3dmanufacturing-3dmodel+xml" if safe_name.endswith(".3mf") else "application/sla"
    return FileResponse(path, media_type=media_type, filename=safe_name)


# --- MODULE H: 3D PRINTING INTEGRATION ---
@app.get("/api/print/jobs")
def list_print_jobs(db: Session = Depends(get_db)):
    jobs = db.query(models.PrintJob).order_by(models.PrintJob.created_at.desc()).limit(25).all()
    return [
        {
            "id": j.id,
            "project_id": j.project_id,
            "part_title": j.part_title,
            "printer_name": j.printer_name,
            "material": j.material,
            "layer_height_mm": j.layer_height_mm,
            "infill_percent": j.infill_percent,
            "orientation": j.orientation,
            "estimated_minutes": j.estimated_minutes,
            "estimated_grams": j.estimated_grams,
            "status": j.status,
            "created_at": j.created_at.isoformat() if j.created_at else None,
        }
        for j in jobs
    ]


@app.post("/api/print/jobs")
def create_print_job(payload: schemas.PrintJobCreate, db: Session = Depends(get_db)):
    # Simple conservative print time/weight estimate based on infill & layer height
    base_mins = 35.0 * (0.2 / max(0.08, payload.layer_height_mm))
    infill_factor = 0.7 + (payload.infill_percent / 100.0) * 0.8
    est_mins = int(round(base_mins * infill_factor))
    est_grams = round(10.0 + (payload.infill_percent / 100.0) * 12.0, 1)

    job = models.PrintJob(
        project_id=payload.project_id,
        part_title=payload.part_title,
        printer_name=payload.printer_name,
        material=payload.material,
        layer_height_mm=payload.layer_height_mm,
        infill_percent=payload.infill_percent,
        orientation=payload.orientation,
        estimated_minutes=est_mins,
        estimated_grams=est_grams,
        status="exported",
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return {
        "id": job.id,
        "estimated_minutes": job.estimated_minutes,
        "estimated_grams": job.estimated_grams,
        "status": job.status,
        "note": "Print profile saved. Download STL/3MF to slice and send to printer (Wi-Fi OctoPrint/Moonraker bridge ready).",
    }


# --- MODULE I: FIT VERIFICATION ---
@app.post("/api/verify/fit", response_model=schemas.FitVerifyResponse)
def verify_fit(payload: schemas.FitVerifyRequest, db: Session = Depends(get_db)):
    comparisons = []
    max_dev = 0.0
    for key, orig_val in payload.original_dims.items():
        printed_val = float(payload.printed_dims.get(key, orig_val))
        diff = round(abs(float(orig_val) - printed_val), 2)
        if diff > max_dev:
            max_dev = diff
        comparisons.append(
            {
                "dimension": key,
                "original_mm": round(float(orig_val), 2),
                "printed_mm": round(printed_val, 2),
                "difference_mm": diff,
                "within_tolerance": diff <= payload.tolerance_mm,
            }
        )

    passed = max_dev <= payload.tolerance_mm
    record = models.FitVerification(
        project_id=payload.project_id,
        part_title=payload.part_title,
        tolerance_mm=payload.tolerance_mm,
        original_dims_json=payload.original_dims,
        printed_dims_json=payload.printed_dims,
        max_deviation_mm=max_dev,
        passed=passed,
        notes="Within configured dimensional tolerance." if passed else "Exceeds configured dimensional tolerance.",
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return schemas.FitVerifyResponse(
        verification_id=record.id,
        part_title=payload.part_title,
        tolerance_mm=payload.tolerance_mm,
        comparisons=comparisons,
        max_deviation_mm=max_dev,
        passed=passed,
        disclaimer="Important: Dimensional matching does not prove mechanical strength, safety, or functional compatibility.",
    )


# --- MODULE J: MISTRI PRINT INTELLIGENCE NETWORK (3D LIBRARY) ---
@app.get("/api/library")
def list_library(q: str = "", category: str = "", db: Session = Depends(get_db)):
    query = db.query(models.DesignLibraryItem)
    if category and category != "all":
        query = query.filter(models.DesignLibraryItem.category == category)
    items = query.order_by(models.DesignLibraryItem.downloads.desc()).all()
    if q.strip():
        ql = q.strip().lower()
        items = [i for i in items if ql in i.title.lower() or ql in i.category.lower() or ql in i.creator_city.lower()]
    return [
        {
            "id": i.id,
            "title": i.title,
            "category": i.category,
            "template_id": i.template_id,
            "measurements": i.measurements_json,
            "recommended_material": i.recommended_material,
            "version": i.version,
            "verification_status": i.verification_status,
            "creator_name": i.creator_name,
            "creator_city": i.creator_city,
            "license_type": i.license_type,
            "downloads": i.downloads,
        }
        for i in items
    ]


@app.post("/api/library")
def publish_to_library(
    title: str = Form(...),
    category: str = Form(...),
    template_id: str = Form(...),
    recommended_material: str = Form("PETG"),
    creator_name: str = Form("Local Mistri"),
    creator_city: str = Form("India"),
    db: Session = Depends(get_db),
):
    safety = safety_engine.evaluate_safety(title, "", category)
    if not safety.allowed:
        raise HTTPException(status_code=403, detail=safety.message)
    item = models.DesignLibraryItem(
        title=title,
        category=category,
        template_id=template_id,
        recommended_material=recommended_material,
        creator_name=creator_name,
        creator_city=creator_city,
        verification_status="community",
        downloads=1,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "title": item.title, "verification_status": item.verification_status}
