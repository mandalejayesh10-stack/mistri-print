"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Compass,
  Mic,
  MicOff,
  Plane,
  ShieldAlert,
  Sparkles,
  Sun,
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
  onScanLatencyMs?: (ms: number) => void;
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

export default function SmartScanner({ t, onSendToCad, onScanLatencyMs }: SmartScannerProps) {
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

  // Real device checks: level sensor, live frame luminance, airplane/offline state
  const [tiltDeg, setTiltDeg] = useState<{ beta: number; gamma: number } | null>(null);
  const [lightLuma, setLightLuma] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [lastScanMs, setLastScanMs] = useState<number | null>(null);

  useEffect(() => {
    const updateNet = () => setIsOffline(!navigator.onLine);
    updateNet();
    window.addEventListener("online", updateNet);
    window.addEventListener("offline", updateNet);

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      if (typeof ev.beta === "number" && typeof ev.gamma === "number") {
        setTiltDeg({
          beta: Number(ev.beta.toFixed(1)),
          gamma: Number(ev.gamma.toFixed(1)),
        });
      }
    };
    window.addEventListener("deviceorientation", handleOrientation);

    return () => {
      window.removeEventListener("online", updateNet);
      window.removeEventListener("offline", updateNet);
      window.removeEventListener("deviceorientation", handleOrientation);
    };
  }, []);

  useEffect(() => {
    if (!cameraActive) {
      setLightLuma(null);
      return;
    }
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 64;
    sampleCanvas.height = 48;
    const ctx = sampleCanvas.getContext("2d");
    const timer = window.setInterval(() => {
      if (!videoRef.current || !ctx || videoRef.current.readyState < 2) return;
      ctx.drawImage(videoRef.current, 0, 0, 64, 48);
      const data = ctx.getImageData(0, 0, 64, 48).data;
      let sum = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      setLightLuma(Math.round(sum / pixels));
    }, 500);

    return () => window.clearInterval(timer);
  }, [cameraActive]);

  const isLevelOk =
    tiltDeg !== null && Math.abs(tiltDeg.beta) <= 6 && Math.abs(tiltDeg.gamma) <= 6;
  const lightStatus =
    lightLuma === null
      ? "Open camera to measure"
      : lightLuma < 50
      ? `Too dark (${lightLuma}/255)`
      : lightLuma > 220
      ? `Glare / bright (${lightLuma}/255)`
      : `Good lighting (${lightLuma}/255)`;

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
    const t0 = performance.now();
    try {
      const res = await analyzePartScan(blob, captureAngle, partHint, manualCategory || undefined);
      const elapsed = Math.round(performance.now() - t0);
      setLastScanMs(elapsed);
      onScanLatencyMs?.(elapsed);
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
      <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-4 sm:p-6 space-y-4 comic-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F294D]">
              Smart Part Scanner & Calibration
            </h2>
            <p className="text-sm text-slate-600">
              Place the broken part on the ArUco calibration mat. Capture multiple views for best accuracy.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleVoiceCommand}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition cursor-pointer ${
              listening
                ? "bg-red-50 border-[#DC2626] text-[#DC2626]"
                : "bg-blue-50 hover:bg-blue-100 border-[#1D4ED8]/30 text-[#1D4ED8]"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#DC2626]" />}
            {listening ? "Listening (Hindi/EN)..." : "Voice Command"}
          </button>
        </div>

        {/* Phone Capture Readiness: Level, Light & Offline Check */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 font-mono-tech ${
              tiltDeg === null
                ? "bg-slate-50 border-slate-200 text-slate-600"
                : isLevelOk
                ? "bg-blue-50 border-[#1D4ED8] text-[#1D4ED8]"
                : "bg-amber-50 border-amber-400 text-amber-900"
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>
              {tiltDeg === null
                ? "Level: No tilt sensor"
                : isLevelOk
                ? `Level OK (${tiltDeg.beta}°, ${tiltDeg.gamma}°)`
                : `Tilt: ${tiltDeg.beta}°, ${tiltDeg.gamma}°`}
            </span>
          </div>

          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 font-mono-tech ${
              lightLuma === null
                ? "bg-slate-50 border-slate-200 text-slate-600"
                : lightLuma >= 50 && lightLuma <= 220
                ? "bg-blue-50 border-[#1D4ED8] text-[#1D4ED8]"
                : "bg-amber-50 border-amber-400 text-amber-900"
            }`}
          >
            <Sun className="w-4 h-4 shrink-0" />
            <span>Light: {lightStatus}</span>
          </div>

          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 font-mono-tech ${
              isOffline
                ? "bg-[#FACC15]/30 border-[#0F294D] text-[#0F294D] font-bold"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
          >
            <Plane className="w-4 h-4 shrink-0 text-[#DC2626]" />
            <span>
              {isOffline
                ? "Airplane / Offline Mode"
                : lastScanMs !== null
                ? `Last Scan: ${lastScanMs} ms`
                : "Offline-Ready Engine"}
            </span>
          </div>
        </div>

        <p className="text-xs font-mono-tech text-[#0F294D] bg-[#FACC15]/25 px-3.5 py-2.5 rounded-xl border border-[#FACC15]">
          {t.voiceHint}
          {voiceTranscript && <span className="ml-2 font-bold text-[#1D4ED8]">{voiceTranscript}</span>}
        </p>

        {/* Capture Angle Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CAPTURE_ANGLES.map((ang) => (
            <button
              key={ang.id}
              type="button"
              onClick={() => setCaptureAngle(ang.id)}
              className={`py-2.5 px-3 rounded-xl text-sm font-bold border-2 transition cursor-pointer ${
                captureAngle === ang.id
                  ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                  : "bg-white text-[#0F294D] border-slate-200 hover:border-[#1D4ED8]"
              }`}
            >
              {ang.label}
            </button>
          ))}
        </div>

        {/* Part Name Hint & Manual Category Override */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#0F294D] mb-1">
              Part Name / Description (used by Safety Engine)
            </label>
            <input
              type="text"
              value={partHint}
              onChange={(e) => setPartHint(e.target.value)}
              placeholder="e.g. Wardrobe Cabinet Knob, Plastic Clip"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F294D] mb-1">
              Category Override (optional)
            </label>
            <select
              value={manualCategory}
              onChange={(e) => setManualCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm font-semibold focus:outline-none focus:border-[#1D4ED8]"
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
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-sm cursor-pointer transition"
          >
            <Camera className="w-5 h-5" />
            {cameraActive ? "Capture Frame Now" : t.openCamera}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white font-bold text-sm cursor-pointer transition"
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
            className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#0F294D] border-2 border-[#0F294D] font-display font-bold text-sm comic-shadow-mint cursor-pointer transition"
          >
            <Sparkles className="w-5 h-5 text-[#DC2626]" />
            {t.useSample}
          </button>
        </div>

        {cameraError && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
            {cameraError}
          </div>
        )}

        {/* Live Camera Viewfinder */}
        <div className={cameraActive ? "relative rounded-xl overflow-hidden bg-black border-2 border-[#1D4ED8]" : "hidden"}>
          <video ref={videoRef} className="w-full max-h-[360px] object-cover" playsInline muted />
          <div className="absolute inset-6 border-2 border-dashed border-[#FACC15] rounded-xl pointer-events-none flex items-end justify-center pb-3">
            <span className="bg-[#0F294D]/90 text-[#FACC15] font-mono-tech text-xs px-3 py-1 rounded-full">
              Align part + 4 ArUco corner markers inside frame
            </span>
          </div>
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border-2 border-[#1D4ED8] p-8 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
          <p className="text-sm font-mono-tech text-[#0F294D] font-semibold">
            Running OpenCV ArUco calibration, perspective correction & contour segmentation...
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border-2 border-[#DC2626] text-[#DC2626] p-4 rounded-xl text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Analysis Result */}
      {result && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: CV Overlay & Recognition */}
          <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-4 comic-shadow">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[#0F294D]">
                OpenCV Segmentation & Calibration
              </h3>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-mono-tech font-bold ${
                  result.aruco_detected
                    ? "bg-[#FACC15] text-[#0F294D]"
                    : "bg-red-100 text-[#DC2626]"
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
                className="w-full rounded-xl border border-slate-200 object-contain max-h-[300px] bg-slate-50"
              />
            )}

            <div className="grid grid-cols-2 gap-3 text-sm bg-blue-50 p-3.5 rounded-xl border border-blue-200">
              <div>
                <div className="text-xs text-slate-500">Detected Component</div>
                <div className="font-bold text-[#0F294D]">{result.recognized_label}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Confidence</div>
                <div className="font-mono-tech font-bold text-[#1D4ED8]">
                  {Math.round(result.recognition_confidence * 100)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Suggested Template</div>
                <div className="font-semibold text-[#0F294D]">{result.suggested_template}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Perspective Corrected</div>
                <div className="font-semibold text-[#0F294D]">
                  {result.perspective_corrected ? "Yes (4-point warp)" : "No"}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600">
              <strong className="text-[#0F294D]">Method:</strong> {result.confidence_method}
            </div>

            {result.image_quality_warnings.length > 0 && (
              <div className="space-y-1.5">
                {result.image_quality_warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-300 p-2.5 rounded-lg"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Measurements & Safety Gate */}
          <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-4 comic-shadow">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[#0F294D]">
                Smart Measurement Engine (mm)
              </h3>
              <span className="text-xs font-mono-tech font-bold text-[#1D4ED8]">
                {result.pixels_per_mm ? `${result.pixels_per_mm} px/mm` : ""}
              </span>
            </div>

            {result.safety_status === "restricted" ? (
              <div className="p-4 rounded-xl bg-red-50 border-2 border-[#DC2626] text-[#DC2626] flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 shrink-0" />
                <div className="text-sm">
                  <div className="font-bold">Safety Restriction Triggered</div>
                  <p className="mt-1">{result.safety_message}</p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-blue-50 border border-[#1D4ED8]/30 text-[#0F294D] flex items-center gap-2 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <span>{result.safety_message}</span>
              </div>
            )}

            <div className="space-y-3">
              {editedMeasurements.map((m) => (
                <div
                  key={m.key}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <div>
                    <div className="text-sm font-bold text-[#0F294D]">{m.label}</div>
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
                      className="w-24 px-2.5 py-2 rounded-lg border-2 border-slate-300 text-right font-mono-tech font-bold text-sm bg-white text-[#1D4ED8] focus:outline-none focus:border-[#1D4ED8]"
                    />
                    <span className="text-xs font-mono-tech text-slate-500">mm</span>
                  </div>
                </div>
              ))}
            </div>

            {result.missing_measurements.length > 0 && (
              <div className="text-xs text-[#0F294D] bg-[#FACC15]/20 border border-[#FACC15] p-3 rounded-xl">
                <strong>Manual / Multi-angle check recommended:</strong>{" "}
                {result.missing_measurements.join(", ")}
              </div>
            )}

            <button
              type="button"
              disabled={result.safety_status === "restricted"}
              onClick={proceedToCad}
              className="w-full min-h-12 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#FACC15] hover:bg-[#eab308] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-[#0F294D] border-2 border-[#0F294D] font-display font-bold text-sm comic-shadow-mint cursor-pointer transition"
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
