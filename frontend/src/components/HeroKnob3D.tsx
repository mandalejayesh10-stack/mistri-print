"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface HeroKnob3DProps {
  partType: "cabinet_knob" | "cylindrical_cap" | "plastic_clip" | "mechanical_latch";
}

export default function HeroKnob3D({ partType }: HeroKnob3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const w = el.clientWidth || 180;
    const h = el.clientHeight || 180;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 500);
    camera.position.set(48, 36, 48);
    camera.lookAt(0, 10, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0x5eff88, 1.4);
    key.position.set(30, 50, 30);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x3b82f6, 0.9);
    rim.position.set(-40, 20, -30);
    scene.add(rim);

    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      group.rotation.y += 0.014;
      group.rotation.x = Math.sin(Date.now() * 0.0015) * 0.12;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const m = group.children[0] as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      group.remove(m);
    }

    const solidMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.35,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x5eff88,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });

    let geo: THREE.BufferGeometry;
    if (partType === "cabinet_knob") {
      const pts = [
        new THREE.Vector2(2.1, 0),
        new THREE.Vector2(11, 0),
        new THREE.Vector2(11, 2.5),
        new THREE.Vector2(7.5, 10),
        new THREE.Vector2(7.5, 15),
        new THREE.Vector2(17.5, 20),
        new THREE.Vector2(17.5, 25),
        new THREE.Vector2(14.5, 28),
        new THREE.Vector2(0, 28),
      ];
      geo = new THREE.LatheGeometry(pts, 32);
    } else if (partType === "cylindrical_cap") {
      const pts = [
        new THREE.Vector2(13, 0),
        new THREE.Vector2(16, 0),
        new THREE.Vector2(16, 19),
        new THREE.Vector2(14.5, 20),
        new THREE.Vector2(0, 20),
        new THREE.Vector2(0, 17.5),
        new THREE.Vector2(13, 17.5),
      ];
      geo = new THREE.LatheGeometry(pts, 32);
    } else if (partType === "plastic_clip") {
      geo = new THREE.BoxGeometry(18, 14, 28);
    } else {
      geo = new THREE.BoxGeometry(34, 6, 18);
    }

    group.add(new THREE.Mesh(geo, solidMat));
    group.add(new THREE.Mesh(geo, wireMat));
  }, [partType]);

  return <div ref={mountRef} className="w-[170px] h-[170px] mx-auto" />;
}
