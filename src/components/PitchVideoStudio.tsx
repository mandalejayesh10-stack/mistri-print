"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckSquare,
  Clapperboard,
  Copy,
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  Square,
  Video,
} from "lucide-react";

interface PitchVideoStudioProps {
  onNavigateTab: (tab: "dashboard" | "scanner" | "cad" | "verify" | "settings") => void;
}

interface BrollClipSpec {
  id: string;
  clipNumber: number;
  title: string;
  timeSlot: string;
  imageSrc: string;
  prompt: string;
  motion: "zoom-in" | "pan-right" | "zoom-out" | "pan-left";
}

const BROLL_CLIPS: BrollClipSpec[] = [
  {
    id: "clip1",
    clipNumber: 1,
    title: "Broken Cabinet Knob in Indian Kitchen",
    timeSlot: "0:00–0:10 • Hook",
    imageSrc: "/broll/clip1_broken_knob.jpg",
    motion: "zoom-in",
    prompt:
      "Close-up of a broken plastic cabinet knob on a wooden drawer in a modest Indian kitchen. A person's hand reaches in and lifts the broken piece, revealing the empty screw mount. Natural daylight from a side window, warm practical colors, handheld documentary camera feel, shallow depth of field, 16:9, no text, no logos, no faces, no futuristic effects.",
  },
  {
    id: "clip2",
    clipNumber: 2,
    title: "Broken Part on ArUco Mat in Cardboard Lightbox",
    timeSlot: "0:25–0:40 • Solution",
    imageSrc: "/broll/clip2_aruco_mat.jpg",
    motion: "pan-right",
    prompt:
      "Close-up of a repair worker's hands placing a small broken dark plastic cabinet knob onto the center of a printed white paper calibration mat with four black square fiducial markers at the corners, set inside a simple cardboard lightbox. A soft white ring light glows evenly overhead. Natural warm workshop light, handheld documentary feel, 16:9, no text, no logos, no faces.",
  },
  {
    id: "clip3",
    clipNumber: 3,
    title: "Desktop FDM 3D Printer Building Blue Knob",
    timeSlot: "1:05–1:20 • Print B-Roll",
    imageSrc: "/broll/clip3_3d_printer.jpg",
    motion: "zoom-in",
    prompt:
      "Macro close-up of a small desktop FDM 3D printer building a round blue plastic cabinet knob layer by layer on a textured print bed. Smooth motion of the brass extruder nozzle depositing molten filament, warm indoor workshop lighting, realistic handheld documentary feel, shallow depth of field, 16:9, no text, no logos, no holograms.",
  },
  {
    id: "clip4",
    clipNumber: 4,
    title: "Installing Finished Blue Knob onto Cabinet Door",
    timeSlot: "1:20–1:30 • Fit & Close",
    imageSrc: "/broll/clip4_installed_knob.jpg",
    motion: "pan-left",
    prompt:
      "Close-up of a hand using a simple screwdriver to fasten a newly 3D-printed round blue plastic cabinet knob onto a wooden kitchen cabinet door, then smoothly pulling the cabinet door open. Natural daylight, warm practical Indian home setting, handheld documentary feel, 16:9, no text, no logos, no faces.",
  },
];

const TIMELINE_SCENES = [
  {
    startSec: 0,
    endSec: 10,
    range: "0:00–0:10",
    scene: "Hook",
    visuals: "A broken cabinet knob in a real home (Clip 1 or live phone shot)",
    voiceover: "This knob broke. The company doesn't sell it separately.",
    actionTab: null as null | "dashboard" | "scanner" | "cad" | "verify" | "settings",
  },
  {
    startSec: 10,
    endSec: 25,
    range: "0:10–0:25",
    scene: "Problem",
    visuals: "Mistri and shop, repair bench (with permission)",
    voiceover: "Repair workers see this every day. They can't quickly make a matching part.",
    actionTab: null,
  },
  {
    startSec: 25,
    endSec: 40,
    range: "0:25–0:40",
    scene: "Solution",
    visuals: "Capture box, phone in holder, ArUco mat (Clip 2 or live setup)",
    voiceover: "Mistri Print: photograph the broken part, and the phone does the rest.",
    actionTab: "scanner" as const,
  },
  {
    startSec: 40,
    endSec: 90,
    range: "0:40–1:30",
    scene: "Live Demo",
    visuals:
      'Screen recording: level/light checks, say "photo kheencho", measurements with ±mm error margins, 3D preview, STL/3MF print, fit check',
    voiceover:
      'Walk through each step in plain words. Say "photo kheencho" on camera, verify millimeter dimensions with calipers, export watertight STL, and run the fit check.',
    actionTab: "cad" as const,
  },
  {
    startSec: 90,
    endSec: 105,
    range: "1:30–1:45",
    scene: "Phone & AI",
    visuals: "Airplane-mode icon, 5-second unsafe-job refusal (gas stove knob), device profile screen",
    voiceover:
      "Everything runs on the iQOO 16: camera, sensors, voice and on-device AI, even offline.",
    actionTab: "settings" as const,
  },
  {
    startSec: 105,
    endSec: 120,
    range: "1:45–2:00",
    scene: "Business & Close",
    visuals: "Team card, one line clearly labeled as an assumption",
    voiceover:
      "Repair shops and makerspaces could pay per verified design. That's our assumption to test.",
    actionTab: "dashboard" as const,
  },
];

const CHECKLIST_ITEMS = [
  { id: "broken", label: "Real broken part shown on camera (not a stock photo)" },
  { id: "recording", label: "Real screen recording of Mistri Print running end-to-end" },
  { id: "phone", label: "Phone role shown: camera capture, level & light checks, Hindi voice ('photo kheencho')" },
  { id: "airplane", label: "Airplane mode shown on screen while flow runs offline" },
  { id: "fit", label: "Post-print fit check shown (or clearly labeled mock-up if printer unavailable)" },
  { id: "safety", label: "5-second unsafe-job refusal clip (e.g. Gas Stove Regulator / Medical Valve)" },
  { id: "profile", label: "Device profile screen shown with real measured latency, memory & battery" },
  { id: "business", label: "Business idea stated in one sentence, marked as an assumption" },
  { id: "captions", label: "English + Hindi captions added & any AI B-roll labeled 'Illustrative footage'" },
];

export default function PitchVideoStudio({ onNavigateTab }: PitchVideoStudioProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [burnLabel, setBurnLabel] = useState(true);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);

  // 2-minute teleprompter timer
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Submission checklist state
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!timerRunning) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev >= 120) {
          setTimerRunning(false);
          return 120;
        }
        return prev + 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [timerRunning]);

  const copyPrompt = async (clip: BrollClipSpec) => {
    try {
      await navigator.clipboard.writeText(clip.prompt);
      setCopiedId(clip.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setExportError("Clipboard permission unavailable in this browser.");
    }
  };

  const exportEightSecondClip = async (clip: BrollClipSpec) => {
    setExportError(null);
    if (typeof MediaRecorder === "undefined") {
      setExportError("MediaRecorder is not supported in this browser. Download the 16:9 JPG frame instead.");
      return;
    }

    setExportingId(clip.id);
    setExportProgress(0);

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not load B-roll frame"));
        img.src = clip.imageSrc;
      });

      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D context unavailable");

      const mimeOptions = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
      const chosenMime = mimeOptions.find((m) => MediaRecorder.isTypeSupported(m)) || "video/webm";

      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType: chosenMime,
        videoBitsPerSecond: 4_500_000,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: chosenMime }));
      });

      recorder.start();

      const durationMs = 8000;
      const startTime = performance.now();

      await new Promise<void>((resolve) => {
        const renderFrame = (now: number) => {
          const t = Math.min(1, (now - startTime) / durationMs);
          setExportProgress(Math.round(t * 100));

          // Smooth ease + gentle handheld micro-sway
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          let scale = 1.04;
          let panX = 0;
          let panY = 0;

          if (clip.motion === "zoom-in") {
            scale = 1.0 + 0.1 * ease;
          } else if (clip.motion === "zoom-out") {
            scale = 1.12 - 0.1 * ease;
          } else if (clip.motion === "pan-right") {
            scale = 1.1;
            panX = -35 + 70 * ease;
          } else {
            scale = 1.1;
            panX = 35 - 70 * ease;
          }

          // Subtle organic handheld drift
          panX += Math.sin(t * Math.PI * 3.0) * 3.5;
          panY += Math.cos(t * Math.PI * 2.5) * 2.5;

          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const drawW = canvas.width * scale;
          const drawH = canvas.height * scale;
          const dx = (canvas.width - drawW) / 2 + panX;
          const dy = (canvas.height - drawH) / 2 + panY;
          ctx.drawImage(img, dx, dy, drawW, drawH);

          if (burnLabel) {
            ctx.fillStyle = "rgba(15, 41, 77, 0.78)";
            ctx.fillRect(28, canvas.height - 56, 214, 32);
            ctx.fillStyle = "#FACC15";
            ctx.font = "600 15px monospace";
            ctx.fillText("Illustrative footage", 42, canvas.height - 35);
          }

          if (t < 1) {
            requestAnimationFrame(renderFrame);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(renderFrame);
      });

      recorder.stop();
      const videoBlob = await donePromise;
      const url = URL.createObjectURL(videoBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mistri_print_broll_clip${clip.clipNumber}_8s.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: unknown) {
      setExportError(e instanceof Error ? e.message : "Could not export 8s clip");
    } finally {
      setExportingId(null);
      setExportProgress(0);
    }
  };

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${mins}:${rem.toString().padStart(2, "0")}`;
  };

  const completedCount = CHECKLIST_ITEMS.filter((c) => checked[c.id]).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 sm:p-6 space-y-3 comic-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clapperboard className="w-6 h-6 text-[#DC2626] shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F294D]">
                Round 2 Pitch Video &amp; B-Roll Studio
              </h2>
              <p className="text-xs text-slate-600">
                4 ready-to-use 16:9 documentary B-roll scenes (exportable as 8-second motion clips), 2-minute script teleprompter, and submission checklist.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FACC15]/25 border border-[#FACC15] text-xs font-bold text-[#0F294D] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={burnLabel}
              onChange={(e) => setBurnLabel(e.target.checked)}
              className="accent-[#1D4ED8]"
            />
            Label exports &quot;Illustrative footage&quot;
          </label>
        </div>

        <p className="text-xs text-slate-600 bg-blue-50 border border-[#1D4ED8]/25 px-3.5 py-2.5 rounded-xl">
          <strong className="text-[#1D4ED8]">Rule reminder:</strong> Use these B-roll clips only as clearly labeled illustrative cutaways. Record your real Mistri Print screen demo (0:40–1:45) live on the phone or desktop so every measurement is real.
        </p>

        {exportError && (
          <div className="p-3 rounded-xl bg-red-50 border border-[#DC2626] text-[#DC2626] text-xs font-semibold">
            {exportError}
          </div>
        )}
      </div>

      {/* 4 B-Roll Clips Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {BROLL_CLIPS.map((clip) => {
          const isExporting = exportingId === clip.id;
          const isPreviewing = previewingId === clip.id;
          return (
            <div
              key={clip.id}
              className="bg-white rounded-2xl border-2 border-[#0F294D]/15 overflow-hidden comic-shadow flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-video bg-[#0F294D] overflow-hidden">
                  <img
                    src={clip.imageSrc}
                    alt={clip.title}
                    className={`w-full h-full object-cover transition-transform duration-[8000ms] ease-in-out ${
                      isPreviewing ? "scale-112 translate-x-2" : "scale-100"
                    }`}
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#0F294D]/90 text-[#FACC15] font-mono-tech text-[11px] font-bold border border-[#FACC15]/40">
                      CLIP 0{clip.clipNumber} • 8s • 16:9
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white/90 text-[#0F294D] font-mono-tech text-[11px] font-bold">
                      {clip.timeSlot}
                    </span>
                  </div>
                  {burnLabel && (
                    <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-[#0F294D]/80 text-[#FACC15] font-mono-tech text-[11px] font-semibold">
                      Illustrative footage
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewingId(isPreviewing ? null : clip.id)}
                    className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 hover:bg-black/85 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {isPreviewing ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {isPreviewing ? "Stop Motion" : "Preview Pan"}
                  </button>
                </div>

                <div className="p-4 space-y-2.5">
                  <h3 className="font-display font-bold text-[#0F294D] text-base">
                    {clip.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                    {clip.prompt}
                  </p>
                </div>
              </div>

              <div className="px-4 pb-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exportingId !== null}
                  onClick={() => exportEightSecondClip(clip)}
                  className="flex-1 min-w-[165px] min-h-10 px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#eab308] disabled:opacity-60 text-[#0F294D] border-2 border-[#0F294D] font-display font-bold text-xs flex items-center justify-center gap-1.5 comic-shadow-mint cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5 text-[#DC2626]" />
                  {isExporting ? `Recording 8s (${exportProgress}%)...` : "Export 8s Clip (.webm)"}
                </button>

                <a
                  href={clip.imageSrc}
                  download={`mistri_broll_clip${clip.clipNumber}.jpg`}
                  className="min-h-10 px-3 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  16:9 JPG
                </a>

                <button
                  type="button"
                  onClick={() => copyPrompt(clip)}
                  className="min-h-10 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F294D] border border-slate-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === clip.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Prompt
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2-Minute Timeline & Live Teleprompter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-4 comic-shadow">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Film className="w-5 h-5 text-[#1D4ED8]" />
              <h3 className="font-display font-bold text-[#0F294D] text-base">
                2-Minute Timeline &amp; Voiceover Pacer
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tech font-bold text-sm px-3 py-1 rounded-lg bg-[#0F294D] text-[#FACC15]">
                {formatSec(elapsedSec)} / 2:00
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {timerRunning ? "Pause" : "Rehearse"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setElapsedSec(0);
                }}
                title="Reset Timer"
                className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {TIMELINE_SCENES.map((row) => {
              const active = elapsedSec >= row.startSec && elapsedSec < row.endSec && timerRunning;
              return (
                <div
                  key={row.range}
                  className={`p-3.5 rounded-xl border-2 transition ${
                    active
                      ? "bg-[#FACC15]/25 border-[#0F294D]"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-xs font-bold px-2 py-0.5 rounded bg-[#1D4ED8] text-white">
                        {row.range}
                      </span>
                      <span className="font-display font-bold text-sm text-[#0F294D]">
                        {row.scene}
                      </span>
                    </div>
                    {row.actionTab && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab(row.actionTab!)}
                        className="text-[11px] font-mono-tech font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Open Demo Screen →
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mb-1">
                    <strong>Visuals:</strong> {row.visuals}
                  </p>
                  <p className="text-xs font-semibold text-[#0F294D]">
                    &ldquo;{row.voiceover}&rdquo;
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Submission Checklist */}
        <div className="lg:col-span-5 bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-4 comic-shadow">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-[#DC2626]" />
              <h3 className="font-display font-bold text-[#0F294D] text-base">
                Round 2 Must-Have Checklist
              </h3>
            </div>
            <span className="font-mono-tech text-xs font-bold px-2.5 py-1 rounded-full bg-[#FACC15] text-[#0F294D]">
              {completedCount}/{CHECKLIST_ITEMS.length}
            </span>
          </div>

          <div className="space-y-2">
            {CHECKLIST_ITEMS.map((item) => (
              <label
                key={item.id}
                className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                  checked[item.id]
                    ? "bg-blue-50 border-[#1D4ED8]/40 text-slate-500 line-through"
                    : "bg-slate-50 border-slate-200 text-[#0F294D] font-medium"
                }`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(checked[item.id])}
                  onChange={() =>
                    setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className="mt-0.5 accent-[#1D4ED8]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-[#0F294D] text-white text-xs space-y-1">
            <div className="font-mono-tech font-bold text-[#FACC15]">
              ESTIMATED PRODUCTION TIME: 4–5 HOURS
            </div>
            <p className="text-blue-100">
              Script (45m) • Screen demo takes (1–1.5h) • Voiceover (30m) • Edit + EN/HI captions (1.5–2h) • Playback check (30m).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
