import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const samplePath = path.join(process.cwd(), "public", "sample_cabinet_knob_aruco.png");
    const fileBuffer = fs.readFileSync(samplePath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": 'inline; filename="sample_cabinet_knob_aruco.png"',
      },
    });
  } catch {
    return NextResponse.json({ detail: "Sample image not found" }, { status: 404 });
  }
}
