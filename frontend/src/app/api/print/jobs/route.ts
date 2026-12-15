import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/server/store";

export async function GET() {
  const store = getStore();
  const jobs = [...store.printJobs]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 25);
  return NextResponse.json(jobs);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const layerHeightMm = Number(body.layer_height_mm ?? 0.2);
    const infillPercent = Number(body.infill_percent ?? 40);

    const baseMins = 35.0 * (0.2 / Math.max(0.08, layerHeightMm));
    const infillFactor = 0.7 + (infillPercent / 100.0) * 0.8;
    const estMins = Math.round(baseMins * infillFactor);
    const estGrams = Number((10.0 + (infillPercent / 100.0) * 12.0).toFixed(1));

    const store = getStore();
    const job = {
      id: store.nextIds.printJob++,
      project_id: typeof body.project_id === "number" ? body.project_id : undefined,
      part_title: String(body.part_title || "Custom Repair Part"),
      printer_name: String(body.printer_name || "Creality Ender-3 V3"),
      material: String(body.material || "PETG"),
      layer_height_mm: layerHeightMm,
      infill_percent: infillPercent,
      orientation: String(body.orientation || "flat_base_down"),
      estimated_minutes: estMins,
      estimated_grams: estGrams,
      status: "exported",
      created_at: new Date().toISOString(),
    };
    store.printJobs.push(job);

    return NextResponse.json({
      id: job.id,
      estimated_minutes: job.estimated_minutes,
      estimated_grams: job.estimated_grams,
      status: job.status,
      note: "Print profile saved. Download STL/3MF to slice and send to printer (Wi-Fi OctoPrint/Moonraker bridge ready).",
    });
  } catch {
    return NextResponse.json({ detail: "Failed to save print job" }, { status: 400 });
  }
}
