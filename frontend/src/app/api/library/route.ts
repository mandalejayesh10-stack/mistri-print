import { NextRequest, NextResponse } from "next/server";
import { evaluateSafety } from "@/lib/server/safetyEngine";
import { getStore } from "@/lib/server/store";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "").trim();

  const store = getStore();
  let items = [...store.libraryItems].sort((a, b) => b.downloads - a.downloads);

  if (category && category !== "all") {
    items = items.filter((i) => i.category === category);
  }
  if (q) {
    items = items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.creator_city.toLowerCase().includes(q)
    );
  }

  return NextResponse.json(
    items.map((i) => ({
      id: i.id,
      title: i.title,
      category: i.category,
      template_id: i.template_id,
      measurements: i.measurements_json,
      recommended_material: i.recommended_material,
      version: i.version,
      verification_status: i.verification_status,
      creator_name: i.creator_name,
      creator_city: i.creator_city,
      license_type: i.license_type,
      downloads: i.downloads,
    }))
  );
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const title = String(formData.get("title") || "").trim();
    const category = String(formData.get("category") || "cabinet_knob").trim();
    const template_id = String(formData.get("template_id") || category).trim();
    const recommended_material = String(formData.get("recommended_material") || "PETG").trim();
    const creator_name = String(formData.get("creator_name") || "Local Mistri").trim();
    const creator_city = String(formData.get("creator_city") || "India").trim();

    const safety = evaluateSafety(title, "", category);
    if (!safety.allowed) {
      return NextResponse.json({ detail: safety.message }, { status: 403 });
    }

    const store = getStore();
    const item = {
      id: store.nextIds.libraryItem++,
      title,
      category,
      template_id,
      measurements_json: {},
      recommended_material,
      version: "1.0",
      verification_status: "community",
      creator_name,
      creator_city,
      license_type: "CC-BY-4.0 (Repair Use)",
      downloads: 1,
    };
    store.libraryItems.push(item);

    return NextResponse.json({
      id: item.id,
      title: item.title,
      verification_status: item.verification_status,
    });
  } catch {
    return NextResponse.json({ detail: "Failed to publish design" }, { status: 400 });
  }
}
