import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SmartImage } from '../SmartImage';

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.innerWidth < 768) return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export function HeroScene3D({ fallbackImageUrl }: { fallbackImageUrl: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !detectWebGLSupport()) {
      setWebglReady(false);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 440;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 6.2);

    // Studio product lighting (soft overhead key + electric-blue rim)
    scene.add(new THREE.AmbientLight(0xcbe2ff, 0.42));

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.2);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const backRim = new THREE.DirectionalLight(0x00a3ff, 1.5);
    backRim.position.set(-4, 2, -3);
    scene.add(backRim);

    const blueRim = new THREE.PointLight(0x0066ff, 11, 18);
    blueRim.position.set(-3.2, 2.2, 3);
    scene.add(blueRim);

    const softFill = new THREE.PointLight(0x168bff, 6, 16);
    softFill.position.set(3.5, -2.5, 3);
    scene.add(softFill);

    // Luxury brushed-titanium & matte-carbon materials
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0xdbe5f4,
      metalness: 0.94,
      roughness: 0.22,
    });
    const matteCarbonMat = new THREE.MeshStandardMaterial({
      color: 0x0d1526,
      metalness: 0.65,
      roughness: 0.38,
    });
    const accentTrimMat = new THREE.MeshStandardMaterial({
      color: 0x00a3ff,
      emissive: 0x0066ff,
      emissiveIntensity: 0.72,
      metalness: 0.45,
      roughness: 0.24,
    });
    const subtleRingMat = new THREE.MeshBasicMaterial({
      color: 0x168bff,
      transparent: true,
      opacity: 0.3,
    });

    // Sculpted studio dumbbell assembly
    const heroGroup = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 3.25, 32), titaniumMat);
    bar.rotation.z = Math.PI / 2;
    heroGroup.add(bar);

    const plateOffsets = [-1.45, -1.16, 1.16, 1.45];
    const plateRadii = [0.74, 0.96, 0.96, 0.74];
    plateOffsets.forEach((x, idx) => {
      const r = plateRadii[idx];
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.19, 48), matteCarbonMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.x = x;
      heroGroup.add(plate);

      const bevel = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.96, 0.018, 12, 64),
        idx === 1 || idx === 2 ? accentTrimMat : titaniumMat,
      );
      bevel.rotation.y = Math.PI / 2;
      bevel.position.x = x + (x < 0 ? -0.095 : 0.095);
      heroGroup.add(bevel);
    });

    [-0.94, 0.94].forEach((x) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.13, 32), titaniumMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = x;
      heroGroup.add(collar);
    });

    heroGroup.rotation.set(0.26, -0.45, 0.18);
    scene.add(heroGroup);

    // Refined thin orbital halos
    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.008, 8, 128), subtleRingMat);
    outerHalo.rotation.set(1.2, 0.32, 0);
    scene.add(outerHalo);

    const innerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(2.08, 0.006, 8, 128),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 }),
    );
    innerHalo.rotation.set(-0.9, 0.65, 0.35);
    scene.add(innerHalo);

    // Minimalist ambient depth dust
    const particleCount = 48;
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = (Math.random() - 0.5) * 9;
      particlePos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      particlePos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1.5;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ color: 0xd4d4d8, size: 0.032, transparent: true, opacity: 0.35 }),
    );
    scene.add(particles);

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.targetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      heroGroup.rotation.y = -0.45 + Math.sin(t * 0.4) * 0.22 + pointer.x * 0.38;
      heroGroup.rotation.x = 0.26 + Math.cos(t * 0.32) * 0.08 - pointer.y * 0.22;
      heroGroup.position.y = Math.sin(t * 0.9) * 0.12;

      outerHalo.rotation.z = t * 0.1;
      innerHalo.rotation.z = -t * 0.14;
      blueRim.position.x = -3.2 + pointer.x * 1.8;
      blueRim.position.y = 2.2 + pointer.y * 1.2;
      particles.rotation.y = t * 0.015;

      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat?.dispose();
          }
        }
      });
      renderer?.dispose();
    };
  }, []);

  if (!webglReady) {
    return (
      <div className="relative w-full h-[320px] sm:h-[400px] lg:h-[470px] rounded-2xl overflow-hidden border border-[#1C2B45] bg-[#10182A]">
        <SmartImage
          src={fallbackImageUrl}
          alt="MAX FITNESS training arena"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#05070D]/90 via-[#05070D]/20 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 glass-panel rounded-xl px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-[#00A3FF]">Flagship Training Arena</p>
            <p className="text-sm font-semibold text-white">Modern Strength &amp; Recovery</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[360px] sm:h-[420px] lg:h-[480px] rounded-2xl overflow-hidden border border-[#1C2B45] bg-gradient-to-b from-[#10182A] via-[#0B1020] to-[#05070D] shadow-[0_24px_70px_-30px_rgba(0,102,255,0.4)]">
      <div className="absolute inset-0 bg-cyber-grid opacity-60 pointer-events-none" />
      <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-[#0066FF]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-[#00A3FF]/15 blur-3xl" />
      <div ref={containerRef} className="relative w-full h-full" />
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
        <div className="glass-panel rounded-lg px-3 py-1.5 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00A3FF] shadow-[0_0_8px_#00A3FF]" />
          <span className="text-[11px] font-medium text-[#A7B2C5]">
            Interactive 3D · Drag or move cursor
          </span>
        </div>
      </div>
    </div>
  );
}
