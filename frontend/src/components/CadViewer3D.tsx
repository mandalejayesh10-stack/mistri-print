"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Eye, Grid, Maximize2, RotateCcw } from "lucide-react";

interface CadViewer3DProps {
  templateId: string;
  parameters: Record<string, number>;
  showDimensions?: boolean;
  filamentColor?: number;
  autoRotate?: boolean;
}

export default function CadViewer3D({
  templateId,
  parameters,
  showDimensions = true,
  filamentColor = 0x3b82f6,
  autoRotate = true,
}: CadViewer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const [wireframe, setWireframe] = useState(false);

  const setView = (preset: "iso" | "top" | "front" | "side") => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (preset === "iso") cam.position.set(55, 48, 55);
    if (preset === "top") cam.position.set(0, 85, 0.01);
    if (preset === "front") cam.position.set(0, 18, 85);
    if (preset === "side") cam.position.set(85, 18, 0);
    ctrl.target.set(0, 12, 0);
    ctrl.update();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f294d);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 1000);
    camera.position.set(55, 48, 55);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 12, 0);
    controlsRef.current = controls;

    // Dark studio lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(45, 80, 50);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfacc15, 0.55);
    rimLight.position.set(-50, 30, -40);
    scene.add(rimLight);

    // Calibrated printer bed grid (140mm x 140mm)
    const grid = new THREE.GridHelper(140, 14, 0xfacc15, 0x1d4ed8);
    scene.add(grid);

    const partGroup = new THREE.Group();
    scene.add(partGroup);
    groupRef.current = partGroup;

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (autoRotate && partGroup) {
        partGroup.rotation.y += 0.006;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const obj = group.children[0] as THREE.Mesh;
      if (obj.geometry) obj.geometry.dispose();
      group.remove(obj);
    }

    const material = new THREE.MeshStandardMaterial({
      color: filamentColor,
      roughness: 0.34,
      metalness: 0.16,
      wireframe,
      side: THREE.DoubleSide,
    });

    if (templateId === "cabinet_knob") {
      const d = parameters.diameter ?? 35.2;
      const h = parameters.height ?? 28.4;
      const baseD = Math.min(d * 0.92, parameters.base_diameter ?? 22.0);
      const screwD = parameters.screw_hole_diameter ?? 4.2;
      const screwLen = parameters.screw_length ?? 14.0;
      const rHead = d / 2;
      const rBase = baseD / 2;
      const rNeck = Math.max(rBase * 0.72, screwD / 2 + 2.0);

      const pts = [
        new THREE.Vector2(screwD / 2, 0),
        new THREE.Vector2(rBase, 0),
        new THREE.Vector2(rBase, 2.5),
        new THREE.Vector2(rNeck, h * 0.35),
        new THREE.Vector2(rNeck, h * 0.55),
        new THREE.Vector2(rHead, h * 0.68),
        new THREE.Vector2(rHead, h * 0.9),
        new THREE.Vector2(rHead * 0.85, h),
        new THREE.Vector2(0, h),
        new THREE.Vector2(0, screwLen),
        new THREE.Vector2(screwD / 2, screwLen),
        new THREE.Vector2(screwD / 2, 0),
      ];
      const geo = new THREE.LatheGeometry(pts, 48);
      group.add(new THREE.Mesh(geo, material));
    } else if (templateId === "cylindrical_cap") {
      const outD = parameters.outer_diameter ?? 32.0;
      const wall = parameters.wall_thickness ?? 2.2;
      const inD = Math.min(outD - 2.4, parameters.inner_diameter ?? outD - 2 * wall);
      const h = parameters.height ?? 20.0;
      const pts = [
        new THREE.Vector2(inD / 2, 0),
        new THREE.Vector2(outD / 2, 0),
        new THREE.Vector2(outD / 2, h - 1.2),
        new THREE.Vector2(outD / 2 - 1.2, h),
        new THREE.Vector2(0, h),
        new THREE.Vector2(0, h - Math.max(2, wall)),
        new THREE.Vector2(inD / 2, h - Math.max(2, wall)),
        new THREE.Vector2(inD / 2, 0),
      ];
      const geo = new THREE.LatheGeometry(pts, 48);
      group.add(new THREE.Mesh(geo, material));
    } else if (templateId === "plastic_clip") {
      const w = parameters.width ?? 18.0;
      const l = parameters.length ?? 34.0;
      const h = parameters.height ?? 14.0;
      const wall = parameters.wall_thickness ?? 2.8;

      const spine = new THREE.Mesh(new THREE.BoxGeometry(w, h, wall), material);
      spine.position.set(0, h / 2, -l / 2 + wall / 2);

      const leftArm = new THREE.Mesh(new THREE.BoxGeometry(wall, h, l - wall), material);
      leftArm.position.set(-w / 2 + wall / 2, h / 2, wall / 2);

      const rightArm = new THREE.Mesh(new THREE.BoxGeometry(wall, h, l - wall), material);
      rightArm.position.set(w / 2 - wall / 2, h / 2, wall / 2);

      group.add(spine, leftArm, rightArm);
    } else {
      const l = parameters.length ?? 54.0;
      const w = parameters.width ?? 24.0;
      const t = parameters.thickness ?? 4.5;

      const base = new THREE.Mesh(new THREE.BoxGeometry(l, t, w), material);
      base.position.set(0, t / 2, 0);

      const tongue = new THREE.Mesh(new THREE.BoxGeometry(l * 0.55, t * 1.2, w * 0.6), material);
      tongue.position.set(l * 0.25, t * 1.6, 0);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(l * 0.22, t * 2.0, w * 0.7), material);
      handle.position.set(-l * 0.32, t * 2.0, 0);

      group.add(base, tongue, handle);
    }
  }, [templateId, parameters, wireframe, filamentColor]);

  return (
    <div className="relative rounded-2xl border-2 border-[#0F294D] bg-[#0F294D] overflow-hidden">
      <div ref={mountRef} className="w-full h-[320px] sm:h-[380px] cursor-grab active:cursor-grabbing" />

      {/* Top-left View Controls */}
      <div className="absolute top-3 left-3 pr-12 flex flex-wrap gap-1.5">
        {(["iso", "top", "front", "side"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className="px-2.5 py-1 text-xs font-mono-tech font-semibold rounded-md bg-[#132226]/90 hover:bg-[#1a2f35] text-slate-200 border border-white/15 uppercase cursor-pointer"
          >
            {v}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setWireframe((w) => !w)}
          className={`px-2.5 py-1 text-xs font-mono-tech font-semibold rounded-md border flex items-center gap-1 cursor-pointer ${
            wireframe
              ? "bg-[#FACC15] text-[#0F294D] border-[#FACC15]"
              : "bg-[#132226]/90 text-slate-200 border-white/15"
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
          Mesh
        </button>
      </div>

      {/* Bottom-left Dimension Overlay */}
      {showDimensions && (
        <div className="hidden sm:block absolute bottom-3 left-3 bg-[#071012]/90 text-white px-3 py-2 rounded-xl text-xs font-mono-tech space-y-0.5 border border-white/10 backdrop-blur-xs">
          <div className="text-[#5EFF88] font-semibold uppercase tracking-wide flex items-center gap-1.5">
            <Maximize2 className="w-3 h-3" /> Live CAD Dimensions (mm)
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-slate-200">
            {Object.entries(parameters).map(([k, v]) => (
              <span key={k}>
                {k.replace(/_/g, " ")}: <strong className="text-white">{Number(v).toFixed(1)}</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setView("iso")}
        title="Reset View"
        className="absolute top-3 right-3 p-2 rounded-lg bg-[#132226]/90 hover:bg-[#1a2f35] text-slate-200 border border-white/15 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
      </button>

      <div className="absolute bottom-3 right-3 hidden sm:flex items-center gap-1 text-[11px] font-mono-tech text-slate-400 bg-[#071012]/85 px-2.5 py-1 rounded-md border border-white/10">
        <Eye className="w-3 h-3 text-[#5EFF88]" /> Drag • Scroll
      </div>
    </div>
  );
}
