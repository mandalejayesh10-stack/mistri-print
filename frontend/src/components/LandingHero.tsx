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
  Ruler,
  ShieldCheck,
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
        // Staggered hero entrance
        gsap.from(".hero-stagger", {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.09,
          ease: "power3.out",
        });

        // Cartoon squash-and-stretch entrance + continuous playful hop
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

        // Squish shadow synced with mascot hop
        gsap.to(".mascot-shadow", {
          scaleX: 0.8,
          opacity: 0.35,
          duration: 0.75,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        // Spinning cartoon gear
        gsap.to(".spin-gear", {
          rotation: 360,
          duration: 8,
          repeat: -1,
          ease: "none",
        });

        // Laser scanner beam sweeping up & down
        gsap.to(".laser-beam", {
          y: 170,
          duration: 1.9,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        // Continuous telemetry marquee
        gsap.to(".marquee-track", {
          xPercent: -50,
          duration: 22,
          repeat: -1,
          ease: "none",
        });

        // Floating cartoon badges
        gsap.to(".cartoon-float", {
          y: -8,
          duration: 2.0,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 0.25,
        });

        // ScrollTrigger workflow cards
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

        // Scroll-scrubbed progress bar at top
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
      className="relative min-h-screen bg-[#0B1619] text-slate-100 bg-blueprint-grid overflow-x-hidden"
    >
      {/* Interactive Cursor-Reactive Spotlight (Ethiack-inspired) */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(650px circle at ${mousePos.x}% ${mousePos.y}%, rgba(94, 255, 136, 0.08), transparent 60%)`,
        }}
      />

      {/* Top Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-50 bg-transparent">
        <div className="scroll-progress-bar h-full bg-[#5EFF88] origin-left scale-x-0" />
      </div>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1619]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-0.5 border-2 border-[#5EFF88] flex items-center justify-center overflow-hidden comic-shadow">
              <img
                src="/mascot-mistri.png"
                alt="Mistri Print Logo"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div>
              <div className="font-display font-bold text-white tracking-tight leading-none">
                {t.appName}
              </div>
              <div className="text-[11px] font-mono-tech text-[#5EFF88] mt-0.5">
                v1.0 • REVERSE_CAD_ENGINE
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label="Language"
              className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#132226] text-xs font-semibold text-slate-100 focus:outline-none focus:border-[#5EFF88]"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="mr">मराठी</option>
            </select>
            <button
              type="button"
              onClick={scrollToAuth}
              className="px-3.5 py-2 rounded-xl border border-white/15 bg-[#132226] hover:border-[#5EFF88]/60 text-xs font-semibold text-white transition cursor-pointer"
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
            <div className="hero-stagger inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#132226] border border-[#5EFF88]/30 text-[#5EFF88] text-xs font-mono-tech">
              <span className="w-2 h-2 rounded-full bg-[#5EFF88] animate-pulse" />
              SMARTPHONE → OPENCV → STL / 3MF
            </div>

            <h1 className="hero-stagger font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-white leading-[1.08]">
              {t.tagline}
            </h1>

            <p className="hero-stagger text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              Built for local <strong className="text-white">mistris</strong> and repair workshops.
              Scan a broken cabinet knob, clip, cap, or latch on an ArUco mat — get millimeter
              measurements and a ready-to-print 3D file in minutes.
            </p>

            {/* Ethiack-style Streaming Live Pipeline Console */}
            <div className="hero-stagger rounded-2xl bg-[#071012] border border-white/12 p-4 font-mono-tech text-xs space-y-1.5 shadow-lg">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5 text-[#5EFF88]">
                  <Terminal className="w-3.5 h-3.5" /> mistri-pipeline.log
                </span>
                <span>LIVE TELEMETRY</span>
              </div>
              {CONSOLE_LOGS.slice(0, logLineIdx).map((line, i) => (
                <div
                  key={i}
                  className={
                    i === 0
                      ? "text-[#5EFF88]"
                      : i === logLineIdx - 1
                      ? "text-white font-semibold"
                      : "text-slate-400"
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
                className="min-h-13 px-6 py-3.5 rounded-xl bg-[#5EFF88] hover:bg-[#4ae874] text-[#0B1619] font-display font-bold text-sm flex items-center justify-center gap-2 comic-shadow-mint transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t.demoLoginBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={scrollToAuth}
                className="min-h-13 px-5 py-3.5 rounded-xl bg-[#132226] hover:bg-[#192d33] text-white font-semibold text-sm border border-white/15 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {t.loginTitle}
              </button>
            </div>
          </div>

          {/* Right: Cartoon Mascot + Live Rotating 3D Wireframe Knob Stage */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl bg-gradient-to-br from-[#132226] to-[#0D1A1E] border border-white/15 p-6 sm:p-7 overflow-hidden">
              {/* Sweeping Laser Scanner Beam */}
              <div className="laser-beam pointer-events-none absolute left-0 right-0 top-6 h-[2px] bg-gradient-to-r from-transparent via-[#5EFF88]/70 to-transparent z-20" />

              {/* Spinning Cartoon Gear Decoration */}
              <div className="spin-gear absolute -right-6 -top-6 text-[#5EFF88]/15 pointer-events-none">
                <Cog className="w-28 h-28" />
              </div>

              {/* Cartoon Speech Bubble */}
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="cartoon-float inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white text-[#0B1619] text-xs font-display font-bold comic-shadow">
                  <Wrench className="w-3.5 h-3.5 text-blue-600" />
                  <span>{mascotTip}</span>
                </div>
                <span className="text-[11px] font-mono-tech text-[#5EFF88] bg-[#0B1619] px-2.5 py-1 rounded-full border border-[#5EFF88]/30">
                  LIVE 3D + MASCOT
                </span>
              </div>

              {/* Mascot + Interactive 3D CAD Stage Side-by-Side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                {/* Cartoon Mascot with Squash & Shadow */}
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={handleMascotClick}
                    title="Click Mistri!"
                    className="mascot-bounce mascot-hop relative w-40 h-40 rounded-full bg-white p-2 border-4 border-[#5EFF88] comic-shadow cursor-pointer"
                  >
                    <img
                      src="/mascot-mistri.png"
                      alt="HelloMistri Cartoon Repair Technician"
                      className="w-full h-full object-contain rounded-full"
                    />
                  </button>
                  <div className="mascot-shadow w-28 h-3 rounded-full bg-black/60 blur-xs mt-2" />
                  <span className="text-[11px] font-mono-tech text-slate-400 mt-1">
                    Tap Mistri! ({sparkCount} sparks)
                  </span>
                </div>

                {/* Live Rotating Three.js Wireframe + Solid Part */}
                <div className="rounded-2xl bg-[#071012] border border-white/10 p-3 text-center">
                  <HeroKnob3D partType={previewPart} />
                  <div className="text-xs font-bold text-white mt-1">
                    {PART_SPECS[previewPart].label}
                  </div>
                  <div className="text-[11px] font-mono-tech text-[#5EFF88]">
                    {PART_SPECS[previewPart].spec}
                  </div>
                </div>
              </div>

              {/* Interactive Part Selector Pills */}
              <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap gap-2 justify-center sm:justify-start">
                {(Object.keys(PART_SPECS) as Array<keyof typeof PART_SPECS>).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setPreviewPart(k);
                      setMascotTip(PART_SPECS[k].tip);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                      previewPart === k
                        ? "bg-[#5EFF88] text-[#0B1619] border-[#5EFF88] font-bold"
                        : "bg-[#0B1619] text-slate-300 border-white/15 hover:border-[#5EFF88]/50"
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

      {/* Infinite Telemetry Marquee Strip */}
      <div className="relative z-10 border-y border-white/10 bg-[#071012]/90 py-3 overflow-hidden">
        <div className="marquee-track flex whitespace-nowrap gap-8 font-mono-tech text-xs text-[#5EFF88] w-max">
          {[1, 2].map((dup) => (
            <div key={dup} className="flex items-center gap-8">
              <span>[ARUCO_4X4_50_CALIBRATED]</span>
              <span className="text-slate-500">•</span>
              <span>[OPENCV_PERSPECTIVE_WARP]</span>
              <span className="text-slate-500">•</span>
              <span>[WATERTIGHT_STL_3MF]</span>
              <span className="text-slate-500">•</span>
              <span>[HINDI_MARATHI_VOICE_READY]</span>
              <span className="text-slate-500">•</span>
              <span>[CONSERVATIVE_SAFETY_GATE]</span>
              <span className="text-slate-500">•</span>
              <span>[POST_PRINT_FIT_VERIFY]</span>
              <span className="text-slate-500">•</span>
            </div>
          ))}
        </div>
      </div>

      {/* ScrollTrigger 4-Step Cartoon Workflow */}
      <section className="workflow-section relative z-10 max-w-7xl mx-auto px-4 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <div className="text-xs font-mono-tech text-[#5EFF88] uppercase tracking-wider">
              HOW MISTRI PRINT WORKS
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              From Broken Part to Verified Print in 4 Steps
            </h2>
          </div>
          <span className="text-xs font-mono-tech text-slate-400">
            Voice ready: &quot;Photo kheecho&quot; • &quot;Scan karo&quot;
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: "01",
              title: "Snap Broken Part",
              desc: "Place the broken knob, clip, or latch on the ArUco calibration mat and capture with your smartphone.",
              icon: <Camera className="w-5 h-5 text-[#5EFF88]" />,
            },
            {
              step: "02",
              title: "AI Measures in mm",
              desc: "OpenCV corrects perspective distortion, segments the contour, and estimates millimeter dimensions.",
              icon: <Ruler className="w-5 h-5 text-blue-400" />,
            },
            {
              step: "03",
              title: "Customize 3D CAD",
              desc: "Tweak diameter, height, or screw bore in the live Three.js viewport and export binary STL or 3MF.",
              icon: <Box className="w-5 h-5 text-[#5EFF88]" />,
            },
            {
              step: "04",
              title: "Print & Verify Fit",
              desc: "Save your printer profile (PETG/PLA+) and run post-print dimensional fit verification.",
              icon: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
            },
          ].map((item) => (
            <div
              key={item.step}
              className="workflow-card rounded-2xl bg-[#132226] border border-white/10 hover:border-[#5EFF88]/50 hover:-translate-y-1 p-5 space-y-3 transition"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-xs font-bold px-2.5 py-1 rounded-lg bg-[#0B1619] text-[#5EFF88] border border-white/10">
                  STEP {item.step}
                </span>
                <div className="p-2 rounded-xl bg-[#0B1619] border border-white/10">{item.icon}</div>
              </div>
              <h3 className="font-display font-bold text-lg text-white">{item.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Workshop Sign In / Register Section */}
      <section ref={authRef} className="relative z-10 max-w-7xl mx-auto px-4 py-12 border-t border-white/10">
        <div className="max-w-md mx-auto bg-[#132226] rounded-3xl border border-white/12 p-6 sm:p-8 shadow-xl space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-xl text-white">{t.loginTitle}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Sign in with your workshop phone number & 4-digit PIN
              </p>
            </div>
            <span className="text-[11px] font-mono-tech px-2.5 py-1 rounded-full bg-[#5EFF88]/10 text-[#5EFF88] border border-[#5EFF88]/30 whitespace-nowrap shrink-0">
              OFFLINE-FIRST
            </span>
          </div>

          <div className="flex rounded-xl bg-[#0B1619] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === "login"
                  ? "bg-[#5EFF88] text-[#0B1619]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Phone Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === "register"
                  ? "bg-[#5EFF88] text-[#0B1619]"
                  : "text-slate-400 hover:text-white"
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1619] text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#5EFF88]"
                />
                <input
                  type="text"
                  value={regWorkshop}
                  onChange={(e) => setRegWorkshop(e.target.value)}
                  placeholder="Workshop Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1619] text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#5EFF88]"
                />
                <input
                  type="text"
                  value={regCity}
                  onChange={(e) => setRegCity(e.target.value)}
                  placeholder="City (e.g. Pune, Nashik)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1619] text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#5EFF88]"
                />
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1619] text-white text-sm font-mono-tech focus:outline-none focus:border-[#5EFF88]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">4-Digit PIN</label>
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1619] text-white text-sm font-mono-tech focus:outline-none focus:border-[#5EFF88]"
              />
            </div>

            {authError && (
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-11 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-display font-bold text-sm transition cursor-pointer"
            >
              {t.loginBtn}
            </button>
          </form>

          <div className="pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onDemoLogin}
              className="w-full min-h-11 py-3 rounded-xl bg-[#5EFF88]/15 hover:bg-[#5EFF88]/25 text-[#5EFF88] font-display font-bold text-sm border border-[#5EFF88]/35 transition cursor-pointer"
            >
              {t.demoLoginBtn}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
