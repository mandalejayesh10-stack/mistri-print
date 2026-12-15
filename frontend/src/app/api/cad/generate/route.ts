import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  build3mf,
  buildBinaryStl,
  computeMeshStats,
  validateAndGenerateMesh,
} from "@/lib/server/cadGenerator";
import { evaluateSafety } from "@/lib/server/safetyEngine";
import { getStore } from "@/lib/server/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const projectId = typeof body.project_id === "number" ? body.project_id : undefined;
    const title = String(body.title || "Custom Repair Part");
    const templateId = String(body.template_id || "cabinet_knob");
    const parameters: Record<string, number> =
      body.parameters && typeof body.parameters === "object" ? body.parameters : {};
    const partDescription = String(body.part_description || "");

    const safety = evaluateSafety(title, partDescription, templateId);
    if (!safety.allowed) {
      return NextResponse.json({ detail: safety.message }, { status: 403 });
    }

    const { tris, warnings } = validateAndGenerateMesh(templateId, parameters);
    const { bbox, volumeCm3 } = computeMeshStats(tris);

    const fileId = crypto.randomBytes(5).toString("hex");
    const stlFilename = `${templateId}_${fileId}.stl`;
    const threemfFilename = `${templateId}_${fileId}.3mf`;

    const stlBuffer = buildBinaryStl(tris);
    const threemfBuffer = build3mf(tris, title);

    const store = getStore();
    store.cadFiles.set(stlFilename, {
      filename: stlFilename,
      contentType: "application/sla",
      buffer: stlBuffer,
    });
    store.cadFiles.set(threemfFilename, {
      filename: threemfFilename,
      contentType: "application/vnd.ms-package.3dmanufacturing-3dmodel+xml",
      buffer: threemfBuffer,
    });

    let project = projectId
      ? store.scanProjects.find((p) => p.id === projectId)
      : undefined;

    if (!project) {
      project = {
        id: store.nextIds.project++,
        title,
        category: templateId,
        template_id: templateId,
        status: "modeled",
        measurements_json: parameters,
        parameters_json: parameters,
        safety_status: safety.status,
        safety_reason: safety.message,
        stl_filename: stlFilename,
        threemf_filename: threemfFilename,
        created_at: new Date().toISOString(),
      };
      store.scanProjects.push(project);
    } else {
      project.title = title;
      project.template_id = templateId;
      project.parameters_json = parameters;
      project.stl_filename = stlFilename;
      project.threemf_filename = threemfFilename;
      project.status = "modeled";
    }

    return NextResponse.json({
      project_id: project.id,
      template_id: templateId,
      stl_url: `/api/cad/download/${stlFilename}`,
      threemf_url: `/api/cad/download/${threemfFilename}`,
      stl_filename: stlFilename,
      threemf_filename: threemfFilename,
      triangle_count: tris.length,
      bounding_box_mm: bbox,
      estimated_volume_cm3: volumeCm3,
      safety_status: safety.status,
      validation_warnings: warnings,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "CAD generation failed";
    return NextResponse.json({ detail: message }, { status: 400 });
  }
}
