"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Camera,
  CheckCircle2,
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
  fetchDashboardStats,
  fetchPrintJobs,
  LibraryItem,
  ScanAnalysisResult,
  UserProfile,
} from "@/lib/api";
import SmartScanner from "@/components/SmartScanner";
import CadStudio from "@/components/CadStudio";
import FitVerification from "@/components/FitVerification";
import LibraryNetwork from "@/components/LibraryNetwork";

type TabId = "dashboard" | "scanner" | "cad" | "library" | "history" | "verify" | "settings";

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

  // --- MODULE A: AUTH SCREEN ---
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-900 text-white flex items-center justify-center font-bold text-lg">
                M
              </div>
              <div>
                <h1 className="font-bold text-xl text-slate-900">{t.appName}</h1>
                <p className="text-xs text-slate-500">Repair-Part CAD & 3D Print</p>
              </div>
            </div>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="mr">मराठी</option>
            </select>
          </div>

          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                authMode === "login" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              Phone Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                authMode === "register" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              New Workshop
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === "register" && (
              <>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Your Name (e.g. Suresh Mistri)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={regWorkshop}
                  onChange={(e) => setRegWorkshop(e.target.value)}
                  placeholder="Workshop Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={regCity}
                  onChange={(e) => setRegCity(e.target.value)}
                  placeholder="City (e.g. Pune, Nashik)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono-tech"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">4-Digit PIN</label>
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono-tech"
              />
            </div>

            {authError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-11 py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white font-bold text-sm"
            >
              {t.loginBtn}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full min-h-11 py-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-sm border border-blue-200"
            >
              {t.demoLoginBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: "dashboard", label: t.navDashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "scanner", label: t.navScanner, icon: <Camera className="w-4 h-4" /> },
    { id: "cad", label: t.navCad, icon: <Box className="w-4 h-4" /> },
    { id: "library", label: t.navLibrary, icon: <Library className="w-4 h-4" /> },
    { id: "verify", label: t.navVerify, icon: <Ruler className="w-4 h-4" /> },
    { id: "history", label: t.navPrint, icon: <History className="w-4 h-4" /> },
    { id: "settings", label: t.navSettings, icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-20 md:pb-8">
      {/* Top Industrial Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-900 text-white flex items-center justify-center font-bold">
              M
            </div>
            <div>
              <div className="font-bold text-slate-900 leading-tight">{t.appName}</div>
              <div className="text-[11px] text-slate-500 hidden sm:block">{user.workshop_name}</div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                  activeTab === item.id
                    ? "bg-indigo-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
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
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="mr">MR</option>
            </select>
            <button
              type="button"
              onClick={() => setUser(null)}
              title="Sign Out"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* Hero Action Banner */}
            <div className="bg-indigo-950 text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-500/20 text-blue-200 px-3 py-1 rounded-full border border-blue-400/30">
                  <ShieldCheck className="w-3.5 h-3.5" /> Safety-Checked Parametric CAD
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.tagline}</h1>
                <p className="text-sm text-slate-300">
                  Capture a broken cabinet knob, clip, cap, or latch on an ArUco mat — get millimeter dimensions and a printable STL/3MF file in minutes.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("scanner")}
                  className="min-h-12 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
                >
                  <Camera className="w-5 h-5" />
                  {t.ctaScan}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("library")}
                  className="min-h-12 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm flex items-center justify-center gap-2 border border-white/20"
                >
                  <Library className="w-5 h-5" />
                  {t.ctaLibrary}
                </button>
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: t.totalScans, value: stats?.total_scans ?? 0, icon: <Camera className="w-5 h-5 text-blue-600" /> },
                { label: t.generatedDesigns, value: stats?.generated_designs ?? 0, icon: <Box className="w-5 h-5 text-indigo-700" /> },
                { label: t.verifiedParts, value: stats?.verified_parts ?? 0, icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" /> },
                { label: t.savedDesigns, value: stats?.saved_designs ?? 4, icon: <FolderKanban className="w-5 h-5 text-slate-700" /> },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-500">{card.label}</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{card.value}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">{card.icon}</div>
                </div>
              ))}
            </div>

            {/* Recent Projects */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">{t.recentProjects}</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("cad")}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Open 3D Studio →
                </button>
              </div>
              {stats?.recent_projects && stats.recent_projects.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {stats.recent_projects.map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <div className="font-semibold text-slate-900">{p.title}</div>
                        <div className="text-xs text-slate-500 capitalize">
                          {p.category.replace(/_/g, " ")} • {p.status}
                        </div>
                      </div>
                      {p.stl_filename && (
                        <a
                          href={`${API_BASE}/api/cad/download/${p.stl_filename}`}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
                        >
                          Download STL
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No scans yet. Click <strong>{t.ctaScan}</strong> to scan your first broken part or load the ArUco sample knob.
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

        {activeTab === "history" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Printer className="w-5 h-5 text-indigo-700" />
              <h2 className="text-lg font-bold text-slate-900">Print Job History</h2>
            </div>
            {printJobs.length === 0 ? (
              <p className="text-sm text-slate-500">
                No print profiles saved yet. Generate a 3D model in 3D Studio and save a print job.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Part</th>
                      <th className="px-3 py-2.5">Printer</th>
                      <th className="px-3 py-2.5">Material</th>
                      <th className="px-3 py-2.5">Layer / Infill</th>
                      <th className="px-3 py-2.5">Est. Time & Weight</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {printJobs.map((j) => (
                      <tr key={j.id}>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{j.part_title}</td>
                        <td className="px-3 py-2.5">{j.printer_name}</td>
                        <td className="px-3 py-2.5 font-mono-tech">{j.material}</td>
                        <td className="px-3 py-2.5 font-mono-tech">
                          {j.layer_height_mm}mm / {j.infill_percent}%
                        </td>
                        <td className="px-3 py-2.5 font-mono-tech">
                          {j.estimated_minutes}m • {j.estimated_grams}g
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold">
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
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5 max-w-2xl">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-900 flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{user.name}</h2>
                <p className="text-xs text-slate-500">
                  {user.workshop_name} • {user.city} • +91 {user.phone}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-700">
                Interface Language (English / हिंदी / मराठी)
              </label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                className="w-full sm:w-64 px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="font-bold text-slate-800">ArUco Calibration Mat Spec</div>
              <p>
                Use 4×4_50 ArUco corner markers (IDs 0–3) spanning 140 × 140 mm for automatic perspective warp and millimeter scale calibration.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 flex justify-around py-1.5 px-1">
        {navItems.slice(0, 5).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold ${
              activeTab === item.id ? "text-blue-600" : "text-slate-500"
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
