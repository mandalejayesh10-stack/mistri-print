"use client";

import React, { useState } from "react";
import {
  Box,
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  ShieldAlert,
  Sliders,
} from "lucide-react";
import CadViewer3D from "./CadViewer3D";
import {
  API_BASE,
  CadGenerateResponse,
  createPrintJob,
  generateCadModel,
} from "@/lib/api";

interface CadStudioProps {
  t: Record<string, string>;
  templateId: string;
  setTemplateId: (id: string) => void;
  title: string;
  setTitle: (val: string) => void;
  parameters: Record<string, number>;
  setParameters: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  onModelGenerated: (res: CadGenerateResponse) => void;
  onGoToVerify: () => void;
  onCadLatencyMs?: (ms: number) => void;
}

const TEMPLATE_DEFAULTS: Record<string, { label: string; params: Record<string, number> }> = {
  cabinet_knob: {
    label: "Round Cabinet Knob",
    params: {
      diameter: 35.2,
      height: 28.4,
      base_diameter: 22.0,
      screw_hole_diameter: 4.2,
      screw_length: 14.0,
    },
  },
  cylindrical_cap: {
    label: "Cylindrical Cap",
    params: {
      outer_diameter: 32.0,
      inner_diameter: 27.6,
      height: 20.0,
      wall_thickness: 2.2,
    },
  },
  plastic_clip: {
    label: "Simple Plastic Clip",
    params: {
      width: 18.0,
      length: 34.0,
      height: 14.0,
      slot_gap: 8.0,
      wall_thickness: 2.8,
    },
  },
  mechanical_latch: {
    label: "Basic Mechanical Latch",
    params: {
      length: 54.0,
      width: 24.0,
      thickness: 4.5,
      hole_diameter: 4.5,
    },
  },
};

export default function CadStudio({
  t,
  templateId,
  setTemplateId,
  title,
  setTitle,
  parameters,
  setParameters,
  onModelGenerated,
  onGoToVerify,
  onCadLatencyMs,
}: CadStudioProps) {
  const [generating, setGenerating] = useState(false);
  const [cadResult, setCadResult] = useState<CadGenerateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Print Prep State (Module H)
  const [printerName, setPrinterName] = useState("Creality Ender-3 V3");
  const [material, setMaterial] = useState("PETG");
  const [filamentColor, setFilamentColor] = useState(0x1d4ed8);
  const [autoRotate, setAutoRotate] = useState(true);
  const [layerHeight, setLayerHeight] = useState(0.2);
  const [infill, setInfill] = useState(40);
  const [orientation, setOrientation] = useState("flat_base_down");
  const [printSaved, setPrintSaved] = useState<{
    estimated_minutes: number;
    estimated_grams: number;
    note: string;
  } | null>(null);

  const handleTemplateSwitch = (newId: string) => {
    setTemplateId(newId);
    setParameters({ ...TEMPLATE_DEFAULTS[newId].params });
    setCadResult(null);
    setError(null);
  };

  const handleParamChange = (key: string, val: number) => {
    setParameters((prev) => ({ ...prev, [key]: Number.isNaN(val) ? 0 : val }));
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    const t0 = performance.now();
    try {
      const res = await generateCadModel({
        title,
        template_id: templateId,
        parameters,
      });
      onCadLatencyMs?.(Math.round(performance.now() - t0));
      setCadResult(res);
      onModelGenerated(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to generate 3D model");
    } finally {
      setGenerating(false);
    }
  };

  const handleSavePrintProfile = async () => {
    try {
      const res = await createPrintJob({
        project_id: cadResult?.project_id,
        part_title: title,
        printer_name: printerName,
        material,
        layer_height_mm: layerHeight,
        infill_percent: infill,
        orientation,
      });
      setPrintSaved(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not save print profile");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Parametric Controls */}
        <div className="lg:col-span-5 bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-4 comic-shadow">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#1D4ED8]" />
            <h2 className="font-display text-lg font-bold text-[#0F294D]">Parametric CAD Studio</h2>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F294D] mb-1">Part Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-[#0F294D] text-sm font-semibold focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F294D] mb-1.5">
              Parametric Template
            </label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(TEMPLATE_DEFAULTS).map(([id, info]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTemplateSwitch(id)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold border-2 text-left transition cursor-pointer ${
                    templateId === id
                      ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                      : "bg-slate-50 text-[#0F294D] border-slate-200 hover:border-[#1D4ED8]"
                  }`}
                >
                  {info.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="text-xs font-mono-tech font-bold text-slate-500 uppercase tracking-wide">
              Dimensions (millimeters)
            </div>
            {Object.entries(parameters).map(([key, val]) => (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-[#0F294D] capitalize">
                    {key.replace(/_/g, " ")}
                  </span>
                  <span className="font-mono-tech font-bold text-[#1D4ED8]">{val} mm</span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={key.includes("screw") || key.includes("wall") || key.includes("thickness") ? 1.5 : 8}
                    max={key.includes("length") ? 100 : 80}
                    step="0.2"
                    value={val}
                    onChange={(e) => handleParamChange(key, parseFloat(e.target.value))}
                    className="w-full accent-[#1D4ED8]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={val}
                    onChange={(e) => handleParamChange(key, parseFloat(e.target.value))}
                    className="w-20 px-2 py-1.5 rounded-lg border-2 border-slate-200 bg-white text-[#0F294D] text-right font-mono-tech text-xs font-bold"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="w-full min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#0F294D] border-2 border-[#0F294D] font-display font-bold text-sm comic-shadow-mint cursor-pointer transition"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Box className="w-4 h-4 text-[#DC2626]" />}
            {generating ? "Building Watertight STL & 3MF..." : t.generate3d}
          </button>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border-2 border-[#DC2626] text-[#DC2626] text-xs font-semibold flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right: Interactive 3D Viewer & Exports */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border-2 border-[#0F294D]/15 rounded-xl px-3.5 py-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono-tech font-bold text-slate-500">Filament:</span>
              {[
                { label: "Blue", hex: 0x1d4ed8, css: "#1d4ed8" },
                { label: "Yellow", hex: 0xfacc15, css: "#facc15" },
                { label: "Red", hex: 0xdc2626, css: "#dc2626" },
                { label: "White", hex: 0xf8fafc, css: "#f8fafc" },
              ].map((sw) => (
                <button
                  key={sw.label}
                  type="button"
                  title={sw.label}
                  onClick={() => setFilamentColor(sw.hex)}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer transition ${
                    filamentColor === sw.hex ? "border-[#0F294D] scale-115" : "border-slate-300"
                  }`}
                  style={{ backgroundColor: sw.css }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAutoRotate((r) => !r)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tech font-bold border cursor-pointer ${
                autoRotate
                  ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                  : "bg-slate-100 text-slate-600 border-slate-300"
              }`}
            >
              Auto-Spin: {autoRotate ? "ON" : "OFF"}
            </button>
          </div>
          <CadViewer3D
            templateId={templateId}
            parameters={parameters}
            filamentColor={filamentColor}
            autoRotate={autoRotate}
          />

          {cadResult && (
            <div className="bg-white rounded-2xl border-2 border-[#1D4ED8] p-5 space-y-4 comic-shadow">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#1D4ED8] font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  CAD Mesh Ready ({cadResult.triangle_count.toLocaleString()} triangles •{" "}
                  {cadResult.estimated_volume_cm3} cm³)
                </div>
                <span className="text-xs font-mono-tech bg-blue-50 px-2.5 py-1 rounded-md text-[#0F294D] border border-blue-200">
                  {cadResult.bounding_box_mm.x_mm} × {cadResult.bounding_box_mm.y_mm} ×{" "}
                  {cadResult.bounding_box_mm.z_mm} mm
                </span>
              </div>

              {cadResult.validation_warnings.length > 0 && (
                <div className="text-xs text-amber-900 bg-amber-50 border border-amber-300 p-2.5 rounded-lg">
                  {cadResult.validation_warnings.join(" ")}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <a
                  href={`${API_BASE}${cadResult.stl_url}`}
                  download={cadResult.stl_filename}
                  className="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F294D] hover:bg-[#1e3a8a] text-white text-sm font-bold"
                >
                  <Download className="w-4 h-4 text-[#FACC15]" />
                  {t.downloadStl}
                </a>
                <a
                  href={`${API_BASE}${cadResult.threemf_url}`}
                  download={cadResult.threemf_filename}
                  className="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white text-sm font-bold"
                >
                  <Download className="w-4 h-4" />
                  {t.download3mf}
                </a>
                <button
                  type="button"
                  onClick={onGoToVerify}
                  className="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#0F294D] border-2 border-[#0F294D] text-sm font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {t.verifyFit}
                </button>
              </div>
            </div>
          )}

          {/* Module H: 3D Printing Integration */}
          <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 space-y-4 comic-shadow">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-[#1D4ED8] shrink-0" />
                <h3 className="font-display font-bold text-[#0F294D] text-sm">
                  3D Print Preparation Profile
                </h3>
              </div>
              <span className="text-[11px] font-mono-tech text-slate-500 whitespace-nowrap">
                File Export + Wi-Fi Bridge Ready
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-bold text-[#0F294D] mb-1">Printer</label>
                <select
                  value={printerName}
                  onChange={(e) => setPrinterName(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border-2 border-slate-200 bg-white text-[#0F294D]"
                >
                  <option>Creality Ender-3 V3</option>
                  <option>Bambu Lab A1 Mini</option>
                  <option>Prusa MK4</option>
                  <option>Local Makerspace FDM</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#0F294D] mb-1">Material</label>
                <select
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border-2 border-slate-200 bg-white text-[#0F294D]"
                >
                  <option value="PETG">PETG (Recommended)</option>
                  <option value="PLA+">PLA+ (Indoor)</option>
                  <option value="ABS">ABS (Heat Resistant)</option>
                  <option value="TPU">TPU (Flexible Clip)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#0F294D] mb-1">Layer Height</label>
                <select
                  value={layerHeight}
                  onChange={(e) => setLayerHeight(parseFloat(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg border-2 border-slate-200 bg-white text-[#0F294D]"
                >
                  <option value={0.12}>0.12 mm (Fine)</option>
                  <option value={0.2}>0.20 mm (Standard)</option>
                  <option value={0.28}>0.28 mm (Fast Draft)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#0F294D] mb-1">Infill ({infill}%)</label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={10}
                  value={infill}
                  onChange={(e) => setInfill(parseInt(e.target.value, 10))}
                  className="w-full mt-2 accent-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
                className="px-3 py-2 rounded-lg border-2 border-slate-200 bg-white text-[#0F294D] text-xs font-semibold"
              >
                <option value="flat_base_down">Orientation: Flat Base Down (Strongest)</option>
                <option value="side_45_deg">Orientation: 45° Angled (Layer Shear Relief)</option>
              </select>
              <button
                type="button"
                onClick={handleSavePrintProfile}
                className="px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold cursor-pointer"
              >
                Save Print Job & Estimate Time
              </button>
            </div>

            {printSaved && (
              <div className="p-3 rounded-xl bg-blue-50 border border-[#1D4ED8]/30 text-xs text-[#0F294D] flex flex-wrap justify-between gap-2">
                <span>
                  <strong className="text-[#1D4ED8]">Estimated Print:</strong> ~
                  {printSaved.estimated_minutes} min • {printSaved.estimated_grams}g {material}
                </span>
                <span className="text-slate-600">{printSaved.note}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
