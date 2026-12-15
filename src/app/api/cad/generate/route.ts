import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  build3mfBuffer,
  buildBinaryStlBuffer,
  computeMeshStats,
  validateAndGenerateMesh,
} from "@/lib/server/cadGenerator";
import { evaluateSafety } from "@/lib/server/safetyEngine";
import { getStore } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const title = String(body?.title || "Repair Part");
    const templateId = String(body?.template_id || "cabinet_knob");
    const partDescription = String(body?.part_description || "");
    const parameters: Record<string, number> =
      body?.parameters && typeof body.parameters === "object" ? body.parameters : {};

    const safety = evaluateSafety(title, partDescription, templateId);
    if (!safety.allowed) {
      return NextResponse.json({ detail: safety.message }, { status: 403 });
    }

    const { tris, warnings } = validateAndGenerateMesh(templateId, parameters);
    const { bbox, volumeCm3 } = computeMeshStats(tris);

    const fileId = crypto.randomBytes(5).toString("hex");
    const stlFilename = `${templateId}_${fileId}.stl`;
    const threemfFilename = `${templateId}_${fileId}.3mf`;

    const stlBuf = buildBinaryStlBuffer(tris);
    const threemfBuf = build3mfBuffer(tris, title);

    const store = getStore();
    store.cadFiles.set(stlFilename, {
      buffer: stlBuf,
      contentType: "application/sla",
    });
    store.cadFiles.set(threemfFilename, {
      buffer: threemfBuf,
      contentType: "application/vnd.ms-package.3dmanufacturing-3dmodel+xml",
    });

    let project = body?.project_id
      ? store.projects.find((p) => p.id === Number(body.project_id))
      : undefined;

    if (!project) {
      project = {
        id: store.nextId.project++,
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
      store.projects.push(project);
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
    const msg = err instanceof Error ? err.message : "CAD generation failed";
    return NextResponse.json({ detail: msg }, { status: 400 });
  }
}
