import os
from fastapi.testclient import TestClient
from app.main import app, SAMPLES_DIR
from app.seed_samples import ensure_sample_images

client = TestClient(app)


def test_health_and_dashboard():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    stats = client.get("/api/dashboard/stats")
    assert stats.status_code == 200
    data = stats.json()
    assert "total_scans" in data
    assert "saved_designs" in data


def test_safety_engine_blocks_unsafe_parts():
    safe = client.post("/api/safety/check", json={"part_name": "Wooden Cabinet Knob", "category": "cabinet_knob"})
    assert safe.status_code == 200
    assert safe.json()["allowed"] is True
    assert safe.json()["status"] == "safe"

    gas = client.post("/api/safety/check", json={"part_name": "LPG Gas Stove Regulator Knob"})
    assert gas.status_code == 200
    assert gas.json()["allowed"] is False
    assert gas.json()["status"] == "restricted"
    assert "professional assessment" in gas.json()["message"]

    med = client.post("/api/safety/check", json={"part_name": "Oxygen Concentrator Valve"})
    assert med.status_code == 200
    assert med.json()["allowed"] is False


def test_cv_scan_with_aruco_sample():
    sample_path = ensure_sample_images(SAMPLES_DIR)
    assert os.path.exists(sample_path)
    with open(sample_path, "rb") as f:
        res = client.post(
            "/api/scan/analyze",
            files={"file": ("sample.png", f, "image/png")},
            data={"capture_angle": "top", "part_hint": "cabinet knob"},
        )
    assert res.status_code == 200
    data = res.json()
    assert data["aruco_detected"] is True
    assert data["perspective_corrected"] is True
    assert data["aruco_markers_count"] >= 4
    assert len(data["measurements"]) >= 4


def test_cad_generation_and_stl_3mf_download():
    res = client.post(
        "/api/cad/generate",
        json={
            "title": "Test Cabinet Knob",
            "template_id": "cabinet_knob",
            "parameters": {
                "diameter": 35.2,
                "height": 28.4,
                "base_diameter": 22.0,
                "screw_hole_diameter": 4.2,
                "screw_length": 14.0,
            },
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["triangle_count"] > 100
    assert data["estimated_volume_cm3"] > 0

    stl = client.get(data["stl_url"])
    assert stl.status_code == 200
    assert len(stl.content) > 84

    threemf = client.get(data["threemf_url"])
    assert threemf.status_code == 200
    assert len(threemf.content) > 100


def test_fit_verification():
    res = client.post(
        "/api/verify/fit",
        json={
            "part_title": "Test Cabinet Knob",
            "tolerance_mm": 0.5,
            "original_dims": {"diameter": 35.2, "height": 28.4},
            "printed_dims": {"diameter": 35.0, "height": 28.2},
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["passed"] is True
    assert data["max_deviation_mm"] == 0.2
    assert "does not prove mechanical strength" in data["disclaimer"]
