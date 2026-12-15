import { NextResponse } from "next/server";
import { analyzePartImage } from "@/lib/server/cvAnalyzer";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ detail: "Empty file uploaded" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length === 0) {
      return NextResponse.json({ detail: "Empty file uploaded" }, { status: 400 });
    }

    const captureAngle = String(formData.get("capture_angle") || "top");
    const partHint = String(formData.get("part_hint") || "");
    const manualCategoryRaw = formData.get("manual_category");
    const manualCategory = manualCategoryRaw ? String(manualCategoryRaw) : undefined;

    const result = analyzePartImage(buffer, captureAngle, partHint, manualCategory);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Scan analysis failed";
    return NextResponse.json({ detail: msg }, { status: 400 });
  }
}
