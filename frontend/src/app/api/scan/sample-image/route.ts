import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

export async function GET() {
  const candidates = [
    path.join(process.cwd(), "public", "sample_cabinet_knob_aruco.png"),
    path.join(process.cwd(), "..", "backend", "samples", "sample_cabinet_knob_aruco.png"),
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Content-Disposition": 'inline; filename="sample_cabinet_knob_aruco.png"',
        },
      });
    }
  }

  return NextResponse.json({ detail: "Sample image not found" }, { status: 404 });
}
