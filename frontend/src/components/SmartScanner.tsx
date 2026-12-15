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
      <div className="bg-[#132226] rounded-2xl border border-white/10 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Smart Part Scanner & Calibration
            </h2>
            <p className="text-sm text-slate-400">
              Place the broken part on the ArUco calibration mat. Capture multiple views for best accuracy.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleVoiceCommand}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
              listening
                ? "bg-red-500/20 border-red-400/50 text-red-300"
                : "bg-[#0B1619] hover:border-[#5EFF88]/50 border-white/15 text-slate-200"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#5EFF88]" />}
            {listening ? "Listening (Hindi/EN)..." : "Voice Command"}
          </button>
        </div>

        <p className="text-xs font-mono-tech text-slate-300 bg-[#0B1619] px-3.5 py-2.5 rounded-xl border border-white/10">
          {t.voiceHint}
          {voiceTranscript && <span className="ml-2 font-bold text-[#5EFF88]">{voiceTranscript}</span>}
        </p>

        {/* Capture Angle Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CAPTURE_ANGLES.map((ang) => (
            <button
              key={ang.id}
              type="button"
              onClick={() => setCaptureAngle(ang.id)}
              className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                captureAngle === ang.id
                  ? "bg-[#5EFF88] text-[#0B1619] border-[#5EFF88] font-bold"
                  : "bg-[#0B1619] text-slate-300 border-white/10 hover:border-white/25"
              }`}
            >
              {ang.label}
            </button>
          ))}
        </div>

        {/* Part Name Hint & Manual Category Override */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Part Name / Description (used by Safety Engine)
            </label>
            <input
              type="text"
              value={partHint}
              onChange={(e) => setPartHint(e.target.value)}
              placeholder="e.g. Wardrobe Cabinet Knob, Plastic Clip"
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1619] text-white text-sm focus:outline-none focus:border-[#5EFF88]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Category Override (optional)
            </label>
            <select
              value={manualCategory}
              onChange={(e) => setManualCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1619] text-white text-sm focus:outline-none focus:border-[#5EFF88]"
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
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm cursor-pointer transition"
          >
            <Camera className="w-5 h-5" />
            {cameraActive ? "Capture Frame Now" : t.openCamera}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0B1619] hover:bg-[#172a2f] border border-white/15 text-white font-semibold text-sm cursor-pointer transition"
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
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#5EFF88] hover:bg-[#4ae874] text-[#0B1619] font-display font-bold text-sm comic-shadow-mint cursor-pointer transition"
          >
            <Sparkles className="w-5 h-5" />
            {t.useSample}
          </button>
        </div>

        {cameraError && (
          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-sm">
            {cameraError}
          </div>
        )}

        {/* Live Camera Viewfinder */}
        <div className={cameraActive ? "relative rounded-xl overflow-hidden bg-black border border-[#5EFF88]/40" : "hidden"}>
          <video ref={videoRef} className="w-full max-h-[360px] object-cover" playsInline muted />
          <div className="absolute inset-6 border-2 border-dashed border-[#5EFF88]/85 rounded-xl pointer-events-none flex items-end justify-center pb-3">
            <span className="bg-[#0B1619]/85 text-[#5EFF88] font-mono-tech text-xs px-3 py-1 rounded-full border border-[#5EFF88]/30">
              Align part + 4 ArUco corner markers inside frame
            </span>
          </div>
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {loading && (
        <div className="bg-[#132226] rounded-2xl border border-[#5EFF88]/30 p-8 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#5EFF88] animate-spin" />
          <p className="text-sm font-mono-tech text-slate-200">
            Running OpenCV ArUco calibration, perspective correction & contour segmentation...
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-500/15 border border-red-400/40 text-red-200 p-4 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      {/* Analysis Result */}
      {result && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: CV Overlay & Recognition */}
          <div className="bg-[#132226] rounded-2xl border border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-white">
                OpenCV Segmentation & Calibration
              </h3>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-mono-tech font-semibold ${
                  result.aruco_detected
                    ? "bg-[#5EFF88]/15 text-[#5EFF88] border border-[#5EFF88]/30"
                    : "bg-amber-500/15 text-amber-300 border border-amber-400/30"
                }`}
              >
                {result.aruco_detected
                  ? `ArUco Calibrated (${result.aruco_markers_count})`
                  : "Uncalibrated Estimate"}
              </span>
            </div>

            {result.preview_overlay_base64 && (
              <img
                src={result.preview_overlay_base64}
                alt="OpenCV segmented overlay"
                className="w-full rounded-xl border border-white/10 object-contain max-h-[300px] bg-[#0B1619]"
              />
            )}

            <div className="grid grid-cols-2 gap-3 text-sm bg-[#0B1619] p-3.5 rounded-xl border border-white/10">
              <div>
                <div className="text-xs text-slate-400">Detected Component</div>
                <div className="font-bold text-white">{result.recognized_label}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Confidence</div>
                <div className="font-mono-tech font-bold text-[#5EFF88]">
                  {Math.round(result.recognition_confidence * 100)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Suggested Template</div>
                <div className="font-semibold text-slate-200">{result.suggested_template}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Perspective Corrected</div>
                <div className="font-semibold text-slate-200">
                  {result.perspective_corrected ? "Yes (4-point warp)" : "No"}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-400">
              <strong className="text-slate-200">Method:</strong> {result.confidence_method}
            </div>

            {result.image_quality_warnings.length > 0 && (
              <div className="space-y-1.5">
                {result.image_quality_warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 p-2.5 rounded-lg"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Measurements & Safety Gate */}
          <div className="bg-[#132226] rounded-2xl border border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-white">
                Smart Measurement Engine (mm)
              </h3>
              <span className="text-xs font-mono-tech text-[#5EFF88]">
                {result.pixels_per_mm ? `${result.pixels_per_mm} px/mm` : ""}
              </span>
            </div>

            {result.safety_status === "restricted" ? (
              <div className="p-4 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-red-400 shrink-0" />
                <div className="text-sm">
                  <div className="font-bold text-white">Safety Restriction Triggered</div>
                  <p className="mt-1">{result.safety_message}</p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#5EFF88]/10 border border-[#5EFF88]/30 text-[#5EFF88] flex items-center gap-2 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{result.safety_message}</span>
              </div>
            )}

            <div className="space-y-3">
              {editedMeasurements.map((m) => (
                <div
                  key={m.key}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-white/10 bg-[#0B1619]"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{m.label}</div>
                    <div className="text-[11px] text-slate-400 font-mono-tech">
                      ±{m.uncertainty_mm} mm • {m.source.replace(/_/g, " ")}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      value={m.value_mm}
                      onChange={(e) => handleMeasurementChange(m.key, e.target.value)}
                      className="w-24 px-2.5 py-2 rounded-lg border border-white/15 text-right font-mono-tech font-bold text-sm bg-[#132226] text-[#5EFF88] focus:outline-none focus:border-[#5EFF88]"
                    />
                    <span className="text-xs font-mono-tech text-slate-400">mm</span>
                  </div>
                </div>
              ))}
            </div>

            {result.missing_measurements.length > 0 && (
              <div className="text-xs text-blue-200 bg-blue-500/15 border border-blue-400/30 p-3 rounded-xl">
                <strong>Manual / Multi-angle check recommended:</strong>{" "}
                {result.missing_measurements.join(", ")}
              </div>
            )}

            <button
              type="button"
              disabled={result.safety_status === "restricted"}
              onClick={proceedToCad}
              className="w-full min-h-12 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#5EFF88] hover:bg-[#4ae874] disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-[#0B1619] font-display font-bold text-sm comic-shadow-mint cursor-pointer transition"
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
