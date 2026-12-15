import { NextResponse } from "next/server";
import { evaluateSafety } from "@/lib/server/safetyEngine";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = evaluateSafety(
      String(body?.part_name || ""),
      String(body?.description || ""),
      String(body?.category || "")
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ detail: "Invalid safety check request" }, { status: 400 });
  }
}
