"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Mic,
  MicOff,
  ShieldAlert,
  Sparkles,
  Upload,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  API_BASE,
  analyzePartScan,
  MeasurementField,
  ScanAnalysisResult,
} from "@/lib/api";

interface SmartScannerProps {
  t: Record<string, string>;
  onSendToCad: (
    templateId: string,
    title: string,
    params: Record<string, number>,
    scanResult: ScanAnalysisResult
  ) => void;
}

const CAPTURE_ANGLES = [
  { id: "top", label: "Top View" },
  { id: "side", label: "Side View" },
  { id: "front", label: "Front View" },
  { id: "extra", label: "Extra Angle" },
];

const CATEGORY_OPTIONS = [
  { id: "cabinet_knob", label: "Cabinet Knob (Round)" },
  { id: "cylindrical_cap", label: "Mechanical Cap" },
  { id: "plastic_clip", label: "Plastic Clip" },
  { id: "simple_latch", label: "Simple Latch" },
];

export default function SmartScanner({ t, onSendToCad }: SmartScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [captureAngle, setCaptureAngle] = useState("top");
  const [partHint, setPartHint] = useState("Cabinet Knob");
  const [manualCategory, setManualCategory] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanAnalysisResult | null>(null);
  const [editedMeasurements, setEditedMeasurements] = useState<MeasurementField[]>([]);
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string>("");

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch {
      setCameraError(
        "Camera permission denied or no camera available on this device. Use Photo Upload or Load Sample Knob below."
      );
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((tr) => tr.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const runAnalysis = async (blob: Blob) => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyzePartScan(blob, captureAngle, partHint, manualCategory || undefined);
      setResult(res);
      setEditedMeasurements(res.measurements);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to analyze scan");
    } finally {
      setLoading(false);
    }
  };

  const captureFromCamera = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 800;
    canvas.height = video.videoHeight || 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          stopCamera();
          runAnalysis(blob);
        }
      },
      "image/jpeg",
      0.9
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) runAnalysis(file);
  };

  const loadSampleKnob = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`${API_BASE}/api/scan/sample-image`);
      if (!resp.ok) throw new Error("Could not fetch sample calibration image");
      const blob = await resp.blob();
      await runAnalysis(blob);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Sample load failed");
      setLoading(false);
    }
  };

  const toggleVoiceCommand = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setVoiceTranscript("Speech recognition not supported in this browser (try Chrome on Android).");
      return;
    }
    const recognition = new SR();
    recognition.lang = "hi-IN";
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript.toLowerCase();
      setVoiceTranscript(`Heard: "${text}"`);
      if (text.includes("photo") || text.includes("kheecho") || text.includes("scan")) {
        if (cameraActive) captureFromCamera();
        else loadSampleKnob();
      } else if (text.includes("knob")) {
        setPartHint("Cabinet Knob");
        setManualCategory("cabinet_knob");
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleMeasurementChange = (key: string, val: string) => {
    const num = parseFloat(val);
    setEditedMeasurements((prev) =>
      prev.map((m) =>
        m.key === key
          ? { ...m, value_mm: Number.isNaN(num) ? 0 : num, source: "manual_input" }
          : m
      )
    );
  };

  const proceedToCad = () => {
    if (!result) return;
    const params: Record<string, number> = {};
    editedMeasurements.forEach((m) => {
      params[m.key] = m.value_mm;
    });
    const templateMap: Record<string, string> = {
      cabinet_knob: "cabinet_knob",
      cylindrical_cap: "cylindrical_cap",
      plastic_clip: "plastic_clip",
      simple_latch: "mechanical_latch",
    };
    const chosenCat = manualCategory || result.recognized_category;
    onSendToCad(templateMap[chosenCat] || "cabinet_knob", partHint || result.recognized_label, params, result);
  };

  return (
    <div className="space-y-6">
      {/* Capture Controls Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Smart Part Scanner & Calibration</h2>
            <p className="text-sm text-slate-600">
              Place the broken part on the ArUco calibration mat. Capture multiple views for best accuracy.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleVoiceCommand}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition ${
              listening
                ? "bg-red-50 border-red-300 text-red-700"
                : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-blue-600" />}
            {listening ? "Listening (Hindi/EN)..." : "Voice Command"}
          </button>
        </div>

        <p className="text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200/80">
          {t.voiceHint} {voiceTranscript && <span className="ml-2 font-semibold text-blue-700">{voiceTranscript}</span>}
        </p>

        {/* Capture Angle Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CAPTURE_ANGLES.map((ang) => (
            <button
              key={ang.id}
              type="button"
              onClick={() => setCaptureAngle(ang.id)}
              className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
                captureAngle === ang.id
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {ang.label}
            </button>
          ))}
        </div>

        {/* Part Name Hint & Manual Category Override */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Part Name / Description (used by Safety Engine)
            </label>
            <input
              type="text"
              value={partHint}
              onChange={(e) => setPartHint(e.target.value)}
              placeholder="e.g. Wardrobe Cabinet Knob, Plastic Clip"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Category Override (optional)
            </label>
            <select
              value={manualCategory}
              onChange={(e) => setManualCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Auto-detect via OpenCV</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Camera / Upload / Sample Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={cameraActive ? captureFromCamera : startCamera}
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-xs"
          >
            <Camera className="w-5 h-5" />
            {cameraActive ? "Capture Frame Now" : t.openCamera}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm"
          >
            <Upload className="w-5 h-5" />
            {t.uploadPhoto}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={loadSampleKnob}
            disabled={loading}
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
          >
            <Sparkles className="w-5 h-5" />
            {t.useSample}
          </button>
        </div>

        {cameraError && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            {cameraError}
          </div>
        )}

        {/* Live Camera Viewfinder */}
        <div className={cameraActive ? "relative rounded-xl overflow-hidden bg-black" : "hidden"}>
          <video ref={videoRef} className="w-full max-h-[360px] object-cover" playsInline muted />
          <div className="absolute inset-6 border-2 border-dashed border-emerald-400/80 rounded-xl pointer-events-none flex items-end justify-center pb-3">
            <span className="bg-black/70 text-white text-xs px-3 py-1 rounded-full">
              Align part + 4 ArUco corner markers inside frame
            </span>
          </div>
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-semibold text-slate-700">
            Running OpenCV ArUco calibration, perspective correction & contour segmentation...
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      {/* Analysis Result */}
      {result && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: CV Overlay & Recognition */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">OpenCV Segmentation & Calibration</h3>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                  result.aruco_detected
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {result.aruco_detected
                  ? `ArUco Calibrated (${result.aruco_markers_count} markers)`
                  : "Uncalibrated Estimate"}
              </span>
            </div>

            {result.preview_overlay_base64 && (
              <img
                src={result.preview_overlay_base64}
                alt="OpenCV segmented overlay"
                className="w-full rounded-xl border border-slate-200 object-contain max-h-[300px] bg-slate-50"
              />
            )}

            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Detected Component</div>
                <div className="font-bold text-slate-900">{result.recognized_label}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Confidence</div>
                <div className="font-bold text-blue-700">
                  {Math.round(result.recognition_confidence * 100)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Suggested Template</div>
                <div className="font-semibold text-slate-800">{result.suggested_template}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Perspective Corrected</div>
                <div className="font-semibold text-slate-800">
                  {result.perspective_corrected ? "Yes (4-point warp)" : "No"}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-500">
              <strong>Method:</strong> {result.confidence_method}
            </div>

            {result.image_quality_warnings.length > 0 && (
              <div className="space-y-1.5">
                {result.image_quality_warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 p-2.5 rounded-lg"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Measurements & Safety Gate */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Smart Measurement Engine (mm)</h3>
              <span className="text-xs font-mono-tech text-slate-500">
                {result.pixels_per_mm ? `${result.pixels_per_mm} px/mm` : ""}
              </span>
            </div>

            {result.safety_status === "restricted" ? (
              <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-red-600 shrink-0" />
                <div className="text-sm">
                  <div className="font-bold">Safety Restriction Triggered</div>
                  <p className="mt-1">{result.safety_message}</p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{result.safety_message}</span>
              </div>
            )}

            <div className="space-y-3">
              {editedMeasurements.map((m) => (
                <div
                  key={m.key}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{m.label}</div>
                    <div className="text-[11px] text-slate-500 font-mono-tech">
                      ±{m.uncertainty_mm} mm • {m.source.replace(/_/g, " ")}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      value={m.value_mm}
                      onChange={(e) => handleMeasurementChange(m.key, e.target.value)}
                      className="w-24 px-2.5 py-2 rounded-lg border border-slate-300 text-right font-mono-tech font-bold text-sm bg-white"
                    />
                    <span className="text-xs font-semibold text-slate-500">mm</span>
                  </div>
                </div>
              ))}
            </div>

            {result.missing_measurements.length > 0 && (
              <div className="text-xs text-slate-600 bg-blue-50 border border-blue-200 p-3 rounded-xl">
                <strong>Manual / Multi-angle check recommended:</strong>{" "}
                {result.missing_measurements.join(", ")}
              </div>
            )}

            <button
              type="button"
              disabled={result.safety_status === "restricted"}
              onClick={proceedToCad}
              className="w-full min-h-12 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-sm transition"
            >
              <span>Generate Parametric 3D Model</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
