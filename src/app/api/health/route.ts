import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "mistri-print-backend",
    version: "1.0.0",
  });
}
