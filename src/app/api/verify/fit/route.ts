import { NextResponse } from "next/server";
import { getStore } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const originalDims: Record<string, number> = body?.original_dims || {};
    const printedDims: Record<string, number> = body?.printed_dims || {};
    const toleranceMm = Number(body?.tolerance_mm ?? 0.5);
    const partTitle = String(body?.part_title || "Repair Part");

    const comparisons: Array<{
      dimension: string;
      original_mm: number;
      printed_mm: number;
      difference_mm: number;
      within_tolerance: boolean;
    }> = [];

    let maxDev = 0.0;
    for (const [key, origValRaw] of Object.entries(originalDims)) {
      const origVal = Number(origValRaw);
      const printedVal = Number(printedDims[key] ?? origVal);
      const diff = Number(Math.abs(origVal - printedVal).toFixed(2));
      if (diff > maxDev) maxDev = diff;
      comparisons.push({
        dimension: key,
        original_mm: Number(origVal.toFixed(2)),
        printed_mm: Number(printedVal.toFixed(2)),
        difference_mm: diff,
        within_tolerance: diff <= toleranceMm,
      });
    }

    const passed = maxDev <= toleranceMm;
    const store = getStore();
    const record = {
      id: store.nextId.verification++,
      project_id: body?.project_id ? Number(body.project_id) : undefined,
      part_title: partTitle,
      tolerance_mm: toleranceMm,
      original_dims_json: originalDims,
      printed_dims_json: printedDims,
      max_deviation_mm: maxDev,
      passed,
      notes: passed
        ? "Within configured dimensional tolerance."
        : "Exceeds configured dimensional tolerance.",
      created_at: new Date().toISOString(),
    };
    store.verifications.push(record);

    return NextResponse.json({
      verification_id: record.id,
      part_title: partTitle,
      tolerance_mm: toleranceMm,
      comparisons,
      max_deviation_mm: maxDev,
      passed,
      disclaimer:
        "Important: Dimensional matching does not prove mechanical strength, safety, or functional compatibility.",
    });
  } catch {
    return NextResponse.json({ detail: "Fit verification failed" }, { status: 400 });
  }
}
