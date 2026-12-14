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
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Ruler className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Post-Print Fit Verification</h2>
            <p className="text-xs text-slate-600">
              Measure the 3D-printed part on the mat or with calipers and compare against original dimensions.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-600">Tolerance:</label>
          <select
            value={tolerance}
            onChange={(e) => setTolerance(parseFloat(e.target.value))}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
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
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-xs font-semibold text-slate-700 capitalize">
                {key.replace(/_/g, " ")}
              </div>
              <div className="text-xs font-mono-tech text-slate-500">Original: {origVal} mm</div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500">Printed:</span>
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
                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-right font-mono-tech font-bold text-sm"
              />
              <span className="text-xs text-slate-500">mm</span>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleRunVerify}
        disabled={loading}
        className="w-full sm:w-auto min-h-11 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
        Compare Dimensions & Generate Fit Report
      </button>

      {report && (
        <div
          className={`p-5 rounded-2xl border space-y-4 ${
            report.passed ? "bg-emerald-50 border-emerald-300" : "bg-amber-50 border-amber-300"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-base">
              {report.passed ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              ) : (
                <AlertCircle className="w-6 h-6 text-amber-600" />
              )}
              <span>
                {report.passed
                  ? "PASS — Within configured dimensional tolerance"
                  : "OUT OF TOLERANCE — Adjust CAD scale or reprint"}
              </span>
            </div>
            <span className="text-xs font-mono-tech font-bold px-3 py-1 rounded-full bg-white border border-slate-200">
              Max Deviation: {report.max_deviation_mm} mm
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left bg-white rounded-xl overflow-hidden border border-slate-200">
              <thead className="bg-slate-100 text-slate-700">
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
                  <tr key={c.dimension} className="border-t border-slate-100 font-mono-tech">
                    <td className="px-3 py-2 font-sans font-semibold capitalize">
                      {c.dimension.replace(/_/g, " ")}
                    </td>
                    <td className="px-3 py-2">{c.original_mm} mm</td>
                    <td className="px-3 py-2">{c.printed_mm} mm</td>
                    <td className="px-3 py-2 font-bold">{c.difference_mm} mm</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full font-sans font-semibold ${
                          c.within_tolerance
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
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

          <p className="text-xs text-slate-700 font-medium">{report.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
