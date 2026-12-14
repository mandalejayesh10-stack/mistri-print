"use client";

import React, { useEffect, useState } from "react";
import { Award, Download, Search, Box } from "lucide-react";
import { fetchLibrary, LibraryItem } from "@/lib/api";

interface LibraryNetworkProps {
  onLoadTemplate: (item: LibraryItem) => void;
}

export default function LibraryNetwork({ onLoadTemplate }: LibraryNetworkProps) {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = async (q = query, cat = category) => {
    setLoading(true);
    try {
      const data = await fetchLibrary(q, cat);
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load("", "all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Mistri Print Intelligence Network (3D Library)
            </h2>
            <p className="text-xs text-slate-600">
              Verified repair-part templates shared by local Indian workshops. Open any design to customize dimensions.
            </p>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  load(e.target.value, category);
                }}
                placeholder="Search knob, clip, Pune..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                load(query, e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="all">All Parts</option>
              <option value="cabinet_knob">Cabinet Knobs</option>
              <option value="cylindrical_cap">Caps</option>
              <option value="plastic_clip">Clips</option>
              <option value="simple_latch">Latches</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500 p-8 text-center">Loading verified repair designs...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 shrink-0 ${
                      item.verification_status === "verified"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    <Award className="w-3 h-3" />
                    {item.verification_status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="bg-slate-100 px-2 py-0.5 rounded-md font-medium">
                    Material: {item.recommended_material}
                  </span>
                  <span className="bg-slate-100 px-2 py-0.5 rounded-md font-medium">
                    v{item.version}
                  </span>
                  <span className="bg-slate-100 px-2 py-0.5 rounded-md font-medium">
                    {item.license_type}
                  </span>
                </div>

                <div className="text-xs font-mono-tech text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  {Object.entries(item.measurements)
                    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}mm`)
                    .join(" • ")}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="text-xs text-slate-500">
                  By <strong>{item.creator_name}</strong> ({item.creator_city}) •{" "}
                  <span className="inline-flex items-center gap-1">
                    <Download className="w-3 h-3" /> {item.downloads}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadTemplate(item)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Box className="w-3.5 h-3.5" />
                  Customize in 3D Studio
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
