"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  Box,
  Camera,
  CheckCircle2,
  Cog,
  Film,
  Ruler,
  Sparkles,
  Terminal,
  Wrench,
} from "lucide-react";
import { Lang } from "@/lib/i18n";
import HeroKnob3D from "./HeroKnob3D";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface LandingHeroProps {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Record<string, string>;
  authMode: "login" | "register";
  setAuthMode: (m: "login" | "register") => void;
  phone: string;
  setPhone: (v: string) => void;
  pin: string;
  setPin: (v: string) => void;
  regName: string;
  setRegName: (v: string) => void;
  regWorkshop: string;
  setRegWorkshop: (v: string) => void;
  regCity: string;
  setRegCity: (v: string) => void;
  authError: string | null;
  onAuthSubmit: (e: React.FormEvent) => void;
  onDemoLogin: () => void;
  onOpenDemo: () => void;
}

const CONSOLE_LOGS = [
  "$ mistri-scan --aruco DICT_4X4_50 --mat 140x140mm",
  "[OK] 4 ArUco markers locked → perspective warp complete",
  "[CV] Contour segmented: Cabinet Knob (86% confidence)",
  "[MM] Head: 35.2mm | Height: 28.4mm | Screw Bore: 4.2mm",
  "[CAD] Watertight STL (1,232 tris) + 3MF exported ✓",
];

export default function LandingHero({
  lang,
  setLang,
  t,
  authMode,
  setAuthMode,
  phone,
  setPhone,
  pin,
  setPin,
  regName,
  setRegName,
  regWorkshop,
  setRegWorkshop,
  regCity,
  setRegCity,
  authError,
  onAuthSubmit,
  onDemoLogin,
  onOpenDemo,
}: LandingHeroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const authRef = useRef<HTMLDivElement | null>(null);
  const [mousePos, setMousePos] = useState({ x: 50, y: 30 });
  const [mascotTip, setMascotTip] = useState("Scan karo! 3D print ready!");
  const [sparkCount, setSparkCount] = useState(0);
  const [logLineIdx, setLogLineIdx] = useState(1);
  const [previewPart, setPreviewPart] = useState<
    "cabinet_knob" | "cylindrical_cap" | "plastic_clip" | "mechanical_latch"
  >("cabinet_knob");

  const PART_SPECS = {
    cabinet_knob: {
      label: "Cabinet Knob",
      spec: "Ø 35.2 mm • H 28.4 mm • M4 bore",
      tip: "Knob toot gaya? 35mm STL ready!",
    },
    cylindrical_cap: {
      label: "Cylindrical Cap",
      spec: "OD 32.0 mm • Wall 2.2 mm",
      tip: "Pipe ya bottle cap? Exact fit!",
    },
    plastic_clip: {
      label: "Plastic Clip",
      spec: "W 18.0 mm • L 34.0 mm • Gap 8 mm",
      tip: "Shelf clip? PETG mein print karo!",
    },
    mechanical_latch: {
      label: "Simple Latch",
      spec: "L 54.0 mm • W 24.0 mm • 4.5 mm",
      tip: "Cupboard latch? Strong ABS ready!",
    },
  };

  useEffect(() => {
    const id = setInterval(() => {
      setLogLineIdx((i) => (i >= CONSOLE_LOGS.length ? 1 : i + 1));
    }, 1500);
    return () => clearInterval(id);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".hero-stagger", {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.09,
          ease: "power3.out",
        });

        gsap.fromTo(
          ".mascot-bounce",
          { scale: 0.5, y: 40, rotation: -10 },
          {
            scale: 1,
            y: 0,
            rotation: 0,
            duration: 1.0,
            ease: "elastic.out(1, 0.5)",
          }
        );

        gsap.to(".mascot-hop", {
          y: -12,
          rotation: 2.5,
          duration: 0.75,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        gsap.to(".mascot-shadow", {
          scaleX: 0.8,
          opacity: 0.25,
          duration: 0.75,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        gsap.to(".spin-gear", {
          rotation: 360,
          duration: 8,
          repeat: -1,
          ease: "none",
        });

        gsap.to(".laser-beam", {
          y: 170,
          duration: 1.9,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        gsap.to(".marquee-track", {
          xPercent: -50,
          duration: 22,
          repeat: -1,
          ease: "none",
        });

        gsap.to(".cartoon-float", {
          y: -8,
          duration: 2.0,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 0.25,
        });

        gsap.fromTo(
          ".workflow-card",
          { y: 28, scale: 0.96 },
          {
            y: 0,
            scale: 1,
            duration: 0.6,
            stagger: 0.12,
            ease: "back.out(1.5)",
            scrollTrigger: {
              trigger: ".workflow-section",
              start: "top 92%",
              once: true,
            },
          }
        );

        gsap.to(".scroll-progress-bar", {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.3,
          },
        });
      });
    },
    { scope: containerRef }
  );

  const handleMascotClick = () => {
    setSparkCount((c) => c + 1);
    const tips = [
      "Scan karo! 3D print ready!",
      "Photo kheecho → STL in 60s!",
      "ArUco mat = ±0.4mm precision!",
      "Chalo! Let's fix it!",
    ];
    setMascotTip(tips[(sparkCount + 1) % tips.length]);
    gsap.fromTo(
      ".mascot-hop",
      { scale: 1.18, rotation: -8 },
      { scale: 1, rotation: 0, duration: 0.55, ease: "elastic.out(1, 0.45)" }
    );
  };

  const scrollToAuth = () => {
    authRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }}
      className="relative min-h-screen bg-[#F8FAFC] text-[#0F294D] bg-blueprint-grid overflow-x-hidden"
    >
      {/* Interactive Cursor-Reactive Blue/Yellow Spotlight */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(600px circle at ${mousePos.x}% ${mousePos.y}%, rgba(250, 204, 21, 0.14), transparent 60%)`,
        }}
      />

      {/* Top Scroll Progress Bar (Red-Yellow-Blue) */}
      <div className="fixed top-0 left-0 right-0 h-[4px] z-50 bg-transparent">
        <div className="scroll-progress-bar h-full bg-gradient-to-r from-[#DC2626] via-[#FACC15] to-[#1D4ED8] origin-left scale-x-0" />
      </div>

      {/* Sticky Royal Blue Header */}
      <header className="sticky top-0 z-40 border-b-2 border-[#1D4ED8]/20 bg-white/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-0.5 border-2 border-[#1D4ED8] flex items-center justify-center overflow-hidden comic-shadow">
              <img
                src="/mascot-mistri.png"
                alt="Mistri Print Logo"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div>
              <div className="font-display font-bold text-[#0F294D] tracking-tight leading-none">
                {t.appName}
              </div>
              <div className="text-[11px] font-mono-tech text-[#DC2626] font-bold mt-0.5">
                v1.0 • REVERSE_CAD_ENGINE
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label="Language"
              className="px-2.5 py-1.5 rounded-lg border-2 border-[#1D4ED8]/25 bg-white text-xs font-bold text-[#0F294D] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="mr">मराठी</option>
            </select>
            <button
              type="button"
              onClick={onOpenDemo}
              className="px-3.5 py-2 rounded-xl border-2 border-[#0F294D]/20 bg-white hover:bg-slate-50 text-[#0F294D] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <Film className="w-3.5 h-3.5 text-[#1D4ED8]" />
              Demo Film
            </button>
            <button
              type="button"
              onClick={scrollToAuth}
              className="px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              {t.loginBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 pt-10 pb-10 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy & Live Streaming Console */}
          <div className="lg:col-span-6 space-y-5">
            <div className="hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FACC15] border-2 border-[#0F294D] text-[#0F294D] text-xs font-mono-tech font-bold comic-shadow">
              <span className="w-2 h-2 rounded-full bg-[#DC2626] animate-pulse" />
              SMARTPHONE → OPENCV → STL / 3MF
            </div>

            <h1 className="hero-stagger font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-[#0F294D] leading-[1.08]">
              {t.tagline}
            </h1>

            <p className="hero-stagger text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
              Built for local <strong className="text-[#1D4ED8]">mistris</strong> and repair workshops.
              Scan a broken cabinet knob, clip, cap, or latch on an ArUco mat — get millimeter
              measurements and a ready-to-print 3D file in minutes.
            </p>

            {/* Live Pipeline Console (Royal Blue & Yellow) */}
            <div className="hero-stagger rounded-2xl bg-[#0F294D] border-2 border-[#1D4ED8] p-4 font-mono-tech text-xs space-y-1.5 shadow-lg">
              <div className="flex items-center justify-between border-b border-white/15 pb-2 mb-2 text-[11px] text-blue-200">
                <span className="flex items-center gap-1.5 text-[#FACC15] font-bold">
                  <Terminal className="w-3.5 h-3.5" /> mistri-pipeline.log
                </span>
                <span className="text-[#DC2626] bg-white px-2 py-0.5 rounded-full font-bold text-[10px]">
                  LIVE
                </span>
              </div>
              {CONSOLE_LOGS.slice(0, logLineIdx).map((line, i) => (
                <div
                  key={i}
                  className={
                    i === 0
                      ? "text-[#FACC15]"
                      : i === logLineIdx - 1
                      ? "text-white font-semibold"
                      : "text-blue-200"
                  }
                >
                  {line}
                </div>
              ))}
            </div>

            <div className="hero-stagger flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={onDemoLogin}
                className="min-h-13 px-6 py-3.5 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#0F294D] border-2 border-[#0F294D] font-display font-bold text-sm flex items-center justify-center gap-2 comic-shadow-mint transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#DC2626]" />
                <span>{t.demoLoginBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenDemo}
                className="min-h-13 px-5 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-sm border-2 border-[#0F294D] comic-shadow flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer"
              >
                <Film className="w-4 h-4 text-[#FACC15]" />
                Watch 2-Min Demo Film
              </button>
              <button
                type="button"
                onClick={scrollToAuth}
                className="min-h-13 px-5 py-3.5 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white font-bold text-sm border-2 border-[#0F294D] comic-shadow flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer"
              >
                {t.loginTitle}
              </button>
            </div>
          </div>

          {/* Right: Cartoon Mascot + Live Rotating 3D Wireframe Knob Stage */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl bg-[#0F294D] border-4 border-[#1D4ED8] p-6 sm:p-7 overflow-hidden shadow-xl">
              {/* Sweeping Yellow Laser Scanner Beam */}
              <div className="laser-beam pointer-events-none absolute left-0 right-0 top-6 h-[3px] bg-gradient-to-r from-transparent via-[#FACC15] to-transparent z-20" />

              {/* Spinning Cartoon Gear Decoration */}
              <div className="spin-gear absolute -right-6 -top-6 text-[#FACC15]/20 pointer-events-none">
                <Cog className="w-28 h-28" />
              </div>

              {/* Cartoon Speech Bubble */}
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="cartoon-float inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white text-[#0F294D] text-xs font-display font-bold border-2 border-[#FACC15] comic-shadow">
                  <Wrench className="w-3.5 h-3.5 text-[#DC2626]" />
                  <span>{mascotTip}</span>
                </div>
                <span className="text-[11px] font-mono-tech font-bold text-[#0F294D] bg-[#FACC15] px-2.5 py-1 rounded-full">
                  LIVE 3D + MASCOT
                </span>
              </div>

              {/* Mascot + Interactive 3D CAD Stage Side-by-Side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={handleMascotClick}
                    title="Click Mistri!"
                    className="mascot-bounce mascot-hop relative w-40 h-40 rounded-full bg-white p-2 border-4 border-[#FACC15] comic-shadow cursor-pointer"
                  >
                    <img
                      src="/mascot-mistri.png"
                      alt="HelloMistri Cartoon Repair Technician"
                      className="w-full h-full object-contain rounded-full"
                    />
                  </button>
                  <div className="mascot-shadow w-28 h-3 rounded-full bg-black/50 blur-xs mt-2" />
                  <span className="text-[11px] font-mono-tech text-[#FACC15] font-bold mt-1">
                    Tap Mistri! ({sparkCount} sparks)
                  </span>
                </div>

                {/* Live Rotating Three.js Wireframe + Solid Part */}
                <div className="rounded-2xl bg-[#091A34] border-2 border-[#1D4ED8] p-3 text-center">
                  <HeroKnob3D partType={previewPart} />
                  <div className="text-xs font-bold text-white mt-1">
                    {PART_SPECS[previewPart].label}
                  </div>
                  <div className="text-[11px] font-mono-tech text-[#FACC15]">
                    {PART_SPECS[previewPart].spec}
                  </div>
                </div>
              </div>

              {/* Interactive Part Selector Pills */}
              <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap gap-2 justify-center sm:justify-start">
                {(Object.keys(PART_SPECS) as Array<keyof typeof PART_SPECS>).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setPreviewPart(k);
                      setMascotTip(PART_SPECS[k].tip);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 cursor-pointer transition ${
                      previewPart === k
                        ? "bg-[#FACC15] text-[#0F294D] border-[#FACC15]"
                        : "bg-[#1D4ED8] text-white border-[#1D4ED8] hover:bg-[#2563EB]"
                    }`}
                  >
                    {PART_SPECS[k].label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Telemetry Marquee Strip (Red / Yellow / Blue / White) */}
      <div className="relative z-10 border-y-2 border-[#0F294D] bg-[#DC2626] py-3 overflow-hidden">
        <div className="marquee-track flex whitespace-nowrap gap-8 font-mono-tech text-xs font-bold text-white w-max">
          {[1, 2].map((dup) => (
            <div key={dup} className="flex items-center gap-8">
              <span>[ARUCO_4X4_50_CALIBRATED]</span>
              <span className="text-[#FACC15]">★</span>
              <span>[OPENCV_PERSPECTIVE_WARP]</span>
              <span className="text-[#FACC15]">★</span>
              <span>[WATERTIGHT_STL_3MF]</span>
              <span className="text-[#FACC15]">★</span>
              <span>[HINDI_MARATHI_VOICE_READY]</span>
              <span className="text-[#FACC15]">★</span>
              <span>[CONSERVATIVE_SAFETY_GATE]</span>
              <span className="text-[#FACC15]">★</span>
              <span>[POST_PRINT_FIT_VERIFY]</span>
              <span className="text-[#FACC15]">★</span>
            </div>
          ))}
        </div>
      </div>

      {/* ScrollTrigger 4-Step Cartoon Workflow */}
      <section className="workflow-section relative z-10 max-w-7xl mx-auto px-4 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <div className="text-xs font-mono-tech font-bold text-[#DC2626] uppercase tracking-wider">
              HOW MISTRI PRINT WORKS
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F294D] mt-1">
              From Broken Part to Verified Print in 4 Steps
            </h2>
          </div>
          <span className="text-xs font-mono-tech font-semibold text-[#1D4ED8]">
            Voice ready: &quot;Photo kheecho&quot; • &quot;Scan karo&quot;
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: "01",
              title: "Snap Broken Part",
              desc: "Place the broken knob, clip, or latch on the ArUco calibration mat and capture with your smartphone.",
              icon: <Camera className="w-5 h-5 text-[#1D4ED8]" />,
              badgeBg: "bg-[#1D4ED8] text-white",
            },
            {
              step: "02",
              title: "AI Measures in mm",
              desc: "OpenCV corrects perspective distortion, segments the contour, and estimates millimeter dimensions.",
              icon: <Ruler className="w-5 h-5 text-[#DC2626]" />,
              badgeBg: "bg-[#DC2626] text-white",
            },
            {
              step: "03",
              title: "Customize 3D CAD",
              desc: "Tweak diameter, height, or screw bore in the live Three.js viewport and export binary STL or 3MF.",
              icon: <Box className="w-5 h-5 text-[#0F294D]" />,
              badgeBg: "bg-[#FACC15] text-[#0F294D]",
            },
            {
              step: "04",
              title: "Print & Verify Fit",
              desc: "Save your printer profile (PETG/PLA+) and run post-print dimensional fit verification.",
              icon: <CheckCircle2 className="w-5 h-5 text-[#1D4ED8]" />,
              badgeBg: "bg-[#0F294D] text-white",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="workflow-card rounded-2xl bg-white border-2 border-[#0F294D]/15 hover:border-[#1D4ED8] hover:-translate-y-1 p-5 space-y-3 transition comic-shadow"
            >
              <div className="flex items-center justify-between">
                <span className={`font-mono-tech text-xs font-bold px-2.5 py-1 rounded-lg ${item.badgeBg}`}>
                  STEP {item.step}
                </span>
                <div className="p-2 rounded-xl bg-[#F8FAFC] border border-slate-200">{item.icon}</div>
              </div>
              <h3 className="font-display font-bold text-lg text-[#0F294D]">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Workshop Sign In / Register Section */}
      <section ref={authRef} className="relative z-10 max-w-7xl mx-auto px-4 py-12 border-t border-slate-200">
        <div className="max-w-md mx-auto bg-white rounded-3xl border-2 border-[#0F294D] p-6 sm:p-8 comic-shadow space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-xl text-[#0F294D]">{t.loginTitle}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sign in with your workshop phone number & 4-digit PIN
              </p>
            </div>
            <span className="text-[11px] font-mono-tech font-bold px-2.5 py-1 rounded-full bg-[#FACC15] text-[#0F294D] whitespace-nowrap shrink-0">
              OFFLINE-FIRST
            </span>
          </div>

          <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === "login"
                  ? "bg-[#1D4ED8] text-white"
                  : "text-slate-600 hover:text-[#0F294D]"
              }`}
            >
              Phone Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === "register"
                  ? "bg-[#1D4ED8] text-white"
                  : "text-slate-600 hover:text-[#0F294D]"
              }`}
            >
              New Workshop
            </button>
          </div>

          <form onSubmit={onAuthSubmit} className="space-y-3.5">
            {authMode === "register" && (
              <>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Your Name (e.g. Suresh Mistri)"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
                <input
                  type="text"
                  value={regWorkshop}
                  onChange={(e) => setRegWorkshop(e.target.value)}
                  placeholder="Workshop Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
                <input
                  type="text"
                  value={regCity}
                  onChange={(e) => setRegCity(e.target.value)}
                  placeholder="City (e.g. Pune, Nashik)"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-[#0F294D] mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm font-mono-tech focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F294D] mb-1">4-Digit PIN</label>
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm font-mono-tech focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            {authError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-[#DC2626] text-xs font-semibold">
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-11 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-display font-bold text-sm transition cursor-pointer"
            >
              {t.loginBtn}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onDemoLogin}
              className="w-full min-h-11 py-3 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#0F294D] font-display font-bold text-sm border-2 border-[#0F294D] transition cursor-pointer"
            >
              {t.demoLoginBtn}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
