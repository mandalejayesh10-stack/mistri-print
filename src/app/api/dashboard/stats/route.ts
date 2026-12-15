import { NextResponse } from "next/server";
import { getStore } from "@/lib/server/store";

export async function GET() {
  const store = getStore();
  const totalScans = store.projects.length;
  const generatedDesigns = store.projects.filter((p) => Boolean(p.stl_filename)).length;
  const verifiedParts = store.verifications.filter((v) => v.passed).length;
  const savedDesigns = store.library.length;

  const recentProjects = [...store.projects]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      status: p.status,
      safety_status: p.safety_status,
      stl_filename: p.stl_filename,
      created_at: p.created_at,
    }));

  return NextResponse.json({
    total_scans: totalScans,
    generated_designs: generatedDesigns,
    verified_parts: verifiedParts,
    saved_designs: savedDesigns,
    recent_projects: recentProjects,
  });
}
