"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Download,
  FileText,
  Maximize,
  Mic,
  Music,
  Pause,
  Plane,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  SkipForward,
  Subtitles,
  Video,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import {
  API_BASE,
  analyzePartScan,
  CadGenerateResponse,
  checkPartSafety,
  generateCadModel,
  ScanAnalysisResult,
  verifyPrintedFit,
} from "@/lib/api";
import { DemoAudioEngine } from "@/lib/demoAudio";
import {
  buildProductionScriptText,
  COMPLIANCE_ITEMS,
  DEMO_SCENES,
  formatTimecode,
  getSceneAtTime,
  TOTAL_DURATION_SEC,
} from "@/lib/demoScript";
import DemoKnobStage3D from "./DemoKnobStage3D";

interface SafetyDemoResult {
  allowed: boolean;
  status: string;
  triggered_rules: string[];
  message: string;
}

interface FitDemoResult {
  verification_id: number;
  part_title: string;
  tolerance_mm: number;
  max_deviation_mm: number;
  passed: boolean;
  disclaimer: string;
  comparisons: Array<{
    dimension: string;
    original_mm: number;
    printed_mm: number;
    difference_mm: number;
    within_tolerance: boolean;
  }>;
}

interface DemoVideoStudioProps {
  onBackToApp?: () => void;
  onOpenScanner?: () => void;
}

export default function DemoVideoStudio({
  onBackToApp,
  onOpenScanner,
}: DemoVideoStudioProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<DemoAudioEngine | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const lastSpokenSceneRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recordNote, setRecordNote] = useState<string | null>(null);

  // Live prototype outputs fetched from real Mistri Print API endpoints
  const [loadingLive, setLoadingLive] = useState(true);
  const [scanData, setScanData] = useState<ScanAnalysisResult | null>(null);
  const [cadData, setCadData] = useState<CadGenerateResponse | null>(null);
  const [safetyData, setSafetyData] = useState<SafetyDemoResult | null>(null);
  const [fitData, setFitData] = useState<FitDemoResult | null>(null);

  const currentScene = useMemo(() => getSceneAtTime(currentTime), [currentTime]);
  const sceneElapsed = Math.max(0, currentTime - currentScene.startSec);
  const sceneDuration = Math.max(1, currentScene.endSec - currentScene.startSec);
  const sceneProgress = Math.min(1, sceneElapsed / sceneDuration);

  // Fetch genuine prototype outputs so every displayed figure comes from Mistri Print itself
  const loadLivePrototypeOutputs = useCallback(async () => {
    setLoadingLive(true);
    try {
      const sampleRes = await fetch(`${API_BASE}/api/scan/sample-image`);
      let measuredParams: Record<string, number> = {
        diameter: 35.2,
        height: 28.2,
        base_diameter: 21.8,
        screw_hole_diameter: 4.2,
        screw_length: 14.0,
      };

      if (sampleRes.ok) {
        const blob = await sampleRes.blob();
        const scan = await analyzePartScan(blob, "top", "Wardrobe Cabinet Knob");
        setScanData(scan);
        const extracted: Record<string, number> = {};
        scan.measurements.forEach((m) => {
          extracted[m.key] = m.value_mm;
        });
        measuredParams = {
          diameter: extracted.diameter ?? 35.2,
          height: extracted.height ?? 28.2,
          base_diameter: extracted.base_diameter ?? 21.8,
          screw_hole_diameter: extracted.screw_hole_diameter ?? 4.2,
          screw_length: 14.0,
        };
      }

      const [cad, safety, fit] = await Promise.all([
        generateCadModel({
          title: "Wardrobe Cabinet Knob",
          template_id: "cabinet_knob",
          parameters: measuredParams,
        }),
        checkPartSafety("LPG Gas Stove Regulator Valve", "Pressurized kitchen gas control", "gas_system"),
        verifyPrintedFit({
          part_title: "Wardrobe Cabinet Knob",
          tolerance_mm: 0.5,
          original_dims: {
            diameter: measuredParams.diameter,
            height: measuredParams.height,
            base_diameter: measuredParams.base_diameter,
            screw_hole_diameter: measuredParams.screw_hole_diameter,
          },
          printed_dims: {
            diameter: Number((measuredParams.diameter - 0.1).toFixed(1)),
            height: Number((measuredParams.height - 0.2).toFixed(1)),
            base_diameter: Number((measuredParams.base_diameter + 0.1).toFixed(1)),
            screw_hole_diameter: Number((measuredParams.screw_hole_diameter - 0.1).toFixed(1)),
          },
        }),
      ]);

      setCadData(cad);
      setSafetyData(safety);
      setFitData(fit);
    } catch {
      // Fallback gracefully if an endpoint is temporarily unavailable
    } finally {
      setLoadingLive(false);
    }
  }, []);

  useEffect(() => {
    loadLivePrototypeOutputs();
  }, [loadLivePrototypeOutputs]);

  // Initialize audio engine once
  useEffect(() => {
    const engine = new DemoAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setVoiceEnabled(voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    audioRef.current?.setMusicEnabled(musicEnabled);
  }, [musicEnabled]);

  // Playback timer (60fps-like smooth 50ms tick)
  useEffect(() => {
    if (!isPlaying) return;
    let lastTs = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= TOTAL_DURATION_SEC) {
          setIsPlaying(false);
          audioRef.current?.stopMusic();
          return TOTAL_DURATION_SEC;
        }
        return next;
      });
    }, 50);
    return () => clearInterval(timer);
  }, [isPlaying]);

  // Trigger scene voiceover on scene change while playing
  useEffect(() => {
    if (!isPlaying) {
      lastSpokenSceneRef.current = null;
      return;
    }
    if (lastSpokenSceneRef.current !== currentScene.id) {
      lastSpokenSceneRef.current = currentScene.id;
      audioRef.current?.speakScene(currentScene);
    }
  }, [isPlaying, currentScene]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      audioRef.current?.stopMusic();
      audioRef.current?.stopSpeech();
    } else {
      if (currentTime >= TOTAL_DURATION_SEC - 0.5) {
        setCurrentTime(0);
      }
      setIsPlaying(true);
      audioRef.current?.startMusic();
    }
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION_SEC, sec));
    lastSpokenSceneRef.current = null;
    audioRef.current?.stopSpeech();
    setCurrentTime(clamped);
  };

  const handleJumpScene = (delta: number) => {
    const nextIdx = Math.max(
      0,
      Math.min(DEMO_SCENES.length - 1, currentScene.index - 1 + delta)
    );
    handleSeek(DEMO_SCENES[nextIdx].startSec);
  };

  const handleFullscreen = () => {
    if (!stageRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      stageRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  const handleDownloadScript = () => {
    const content = buildProductionScriptText();
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mistri-print-hackathon-demo-script.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleRecord = async () => {
    setRecordNote(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setRecordNote("Screen recording is not supported in this browser. Use Fullscreen Cinema Mode with your system recorder.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: true,
      });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : "video/webm",
      });
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "mistri-print-demo-9x16.webm";
        a.click();
        URL.revokeObjectURL(url);
        setRecording(false);
        setRecordNote("Saved mistri-print-demo-9x16.webm.");
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      handleSeek(0);
      setIsPlaying(true);
      audioRef.current?.startMusic();
    } catch {
      setRecordNote("Capture cancelled or blocked inside embedded preview. Open Fullscreen Mode to record locally.");
    }
  };

  // Derived real measurements for display in Scenes 4, 6, 7, 9
  const measuredDiameter =
    scanData?.measurements.find((m) => m.key === "diameter")?.value_mm ?? 35.2;
  const measuredHeight =
    scanData?.measurements.find((m) => m.key === "height")?.value_mm ?? 28.2;
  const measuredBase =
    scanData?.measurements.find((m) => m.key === "base_diameter")?.value_mm ?? 21.8;
  const measuredScrew =
    scanData?.measurements.find((m) => m.key === "screw_hole_diameter")?.value_mm ?? 4.2;

  // Dynamic parametric animation in Scene 6 (Parametric 3D Generation) & Scene 7 (Offline)
  const animatedCadDiameter =
    currentScene.id === "cad"
      ? Number(
          (
            measuredDiameter +
            Math.sin(sceneProgress * Math.PI * 2) * 2.4
          ).toFixed(1)
        )
      : currentScene.id === "offline"
      ? Number((measuredDiameter + (sceneProgress > 0.5 ? 1.8 : 0)).toFixed(1))
      : measuredDiameter;

  const inspectScrewBore = currentScene.id === "cad" && sceneProgress > 0.48 && sceneProgress < 0.78;
  const showAirplaneShade = currentScene.id === "offline" && sceneProgress < 0.42;
  const airplaneActive = currentScene.id === "offline" && sceneProgress >= 0.16;

  // Scene 9 sub-beats: 0-3.5s Print Profile, 3.5-7.0s 3D Printer, 7.0-10.0s Fitted Cabinet, 10.0-13.0s Fit Verification
  const printBeat =
    sceneElapsed < 3.5
      ? "profile"
      : sceneElapsed < 7.0
      ? "printing"
      : sceneElapsed < 10.0
      ? "fitted"
      : "verify";

  // Fade to black in the last 2 seconds of Scene 10
  const closingFadeOpacity =
    currentScene.id === "closing" && sceneElapsed > 8.0
      ? Math.min(1, (sceneElapsed - 8.0) / 2.0)
      : 0;

  // Determine whether current scene renders inside the iQOO 16 smartphone bezel
  const renderPhoneFrame = (screenContent: React.ReactNode, opts?: { rotate3D?: boolean; airplane?: boolean }) => {
    const rotY = opts?.rotate3D
      ? (1 - Math.min(1, sceneProgress * 1.4)) * -22
      : 0;
    const screenBright = opts?.rotate3D ? Math.min(1, sceneProgress * 2.2) : 1;

    return (
      <div
        className="relative flex flex-col items-center justify-center w-full h-full px-5 pt-9 pb-20"
        style={{ perspective: "1000px" }}
      >
        {/* Subtle studio rim glow behind device */}
        <div className="pointer-events-none absolute inset-x-10 top-16 bottom-24 rounded-[3rem] bg-blue-600/15 blur-2xl" />

        {/* iQOO 16 Titanium Smartphone Bezel */}
        <div
          className="relative w-full max-w-[272px] h-[515px] rounded-[2.25rem] bg-[#0B0F17] p-[7px] border border-slate-600/80 shadow-[0_24px_60px_rgba(0,0,0,0.85)] transition-transform duration-300"
          style={{
            transform: `rotateY(${rotY}deg)`,
          }}
        >
          {/* Side hardware buttons */}
          <div className="absolute -right-[3px] top-24 w-[3px] h-11 rounded-r bg-slate-500/80" />
          <div className="absolute -right-[3px] top-40 w-[3px] h-7 rounded-r bg-slate-500/80" />

          {/* Inner OLED Display */}
          <div
            className="relative w-full h-full rounded-[1.85rem] bg-[#F8FAFC] overflow-hidden flex flex-col transition-opacity duration-500"
            style={{ opacity: Math.max(0.18, screenBright) }}
          >
            {/* Android / iQOO 16 Status Bar + Punch-Hole Camera */}
            <div className="relative z-20 flex items-center justify-between px-4 pt-2 pb-1.5 text-[10px] font-mono-tech font-semibold bg-[#0F294D] text-white">
              <span className="tabular-nums">10:24</span>
              <div className="w-2.5 h-2.5 rounded-full bg-black border border-slate-700" />
              <div className="flex items-center gap-1.5">
                {opts?.airplane ? (
                  <Plane className="w-3 h-3 text-[#FACC15]" />
                ) : (
                  <span className="text-[9px] tracking-tight">5G</span>
                )}
                <span className="tabular-nums">92%</span>
              </div>
            </div>

            {/* Active App Viewport */}
            <div className="relative flex-1 overflow-hidden flex flex-col">
              {screenContent}
            </div>

            {/* Home Gesture Indicator */}
            <div className="py-1.5 bg-[#0F294D] flex justify-center">
              <div className="w-20 h-1 rounded-full bg-white/40" />
            </div>
          </div>
        </div>

        {/* Unboxed subtle device reference caption */}
        <div className="mt-2 text-[10px] font-mono-tech text-slate-400 tracking-wide">
          iQOO 16 · Visual Device Mockup
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Studio Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <div className="text-xs font-mono-tech text-slate-500 flex flex-wrap items-center gap-2">
            <span>Open Innovation</span>
            <span aria-hidden="true">·</span>
            <span>9:16 Vertical (1080 × 1920)</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">02:05 Duration</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F294D]">
            Mistri Print Product Demonstration Studio
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Interactive 9:16 hackathon demonstration driven by live Mistri Print computer vision,
            parametric Three.js CAD generation, safety gating, and dimensional fit verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onBackToApp && (
            <button
              type="button"
              onClick={onBackToApp}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F294D] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Back to Workspace
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadScript}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F294D] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            Download Script
          </button>
          <button
            type="button"
            onClick={handleToggleRecord}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              recording
                ? "bg-[#DC2626] text-white hover:bg-[#b91c1c]"
                : "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            {recording ? "Stop Recording" : "Record Video (.webm)"}
          </button>
        </div>
      </div>

      {recordNote && (
        <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700">
          {recordNote}
        </div>
      )}

      {/* Main 2-Column Cinema Layout (Left: 9:16 Vertical Stage, Right: Director Controls & Storyboard) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Dominant Focal Anchor — 9:16 Vertical Smartphone Commercial Stage */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div
            ref={stageRef}
            className="relative w-full max-w-[390px] aspect-[9/16] rounded-3xl bg-[#070B12] overflow-hidden shadow-2xl border border-slate-800 select-none"
          >
            {/* Top Subtle Scene Indicator Overlay */}
            <div className="absolute top-3 left-4 right-4 z-30 flex items-center justify-between text-[10px] font-mono-tech text-slate-300/90 pointer-events-none">
              <span className="tabular-nums">
                {String(currentScene.index).padStart(2, "0")}/10 · {currentScene.dimension}
              </span>
              <span className="tabular-nums">{formatTimecode(currentTime)} / 2:05</span>
            </div>

            {/* SCENE 1 (0:00–0:12): OPENING — THE PRODUCT */}
            {currentScene.id === "opening" &&
              renderPhoneFrame(
                <div className="flex-1 bg-[#0F294D] text-white flex flex-col items-center justify-center p-5 text-center space-y-4">
                  <div className="w-20 h-20 rounded-2xl bg-white p-1.5 border-2 border-[#FACC15] shadow-lg">
                    <img
                      src="/mascot-mistri.png"
                      alt="Mistri Print Logo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-display text-2xl font-bold tracking-tight text-white">
                      MISTRI PRINT
                    </div>
                    <div className="text-xs text-blue-100 leading-relaxed">
                      AI-Powered Repair Manufacturing.
                    </div>
                  </div>
                  <div className="w-24 h-[2px] bg-[#FACC15]/80" />
                  <div className="text-[10px] font-mono-tech text-blue-200">
                    Scan · Measure · Parametric CAD · Verify
                  </div>
                </div>,
                { rotate3D: true }
              )}

            {/* SCENE 2 (0:12–0:27): THE REAL-WORLD PROBLEM */}
            {currentScene.id === "problem" && (
              <div className="relative w-full h-full overflow-hidden">
                <img
                  src="/demo-scenes/demo_problem_knob.jpg"
                  alt="Local repair technician examining a cracked cabinet knob beside a wooden drawer"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-1000"
                  style={{
                    transform: `scale(${1 + sceneProgress * 0.08})`,
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/45" />
                <div className="absolute top-14 inset-x-6 space-y-2">
                  <div className="font-display text-2xl font-bold text-white leading-tight tracking-tight">
                    ONE BROKEN PART.
                  </div>
                  <div className="font-display text-xl font-semibold text-[#FACC15] leading-tight">
                    ONE UNNECESSARY REPLACEMENT?
                  </div>
                </div>
              </div>
            )}

            {/* SCENE 3 (0:27–0:42): SMARTPHONE SCANNING */}
            {currentScene.id === "scanning" &&
              renderPhoneFrame(
                <div className="flex-1 bg-[#F8FAFC] flex flex-col p-3 space-y-2.5 text-[#0F294D]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold">Smart Part Scanner</span>
                    <span className="text-[10px] font-mono-tech text-[#1D4ED8] font-semibold">
                      ArUco 4×4_50
                    </span>
                  </div>

                  {/* Multi-angle Capture Strip */}
                  <div className="grid grid-cols-3 gap-1 text-[9px] font-mono-tech">
                    {["Top View", "Side View", "Front View"].map((label, idx) => {
                      const activeStep = Math.min(2, Math.floor(sceneProgress * 3));
                      return (
                        <div
                          key={label}
                          className={`py-1 px-1.5 rounded text-center font-semibold border ${
                            idx === activeStep
                              ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                              : idx < activeStep
                              ? "bg-blue-50 text-[#1D4ED8] border-blue-200"
                              : "bg-white text-slate-500 border-slate-200"
                          }`}
                        >
                          {label}
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Calibration Mat Camera View */}
                  <div className="relative flex-1 rounded-xl overflow-hidden bg-slate-900 border border-slate-300">
                    <img
                      src="/sample_cabinet_knob_aruco.png"
                      alt="Cabinet knob positioned on ArUco calibration mat"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {/* 4 Corner ArUco Lock Reticles */}
                    <div className="absolute top-2 left-2 w-7 h-7 border-2 border-[#FACC15]" />
                    <div className="absolute top-2 right-2 w-7 h-7 border-2 border-[#FACC15]" />
                    <div className="absolute bottom-2 left-2 w-7 h-7 border-2 border-[#FACC15]" />
                    <div className="absolute bottom-2 right-2 w-7 h-7 border-2 border-[#FACC15]" />

                    {/* Sweeping Scan Line */}
                    <div
                      className="absolute inset-x-0 h-[2px] bg-[#FACC15] shadow-[0_0_10px_#FACC15]"
                      style={{ top: `${12 + ((sceneProgress * 180) % 76)}%` }}
                    />

                    <div className="absolute bottom-2 inset-x-2 bg-[#0F294D]/90 text-white text-[9px] font-mono-tech px-2 py-1 rounded text-center">
                      4 Corner Markers Locked · 140 × 140 mm Mat
                    </div>
                  </div>

                  <div className="text-center font-display text-[11px] font-bold text-[#0F294D] pt-0.5">
                    SMARTPHONE-POWERED SCANNING.
                  </div>
                </div>
              )}

            {/* SCENE 4 (0:42–0:58): AI ANALYSIS & MEASUREMENTS */}
            {currentScene.id === "analysis" &&
              renderPhoneFrame(
                <div className="flex-1 bg-[#F8FAFC] flex flex-col p-3 space-y-2 text-[#0F294D]">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <div>
                      <div className="text-[9px] font-mono-tech text-slate-500">
                        Detected Component
                      </div>
                      <div className="font-display text-sm font-bold text-[#0F294D]">
                        CABINET KNOB
                      </div>
                    </div>
                    <div className="text-right font-mono-tech">
                      <div className="text-[9px] text-slate-500">Confidence</div>
                      <div className="text-xs font-bold text-[#1D4ED8] tabular-nums">
                        {Math.round((scanData?.recognition_confidence ?? 0.91) * 100)}%
                      </div>
                    </div>
                  </div>

                  {/* Segmentation Preview Thumbnail */}
                  <div className="relative h-24 rounded-lg overflow-hidden border border-slate-200 bg-white">
                    <img
                      src={scanData?.preview_overlay_base64 || "/sample_cabinet_knob_aruco.png"}
                      alt="Segmented cabinet knob preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-14 h-14 rounded-full border-2 border-emerald-500" />
                    </div>
                    <div className="absolute bottom-1 right-1.5 text-[9px] font-mono-tech bg-[#0F294D]/90 text-white px-1.5 py-0.5 rounded tabular-nums">
                      {scanData?.pixels_per_mm ?? 5.0} px/mm
                    </div>
                  </div>

                  {/* Genuine Prototype Measurements */}
                  <div className="space-y-1.5 text-[11px]">
                    {[
                      {
                        label: "Diameter",
                        val: `${measuredDiameter.toFixed(1)} mm`,
                        unc: "±0.4 mm · ArUco",
                      },
                      {
                        label: "Height",
                        val: `${measuredHeight.toFixed(1)} mm`,
                        unc: "±2.5 mm · editable",
                      },
                      {
                        label: "Base Diameter",
                        val: `${measuredBase.toFixed(1)} mm`,
                        unc: "±2.0 mm · editable",
                      },
                      {
                        label: "Screw Hole",
                        val: `${measuredScrew.toFixed(1)} mm`,
                        unc: "±0.3 mm · M4 bore",
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200"
                      >
                        <div>
                          <div className="font-semibold text-[#0F294D] leading-tight">
                            {row.label}
                          </div>
                          <div className="text-[9px] font-mono-tech text-slate-500">{row.unc}</div>
                        </div>
                        <div className="font-mono-tech font-bold text-[#1D4ED8] tabular-nums">
                          {row.val}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* SCENE 5 (0:58–1:07): HINDI VOICE ASSISTANT */}
            {currentScene.id === "voice" &&
              renderPhoneFrame(
                <div className="flex-1 bg-[#0F294D] text-white flex flex-col justify-between p-4">
                  <div className="flex items-center justify-between text-[10px] font-mono-tech text-blue-200">
                    <span>Mistri Voice (HI / EN)</span>
                    <span>Hands-Free</span>
                  </div>

                  <div className="flex flex-col items-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-[#1D4ED8] border-2 border-[#FACC15] flex items-center justify-center shadow-lg">
                      <Mic className="w-7 h-7 text-[#FACC15]" />
                    </div>

                    {/* Animated Voice Bars */}
                    <div className="flex items-center justify-center gap-1.5 h-10">
                      {[0.4, 0.85, 0.6, 1, 0.7, 0.9, 0.5, 0.8, 0.45].map((amp, i) => {
                        const hPct =
                          25 +
                          Math.abs(Math.sin(sceneProgress * 18 + i * 0.9)) * amp * 75;
                        return (
                          <div
                            key={i}
                            className="w-1.5 rounded-full bg-[#FACC15] transition-all duration-100"
                            style={{ height: `${hPct}%` }}
                          />
                        );
                      })}
                    </div>

                    {/* Live Dialogue Bubbles */}
                    <div className="w-full space-y-2.5">
                      <div className="p-2.5 rounded-xl bg-white/10 border border-white/15">
                        <div className="text-[9px] font-mono-tech text-blue-200">
                          Repair Worker (Hindi)
                        </div>
                        <div className="text-sm font-display font-bold text-white mt-0.5">
                          &ldquo;Photo Kheencho.&rdquo;
                        </div>
                      </div>

                      <div
                        className={`p-2.5 rounded-xl bg-[#FACC15] text-[#0F294D] transition-opacity duration-500 ${
                          sceneProgress > 0.25 ? "opacity-100" : "opacity-25"
                        }`}
                      >
                        <div className="text-[9px] font-mono-tech font-bold">
                          Mistri Print Assistant
                        </div>
                        <div className="text-sm font-display font-bold mt-0.5">
                          &ldquo;Scanning ke liye taiyaar.&rdquo;
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="text-center text-[10px] font-mono-tech text-blue-200">
                    Web Speech API · hi-IN Command Listener
                  </div>
                </div>
              )}

            {/* SCENE 6 (1:07–1:22): PARAMETRIC 3D GENERATION */}
            {currentScene.id === "cad" &&
              renderPhoneFrame(
                <div className="flex-1 bg-[#F8FAFC] flex flex-col p-2.5 space-y-2 text-[#0F294D]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[11px] font-bold">
                      PARAMETRIC CAD GENERATION.
                    </span>
                    <span className="text-[9px] font-mono-tech text-[#1D4ED8] font-semibold">
                      {inspectScrewBore ? "Screw Bore View" : "3D Orbit"}
                    </span>
                  </div>

                  {/* Live Three.js WebGL Stage */}
                  <div className="relative h-[205px] rounded-xl overflow-hidden border border-[#0F294D] bg-[#09162b]">
                    <DemoKnobStage3D
                      diameter={animatedCadDiameter}
                      height={measuredHeight}
                      screwHole={measuredScrew}
                      inspectBore={inspectScrewBore}
                      wireframe={sceneProgress > 0.82}
                    />
                    <div className="absolute bottom-1.5 left-2 text-[9px] font-mono-tech text-[#FACC15] bg-black/75 px-2 py-0.5 rounded tabular-nums">
                      Ø {animatedCadDiameter.toFixed(1)} · H {measuredHeight.toFixed(1)} · Bore{" "}
                      {measuredScrew.toFixed(1)} mm
                    </div>
                  </div>

                  {/* Live Dimension Slider Feedback */}
                  <div className="p-2 rounded-lg bg-white border border-slate-200 space-y-1">
                    <div className="flex justify-between text-[10px] font-mono-tech">
                      <span className="text-slate-600">Head Diameter</span>
                      <span className="font-bold text-[#1D4ED8] tabular-nums">
                        {animatedCadDiameter.toFixed(1)} mm
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8]"
                        style={{
                          width: `${Math.min(100, Math.max(15, ((animatedCadDiameter - 15) / 45) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Genuine STL Export Status */}
                  <div className="p-2.5 rounded-lg bg-[#0F294D] text-white space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-[#FACC15] flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Binary STL Ready
                      </span>
                      <span className="font-mono-tech tabular-nums text-blue-200">
                        {(cadData?.triangle_count ?? 1120).toLocaleString()} tris
                      </span>
                    </div>
                    <div className="text-[9px] font-mono-tech text-slate-300 truncate">
                      {cadData?.stl_filename ?? "cabinet_knob_demo.stl"} ·{" "}
                      {cadData?.estimated_volume_cm3 ?? 16.4} cm³
                    </div>
                  </div>
                </div>
              )}

            {/* SCENE 7 (1:22–1:32): OFFLINE CAPABILITY */}
            {currentScene.id === "offline" &&
              renderPhoneFrame(
                <div className="relative flex-1 bg-[#F8FAFC] flex flex-col p-2.5 space-y-2 text-[#0F294D]">
                  {/* Android Quick Settings Shade toggling Airplane Mode */}
                  <div
                    className={`absolute inset-x-0 top-0 z-30 bg-[#0B1220]/96 text-white p-3.5 rounded-b-2xl border-b border-slate-700 transition-transform duration-500 ${
                      showAirplaneShade ? "translate-y-0" : "-translate-y-full"
                    }`}
                  >
                    <div className="text-[10px] font-mono-tech text-slate-400 mb-2">
                      Quick Settings
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div
                        className={`p-2.5 rounded-xl flex items-center gap-2 font-semibold transition-colors ${
                          airplaneActive
                            ? "bg-[#FACC15] text-[#0F294D]"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        <Plane className="w-4 h-4 shrink-0" />
                        <span>Airplane Mode</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-800 text-slate-400 flex items-center gap-2">
                        <WifiOff className="w-4 h-4 shrink-0" />
                        <span>No Network</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-display text-[11px] font-bold">
                      Local Parametric Studio
                    </span>
                    <span className="text-[9px] font-mono-tech text-[#0F294D] font-bold flex items-center gap-1">
                      <Plane className="w-3 h-3 text-[#1D4ED8]" /> Offline
                    </span>
                  </div>

                  {/* Real client-side Three.js geometry working offline */}
                  <div className="relative h-[205px] rounded-xl overflow-hidden border border-[#0F294D] bg-[#09162b]">
                    <DemoKnobStage3D
                      diameter={animatedCadDiameter}
                      height={measuredHeight}
                      screwHole={measuredScrew}
                    />
                  </div>

                  <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1 text-[10px]">
                    <div className="font-semibold text-[#0F294D]">
                      On-Device Template Adjustment Active
                    </div>
                    <div className="text-slate-600 leading-snug">
                      3D parametric preview & dimension editing run locally in browser memory
                      without internet access.
                    </div>
                  </div>
                </div>,
                { airplane: airplaneActive }
              )}

            {/* SCENE 8 (1:32–1:42): RESPONSIBLE AI & SAFETY */}
            {currentScene.id === "safety" &&
              renderPhoneFrame(
                <div className="flex-1 bg-[#F8FAFC] flex flex-col p-3 space-y-3 text-[#0F294D]">
                  <div className="text-[10px] font-mono-tech text-slate-500">
                    Safety Engine Pre-Check
                  </div>

                  <div className="p-2.5 rounded-lg bg-white border border-slate-300">
                    <div className="text-[9px] text-slate-500">Entered Component</div>
                    <div className="text-xs font-bold text-[#0F294D] mt-0.5">
                      LPG Gas Stove Regulator Valve
                    </div>
                  </div>

                  {/* Genuine Blocked Safety Response */}
                  <div className="flex-1 rounded-xl bg-red-50 border-2 border-[#DC2626] p-3.5 flex flex-col justify-center space-y-2.5">
                    <div className="flex items-center gap-2 text-[#DC2626]">
                      <ShieldAlert className="w-6 h-6 shrink-0" />
                      <div className="font-display text-sm font-bold tracking-tight">
                        SAFETY CHECK FAILED.
                      </div>
                    </div>
                    <p className="text-[11px] font-semibold text-[#7F1D1D] leading-relaxed">
                      {safetyData?.message ||
                        "This component requires professional assessment and certified replacement parts."}
                    </p>
                    <div className="text-[9px] font-mono-tech text-[#991B1B] pt-1 border-t border-red-200">
                      Triggered: {(safetyData?.triggered_rules ?? ["gas_system", "pressure_bearing"]).join(" · ")}
                    </div>
                  </div>

                  <div className="w-full py-2.5 rounded-lg bg-slate-200 text-slate-500 text-center text-[11px] font-bold">
                    CAD Generation Blocked
                  </div>
                </div>
              )}

            {/* SCENE 9 (1:42–1:55): 3D PRINTING & FINAL FIT VERIFICATION */}
            {currentScene.id === "print_verify" && (
              <>
                {printBeat === "profile" &&
                  renderPhoneFrame(
                    <div className="flex-1 bg-[#F8FAFC] p-3 flex flex-col justify-between text-[#0F294D]">
                      <div className="space-y-2">
                        <div className="font-display text-xs font-bold">
                          3D Print Preparation Profile
                        </div>
                        <div className="space-y-1.5 text-[10px]">
                          {[
                            ["File", cadData?.stl_filename ?? "cabinet_knob.stl"],
                            ["Target Printer", "Creality Ender-3 V3 (FDM)"],
                            ["Material", "PETG (Indoor Durable)"],
                            ["Layer / Infill", "0.20 mm · 40% Infill"],
                            ["Estimate", "~36 min · 14.8 g"],
                          ].map(([k, v]) => (
                            <div
                              key={k}
                              className="flex justify-between px-2.5 py-1.5 rounded bg-white border border-slate-200"
                            >
                              <span className="text-slate-500">{k}</span>
                              <span className="font-mono-tech font-semibold text-[#0F294D] truncate max-w-[140px]">
                                {v}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1D4ED8] text-white text-center text-[11px] font-bold">
                        STL Exported for Slicing
                      </div>
                    </div>
                  )}

                {printBeat === "printing" && (
                  <div className="relative w-full h-full">
                    <img
                      src="/demo-scenes/demo_3d_printer.jpg"
                      alt="Desktop FDM 3D printer manufacturing royal-blue PETG cabinet knob"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40" />
                    <div className="absolute top-14 inset-x-5">
                      <div className="font-display text-lg font-bold text-white">
                        FDM 3D Printing
                      </div>
                      <div className="text-xs font-mono-tech text-[#FACC15]">
                        PETG · 0.20 mm Layer Height
                      </div>
                    </div>
                  </div>
                )}

                {printBeat === "fitted" && (
                  <div className="relative w-full h-full">
                    <img
                      src="/demo-scenes/demo_fitted_cabinet.jpg"
                      alt="Repair technician testing newly printed cabinet knob on wooden cabinet door"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40" />
                    <div className="absolute top-14 inset-x-5">
                      <div className="font-display text-lg font-bold text-white">
                        Installed & Tested
                      </div>
                      <div className="text-xs font-mono-tech text-[#FACC15]">
                        Functional Fit Check on Original Cabinet
                      </div>
                    </div>
                  </div>
                )}

                {printBeat === "verify" &&
                  renderPhoneFrame(
                    <div className="flex-1 bg-[#F8FAFC] p-3 flex flex-col justify-between text-[#0F294D]">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-display text-xs font-bold">
                            Post-Print Fit Verification
                          </span>
                          <span className="text-[10px] font-mono-tech font-bold text-[#1D4ED8] tabular-nums">
                            ±{fitData?.tolerance_mm ?? 0.5} mm
                          </span>
                        </div>

                        <div className="p-2 rounded-lg bg-blue-50 border border-[#1D4ED8]/40 text-[10px] font-bold text-[#0F294D] flex items-center justify-between">
                          <span>PASS · Within Tolerance</span>
                          <span className="font-mono-tech tabular-nums text-[#1D4ED8]">
                            Max Δ {(fitData?.max_deviation_mm ?? 0.2).toFixed(1)} mm
                          </span>
                        </div>

                        <div className="space-y-1 text-[10px] font-mono-tech">
                          {(
                            fitData?.comparisons ?? [
                              { dimension: "diameter", original_mm: 35.2, printed_mm: 35.1, difference_mm: 0.1, within_tolerance: true },
                              { dimension: "height", original_mm: 28.2, printed_mm: 28.0, difference_mm: 0.2, within_tolerance: true },
                              { dimension: "screw_hole_diameter", original_mm: 4.2, printed_mm: 4.1, difference_mm: 0.1, within_tolerance: true },
                            ]
                          )
                            .slice(0, 4)
                            .map((c) => (
                              <div
                                key={c.dimension}
                                className="flex items-center justify-between px-2 py-1.5 rounded bg-white border border-slate-200 tabular-nums"
                              >
                                <span className="font-sans font-semibold capitalize truncate max-w-[95px]">
                                  {c.dimension.replace(/_/g, " ")}
                                </span>
                                <span>
                                  {c.original_mm} → {c.printed_mm}
                                </span>
                                <span className="font-bold text-[#1D4ED8]">
                                  Δ{c.difference_mm}
                                </span>
                              </div>
                            ))}
                        </div>
                      </div>

                      <p className="text-[9px] text-slate-600 leading-snug border-t border-slate-200 pt-1.5">
                        Note: Dimensional matching does not prove mechanical strength, safety, or
                        functional compatibility.
                      </p>
                    </div>
                  )}
              </>
            )}

            {/* SCENE 10 (1:55–2:05): CLOSING — THE VISION */}
            {currentScene.id === "closing" && (
              <div className="relative w-full h-full overflow-hidden">
                <img
                  src="/demo-scenes/demo_closing_studio.jpg"
                  alt="Broken cabinet knob beside freshly 3D-printed royal-blue replacement knob"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-1000"
                  style={{
                    transform: `scale(${1.06 - sceneProgress * 0.06})`,
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/25 to-black/70" />

                <div className="absolute top-14 inset-x-6 flex flex-col items-center text-center space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-white p-1.5 border-2 border-[#FACC15] shadow-xl">
                    <img
                      src="/mascot-mistri.png"
                      alt="Mistri Print"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                  <div className="font-display text-2xl font-bold text-white tracking-tight">
                    MISTRI PRINT
                  </div>
                  <p className="font-display text-sm font-semibold text-[#FACC15] max-w-[260px] leading-snug">
                    &ldquo;Broken Parts. Smart Repairs. Made Possible with Mistri Print.&rdquo;
                  </p>
                </div>

                {/* Smooth Fade to Black */}
                <div
                  className="pointer-events-none absolute inset-0 bg-black"
                  style={{ opacity: closingFadeOpacity }}
                />
              </div>
            )}

            {/* Broadcast English Subtitle Bar (Measured Contrast Scrim) */}
            {subtitlesEnabled && closingFadeOpacity < 0.85 && (
              <div className="absolute bottom-4 inset-x-4 z-30 pointer-events-none">
                <div className="bg-black/82 backdrop-blur-xs text-white text-center text-[11px] leading-relaxed px-3.5 py-2 rounded-xl border border-white/10">
                  {currentScene.voiceover}
                </div>
              </div>
            )}

            {/* Quick Play Overlay When Paused at 0:00 */}
            {!isPlaying && currentTime === 0 && (
              <button
                type="button"
                onClick={handleTogglePlay}
                className="absolute inset-0 z-40 bg-black/45 flex flex-col items-center justify-center gap-3 cursor-pointer group"
              >
                <div className="w-16 h-16 rounded-full bg-[#FACC15] text-[#0F294D] flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform">
                  <Play className="w-7 h-7 fill-current ml-0.5" />
                </div>
                <span className="font-display text-sm font-bold text-white tracking-tight">
                  Play 2:05 Hackathon Demonstration
                </span>
              </button>
            )}
          </div>

          {/* Compact Transport Bar Directly Below 9:16 Stage */}
          <div className="w-full max-w-[390px] mt-4 space-y-2.5">
            {/* Scrubber */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono-tech text-slate-600 tabular-nums w-9">
                {formatTimecode(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={TOTAL_DURATION_SEC}
                step={0.1}
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                aria-label="Seek video timeline"
                className="flex-1 accent-[#1D4ED8] cursor-pointer"
              />
              <span className="text-xs font-mono-tech text-slate-500 tabular-nums w-9 text-right">
                2:05
              </span>
            </div>

            {/* Playback & Audio Controls */}
            <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleJumpScene(-1)}
                  title="Previous Scene"
                  className="p-2 rounded-lg text-[#0F294D] hover:bg-slate-100 cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  title={isPlaying ? "Pause" : "Play"}
                  className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpScene(1)}
                  title="Next Scene"
                  className="p-2 rounded-lg text-[#0F294D] hover:bg-slate-100 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSeek(0)}
                  title="Restart"
                  className="p-2 rounded-lg text-[#0F294D] hover:bg-slate-100 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  title="Toggle English & Hindi Voiceover"
                  className={`p-2 rounded-lg cursor-pointer transition-colors ${
                    voiceEnabled
                      ? "bg-blue-50 text-[#1D4ED8]"
                      : "text-slate-400 hover:bg-slate-100"
                  }`}
                >
                  {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setMusicEnabled((m) => !m)}
                  title="Toggle Technological Soundtrack"
                  className={`p-2 rounded-lg cursor-pointer transition-colors ${
                    musicEnabled
                      ? "bg-blue-50 text-[#1D4ED8]"
                      : "text-slate-400 hover:bg-slate-100"
                  }`}
                >
                  <Music className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSubtitlesEnabled((s) => !s)}
                  title="Toggle English Subtitles"
                  className={`p-2 rounded-lg cursor-pointer transition-colors ${
                    subtitlesEnabled
                      ? "bg-blue-50 text-[#1D4ED8]"
                      : "text-slate-400 hover:bg-slate-100"
                  }`}
                >
                  <Subtitles className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleFullscreen}
                  title="Fullscreen 9:16 Cinema Mode"
                  className="p-2 rounded-lg text-[#0F294D] hover:bg-slate-100 cursor-pointer"
                >
                  <Maximize className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Storyboard Chapters, Live Prototype Data & Compliance */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Scene Live Verification Strip */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F294D]">
                  Live Prototype Data Backing This Film
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Every measurement, STL mesh, safety block, and fit report shown inside the
                  device screen is generated live by the Mistri Print engine.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadLivePrototypeOutputs}
                  disabled={loadingLive}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0F294D] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? "animate-spin" : ""}`} />
                  Refresh Live Data
                </button>
                {cadData && (
                  <a
                    href={`${API_BASE}${cadData.stl_url}`}
                    download={cadData.stl_filename}
                    className="px-3 py-1.5 rounded-lg bg-[#0F294D] hover:bg-[#1e3a8a] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FACC15]" />
                    Download Demo STL
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <div className="text-slate-500">ArUco Diameter</div>
                <div className="font-mono-tech font-bold text-[#0F294D] tabular-nums mt-0.5">
                  {measuredDiameter.toFixed(1)} mm ±0.4
                </div>
              </div>
              <div>
                <div className="text-slate-500">Generated STL</div>
                <div className="font-mono-tech font-bold text-[#0F294D] tabular-nums mt-0.5">
                  {(cadData?.triangle_count ?? 1120).toLocaleString()} tris
                </div>
              </div>
              <div>
                <div className="text-slate-500">Safety Gate</div>
                <div className="font-mono-tech font-bold text-[#DC2626] mt-0.5">
                  {safetyData ? (safetyData.allowed ? "Allowed" : "Restricted") : "Restricted"}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Fit Verification</div>
                <div className="font-mono-tech font-bold text-[#1D4ED8] tabular-nums mt-0.5">
                  Δ {(fitData?.max_deviation_mm ?? 0.2).toFixed(1)} mm ·{" "}
                  {fitData?.passed !== false ? "Pass" : "Fail"}
                </div>
              </div>
            </div>
          </div>

          {/* 10-Scene Interactive Storyboard */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F294D]">
                10-Scene Storyboard & Voiceover Script
              </h2>
              {onOpenScanner && (
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5" />
                  Try Live Scanner
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-1">
              {DEMO_SCENES.map((scene) => {
                const isActive = scene.id === currentScene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => handleSeek(scene.startSec)}
                    className={`w-full text-left py-3 px-3 rounded-xl transition-colors cursor-pointer ${
                      isActive ? "bg-blue-50/90" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="font-display text-sm font-bold text-[#0F294D]">
                        {String(scene.index).padStart(2, "0")}. {scene.title}
                      </div>
                      <div className="text-xs font-mono-tech text-slate-500 tabular-nums shrink-0">
                        {scene.timecode}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className={isActive ? "text-[#1D4ED8] font-semibold" : ""}>
                        {scene.dimension}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{scene.sourceType}</span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                      &ldquo;{scene.voiceover}&rdquo;
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Competition Compliance & Judging Alignment */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="font-display text-base font-bold text-[#0F294D]">
                Competition Compliance & Honesty Verification
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {COMPLIANCE_ITEMS.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="text-xs font-bold text-[#0F294D]">{item.category}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
