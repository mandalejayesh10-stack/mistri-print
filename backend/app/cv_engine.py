import base64
import math
import uuid
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np

from .safety_engine import evaluate_safety
from .schemas import MeasurementField, ScanAnalysisResult

# Known ArUco mat configuration: 4 corner markers (IDs 0,1,2,3) spanning 140mm x 140mm inner workspace
MAT_WIDTH_MM = 140.0
MAT_HEIGHT_MM = 140.0
SINGLE_MARKER_MM = 24.0
DEFAULT_ASSUMED_FOV_MM = 120.0  # Fallback when no ArUco mat is present (explicitly flagged)

TEMPLATE_REQUIRED_FIELDS = {
    "cabinet_knob": ["diameter", "height", "base_diameter", "screw_hole_diameter"],
    "cylindrical_cap": ["outer_diameter", "inner_diameter", "height", "wall_thickness"],
    "plastic_clip": ["width", "length", "height", "slot_gap"],
    "simple_latch": ["length", "width", "thickness", "hole_diameter"],
}

CATEGORY_LABELS = {
    "cabinet_knob": "Cabinet Knob",
    "cylindrical_cap": "Mechanical Cap",
    "plastic_clip": "Plastic Clip",
    "simple_latch": "Simple Latch",
}

SUGGESTED_TEMPLATES = {
    "cabinet_knob": "Round Cabinet Knob",
    "cylindrical_cap": "Cylindrical Cap",
    "plastic_clip": "Simple Plastic Clip",
    "simple_latch": "Basic Mechanical Latch",
}


def _check_image_quality(img: np.ndarray) -> List[str]:
    warnings: List[str] = []
    h, w = img.shape[:2]
    if min(h, w) < 360:
        warnings.append("Low image resolution detected (<360px). Move closer or use higher camera quality.")

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    lap_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    if lap_var < 45.0:
        warnings.append(f"Image appears blurry (sharpness={lap_var:.1f}). Hold smartphone steady.")

    mean_brightness = float(np.mean(gray))
    if mean_brightness < 45.0:
        warnings.append("Image is too dark. Turn on flash or move to brighter lighting.")
    elif mean_brightness > 225.0:
        warnings.append("Image is overexposed. Reduce direct glare on the part.")

    return warnings


def _detect_aruco_and_warp(img: np.ndarray) -> Tuple[np.ndarray, bool, int, Optional[float]]:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    aruco_dict = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
    parameters = cv2.aruco.DetectorParameters()
    detector = cv2.aruco.ArucoDetector(aruco_dict, parameters)
    corners, ids, _ = detector.detectMarkers(gray)

    if ids is None or len(ids) == 0:
        return img.copy(), False, 0, None

    marker_count = len(ids)
    # Estimate pixels per mm from the first detected marker's side length
    c0 = corners[0][0]
    side_px = float(np.linalg.norm(c0[0] - c0[1]))
    px_per_mm = side_px / SINGLE_MARKER_MM if side_px > 5 else None

    if marker_count >= 4:
        # Compute centroid of each marker and order them: TL, TR, BR, BL
        centers = np.array([np.mean(c[0], axis=0) for c in corners[:4]], dtype=np.float32)
        s = centers.sum(axis=1)
        diff = np.diff(centers, axis=1).reshape(-1)
        ordered = np.zeros((4, 2), dtype=np.float32)
        ordered[0] = centers[np.argmin(s)]      # top-left
        ordered[2] = centers[np.argmax(s)]      # bottom-right
        ordered[1] = centers[np.argmin(diff)]   # top-right
        ordered[3] = centers[np.argmax(diff)]   # bottom-left

        out_px = 700
        dst = np.array([[0, 0], [out_px - 1, 0], [out_px - 1, out_px - 1], [0, out_px - 1]], dtype=np.float32)
        M = cv2.getPerspectiveTransform(ordered, dst)
        warped = cv2.warpPerspective(img, M, (out_px, out_px))
        return warped, True, marker_count, out_px / MAT_WIDTH_MM

    annotated = img.copy()
    cv2.aruco.drawDetectedMarkers(annotated, corners, ids)
    return annotated, False, marker_count, px_per_mm


def _segment_component(img: np.ndarray) -> Tuple[Optional[np.ndarray], np.ndarray]:
    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    # Combine adaptive threshold and Canny edges for robust segmentation on varied mats
    edges = cv2.Canny(blurred, 35, 110)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel, iterations=2)

    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None, img.copy()

    # Filter out tiny noise or full-frame border contours
    frame_area = float(h * w)
    valid = [
        c for c in contours
        if 0.008 * frame_area < cv2.contourArea(c) < 0.85 * frame_area
    ]
    if not valid:
        return None, img.copy()

    best = max(valid, key=cv2.contourArea)
    return best, img.copy()


def _classify_contour(contour: np.ndarray) -> Tuple[str, float]:
    area = cv2.contourArea(contour)
    perimeter = cv2.arcLength(contour, True)
    if perimeter <= 0 or area <= 0:
        return "cabinet_knob", 0.50

    circularity = (4.0 * math.pi * area) / (perimeter * perimeter)
    x, y, bw, bh = cv2.boundingRect(contour)
    aspect_ratio = max(bw, bh) / max(1.0, float(min(bw, bh)))
    hull = cv2.convexHull(contour)
    hull_area = cv2.contourArea(hull)
    solidity = area / max(1.0, hull_area)

    # Geometric heuristic classification
    if circularity >= 0.72 and aspect_ratio < 1.28:
        conf = min(0.95, 0.72 + (circularity - 0.72) * 0.8)
        return "cabinet_knob", round(conf, 2)
    if circularity >= 0.58 and aspect_ratio < 1.35 and solidity > 0.85:
        return "cylindrical_cap", round(min(0.89, 0.65 + circularity * 0.25), 2)
    if solidity < 0.78:
        return "plastic_clip", round(min(0.88, 0.65 + (1.0 - solidity) * 0.6), 2)
    if aspect_ratio >= 1.45:
        return "simple_latch", round(min(0.90, 0.62 + min(aspect_ratio - 1.45, 1.5) * 0.15), 2)

    return "cabinet_knob", 0.64


def analyze_part_image(
    image_bytes: bytes,
    capture_angle: str = "top",
    part_hint: str = "",
    manual_category: Optional[str] = None,
) -> ScanAnalysisResult:
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image. Please upload a valid JPEG or PNG file.")

    # Resize very large phone photos to keep mobile/low-end processing fast
    max_dim = 960
    h, w = img.shape[:2]
    if max(h, w) > max_dim:
        scale = max_dim / float(max(h, w))
        img = cv2.resize(img, (int(w * scale), int(h * scale)))

    warnings = _check_image_quality(img)
    processed_img, perspective_corrected, marker_count, px_per_mm = _detect_aruco_and_warp(img)

    aruco_detected = marker_count > 0
    if not aruco_detected:
        warnings.append(
            "No ArUco calibration markers detected. Using uncalibrated FOV estimate — verify dimensions with a ruler or caliper."
        )
        px_per_mm = processed_img.shape[1] / DEFAULT_ASSUMED_FOV_MM

    contour, overlay = _segment_component(processed_img)
    contour_area_px = 0

    if contour is not None:
        contour_area_px = int(cv2.contourArea(contour))
        x, y, bw, bh = cv2.boundingRect(contour)
        width_mm = round(bw / px_per_mm, 1)
        height_mm = round(bh / px_per_mm, 1)

        cv2.drawContours(overlay, [contour], -1, (16, 185, 129), 2)
        cv2.rectangle(overlay, (x, y), (x + bw, y + bh), (37, 99, 235), 2)
        cv2.putText(
            overlay,
            f"{width_mm} x {height_mm} mm",
            (x, max(24, y - 8)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.65,
            (37, 99, 235),
            2,
        )
        detected_cat, confidence = _classify_contour(contour)
        conf_method = "OpenCV geometric contour descriptors (circularity, solidity, aspect ratio)"
    else:
        warnings.append("Component edges were unclear against the background. Use a plain contrasting mat.")
        width_mm, height_mm = 35.0, 35.0
        detected_cat, confidence = "cabinet_knob", 0.45
        conf_method = "Fallback default (no clear contour segmented)"

    category = manual_category if manual_category in CATEGORY_LABELS else detected_cat
    source = "aruco_calibrated" if aruco_detected else "contour_estimated"
    uncertainty = 0.4 if aruco_detected else 3.5

    # Build category-specific measurement list
    measurements: List[MeasurementField] = []
    missing: List[str] = []

    if category == "cabinet_knob":
        diam = round(max(12.0, min(80.0, (width_mm + height_mm) / 2.0)), 1)
        measurements = [
            MeasurementField(key="diameter", label="Head Diameter", value_mm=diam, uncertainty_mm=uncertainty, confidence=confidence, source=source),
            MeasurementField(key="height", label="Total Height", value_mm=round(diam * 0.8, 1), uncertainty_mm=2.5, confidence=0.62, source="template_default" if capture_angle == "top" else source),
            MeasurementField(key="base_diameter", label="Base Diameter", value_mm=round(diam * 0.62, 1), uncertainty_mm=2.0, confidence=0.60, source="template_default"),
            MeasurementField(key="screw_hole_diameter", label="Screw Hole Diameter", value_mm=4.2, uncertainty_mm=0.3, confidence=0.55, source="template_default"),
        ]
        if capture_angle == "top":
            missing = ["height (capture side view or enter manually)", "screw_hole_diameter (verify M4/M5 screw)"]
    elif category == "cylindrical_cap":
        diam = round(max(10.0, min(100.0, (width_mm + height_mm) / 2.0)), 1)
        measurements = [
            MeasurementField(key="outer_diameter", label="Outer Diameter", value_mm=diam, uncertainty_mm=uncertainty, confidence=confidence, source=source),
            MeasurementField(key="inner_diameter", label="Inner Diameter", value_mm=round(diam - 4.0, 1), uncertainty_mm=1.5, confidence=0.58, source="template_default"),
            MeasurementField(key="height", label="Cap Height", value_mm=round(diam * 0.65, 1), uncertainty_mm=2.0, confidence=0.60, source="template_default" if capture_angle == "top" else source),
            MeasurementField(key="wall_thickness", label="Wall Thickness", value_mm=2.0, uncertainty_mm=0.4, confidence=0.55, source="template_default"),
        ]
        if capture_angle == "top":
            missing = ["height (capture side view)", "inner_diameter (measure mating shaft)"]
    elif category == "plastic_clip":
        measurements = [
            MeasurementField(key="width", label="Clip Width", value_mm=round(max(10.0, min(80.0, width_mm)), 1), uncertainty_mm=uncertainty, confidence=confidence, source=source),
            MeasurementField(key="length", label="Clip Length", value_mm=round(max(12.0, min(100.0, height_mm)), 1), uncertainty_mm=uncertainty, confidence=confidence, source=source),
            MeasurementField(key="height", label="Clip Depth/Height", value_mm=14.0, uncertainty_mm=2.0, confidence=0.55, source="template_default"),
            MeasurementField(key="slot_gap", label="Slot Gap", value_mm=6.0, uncertainty_mm=1.0, confidence=0.55, source="template_default"),
        ]
        missing = ["slot_gap (verify thickness of clipped panel)"]
    else:  # simple_latch
        measurements = [
            MeasurementField(key="length", label="Latch Length", value_mm=round(max(20.0, min(120.0, max(width_mm, height_mm))), 1), uncertainty_mm=uncertainty, confidence=confidence, source=source),
            MeasurementField(key="width", label="Latch Width", value_mm=round(max(10.0, min(60.0, min(width_mm, height_mm))), 1), uncertainty_mm=uncertainty, confidence=confidence, source=source),
            MeasurementField(key="thickness", label="Plate Thickness", value_mm=4.5, uncertainty_mm=0.8, confidence=0.55, source="template_default"),
            MeasurementField(key="hole_diameter", label="Mounting Hole", value_mm=4.5, uncertainty_mm=0.5, confidence=0.55, source="template_default"),
        ]
        missing = ["thickness (capture side view)"]

    _, buf = cv2.imencode(".jpg", overlay, [cv2.IMWRITE_JPEG_QUALITY, 82])
    overlay_b64 = base64.b64encode(buf.tobytes()).decode("ascii")

    safety = evaluate_safety(part_hint or CATEGORY_LABELS[category], "", category)

    return ScanAnalysisResult(
        scan_id=f"scan_{uuid.uuid4().hex[:10]}",
        capture_angle=capture_angle,
        aruco_detected=aruco_detected,
        aruco_markers_count=marker_count,
        perspective_corrected=perspective_corrected,
        pixels_per_mm=round(px_per_mm, 3) if px_per_mm else None,
        contour_area_px=contour_area_px,
        bounding_box_mm={"width": width_mm, "height": height_mm},
        image_quality_warnings=warnings,
        recognized_category=category,
        recognized_label=CATEGORY_LABELS[category],
        recognition_confidence=confidence,
        confidence_method=conf_method,
        is_demo_data=not aruco_detected,
        suggested_template=SUGGESTED_TEMPLATES[category],
        required_measurements=TEMPLATE_REQUIRED_FIELDS[category],
        missing_measurements=missing,
        measurements=measurements,
        safety_status=safety.status,
        safety_message=safety.message,
        preview_overlay_base64=f"data:image/jpeg;base64,{overlay_b64}",
    )
