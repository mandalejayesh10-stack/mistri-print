import { NextResponse } from "next/server";
import { getStore } from "@/lib/server/store";

export async function GET() {
  const store = getStore();
  const total_scans = store.scanProjects.length;
  const generated_designs = store.scanProjects.filter((p) => Boolean(p.stl_filename)).length;
  const verified_parts = store.fitVerifications.filter((v) => v.passed).length;
  const saved_designs = store.libraryItems.length;

  const recent_projects = [...store.scanProjects]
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
    total_scans,
    generated_designs,
    verified_parts,
    saved_designs,
    recent_projects,
  });
}
