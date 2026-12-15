import { NextRequest, NextResponse } from "next/server";
import { evaluateSafety } from "@/lib/server/safetyEngine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const partName = String(body.part_name || "");
    const description = String(body.description || "");
    const category = String(body.category || "");
    return NextResponse.json(evaluateSafety(partName, description, category));
  } catch {
    return NextResponse.json({ detail: "Invalid safety check payload" }, { status: 400 });
  }
}
