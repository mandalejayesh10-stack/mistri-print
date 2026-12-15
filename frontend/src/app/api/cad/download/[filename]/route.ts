import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/server/store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = path.basename(filename);
  const store = getStore();
  const file = store.cadFiles.get(safeName);

  if (!file) {
    return NextResponse.json({ detail: "CAD file not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename="${file.filename}"`,
    },
  });
}
