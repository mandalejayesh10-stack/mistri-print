import { NextRequest, NextResponse } from "next/server";
import { analyzePartImage } from "@/lib/server/cvEngine";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const captureAngle = String(formData.get("capture_angle") || "top");
    const partHint = String(formData.get("part_hint") || "");
    const manualCategoryRaw = formData.get("manual_category");
    const manualCategory = manualCategoryRaw ? String(manualCategoryRaw) : undefined;

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ detail: "No image file uploaded" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length === 0) {
      return NextResponse.json({ detail: "Empty file uploaded" }, { status: 400 });
    }

    const result = analyzePartImage(buffer, captureAngle, partHint, manualCategory);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Scan analysis failed";
    return NextResponse.json({ detail: message }, { status: 400 });
  }
}
