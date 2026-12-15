"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  Box,
  Camera,
  CheckCircle2,
  Film,
  FolderKanban,
  History,
  LayoutDashboard,
  Library,
  LogOut,
  Printer,
  Ruler,
  Settings as SettingsIcon,
  ShieldCheck,
  User,
} from "lucide-react";
import { Lang, TRANSLATIONS } from "@/lib/i18n";
import {
  API_BASE,
  CadGenerateResponse,
  checkPartSafety,
  fetchDashboardStats,
  fetchPrintJobs,
  LibraryItem,
  ScanAnalysisResult,
  UserProfile,
} from "@/lib/api";
import LandingHero from "@/components/LandingHero";
import SmartScanner from "@/components/SmartScanner";
import CadStudio from "@/components/CadStudio";
import FitVerification from "@/components/FitVerification";
import LibraryNetwork from "@/components/LibraryNetwork";
import DemoVideoStudio from "@/components/DemoVideoStudio";

gsap.registerPlugin(useGSAP);

type TabId = "dashboard" | "scanner" | "cad" | "library" | "history" | "verify" | "demo" | "settings";

export default function Home() {
  const [lang, setLang] = useState<Lang>("en");
  const t = TRANSLATIONS[lang];

  // Auth state
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [phone, setPhone] = useState("9876543210");
  const [pin, setPin] = useState("1234");
  const [regName, setRegName] = useState("");
  const [regWorkshop, setRegWorkshop] = useState("");
  const [regCity, setRegCity] = useState("Pune");
  const [authError, setAuthError] = useState<string | null>(null);

  // App navigation & shared workflow state
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [showPublicDemo, setShowPublicDemo] = useState(false);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const [stats, setStats] = useState<{
    total_scans: number;
    generated_designs: number;
    verified_parts: number;
    saved_designs: number;
    recent_projects: Array<{
      id: number;
      title: string;
      category: string;
      status: string;
      safety_status: string;
      stl_filename?: string;
    }>;
  } | null>(null);

  const [printJobs, setPrintJobs] = useState<
    Array<{
      id: number;
      part_title: string;
      printer_name: string;
      material: string;
      layer_height_mm: number;
      infill_percent: number;
      estimated_minutes: number;
      estimated_grams: number;
      status: string;
    }>
  >([]);

  // Active CAD / Verification state
  const [cadTemplateId, setCadTemplateId] = useState("cabinet_knob");
  const [cadTitle, setCadTitle] = useState("Wardrobe Cabinet Knob");
  const [cadParams, setCadParams] = useState<Record<string, number>>({
    diameter: 35.2,
    height: 28.4,
    base_diameter: 22.0,
    screw_hole_diameter: 4.2,
    screw_length: 14.0,
  });
  const [activeProjectId, setActiveProjectId] = useState<number | undefined>(undefined);

  // Dashboard Safety Pre-Check widget state
  const [safetyQuery, setSafetyQuery] = useState("Wooden Cabinet Knob");
  const [safetyResult, setSafetyResult] = useState<{
    allowed: boolean;
    status: string;
    message: string;
  } | null>(null);
  const [safetyLoading, setSafetyLoading] = useState(false);

  const runQuickSafetyCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safetyQuery.trim()) return;
    setSafetyLoading(true);
    try {
      const res = await checkPartSafety(safetyQuery, "", "");
      setSafetyResult(res);
    } finally {
      setSafetyLoading(false);
    }
  };

  useGSAP(
    () => {
      if (!user) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".tab-panel",
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }
        );
      });
    },
    { dependencies: [activeTab, user], scope: mainRef }
  );

  const refreshStats = async () => {
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch {
      // Backend might be starting
    }
  };

  const refreshPrintJobs = async () => {
    try {
      const data = await fetchPrintJobs();
      setPrintJobs(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      refreshStats();
      refreshPrintJobs();
    }
  }, [user, activeTab]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        authMode === "login"
          ? { phone, password: pin }
          : {
              name: regName || "Local Mistri",
              phone,
              workshop_name: regWorkshop || "Local Repair Workshop",
              city: regCity || "Pune",
              preferred_language: lang,
              password: pin,
            };
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Authentication failed" }));
        throw new Error(err.detail || "Authentication failed");
      }
      const profile: UserProfile = await res.json();
      setUser(profile);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Could not connect to backend");
    }
  };

  const handleDemoLogin = () => {
    setUser({
      id: 1,
      name: "Ramesh Mistri",
      phone: "9876543210",
      workshop_name: "Vishwakarma Furniture & Repair",
      city: "Pune",
      preferred_language: lang,
    });
  };

  const handleSendToCad = (
    templateId: string,
    title: string,
    params: Record<string, number>,
    _scanResult: ScanAnalysisResult
  ) => {
    setCadTemplateId(templateId);
    setCadTitle(title);
    setCadParams(params);
    setActiveTab("cad");
  };

  const handleModelGenerated = (res: CadGenerateResponse) => {
    setActiveProjectId(res.project_id);
    refreshStats();
  };

  const handleLoadFromLibrary = (item: LibraryItem) => {
    setCadTemplateId(item.template_id);
    setCadTitle(item.title);
    setCadParams({ ...item.measurements });
    setActiveTab("cad");
  };

  if (!user && showPublicDemo) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F294D]">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <DemoVideoStudio
            onBackToApp={() => setShowPublicDemo(false)}
            onOpenScanner={() => {
              handleDemoLogin();
              setShowPublicDemo(false);
              setActiveTab("scanner");
            }}
          />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingHero
        lang={lang}
        setLang={setLang}
        t={t}
        authMode={authMode}
        setAuthMode={setAuthMode}
        phone={phone}
        setPhone={setPhone}
        pin={pin}
        setPin={setPin}
        regName={regName}
        setRegName={setRegName}
        regWorkshop={regWorkshop}
        setRegWorkshop={setRegWorkshop}
        regCity={regCity}
        setRegCity={setRegCity}
        authError={authError}
        onAuthSubmit={handleAuthSubmit}
        onDemoLogin={handleDemoLogin}
        onOpenDemo={() => setShowPublicDemo(true)}
      />
    );
  }

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: "dashboard", label: t.navDashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "scanner", label: t.navScanner, icon: <Camera className="w-4 h-4" /> },
    { id: "cad", label: t.navCad, icon: <Box className="w-4 h-4" /> },
    { id: "library", label: t.navLibrary, icon: <Library className="w-4 h-4" /> },
    { id: "verify", label: t.navVerify, icon: <Ruler className="w-4 h-4" /> },
    { id: "demo", label: t.navDemo, icon: <Film className="w-4 h-4" /> },
    { id: "history", label: t.navPrint, icon: <History className="w-4 h-4" /> },
    { id: "settings", label: t.navSettings, icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <div ref={mainRef} className="min-h-screen bg-[#F8FAFC] text-[#0F294D] bg-blueprint-grid pb-20 md:pb-10">
      {/* Top Royal Blue & White Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b-2 border-[#1D4ED8]/20">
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
              <div className="font-display font-bold text-[#0F294D] leading-tight">{t.appName}</div>
              <div className="text-[11px] font-mono-tech text-[#DC2626] font-bold hidden sm:block">
                {user.workshop_name}
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === item.id
                    ? "bg-[#1D4ED8] text-white"
                    : "text-[#0F294D] hover:bg-blue-50"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="px-2.5 py-1.5 rounded-lg border-2 border-[#1D4ED8]/25 bg-white text-xs font-bold text-[#0F294D]"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="mr">MR</option>
            </select>
            <button
              type="button"
              onClick={() => setUser(null)}
              title="Sign Out"
              className="p-2 rounded-lg border-2 border-red-200 bg-red-50 text-[#DC2626] hover:bg-red-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6 tab-panel">
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* Hero Action Banner with HelloMistri Mascot */}
            <div className="bg-[#0F294D] border-4 border-[#1D4ED8] rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xl">
              <div className="flex items-center gap-5">
                <div className="hidden sm:block w-20 h-20 rounded-full bg-white p-1 border-4 border-[#FACC15] shrink-0 comic-shadow">
                  <img
                    src="/mascot-mistri.png"
                    alt="HelloMistri Mascot"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div className="space-y-2 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono-tech font-bold bg-[#FACC15] text-[#0F294D] px-3 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#DC2626]" /> SAFETY-CHECKED PARAMETRIC CAD
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    {t.tagline}
                  </h1>
                  <p className="text-sm text-blue-100">
                    Capture a broken cabinet knob, clip, cap, or latch on an ArUco mat — get millimeter dimensions and a printable STL/3MF file in minutes.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("scanner")}
                  className="min-h-12 px-6 py-3.5 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#0F294D] border-2 border-white font-display font-bold text-sm flex items-center justify-center gap-2 comic-shadow-mint cursor-pointer"
                >
                  <Camera className="w-5 h-5 text-[#DC2626]" />
                  {t.ctaScan}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("library")}
                  className="min-h-12 px-5 py-3.5 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white font-display font-bold text-sm flex items-center justify-center gap-2 border-2 border-white/80 cursor-pointer"
                >
                  <Library className="w-5 h-5" />
                  {t.ctaLibrary}
                </button>
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: t.totalScans, value: stats?.total_scans ?? 0, icon: <Camera className="w-5 h-5 text-[#1D4ED8]" /> },
                { label: t.generatedDesigns, value: stats?.generated_designs ?? 0, icon: <Box className="w-5 h-5 text-[#DC2626]" /> },
                { label: t.verifiedParts, value: stats?.verified_parts ?? 0, icon: <CheckCircle2 className="w-5 h-5 text-[#1D4ED8]" /> },
                { label: t.savedDesigns, value: stats?.saved_designs ?? 4, icon: <FolderKanban className="w-5 h-5 text-[#0F294D]" /> },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-4 sm:p-5 flex items-center justify-between comic-shadow"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-500">{card.label}</div>
                    <div className="font-mono-tech text-2xl font-bold text-[#0F294D] mt-1">
                      {card.value}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FACC15]/25 border border-[#FACC15]">
                    {card.icon}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Safety Pre-Check Widget */}
            <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-3 comic-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#DC2626]" />
                  <h2 className="font-display font-bold text-[#0F294D] text-sm">
                    Safety Engine Pre-Check
                  </h2>
                </div>
                <span className="text-[11px] font-mono-tech text-slate-500">
                  Conservative rule check before scanning
                </span>
              </div>

              <form onSubmit={runQuickSafetyCheck} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={safetyQuery}
                  onChange={(e) => setSafetyQuery(e.target.value)}
                  placeholder="Enter part name (e.g. Wardrobe Knob, Gas Stove Knob, Medical Valve)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
                <button
                  type="submit"
                  disabled={safetyLoading}
                  className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  {safetyLoading ? "Checking..." : "Check Safety"}
                </button>
              </form>

              {safetyResult && (
                <div
                  className={`p-3 rounded-xl border-2 text-xs font-semibold ${
                    safetyResult.allowed
                      ? "bg-blue-50 border-[#1D4ED8]/40 text-[#0F294D]"
                      : "bg-red-50 border-[#DC2626] text-[#DC2626]"
                  }`}
                >
                  <strong className="uppercase font-mono-tech mr-2">[{safetyResult.status}]</strong>
                  {safetyResult.message}
                </div>
              )}
            </div>

            {/* Recent Projects */}
            <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-4 comic-shadow">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-[#0F294D]">{t.recentProjects}</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("cad")}
                  className="text-xs font-mono-tech font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Open 3D Studio →
                </button>
              </div>
              {stats?.recent_projects && stats.recent_projects.length > 0 ? (
                <div className="divide-y divide-slate-200">
                  {stats.recent_projects.map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <div className="font-bold text-[#0F294D]">{p.title}</div>
                        <div className="text-xs font-mono-tech text-slate-500 capitalize">
                          {p.category.replace(/_/g, " ")} • {p.status}
                        </div>
                      </div>
                      {p.stl_filename && (
                        <a
                          href={`${API_BASE}/api/cad/download/${p.stl_filename}`}
                          className="px-3 py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#eab308] border border-[#0F294D] text-xs font-bold text-[#0F294D]"
                        >
                          Download STL
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No scans yet. Click <strong className="text-[#0F294D]">{t.ctaScan}</strong> to scan your first broken part or load the ArUco sample knob.
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === "scanner" && <SmartScanner t={t} onSendToCad={handleSendToCad} />}

        {activeTab === "cad" && (
          <CadStudio
            t={t}
            templateId={cadTemplateId}
            setTemplateId={setCadTemplateId}
            title={cadTitle}
            setTitle={setCadTitle}
            parameters={cadParams}
            setParameters={setCadParams}
            onModelGenerated={handleModelGenerated}
            onGoToVerify={() => setActiveTab("verify")}
          />
        )}

        {activeTab === "library" && <LibraryNetwork onLoadTemplate={handleLoadFromLibrary} />}

        {activeTab === "verify" && (
          <FitVerification
            title={cadTitle}
            originalParams={cadParams}
            projectId={activeProjectId}
          />
        )}

        {activeTab === "demo" && (
          <DemoVideoStudio
            onOpenScanner={() => setActiveTab("scanner")}
          />
        )}

        {activeTab === "history" && (
          <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-4 comic-shadow">
            <div className="flex items-center gap-2">
              <Printer className="w-5 h-5 text-[#1D4ED8]" />
              <h2 className="font-display text-lg font-bold text-[#0F294D]">Print Job History</h2>
            </div>
            {printJobs.length === 0 ? (
              <p className="text-sm text-slate-500">
                No print profiles saved yet. Generate a 3D model in 3D Studio and save a print job.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#0F294D] text-white">
                    <tr>
                      <th className="px-3 py-2.5">Part</th>
                      <th className="px-3 py-2.5">Printer</th>
                      <th className="px-3 py-2.5">Material</th>
                      <th className="px-3 py-2.5">Layer / Infill</th>
                      <th className="px-3 py-2.5">Est. Time & Weight</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {printJobs.map((j) => (
                      <tr key={j.id} className="text-[#0F294D]">
                        <td className="px-3 py-2.5 font-bold">{j.part_title}</td>
                        <td className="px-3 py-2.5">{j.printer_name}</td>
                        <td className="px-3 py-2.5 font-mono-tech">{j.material}</td>
                        <td className="px-3 py-2.5 font-mono-tech">
                          {j.layer_height_mm}mm / {j.infill_percent}%
                        </td>
                        <td className="px-3 py-2.5 font-mono-tech">
                          {j.estimated_minutes}m • {j.estimated_grams}g
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="px-2 py-0.5 rounded-full bg-[#FACC15] text-[#0F294D] font-bold">
                            {j.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "settings" && (
          <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-6 space-y-5 max-w-2xl comic-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F294D]">{user.name}</h2>
                <p className="text-xs font-mono-tech text-slate-500">
                  {user.workshop_name} • {user.city} • +91 {user.phone}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200">
              <label className="block text-xs font-bold text-[#0F294D]">
                Interface Language (English / हिंदी / मराठी)
              </label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                className="w-full sm:w-64 px-3 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm font-semibold"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
            </div>

            <div className="p-4 rounded-xl bg-blue-50 border border-[#1D4ED8]/25 text-xs text-[#0F294D] space-y-1">
              <div className="font-bold text-[#1D4ED8] font-mono-tech">
                ArUco Calibration Mat Spec
              </div>
              <p>
                Use 4×4_50 ArUco corner markers (IDs 0–3) spanning 140 × 140 mm for automatic perspective warp and millimeter scale calibration.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t-2 border-[#1D4ED8]/20 flex items-center justify-between overflow-x-auto py-1.5 px-2 gap-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
              activeTab === item.id ? "text-[#1D4ED8] bg-blue-50" : "text-slate-500"
            }`}
          >
            {item.icon}
            <span className="whitespace-nowrap">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
