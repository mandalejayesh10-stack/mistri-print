export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface MeasurementField {
  key: string;
  label: string;
  value_mm: number;
  uncertainty_mm: number;
  confidence: number;
  source: string;
}

export interface ScanAnalysisResult {
  scan_id: string;
  capture_angle: string;
  aruco_detected: boolean;
  aruco_markers_count: number;
  perspective_corrected: boolean;
  pixels_per_mm: number | null;
  contour_area_px: number;
  bounding_box_mm: { width: number; height: number };
  image_quality_warnings: string[];
  recognized_category: string;
  recognized_label: string;
  recognition_confidence: number;
  confidence_method: string;
  is_demo_data: boolean;
  suggested_template: string;
  required_measurements: string[];
  missing_measurements: string[];
  measurements: MeasurementField[];
  safety_status: string;
  safety_message: string;
  preview_overlay_base64: string | null;
}

export interface CadGenerateResponse {
  project_id: number;
  template_id: string;
  stl_url: string;
  threemf_url: string;
  stl_filename: string;
  threemf_filename: string;
  triangle_count: number;
  bounding_box_mm: { x_mm: number; y_mm: number; z_mm: number };
  estimated_volume_cm3: number;
  safety_status: string;
  validation_warnings: string[];
}

export interface LibraryItem {
  id: number;
  title: string;
  category: string;
  template_id: string;
  measurements: Record<string, number>;
  recommended_material: string;
  version: string;
  verification_status: string;
  creator_name: string;
  creator_city: string;
  license_type: string;
  downloads: number;
}

export interface UserProfile {
  id: number;
  name: string;
  phone: string;
  workshop_name: string;
  city: string;
  preferred_language: string;
}

export async function fetchDashboardStats() {
  const res = await fetch(`${API_BASE}/api/dashboard/stats`);
  if (!res.ok) throw new Error("Failed to load dashboard stats");
  return res.json();
}

export async function analyzePartScan(
  file: Blob,
  captureAngle: string,
  partHint: string,
  manualCategory?: string
): Promise<ScanAnalysisResult> {
  const form = new FormData();
  form.append("file", file, "scan.jpg");
  form.append("capture_angle", captureAngle);
  form.append("part_hint", partHint);
  if (manualCategory) form.append("manual_category", manualCategory);

  const res = await fetch(`${API_BASE}/api/scan/analyze`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Scan analysis failed" }));
    throw new Error(err.detail || "Scan analysis failed");
  }
  return res.json();
}

export async function checkPartSafety(partName: string, description: string, category: string) {
  const res = await fetch(`${API_BASE}/api/safety/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ part_name: partName, description, category }),
  });
  if (!res.ok) throw new Error("Safety check failed");
  return res.json();
}

export async function generateCadModel(payload: {
  project_id?: number;
  title: string;
  template_id: string;
  parameters: Record<string, number>;
  part_description?: string;
}): Promise<CadGenerateResponse> {
  const res = await fetch(`${API_BASE}/api/cad/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "CAD generation failed" }));
    throw new Error(err.detail || "CAD generation failed");
  }
  return res.json();
}

export async function fetchLibrary(q = "", category = "all"): Promise<LibraryItem[]> {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category && category !== "all") params.set("category", category);
  const res = await fetch(`${API_BASE}/api/library?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to load 3D library");
  return res.json();
}

export async function fetchPrintJobs() {
  const res = await fetch(`${API_BASE}/api/print/jobs`);
  if (!res.ok) throw new Error("Failed to load print jobs");
  return res.json();
}

export async function createPrintJob(payload: {
  project_id?: number;
  part_title: string;
  printer_name: string;
  material: string;
  layer_height_mm: number;
  infill_percent: number;
  orientation: string;
}) {
  const res = await fetch(`${API_BASE}/api/print/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to save print job");
  return res.json();
}

export async function verifyPrintedFit(payload: {
  project_id?: number;
  part_title: string;
  tolerance_mm: number;
  original_dims: Record<string, number>;
  printed_dims: Record<string, number>;
}) {
  const res = await fetch(`${API_BASE}/api/verify/fit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Fit verification failed");
  return res.json();
}
