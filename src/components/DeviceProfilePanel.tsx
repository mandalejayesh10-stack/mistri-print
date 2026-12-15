"use client";

import React, { useEffect, useState } from "react";
import { Activity, Battery, Cpu, HardDrive, Plane, RefreshCw, Wifi } from "lucide-react";

interface DeviceProfilePanelProps {
  lastScanMs: number | null;
  lastCadMs: number | null;
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

interface PerformanceMemoryLike {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

export default function DeviceProfilePanel({
  lastScanMs,
  lastCadMs,
}: DeviceProfilePanelProps) {
  const [online, setOnline] = useState(true);
  const [battery, setBattery] = useState<{ levelPct: number; charging: boolean } | null>(null);
  const [batteryUnsupported, setBatteryUnsupported] = useState(false);
  const [memoryMb, setMemoryMb] = useState<{ used: number; limit: number } | null>(null);
  const [cpuThreads, setCpuThreads] = useState<number | null>(null);
  const [deviceMemoryGb, setDeviceMemoryGb] = useState<number | null>(null);
  const [sampleTimestamp, setSampleTimestamp] = useState<string>("");

  const readMetrics = () => {
    setOnline(navigator.onLine);
    setCpuThreads(navigator.hardwareConcurrency || null);
    const navExt = navigator as Navigator & { deviceMemory?: number };
    setDeviceMemoryGb(typeof navExt.deviceMemory === "number" ? navExt.deviceMemory : null);

    const perfExt = performance as Performance & { memory?: PerformanceMemoryLike };
    if (perfExt.memory) {
      setMemoryMb({
        used: Number((perfExt.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)),
        limit: Number((perfExt.memory.jsHeapSizeLimit / (1024 * 1024)).toFixed(0)),
      });
    } else {
      setMemoryMb(null);
    }

    setSampleTimestamp(new Date().toLocaleTimeString());
  };

  useEffect(() => {
    readMetrics();

    const onNet = () => setOnline(navigator.onLine);
    window.addEventListener("online", onNet);
    window.addEventListener("offline", onNet);

    let batRef: BatteryManagerLike | null = null;
    const syncBattery = () => {
      if (!batRef) return;
      setBattery({
        levelPct: Math.round(batRef.level * 100),
        charging: batRef.charging,
      });
    };

    const navBattery = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };

    if (typeof navBattery.getBattery === "function") {
      navBattery
        .getBattery()
        .then((bm) => {
          batRef = bm;
          syncBattery();
          bm.addEventListener("levelchange", syncBattery);
          bm.addEventListener("chargingchange", syncBattery);
        })
        .catch(() => setBatteryUnsupported(true));
    } else {
      setBatteryUnsupported(true);
    }

    return () => {
      window.removeEventListener("online", onNet);
      window.removeEventListener("offline", onNet);
      if (batRef) {
        batRef.removeEventListener("levelchange", syncBattery);
        batRef.removeEventListener("chargingchange", syncBattery);
      }
    };
  }, []);

  return (
    <div className="bg-white rounded-2xl border-2 border-[#0F294D]/15 p-5 sm:p-6 space-y-4 comic-shadow">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#1D4ED8]" />
          <div>
            <h3 className="font-display font-bold text-[#0F294D] text-base">
              On-Device Performance Profile
            </h3>
            <p className="text-xs text-slate-500">
              Live browser &amp; workflow measurements (no placeholder values)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={readMetrics}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-[#1D4ED8]/30 text-[#1D4ED8] text-xs font-bold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh {sampleTimestamp ? `(${sampleTimestamp})` : ""}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <Activity className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Pipeline Latency
          </div>
          <div className="font-mono-tech text-sm font-bold text-[#0F294D]">
            Scan: {lastScanMs !== null ? `${lastScanMs} ms` : "Run a scan"}
          </div>
          <div className="font-mono-tech text-xs text-slate-600">
            CAD Export: {lastCadMs !== null ? `${lastCadMs} ms` : "Run CAD build"}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <HardDrive className="w-3.5 h-3.5 text-[#DC2626]" />
            Memory Footprint
          </div>
          <div className="font-mono-tech text-sm font-bold text-[#0F294D]">
            {memoryMb ? `${memoryMb.used} MB JS heap` : "Not exposed by browser"}
          </div>
          <div className="font-mono-tech text-xs text-slate-600">
            {deviceMemoryGb ? `Device RAM: ~${deviceMemoryGb} GB` : memoryMb ? `Limit: ${memoryMb.limit} MB` : "Chrome/Android exposes heap"}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <Battery className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Battery Status
          </div>
          <div className="font-mono-tech text-sm font-bold text-[#0F294D]">
            {battery
              ? `${battery.levelPct}% (${battery.charging ? "Charging" : "On Battery"})`
              : batteryUnsupported
              ? "Not exposed by browser"
              : "Reading..."}
          </div>
          <div className="font-mono-tech text-xs text-slate-600">
            {cpuThreads ? `${cpuThreads} CPU threads detected` : "CPU count unavailable"}
          </div>
        </div>

        <div
          className={`p-3.5 rounded-xl border space-y-1 ${
            online
              ? "border-slate-200 bg-slate-50"
              : "border-[#0F294D] bg-[#FACC15]/25"
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
            {online ? (
              <Wifi className="w-3.5 h-3.5 text-[#1D4ED8]" />
            ) : (
              <Plane className="w-3.5 h-3.5 text-[#DC2626]" />
            )}
            Connectivity
          </div>
          <div className="font-mono-tech text-sm font-bold text-[#0F294D]">
            {online ? "Online" : "Offline / Airplane Mode"}
          </div>
          <div className="font-mono-tech text-xs text-slate-600 flex items-center gap-1">
            <Cpu className="w-3 h-3" />
            Local Three.js + CAD active
          </div>
        </div>
      </div>
    </div>
  );
}
