import { NextResponse } from "next/server";
import { evaluateSafety } from "@/lib/server/safetyEngine";
import { getStore } from "@/lib/server/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "").trim();

  const store = getStore();
  let items = [...store.library];

  if (category && category !== "all") {
    items = items.filter((item) => item.category === category);
  }

  items.sort((a, b) => b.downloads - a.downloads);

  if (q) {
    items = items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.creator_city.toLowerCase().includes(q)
    );
  }

  return NextResponse.json(items);
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const title = String(formData.get("title") || "").trim();
    const category = String(formData.get("category") || "cabinet_knob").trim();
    const templateId = String(formData.get("template_id") || category).trim();
    const recommendedMaterial = String(formData.get("recommended_material") || "PETG");
    const creatorName = String(formData.get("creator_name") || "Local Mistri");
    const creatorCity = String(formData.get("creator_city") || "India");

    const safety = evaluateSafety(title, "", category);
    if (!safety.allowed) {
      return NextResponse.json({ detail: safety.message }, { status: 403 });
    }

    const store = getStore();
    const item = {
      id: store.nextId.library++,
      title,
      category,
      template_id: templateId,
      measurements: {},
      recommended_material: recommendedMaterial,
      version: "1.0",
      verification_status: "community",
      creator_name: creatorName,
      creator_city: creatorCity,
      license_type: "CC-BY-4.0 (Repair Use)",
      downloads: 1,
    };
    store.library.push(item);

    return NextResponse.json({
      id: item.id,
      title: item.title,
      verification_status: item.verification_status,
    });
  } catch {
    return NextResponse.json({ detail: "Failed to publish design" }, { status: 400 });
  }
}
