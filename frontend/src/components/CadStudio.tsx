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
}: CadStudioProps) {
  const [generating, setGenerating] = useState(false);
  const [cadResult, setCadResult] = useState<CadGenerateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Print Prep State (Module H)
  const [printerName, setPrinterName] = useState("Creality Ender-3 V3");
  const [material, setMaterial] = useState("PETG");
  const [filamentColor, setFilamentColor] = useState(0x3b82f6);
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
    try {
      const res = await generateCadModel({
        title,
        template_id: templateId,
        parameters,
      });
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
        <div className="lg:col-span-5 bg-[#132226] rounded-2xl border border-white/10 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#5EFF88]" />
            <h2 className="font-display text-lg font-bold text-white">Parametric CAD Studio</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Part Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1619] text-white text-sm font-medium focus:outline-none focus:border-[#5EFF88]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Parametric Template
            </label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(TEMPLATE_DEFAULTS).map(([id, info]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTemplateSwitch(id)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-semibold border text-left transition cursor-pointer ${
                    templateId === id
                      ? "bg-[#5EFF88] text-[#0B1619] border-[#5EFF88] font-bold"
                      : "bg-[#0B1619] text-slate-300 border-white/10 hover:border-white/25"
                  }`}
                >
                  {info.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="text-xs font-mono-tech font-semibold text-slate-400 uppercase tracking-wide">
              Dimensions (millimeters)
            </div>
            {Object.entries(parameters).map(([key, val]) => (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200 capitalize">
                    {key.replace(/_/g, " ")}
                  </span>
                  <span className="font-mono-tech font-bold text-[#5EFF88]">{val} mm</span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={key.includes("screw") || key.includes("wall") || key.includes("thickness") ? 1.5 : 8}
                    max={key.includes("length") ? 100 : 80}
                    step="0.2"
                    value={val}
                    onChange={(e) => handleParamChange(key, parseFloat(e.target.value))}
                    className="w-full accent-[#5EFF88]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={val}
                    onChange={(e) => handleParamChange(key, parseFloat(e.target.value))}
                    className="w-20 px-2 py-1.5 rounded-lg border border-white/15 bg-[#0B1619] text-white text-right font-mono-tech text-xs font-bold"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="w-full min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#5EFF88] hover:bg-[#4ae874] text-[#0B1619] font-display font-bold text-sm comic-shadow-mint cursor-pointer transition"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Box className="w-4 h-4" />}
            {generating ? "Building Watertight STL & 3MF..." : t.generate3d}
          </button>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-medium flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right: Interactive 3D Viewer & Exports */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#132226] border border-white/10 rounded-xl px-3.5 py-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono-tech text-slate-400">Filament:</span>
              {[
                { label: "Cobalt", hex: 0x3b82f6, css: "#3b82f6" },
                { label: "Mint", hex: 0x5eff88, css: "#5eff88" },
                { label: "Charcoal", hex: 0x475569, css: "#475569" },
                { label: "Amber", hex: 0xf59e0b, css: "#f59e0b" },
              ].map((sw) => (
                <button
                  key={sw.label}
                  type="button"
                  title={sw.label}
                  onClick={() => setFilamentColor(sw.hex)}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer transition ${
                    filamentColor === sw.hex ? "border-white scale-110" : "border-white/20"
                  }`}
                  style={{ backgroundColor: sw.css }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAutoRotate((r) => !r)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tech border cursor-pointer ${
                autoRotate
                  ? "bg-[#5EFF88]/15 text-[#5EFF88] border-[#5EFF88]/40"
                  : "bg-[#0B1619] text-slate-400 border-white/15"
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
            <div className="bg-[#132226] rounded-2xl border border-[#5EFF88]/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#5EFF88] font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  CAD Mesh Ready ({cadResult.triangle_count.toLocaleString()} triangles •{" "}
                  {cadResult.estimated_volume_cm3} cm³)
                </div>
                <span className="text-xs font-mono-tech bg-[#0B1619] px-2.5 py-1 rounded-md text-slate-200 border border-white/10">
                  {cadResult.bounding_box_mm.x_mm} × {cadResult.bounding_box_mm.y_mm} ×{" "}
                  {cadResult.bounding_box_mm.z_mm} mm
                </span>
              </div>

              {cadResult.validation_warnings.length > 0 && (
                <div className="text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 p-2.5 rounded-lg">
                  {cadResult.validation_warnings.join(" ")}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <a
                  href={`${API_BASE}${cadResult.stl_url}`}
                  download={cadResult.stl_filename}
                  className="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1619] hover:bg-[#172a2f] border border-white/15 text-white text-sm font-bold"
                >
                  <Download className="w-4 h-4 text-[#5EFF88]" />
                  {t.downloadStl}
                </a>
                <a
                  href={`${API_BASE}${cadResult.threemf_url}`}
                  download={cadResult.threemf_filename}
                  className="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"
                >
                  <Download className="w-4 h-4" />
                  {t.download3mf}
                </a>
                <button
                  type="button"
                  onClick={onGoToVerify}
                  className="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#5EFF88] hover:bg-[#4ae874] text-[#0B1619] text-sm font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {t.verifyFit}
                </button>
              </div>
            </div>
          )}

          {/* Module H: 3D Printing Integration */}
          <div className="bg-[#132226] rounded-2xl border border-white/10 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-blue-400 shrink-0" />
                <h3 className="font-display font-bold text-white text-sm">
                  3D Print Preparation Profile
                </h3>
              </div>
              <span className="text-[11px] font-mono-tech text-slate-400 whitespace-nowrap">
                File Export + Wi-Fi Bridge Ready
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Printer</label>
                <select
                  value={printerName}
                  onChange={(e) => setPrinterName(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-white/15 bg-[#0B1619] text-white"
                >
                  <option>Creality Ender-3 V3</option>
                  <option>Bambu Lab A1 Mini</option>
                  <option>Prusa MK4</option>
                  <option>Local Makerspace FDM</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Material</label>
                <select
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-white/15 bg-[#0B1619] text-white"
                >
                  <option value="PETG">PETG (Recommended)</option>
                  <option value="PLA+">PLA+ (Indoor)</option>
                  <option value="ABS">ABS (Heat Resistant)</option>
                  <option value="TPU">TPU (Flexible Clip)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Layer Height</label>
                <select
                  value={layerHeight}
                  onChange={(e) => setLayerHeight(parseFloat(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg border border-white/15 bg-[#0B1619] text-white"
                >
                  <option value={0.12}>0.12 mm (Fine)</option>
                  <option value={0.2}>0.20 mm (Standard)</option>
                  <option value={0.28}>0.28 mm (Fast Draft)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Infill ({infill}%)</label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={10}
                  value={infill}
                  onChange={(e) => setInfill(parseInt(e.target.value, 10))}
                  className="w-full mt-2 accent-[#5EFF88]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
                className="px-3 py-2 rounded-lg border border-white/15 bg-[#0B1619] text-slate-200 text-xs"
              >
                <option value="flat_base_down">Orientation: Flat Base Down (Strongest)</option>
                <option value="side_45_deg">Orientation: 45° Angled (Layer Shear Relief)</option>
              </select>
              <button
                type="button"
                onClick={handleSavePrintProfile}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
              >
                Save Print Job & Estimate Time
              </button>
            </div>

            {printSaved && (
              <div className="p-3 rounded-xl bg-[#5EFF88]/10 border border-[#5EFF88]/30 text-xs text-slate-200 flex flex-wrap justify-between gap-2">
                <span>
                  <strong className="text-[#5EFF88]">Estimated Print:</strong> ~
                  {printSaved.estimated_minutes} min • {printSaved.estimated_grams}g {material}
                </span>
                <span className="text-slate-400">{printSaved.note}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
