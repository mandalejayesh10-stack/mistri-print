from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field


class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=8, max_length=20)
    workshop_name: str = Field(default="Local Repair Workshop")
    city: str = Field(default="Pune")
    preferred_language: str = Field(default="en")
    password: str = Field(..., min_length=4)


class UserLogin(BaseModel):
    phone: str
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    phone: str
    workshop_name: str
    city: str
    preferred_language: str

    class Config:
        from_attributes = True


class MeasurementField(BaseModel):
    key: str
    label: str
    value_mm: float
    uncertainty_mm: float
    confidence: float
    source: str  # "aruco_calibrated" | "contour_estimated" | "manual_input" | "template_default"


class ScanAnalysisResult(BaseModel):
    scan_id: str
    capture_angle: str
    aruco_detected: bool
    aruco_markers_count: int
    perspective_corrected: bool
    pixels_per_mm: Optional[float] = None
    contour_area_px: int
    bounding_box_mm: Dict[str, float]
    image_quality_warnings: List[str]
    recognized_category: str
    recognized_label: str
    recognition_confidence: float
    confidence_method: str
    is_demo_data: bool
    suggested_template: str
    required_measurements: List[str]
    missing_measurements: List[str]
    measurements: List[MeasurementField]
    safety_status: str
    safety_message: str
    preview_overlay_base64: Optional[str] = None


class SafetyCheckRequest(BaseModel):
    part_name: str
    description: str = ""
    category: str = ""
    environment: str = "household_indoor"


class SafetyCheckResponse(BaseModel):
    allowed: bool
    status: str  # safe | restricted | review_required
    triggered_rules: List[str]
    message: str
    escalation_required: bool


class CadGenerateRequest(BaseModel):
    project_id: Optional[int] = None
    title: str = "Custom Repair Part"
    template_id: str = Field(..., description="cabinet_knob | cylindrical_cap | plastic_clip | mechanical_latch")
    parameters: Dict[str, float]
    part_description: str = ""


class CadGenerateResponse(BaseModel):
    project_id: int
    template_id: str
    stl_url: str
    threemf_url: str
    stl_filename: str
    threemf_filename: str
    triangle_count: int
    bounding_box_mm: Dict[str, float]
    estimated_volume_cm3: float
    safety_status: str
    validation_warnings: List[str]


class PrintJobCreate(BaseModel):
    project_id: Optional[int] = None
    part_title: str
    printer_name: str = "Creality Ender-3 V3"
    material: str = "PETG"
    layer_height_mm: float = 0.2
    infill_percent: int = 40
    orientation: str = "flat_base_down"


class FitVerifyRequest(BaseModel):
    project_id: Optional[int] = None
    part_title: str
    tolerance_mm: float = 0.5
    original_dims: Dict[str, float]
    printed_dims: Dict[str, float]


class FitVerifyResponse(BaseModel):
    verification_id: int
    part_title: str
    tolerance_mm: float
    comparisons: List[Dict[str, Any]]
    max_deviation_mm: float
    passed: bool
    disclaimer: str
