"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  Box,
  Camera,
  CheckCircle2,
  Ruler,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Lang } from "@/lib/i18n";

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
  const [mascotTip, setMascotTip] = useState("Scan karo! 3D print ready!");

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Staggered hero text entrance
        gsap.from(".hero-stagger", {
          y: 26,
          opacity: 0,
          duration: 0.7,
          stagger: 0.1,
          ease: "power3.out",
        });

        // Cartoon squash-and-stretch bounce for HelloMistri mascot
        gsap.fromTo(
          ".mascot-bounce",
          { scale: 0.55, y: 40, rotation: -8, opacity: 0 },
          {
            scale: 1,
            y: 0,
            rotation: 0,
            opacity: 1,
            duration: 1.05,
            ease: "elastic.out(1, 0.52)",
          }
        );

        // Continuous playful cartoon bobbing for floating tools & speech bubble
        gsap.to(".cartoon-float", {
          y: -10,
          rotation: 3,
          duration: 2.1,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 0.25,
        });

        // ScrollTrigger workflow cards (keep opacity visible so no card ever looks dimmed)
        gsap.fromTo(
          ".workflow-card",
          { y: 24, scale: 0.97 },
          {
            y: 0,
            scale: 1,
            duration: 0.55,
            stagger: 0.1,
            ease: "back.out(1.4)",
            scrollTrigger: {
              trigger: ".workflow-section",
              start: "top 92%",
              once: true,
            },
          }
        );
      });
    },
    { scope: containerRef }
  );

  const scrollToAuth = () => {
    authRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div ref={containerRef} className="min-h-screen bg-[#0B1619] text-slate-100 bg-blueprint-grid">
      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1619]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#5EFF88] text-[#0B1619] flex items-center justify-center font-display font-bold text-lg comic-shadow">
              M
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
              className="px-3.5 py-2 rounded-xl border border-white/15 bg-[#132226] hover:border-[#5EFF88]/60 text-xs font-semibold text-white transition"
            >
              {t.loginBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy & Telemetry */}
          <div className="lg:col-span-6 space-y-6">
            <div className="hero-stagger inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#132226] border border-[#5EFF88]/30 text-[#5EFF88] text-xs font-mono-tech">
              <span className="w-2 h-2 rounded-full bg-[#5EFF88] animate-pulse" />
              SMARTPHONE → OPENCV → STL / 3MF
            </div>

            <h1 className="hero-stagger font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-white leading-[1.08]">
              {t.tagline}
            </h1>

            <p className="hero-stagger text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              Built for local <strong className="text-white">mistris</strong> and repair workshops.
              Scan a broken cabinet knob, clip, cap, or latch on an ArUco mat — get millimeter
              measurements and a ready-to-print 3D file in minutes.
            </p>

            {/* Live Console Telemetry Strip (Ethiack-inspired) */}
            <div className="hero-stagger rounded-xl bg-[#071012] border border-white/10 p-3.5 font-mono-tech text-xs text-slate-300 space-y-1">
              <div className="text-[#5EFF88]">
                $ mistri-scan --aruco DICT_4X4_50 --units mm
              </div>
              <div className="text-slate-400">
                ✓ safety-gate: active • cad-templates: 4 • languages: EN / HI / MR
              </div>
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

          {/* Right: Playful Cartoon Mascot Stage + Workshop Auth Card */}
          <div className="lg:col-span-6 space-y-6">
            <div className="relative rounded-3xl bg-gradient-to-br from-[#132226] to-[#0D1A1E] border border-white/12 p-6 sm:p-8 overflow-hidden">
              {/* Decorative Blueprint Rings */}
              <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full border border-[#5EFF88]/15 pointer-events-none" />
              <div className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full border border-blue-500/15 pointer-events-none" />

              {/* Floating Cartoon Speech Bubble */}
              <div className="cartoon-float inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white text-[#0B1619] text-xs font-display font-bold comic-shadow mb-3">
                <Wrench className="w-3.5 h-3.5 text-blue-600" />
                <span>{mascotTip}</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                {/* HelloMistri Mascot Image */}
                <button
                  type="button"
                  onClick={() =>
                    setMascotTip((prev) =>
                      prev.includes("Scan")
                        ? "Photo kheecho → STL ready!"
                        : "Scan karo! 3D print ready!"
                    )
                  }
                  title="Click Mistri!"
                  className="mascot-bounce relative shrink-0 w-44 h-44 sm:w-48 sm:h-48 rounded-full bg-white p-2 border-4 border-[#5EFF88] comic-shadow cursor-pointer hover:scale-105 transition-transform"
                >
                  <img
                    src="/mascot-mistri.png"
                    alt="HelloMistri Cartoon Repair Technician"
                    className="w-full h-full object-contain rounded-full"
                  />
                </button>

                {/* Floating Cartoon-Tech Badges */}
                <div className="space-y-3 w-full">
                  <div className="cartoon-float p-3 rounded-2xl bg-[#0B1619]/90 border border-white/12 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">ArUco Mat Calibration</div>
                      <div className="text-[11px] font-mono-tech text-[#5EFF88]">
                        4-point warp • ±0.4 mm
                      </div>
                    </div>
                  </div>

                  <div className="cartoon-float p-3 rounded-2xl bg-[#0B1619]/90 border border-white/12 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#5EFF88]/15 text-[#5EFF88] flex items-center justify-center shrink-0">
                      <Box className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Parametric STL & 3MF</div>
                      <div className="text-[11px] font-mono-tech text-slate-400">
                        Knobs • Caps • Clips • Latches
                      </div>
                    </div>
                  </div>

                  <div className="cartoon-float p-3 rounded-2xl bg-[#0B1619]/90 border border-white/12 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Conservative Safety Gate</div>
                      <div className="text-[11px] font-mono-tech text-slate-400">
                        Blocks gas, mains & medical parts
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ScrollTrigger 4-Step Cartoon Workflow */}
      <section className="workflow-section max-w-7xl mx-auto px-4 py-12 border-t border-white/10">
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
              className="workflow-card rounded-2xl bg-[#132226] border border-white/10 hover:border-[#5EFF88]/40 p-5 space-y-3 transition"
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
      <section ref={authRef} className="max-w-7xl mx-auto px-4 py-12 border-t border-white/10">
        <div className="max-w-md mx-auto bg-[#132226] rounded-3xl border border-white/12 p-6 sm:p-8 shadow-xl space-y-5">
          <div className="flex items-center justify-between">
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
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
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
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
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
