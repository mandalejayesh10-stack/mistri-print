import path from "path";
import { NextResponse } from "next/server";
import { getStore } from "@/lib/server/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = path.basename(filename);
  const store = getStore();
  const entry = store.cadFiles.get(safeName);

  if (!entry) {
    return NextResponse.json({ detail: "CAD file not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(entry.buffer), {
    status: 200,
    headers: {
      "Content-Type": entry.contentType,
      "Content-Disposition": `attachment; filename="${safeName}"`,
    },
  });
}
