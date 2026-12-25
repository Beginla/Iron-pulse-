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
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 6.2);

    // Lighting — dark obsidian studio with neon-green rim light
    const ambientLight = new THREE.AmbientLight(0xd9ffe0, 0.35);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const neonRim = new THREE.PointLight(0x39ff14, 18, 18);
    neonRim.position.set(-3.5, 2, 3);
    scene.add(neonRim);

    const voltFill = new THREE.PointLight(0xb4ff00, 12, 16);
    voltFill.position.set(3.5, -2, 2.5);
    scene.add(voltFill);

    // Materials
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd0d7d2,
      metalness: 0.92,
      roughness: 0.22,
    });
    const darkPlateMat = new THREE.MeshStandardMaterial({
      color: 0x111815,
      metalness: 0.72,
      roughness: 0.34,
    });
    const neonMat = new THREE.MeshStandardMaterial({
      color: 0x39ff14,
      emissive: 0x39ff14,
      emissiveIntensity: 1.4,
      metalness: 0.3,
      roughness: 0.2,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x39ff14,
      transparent: true,
      opacity: 0.45,
      wireframe: false,
    });

    // Sculpted hero dumbbell assembly
    const heroGroup = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.2, 24), chromeMat);
    bar.rotation.z = Math.PI / 2;
    heroGroup.add(bar);

    const plateOffsets = [-1.45, -1.18, 1.18, 1.45];
    const plateRadii = [0.76, 0.95, 0.95, 0.76];
    plateOffsets.forEach((x, idx) => {
      const r = plateRadii[idx];
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.2, 36), darkPlateMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.x = x;
      heroGroup.add(plate);

      const trim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.025, 12, 48), neonMat);
      trim.rotation.y = Math.PI / 2;
      trim.position.x = x + (x < 0 ? -0.095 : 0.095);
      heroGroup.add(trim);
    });

    // Knurled center collars
    [-0.96, 0.96].forEach((x) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 24), neonMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = x;
      heroGroup.add(collar);
    });

    heroGroup.rotation.set(0.28, -0.45, 0.2);
    scene.add(heroGroup);

    // Orbital energy rings
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.015, 12, 96), ringMat);
    outerRing.rotation.set(1.18, 0.35, 0);
    scene.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.012, 12, 80),
      new THREE.MeshBasicMaterial({ color: 0xb4ff00, transparent: true, opacity: 0.32 }),
    );
    innerRing.rotation.set(-0.85, 0.65, 0.4);
    scene.add(innerRing);

    // Subtle floating polyhedra & ambient particles
    const floatingMeshes: THREE.Mesh[] = [];
    const octGeo = new THREE.OctahedronGeometry(0.16, 0);
    const floaterPositions: [number, number, number][] = [
      [-2.35, 1.3, -0.8],
      [2.45, 1.0, -1.1],
      [-2.0, -1.35, -0.5],
      [2.1, -1.25, -0.9],
    ];
    floaterPositions.forEach(([x, y, z], i) => {
      const m = new THREE.Mesh(octGeo, i % 2 === 0 ? neonMat : chromeMat);
      m.position.set(x, y, z);
      scene.add(m);
      floatingMeshes.push(m);
    });

    const particleCount = 90;
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = (Math.random() - 0.5) * 9;
      particlePos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      particlePos[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ color: 0x39ff14, size: 0.045, transparent: true, opacity: 0.55 }),
    );
    scene.add(particles);

    // Smooth mouse interaction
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
      pointer.x += (pointer.targetX - pointer.x) * 0.06;
      pointer.y += (pointer.targetY - pointer.y) * 0.06;

      heroGroup.rotation.y = -0.45 + Math.sin(t * 0.55) * 0.28 + pointer.x * 0.45;
      heroGroup.rotation.x = 0.28 + Math.cos(t * 0.45) * 0.1 - pointer.y * 0.28;
      heroGroup.position.y = Math.sin(t * 1.1) * 0.16;

      outerRing.rotation.z = t * 0.18;
      innerRing.rotation.z = -t * 0.24;
      neonRim.position.x = -3.5 + pointer.x * 2.2;
      neonRim.position.y = 2 + pointer.y * 1.6;

      floatingMeshes.forEach((m, i) => {
        m.rotation.x = t * (0.4 + i * 0.08);
        m.rotation.y = t * (0.55 + i * 0.06);
        m.position.y += Math.sin(t * 1.2 + i * 1.7) * 0.0025;
      });
      particles.rotation.y = t * 0.025;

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
      <div className="relative w-full h-[320px] sm:h-[400px] lg:h-[460px] rounded-3xl overflow-hidden border border-[#39FF14]/25 shadow-[0_0_50px_rgba(57,255,20,0.12)]">
        <SmartImage
          src={fallbackImageUrl}
          alt="MAX FITNESS training arena"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050706]/85 via-[#050706]/20 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 glass-panel rounded-2xl px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#39FF14]">
              3D Studio Preview
            </p>
            <p className="text-sm font-semibold text-white">Performance Strength Arena</p>
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-[#39FF14] shadow-[0_0_12px_#39FF14]" />
        </div>
      </div>
    );
  }

  return (
    <div className="hud-card relative w-full h-[360px] sm:h-[420px] lg:h-[490px] rounded-3xl overflow-hidden border border-[#39FF14]/25 bg-radial-neon shadow-[0_0_60px_rgba(57,255,20,0.12)]">
      <div className="absolute inset-0 bg-cyber-grid opacity-35 pointer-events-none" />
      <div className="scan-line pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-[#39FF14]/10 to-transparent" />
      <div ref={containerRef} className="relative w-full h-full" />
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-[10px] font-mono tracking-[0.2em]">
        <span className="glass-panel rounded-lg px-2.5 py-1 text-[#00F0FF]">
          OS // V4.0
        </span>
        <span className="glass-panel rounded-lg px-2.5 py-1 text-zinc-300">
          WEBGL ENGINE
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
        <div className="glass-panel rounded-xl px-3.5 py-2 flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#39FF14] animate-pulse shadow-[0_0_10px_#39FF14]" />
          <span className="text-[11px] font-mono text-zinc-200 tracking-wide">
            INTERACTIVE 3D · MOVE CURSOR
          </span>
        </div>
        <span className="hidden sm:inline-flex glass-panel rounded-xl px-3 py-2 text-[11px] font-mono gradient-text-volt font-semibold">
          MAX CORE
        </span>
      </div>
    </div>
  );
}
