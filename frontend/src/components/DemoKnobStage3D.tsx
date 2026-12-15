"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface DemoKnobStage3DProps {
  diameter: number;
  height: number;
  screwHole: number;
  inspectBore?: boolean;
  wireframe?: boolean;
}

/**
 * Genuine Three.js parametric CAD renderer embedded inside the vertical
 * iQOO 16 demonstration screen for Scene 6 (Parametric CAD) & Scene 7 (Offline).
 */
export default function DemoKnobStage3D({
  diameter,
  height,
  screwHole,
  inspectBore = false,
  wireframe = false,
}: DemoKnobStage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const inspectRef = useRef(inspectBore);
  inspectRef.current = inspectBore;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const w = el.clientWidth || 260;
    const h = el.clientHeight || 220;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09162b);

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 500);
    camera.position.set(52, 42, 52);
    camera.lookAt(0, 13, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(45, 75, 50);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xfacc15, 0.7);
    rim.position.set(-45, 25, -40);
    scene.add(rim);

    const grid = new THREE.GridHelper(120, 12, 0xfacc15, 0x1d4ed8);
    scene.add(grid);

    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      group.rotation.y += 0.015;
      // Smoothly tilt to inspect bottom screw bore when requested
      const targetX = inspectRef.current ? Math.PI * 0.68 : 0.08;
      group.rotation.x += (targetX - group.rotation.x) * 0.06;

      const targetZ = inspectRef.current ? 42 : 52;
      camera.position.z += (targetZ - camera.position.z) * 0.05;
      camera.position.x += (targetZ - camera.position.x) * 0.05;
      camera.lookAt(0, 13, 0);

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!el) return;
      const nw = el.clientWidth || 260;
      const nh = el.clientHeight || 220;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const mesh = group.children[0] as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      group.remove(mesh);
    }

    const rHead = diameter / 2;
    const rBase = Math.min(rHead * 0.9, 11.0);
    const rNeck = Math.max(rBase * 0.72, screwHole / 2 + 2.0);
    const screwLen = Math.min(height - 3.0, 14.0);

    const pts = [
      new THREE.Vector2(screwHole / 2, 0),
      new THREE.Vector2(rBase, 0),
      new THREE.Vector2(rBase, 2.5),
      new THREE.Vector2(rNeck, height * 0.35),
      new THREE.Vector2(rNeck, height * 0.55),
      new THREE.Vector2(rHead, height * 0.68),
      new THREE.Vector2(rHead, height * 0.9),
      new THREE.Vector2(rHead * 0.85, height),
      new THREE.Vector2(0, height),
      new THREE.Vector2(0, screwLen),
      new THREE.Vector2(screwHole / 2, screwLen),
      new THREE.Vector2(screwHole / 2, 0),
    ];

    const geo = new THREE.LatheGeometry(pts, 48);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.32,
      metalness: 0.18,
      wireframe,
      side: THREE.DoubleSide,
    });
    group.add(new THREE.Mesh(geo, mat));

    if (!wireframe) {
      const edgeMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        wireframe: true,
        transparent: true,
        opacity: 0.16,
      });
      group.add(new THREE.Mesh(geo, edgeMat));
    }
  }, [diameter, height, screwHole, wireframe]);

  return <div ref={containerRef} className="w-full h-full min-h-[195px]" />;
}
