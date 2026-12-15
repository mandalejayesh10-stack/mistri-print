"use client";

import React, { useState } from "react";
import { CheckCircle2, Ruler, AlertCircle, Loader2 } from "lucide-react";
import { verifyPrintedFit } from "@/lib/api";

interface FitVerificationProps {
  title: string;
  originalParams: Record<string, number>;
  projectId?: number;
}

export default function FitVerification({
  title,
  originalParams,
  projectId,
}: FitVerificationProps) {
  const [tolerance, setTolerance] = useState(0.5);
  const [printedDims, setPrintedDims] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    Object.entries(originalParams).forEach(([k, v]) => {
      init[k] = Number(Math.max(0, v - 0.2).toFixed(1));
    });
    return init;
  });
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<{
    verification_id: number;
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
  } | null>(null);

  const handleRunVerify = async () => {
    setLoading(true);
    try {
      const res = await verifyPrintedFit({
        project_id: projectId,
        part_title: title,
        tolerance_mm: tolerance,
        original_dims: originalParams,
        printed_dims: printedDims,
      });
      setReport(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#132226] rounded-2xl border border-white/10 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Ruler className="w-5 h-5 text-[#5EFF88]" />
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Post-Print Fit Verification
            </h2>
            <p className="text-xs text-slate-400">
              Measure the 3D-printed part on the mat or with calipers and compare against original dimensions.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-300">Tolerance:</label>
          <select
            value={tolerance}
            onChange={(e) => setTolerance(parseFloat(e.target.value))}
            className="px-3 py-2 rounded-xl border border-white/15 bg-[#0B1619] text-white text-xs font-mono-tech font-bold"
          >
            <option value={0.2}>±0.2 mm (Tight Fit)</option>
            <option value={0.5}>±0.5 mm (Standard FDM)</option>
            <option value={1.0}>±1.0 mm (Loose Fit)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Object.entries(originalParams).map(([key, origVal]) => (
          <div
            key={key}
            className="p-3.5 rounded-xl border border-white/10 bg-[#0B1619] flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-xs font-semibold text-white capitalize">
                {key.replace(/_/g, " ")}
              </div>
              <div className="text-xs font-mono-tech text-slate-400">Original: {origVal} mm</div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400">Printed:</span>
              <input
                type="number"
                step="0.1"
                value={printedDims[key] ?? origVal}
                onChange={(e) =>
                  setPrintedDims((prev) => ({
                    ...prev,
                    [key]: parseFloat(e.target.value) || 0,
                  }))
                }
                className="w-20 px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#132226] text-[#5EFF88] text-right font-mono-tech font-bold text-sm"
              />
              <span className="text-xs font-mono-tech text-slate-400">mm</span>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleRunVerify}
        disabled={loading}
        className="w-full sm:w-auto min-h-11 px-6 py-3 rounded-xl bg-[#5EFF88] hover:bg-[#4ae874] text-[#0B1619] font-display font-bold text-sm flex items-center justify-center gap-2 comic-shadow-mint cursor-pointer"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
        Compare Dimensions & Generate Fit Report
      </button>

      {report && (
        <div
          className={`p-5 rounded-2xl border space-y-4 ${
            report.passed
              ? "bg-[#5EFF88]/10 border-[#5EFF88]/40"
              : "bg-amber-500/15 border-amber-400/40"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-base text-white">
              {report.passed ? (
                <CheckCircle2 className="w-6 h-6 text-[#5EFF88]" />
              ) : (
                <AlertCircle className="w-6 h-6 text-amber-400" />
              )}
              <span>
                {report.passed
                  ? "PASS — Within configured dimensional tolerance"
                  : "OUT OF TOLERANCE — Adjust CAD scale or reprint"}
              </span>
            </div>
            <span className="text-xs font-mono-tech font-bold px-3 py-1 rounded-full bg-[#0B1619] text-[#5EFF88] border border-white/15">
              Max Deviation: {report.max_deviation_mm} mm
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left bg-[#0B1619] rounded-xl overflow-hidden border border-white/10">
              <thead className="bg-[#112529] text-slate-300">
                <tr>
                  <th className="px-3 py-2">Dimension</th>
                  <th className="px-3 py-2">Original</th>
                  <th className="px-3 py-2">Printed</th>
                  <th className="px-3 py-2">Difference</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {report.comparisons.map((c) => (
                  <tr key={c.dimension} className="border-t border-white/10 font-mono-tech text-slate-200">
                    <td className="px-3 py-2 font-sans font-semibold capitalize text-white">
                      {c.dimension.replace(/_/g, " ")}
                    </td>
                    <td className="px-3 py-2">{c.original_mm} mm</td>
                    <td className="px-3 py-2">{c.printed_mm} mm</td>
                    <td className="px-3 py-2 font-bold">{c.difference_mm} mm</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full font-sans font-semibold ${
                          c.within_tolerance
                            ? "bg-[#5EFF88]/15 text-[#5EFF88]"
                            : "bg-red-500/20 text-red-300"
                        }`}
                      >
                        {c.within_tolerance ? "OK" : "Exceeds"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-300 font-medium">{report.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
