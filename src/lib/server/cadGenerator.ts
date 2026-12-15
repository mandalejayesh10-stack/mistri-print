export type Vec3 = [number, number, number];
export type Triangle = [Vec3, Vec3, Vec3];

function addQuad(tris: Triangle[], p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3) {
  tris.push([p0, p1, p2]);
  tris.push([p0, p2, p3]);
}

function revolveProfile(profile: Array<[number, number]>, segments = 48): Triangle[] {
  const tris: Triangle[] = [];
  const angles: number[] = [];
  for (let i = 0; i < segments; i++) {
    angles.push((2.0 * Math.PI * i) / segments);
  }

  for (let idx = 0; idx < profile.length - 1; idx++) {
    const [r0, z0] = profile[idx];
    const [r1, z1] = profile[idx + 1];

    for (let s = 0; s < segments; s++) {
      const a0 = angles[s];
      const a1 = angles[(s + 1) % segments];
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);

      const p00: Vec3 = [r0 * c0, r0 * s0, z0];
      const p01: Vec3 = [r0 * c1, r0 * s1, z0];
      const p10: Vec3 = [r1 * c0, r1 * s0, z1];
      const p11: Vec3 = [r1 * c1, r1 * s1, z1];

      if (r0 === 0.0 && r1 > 0.0) {
        tris.push([p00, p11, p10]);
      } else if (r1 === 0.0 && r0 > 0.0) {
        tris.push([p00, p01, p10]);
      } else if (r0 > 0.0 || r1 > 0.0) {
        addQuad(tris, p00, p01, p11, p10);
      }
    }
  }

  return tris;
}

function addBox(
  tris: Triangle[],
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number
) {
  const p000: Vec3 = [x0, y0, z0];
  const p100: Vec3 = [x1, y0, z0];
  const p110: Vec3 = [x1, y1, z0];
  const p010: Vec3 = [x0, y1, z0];
  const p001: Vec3 = [x0, y0, z1];
  const p101: Vec3 = [x1, y0, z1];
  const p111: Vec3 = [x1, y1, z1];
  const p011: Vec3 = [x0, y1, z1];

  addQuad(tris, p000, p010, p110, p100);
  addQuad(tris, p001, p101, p111, p011);
  addQuad(tris, p000, p100, p101, p001);
  addQuad(tris, p100, p110, p111, p101);
  addQuad(tris, p110, p010, p011, p111);
  addQuad(tris, p010, p000, p001, p011);
}

function num(params: Record<string, number>, key: string, fallback: number): number {
  const v = Number(params[key]);
  return Number.isFinite(v) ? v : fallback;
}

export function validateAndGenerateMesh(
  templateId: string,
  params: Record<string, number>
): { tris: Triangle[]; warnings: string[] } {
  const warnings: string[] = [];

  if (templateId === "cabinet_knob") {
    const diameter = Math.max(12.0, Math.min(100.0, num(params, "diameter", 35.0)));
    const height = Math.max(10.0, Math.min(80.0, num(params, "height", 28.0)));
    const rawBaseD = num(params, "base_diameter", 22.0);
    const baseD = Math.max(8.0, Math.min(diameter * 0.95, rawBaseD));
    const screwD = Math.max(2.5, Math.min(baseD * 0.65, num(params, "screw_hole_diameter", 4.2)));
    const screwLen = Math.max(5.0, Math.min(height - 3.0, num(params, "screw_length", 14.0)));

    if (rawBaseD >= diameter) {
      warnings.push("Base diameter clamped below head diameter for ergonomic grip.");
    }

    const rHead = diameter / 2.0;
    const rBase = baseD / 2.0;
    const rNeck = Math.max(rBase * 0.72, screwD / 2.0 + 2.0);
    const rHole = screwD / 2.0;

    const profile: Array<[number, number]> = [
      [0.0, screwLen],
      [rHole, screwLen],
      [rHole, 0.0],
      [rBase, 0.0],
      [rBase, 2.5],
      [rNeck, height * 0.35],
      [rNeck, height * 0.55],
      [rHead, height * 0.68],
      [rHead, height * 0.9],
      [rHead * 0.85, height],
      [0.0, height],
    ];
    return { tris: revolveProfile(profile, 56), warnings };
  }

  if (templateId === "cylindrical_cap") {
    const outerD = Math.max(10.0, Math.min(120.0, num(params, "outer_diameter", 32.0)));
    const wall = Math.max(1.2, Math.min(8.0, num(params, "wall_thickness", 2.2)));
    let innerD = num(params, "inner_diameter", outerD - 2.0 * wall);
    if (innerD >= outerD - 2.4) {
      innerD = outerD - 2.4;
      warnings.push("Inner diameter adjusted to maintain minimum 1.2 mm wall thickness.");
    }
    const height = Math.max(6.0, Math.min(80.0, num(params, "height", 20.0)));

    const rOut = outerD / 2.0;
    const rIn = Math.max(2.0, innerD / 2.0);
    const topT = Math.max(2.0, wall);

    const profile: Array<[number, number]> = [
      [0.0, height - topT],
      [rIn, height - topT],
      [rIn, 0.0],
      [rOut, 0.0],
      [rOut, height - 1.2],
      [rOut - 1.2, height],
      [0.0, height],
    ];
    return { tris: revolveProfile(profile, 56), warnings };
  }

  if (templateId === "plastic_clip") {
    const width = Math.max(8.0, Math.min(80.0, num(params, "width", 18.0)));
    const length = Math.max(12.0, Math.min(100.0, num(params, "length", 34.0)));
    const height = Math.max(6.0, Math.min(60.0, num(params, "height", 14.0)));
    const slotGap = Math.max(2.0, Math.min(length * 0.7, num(params, "slot_gap", 8.0)));
    const wall = Math.max(1.8, Math.min(6.0, num(params, "wall_thickness", 2.8)));

    const tris: Triangle[] = [];
    const hw = width / 2.0;
    addBox(tris, -hw, hw, -length / 2.0, -length / 2.0 + wall, 0.0, height);
    addBox(tris, -hw, -hw + wall, -length / 2.0 + wall, length / 2.0, 0.0, height);
    addBox(tris, hw - wall, hw, -length / 2.0 + wall, length / 2.0, 0.0, height);
    const lip = Math.min(2.5, Math.max(1.0, (width - slotGap) / 4.0));
    addBox(tris, -hw + wall, -hw + wall + lip, length / 2.0 - wall, length / 2.0, 0.0, height);
    addBox(tris, hw - wall - lip, hw - wall, length / 2.0 - wall, length / 2.0, 0.0, height);
    return { tris, warnings };
  }

  // mechanical_latch / simple_latch
  const length = Math.max(20.0, Math.min(140.0, num(params, "length", 54.0)));
  const width = Math.max(12.0, Math.min(70.0, num(params, "width", 24.0)));
  const thickness = Math.max(2.0, Math.min(15.0, num(params, "thickness", 4.5)));
  const tris: Triangle[] = [];
  addBox(tris, -length / 2.0, length / 2.0, -width / 2.0, width / 2.0, 0.0, thickness);
  addBox(tris, -length * 0.15, length / 2.0 + 8.0, -width * 0.3, width * 0.3, thickness, thickness * 2.2);
  addBox(tris, -length * 0.42, -length * 0.22, -width * 0.35, width * 0.35, thickness, thickness * 3.0);
  return { tris, warnings };
}

function computeNormal(v0: Vec3, v1: Vec3, v2: Vec3): Vec3 {
  const ux = v1[0] - v0[0];
  const uy = v1[1] - v0[1];
  const uz = v1[2] - v0[2];
  const vx = v2[0] - v0[0];
  const vy = v2[1] - v0[1];
  const vz = v2[2] - v0[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const mag = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (mag === 0) return [0, 0, 1];
  return [nx / mag, ny / mag, nz / mag];
}

export function buildBinaryStlBuffer(tris: Triangle[]): Buffer {
  const buf = Buffer.alloc(84 + tris.length * 50);
  const header = "Mistri Print Parametric CAD STL".padEnd(80, " ");
  buf.write(header, 0, 80, "ascii");
  buf.writeUInt32LE(tris.length, 80);

  let offset = 84;
  for (const [v0, v1, v2] of tris) {
    const n = computeNormal(v0, v1, v2);
    buf.writeFloatLE(n[0], offset);
    buf.writeFloatLE(n[1], offset + 4);
    buf.writeFloatLE(n[2], offset + 8);
    buf.writeFloatLE(v0[0], offset + 12);
    buf.writeFloatLE(v0[1], offset + 16);
    buf.writeFloatLE(v0[2], offset + 20);
    buf.writeFloatLE(v1[0], offset + 24);
    buf.writeFloatLE(v1[1], offset + 28);
    buf.writeFloatLE(v1[2], offset + 32);
    buf.writeFloatLE(v2[0], offset + 36);
    buf.writeFloatLE(v2[1], offset + 40);
    buf.writeFloatLE(v2[2], offset + 44);
    buf.writeUInt16LE(0, offset + 48);
    offset += 50;
  }

  return buf;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createZipStore(entries: Array<{ name: string; content: string }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const dataBuf = Buffer.from(entry.content, "utf8");
    const checksum = crc32(dataBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8); // STORE
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(dataBuf.length, 18);
    localHeader.writeUInt32LE(dataBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, dataBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(dataBuf.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + dataBuf.length;
  }

  const centralSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function build3mfBuffer(tris: Triangle[], partName = "MistriPart"): Buffer {
  const vertexMap = new Map<string, number>();
  const vertices: Vec3[] = [];
  const triIndices: Array<[number, number, number]> = [];

  for (const [v0, v1, v2] of tris) {
    const idxs: number[] = [];
    for (const v of [v0, v1, v2]) {
      const vr: Vec3 = [
        Number(v[0].toFixed(4)),
        Number(v[1].toFixed(4)),
        Number(v[2].toFixed(4)),
      ];
      const key = `${vr[0]},${vr[1]},${vr[2]}`;
      let idx = vertexMap.get(key);
      if (idx === undefined) {
        idx = vertices.length;
        vertexMap.set(key, idx);
        vertices.push(vr);
      }
      idxs.push(idx);
    }
    triIndices.push([idxs[0], idxs[1], idxs[2]]);
  }

  const vLines = vertices
    .map(([x, y, z]) => `          <vertex x="${x}" y="${y}" z="${z}" />`)
    .join("\n");
  const tLines = triIndices
    .map(([a, b, c]) => `          <triangle v1="${a}" v2="${b}" v3="${c}" />`)
    .join("\n");

  const modelXml = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
  <metadata name="Title">${escapeXml(partName)}</metadata>
  <metadata name="Designer">Mistri Print Parametric CAD</metadata>
  <resources>
    <object id="1" type="model">
      <mesh>
        <vertices>
${vLines}
        </vertices>
        <triangles>
${tLines}
        </triangles>
      </mesh>
    </object>
  </resources>
  <build>
    <item objectid="1" />
  </build>
</model>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml" />
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2015/02/3dmodel" />
</Relationships>`;

  return createZipStore([
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rels },
    { name: "3D/3dmodel.model", content: modelXml },
  ]);
}

export function computeMeshStats(tris: Triangle[]): {
  bbox: { x_mm: number; y_mm: number; z_mm: number };
  volumeCm3: number;
} {
  if (tris.length === 0) {
    return { bbox: { x_mm: 0, y_mm: 0, z_mm: 0 }, volumeCm3: 0 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let signedVol6 = 0;

  for (const [v0, v1, v2] of tris) {
    for (const v of [v0, v1, v2]) {
      if (v[0] < minX) minX = v[0];
      if (v[1] < minY) minY = v[1];
      if (v[2] < minZ) minZ = v[2];
      if (v[0] > maxX) maxX = v[0];
      if (v[1] > maxY) maxY = v[1];
      if (v[2] > maxZ) maxZ = v[2];
    }
    const cx = v1[1] * v2[2] - v1[2] * v2[1];
    const cy = v1[2] * v2[0] - v1[0] * v2[2];
    const cz = v1[0] * v2[1] - v1[1] * v2[0];
    signedVol6 += v0[0] * cx + v0[1] * cy + v0[2] * cz;
  }

  const volMm3 = Math.abs(signedVol6 / 6.0);
  return {
    bbox: {
      x_mm: Number((maxX - minX).toFixed(2)),
      y_mm: Number((maxY - minY).toFixed(2)),
      z_mm: Number((maxZ - minZ).toFixed(2)),
    },
    volumeCm3: Number((volMm3 / 1000.0).toFixed(2)),
  };
}
