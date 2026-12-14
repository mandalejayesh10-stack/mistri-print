import math
import os
import struct
import zipfile
from typing import Dict, List, Tuple
import numpy as np

Triangle = Tuple[Tuple[float, float, float], Tuple[float, float, float], Tuple[float, float, float]]


def _add_quad(tris: List[Triangle], p0, p1, p2, p3):
    tris.append((p0, p1, p2))
    tris.append((p0, p2, p3))


def _revolve_profile(profile: List[Tuple[float, float]], segments: int = 48) -> List[Triangle]:
    """Revolve a 2D (radius, z) profile around the Z-axis into watertight triangles."""
    tris: List[Triangle] = []
    angles = [2.0 * math.pi * i / segments for i in range(segments)]

    for idx in range(len(profile) - 1):
        r0, z0 = profile[idx]
        r1, z1 = profile[idx + 1]

        for s in range(segments):
            a0 = angles[s]
            a1 = angles[(s + 1) % segments]
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)

            p00 = (r0 * c0, r0 * s0, z0)
            p01 = (r0 * c1, r0 * s1, z0)
            p10 = (r1 * c0, r1 * s0, z1)
            p11 = (r1 * c1, r1 * s1, z1)

            if r0 == 0.0 and r1 > 0.0:
                tris.append((p00, p11, p10))
            elif r1 == 0.0 and r0 > 0.0:
                tris.append((p00, p01, p10))
            elif r0 > 0.0 or r1 > 0.0:
                _add_quad(tris, p00, p01, p11, p10)

    return tris


def _add_box(tris: List[Triangle], x0: float, x1: float, y0: float, y1: float, z0: float, z1: float):
    p000 = (x0, y0, z0)
    p100 = (x1, y0, z0)
    p110 = (x1, y1, z0)
    p010 = (x0, y1, z0)
    p001 = (x0, y0, z1)
    p101 = (x1, y0, z1)
    p111 = (x1, y1, z1)
    p011 = (x0, y1, z1)

    _add_quad(tris, p000, p010, p110, p100)  # bottom
    _add_quad(tris, p001, p101, p111, p011)  # top
    _add_quad(tris, p000, p100, p101, p001)  # front
    _add_quad(tris, p100, p110, p111, p101)  # right
    _add_quad(tris, p110, p010, p011, p111)  # back
    _add_quad(tris, p010, p000, p001, p011)  # left


def validate_and_generate_mesh(template_id: str, params: Dict[str, float]) -> Tuple[List[Triangle], List[str]]:
    warnings: List[str] = []

    if template_id == "cabinet_knob":
        diameter = max(12.0, min(100.0, float(params.get("diameter", 35.0))))
        height = max(10.0, min(80.0, float(params.get("height", 28.0))))
        base_d = max(8.0, min(diameter * 0.95, float(params.get("base_diameter", 22.0))))
        screw_d = max(2.5, min(base_d * 0.65, float(params.get("screw_hole_diameter", 4.2))))
        screw_len = max(5.0, min(height - 3.0, float(params.get("screw_length", 14.0))))

        if params.get("base_diameter", 22.0) >= diameter:
            warnings.append("Base diameter clamped below head diameter for ergonomic grip.")

        r_head = diameter / 2.0
        r_base = base_d / 2.0
        r_neck = max(r_base * 0.72, screw_d / 2.0 + 2.0)
        r_hole = screw_d / 2.0

        # Closed revolved profile starting from inner screw bore top, down to z=0, out to base, up neck, head, and back to center top
        profile = [
            (0.0, screw_len),
            (r_hole, screw_len),
            (r_hole, 0.0),
            (r_base, 0.0),
            (r_base, 2.5),
            (r_neck, height * 0.35),
            (r_neck, height * 0.55),
            (r_head, height * 0.68),
            (r_head, height * 0.90),
            (r_head * 0.85, height),
            (0.0, height),
        ]
        return _revolve_profile(profile, segments=56), warnings

    if template_id == "cylindrical_cap":
        outer_d = max(10.0, min(120.0, float(params.get("outer_diameter", 32.0))))
        wall = max(1.2, min(8.0, float(params.get("wall_thickness", 2.2))))
        inner_d = float(params.get("inner_diameter", outer_d - 2.0 * wall))
        if inner_d >= outer_d - 2.4:
            inner_d = outer_d - 2.4
            warnings.append("Inner diameter adjusted to maintain minimum 1.2 mm wall thickness.")
        height = max(6.0, min(80.0, float(params.get("height", 20.0))))

        r_out = outer_d / 2.0
        r_in = max(2.0, inner_d / 2.0)
        top_t = max(2.0, wall)

        profile = [
            (0.0, height - top_t),
            (r_in, height - top_t),
            (r_in, 0.0),
            (r_out, 0.0),
            (r_out, height - 1.2),
            (r_out - 1.2, height),
            (0.0, height),
        ]
        return _revolve_profile(profile, segments=56), warnings

    if template_id == "plastic_clip":
        width = max(8.0, min(80.0, float(params.get("width", 18.0))))
        length = max(12.0, min(100.0, float(params.get("length", 34.0))))
        height = max(6.0, min(60.0, float(params.get("height", 14.0))))
        slot_gap = max(2.0, min(length * 0.7, float(params.get("slot_gap", 8.0))))
        wall = max(1.8, min(6.0, float(params.get("wall_thickness", 2.8))))

        tris: List[Triangle] = []
        hw = width / 2.0
        # Spine base
        _add_box(tris, -hw, hw, -length / 2.0, -length / 2.0 + wall, 0.0, height)
        # Left arm
        _add_box(tris, -hw, -hw + wall, -length / 2.0 + wall, length / 2.0, 0.0, height)
        # Right arm
        _add_box(tris, hw - wall, hw, -length / 2.0 + wall, length / 2.0, 0.0, height)
        # Retention lips at tip
        lip = min(2.5, max(1.0, (width - slot_gap) / 4.0))
        _add_box(tris, -hw + wall, -hw + wall + lip, length / 2.0 - wall, length / 2.0, 0.0, height)
        _add_box(tris, hw - wall - lip, hw - wall, length / 2.0 - wall, length / 2.0, 0.0, height)
        return tris, warnings

    # mechanical_latch
    length = max(20.0, min(140.0, float(params.get("length", 54.0))))
    width = max(12.0, min(70.0, float(params.get("width", 24.0))))
    thickness = max(2.0, min(15.0, float(params.get("thickness", 4.5))))
    tris = []
    # Base mounting plate
    _add_box(tris, -length / 2.0, length / 2.0, -width / 2.0, width / 2.0, 0.0, thickness)
    # Catch block / tongue
    _add_box(tris, -length * 0.15, length / 2.0 + 8.0, -width * 0.3, width * 0.3, thickness, thickness * 2.2)
    # Handle / pull tab
    _add_box(tris, -length * 0.42, -length * 0.22, -width * 0.35, width * 0.35, thickness, thickness * 3.0)
    return tris, warnings


def _compute_normal(v0, v1, v2) -> Tuple[float, float, float]:
    ux, uy, uz = v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]
    vx, vy, vz = v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]
    nx = uy * vz - uz * vy
    ny = uz * vx - ux * vz
    nz = ux * vy - uy * vx
    mag = math.sqrt(nx * nx + ny * ny + nz * nz)
    if mag == 0:
        return (0.0, 0.0, 1.0)
    return (nx / mag, ny / mag, nz / mag)


def write_binary_stl(tris: List[Triangle], out_path: str) -> None:
    header = b"Mistri Print Parametric CAD STL" + b" " * (80 - 31)
    with open(out_path, "wb") as f:
        f.write(header[:80])
        f.write(struct.pack("<I", len(tris)))
        for v0, v1, v2 in tris:
            n = _compute_normal(v0, v1, v2)
            f.write(struct.pack("<3f3f3f3fH", *n, *v0, *v1, *v2, 0))


def write_3mf(tris: List[Triangle], out_path: str, part_name: str = "MistriPart") -> None:
    """Write a valid 3MF (Open Packaging Convention) archive with 3D/3dmodel.model."""
    vertex_map: Dict[Tuple[float, float, float], int] = {}
    vertices: List[Tuple[float, float, float]] = []
    tri_indices: List[Tuple[int, int, int]] = []

    for v0, v1, v2 in tris:
        idxs = []
        for v in (v0, v1, v2):
            vr = (round(v[0], 4), round(v[1], 4), round(v[2], 4))
            if vr not in vertex_map:
                vertex_map[vr] = len(vertices)
                vertices.append(vr)
            idxs.append(vertex_map[vr])
        tri_indices.append((idxs[0], idxs[1], idxs[2]))

    v_lines = "\n".join(f'          <vertex x="{x}" y="{y}" z="{z}" />' for x, y, z in vertices)
    t_lines = "\n".join(f'          <triangle v1="{a}" v2="{b}" v3="{c}" />' for a, b, c in tri_indices)

    model_xml = f'''<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
  <metadata name="Title">{part_name}</metadata>
  <metadata name="Designer">Mistri Print Parametric CAD</metadata>
  <resources>
    <object id="1" type="model">
      <mesh>
        <vertices>
{v_lines}
        </vertices>
        <triangles>
{t_lines}
        </triangles>
      </mesh>
    </object>
  </resources>
  <build>
    <item objectid="1" />
  </build>
</model>'''

    content_types = '''<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml" />
</Types>'''

    rels = '''<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2015/02/3dmodel" />
</Relationships>'''

    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", rels)
        zf.writestr("3D/3dmodel.model", model_xml)


def compute_mesh_stats(tris: List[Triangle]) -> Tuple[Dict[str, float], float]:
    if not tris:
        return {"x_mm": 0.0, "y_mm": 0.0, "z_mm": 0.0}, 0.0
    pts = np.array([v for tri in tris for v in tri], dtype=np.float64)
    mins = pts.min(axis=0)
    maxs = pts.max(axis=0)
    bbox = {
        "x_mm": round(float(maxs[0] - mins[0]), 2),
        "y_mm": round(float(maxs[1] - mins[1]), 2),
        "z_mm": round(float(maxs[2] - mins[2]), 2),
    }
    # Signed tetrahedron volume sum
    arr = np.array(tris, dtype=np.float64)
    v0, v1, v2 = arr[:, 0], arr[:, 1], arr[:, 2]
    vol_mm3 = abs(float(np.sum(np.einsum("ij,ij->i", v0, np.cross(v1, v2))) / 6.0))
    return bbox, round(vol_mm3 / 1000.0, 2)
