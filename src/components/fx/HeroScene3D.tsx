import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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

function createKnurlTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = '#c8c8c8';
        ctx.beginPath();
        ctx.moveTo(x + step / 2, y + 2);
        ctx.lineTo(x + step - 2, y + step / 2);
        ctx.lineTo(x + step / 2, y + step - 2);
        ctx.lineTo(x + 2, y + step / 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#404040';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + step / 2, y + 2);
        ctx.lineTo(x + 2, y + step / 2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

function createRubberGrainTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 112 + Math.floor(Math.random() * 34);
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 64, 12, 128, 64, 118);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
  }
  return new THREE.CanvasTexture(canvas);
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.65, 6.1);
    camera.lookAt(0, -0.05, 0);

    // Realistic studio lighting: warm-white softbox key + cool electric-blue rim + subtle fill
    const keyLight = new THREE.DirectionalLight(0xf6f8fc, 2.4);
    keyLight.position.set(4.5, 6, 5);
    scene.add(keyLight);

    const blueRim = new THREE.DirectionalLight(0x168bff, 2.2);
    blueRim.position.set(-5, 2.5, -3.5);
    scene.add(blueRim);

    const bounceFill = new THREE.PointLight(0x0066ff, 5, 14);
    bounceFill.position.set(-3, -1.5, 3);
    scene.add(bounceFill);

    // Procedural PBR textures for real knurled steel & cast urethane
    const knurlTex = createKnurlTexture();
    const grainTex = createRubberGrainTexture();
    const shadowTex = createShadowTexture();

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd9e1ec,
      metalness: 0.96,
      roughness: 0.18,
    });
    const knurledSteelMat = new THREE.MeshStandardMaterial({
      color: 0xcad3e0,
      metalness: 0.92,
      roughness: 0.36,
      bumpMap: knurlTex,
      bumpScale: 0.032,
    });
    const urethaneMat = new THREE.MeshStandardMaterial({
      color: 0x161b26,
      metalness: 0.18,
      roughness: 0.62,
      bumpMap: grainTex,
      bumpScale: 0.015,
    });
    const machinedRimMat = new THREE.MeshStandardMaterial({
      color: 0x0b6cff,
      emissive: 0x003c99,
      emissiveIntensity: 0.25,
      metalness: 0.78,
      roughness: 0.26,
    });
    const endCapMat = new THREE.MeshStandardMaterial({
      color: 0x202736,
      metalness: 0.65,
      roughness: 0.34,
    });

    // Precision-sculpted Olympic commercial dumbbell assembly
    const heroGroup = new THREE.Group();

    // Knurled center handle with subtle ergonomic contour
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 1.52, 48), knurledSteelMat);
    grip.rotation.z = Math.PI / 2;
    heroGroup.add(grip);

    // Smooth chrome inner sleeves
    const sleeveBar = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 2.32, 40), chromeMat);
    sleeveBar.rotation.z = Math.PI / 2;
    heroGroup.add(sleeveBar);

    // Flanged steel collars
    [-0.84, 0.84].forEach((x) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 40), chromeMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = x;
      heroGroup.add(collar);
    });

    // Beveled commercial urethane weight heads (LatheGeometry profile for real chamfers)
    const buildHead = (side: -1 | 1) => {
      const head = new THREE.Group();
      const profile = [
        new THREE.Vector2(0.0, -0.44),
        new THREE.Vector2(0.76, -0.44),
        new THREE.Vector2(0.86, -0.34),
        new THREE.Vector2(0.86, 0.34),
        new THREE.Vector2(0.76, 0.44),
        new THREE.Vector2(0.0, 0.44),
      ];
      const bodyGeo = new THREE.LatheGeometry(profile, 64);
      const body = new THREE.Mesh(bodyGeo, urethaneMat);
      body.rotation.z = Math.PI / 2;
      head.add(body);

      // Machined steel outer end-plate insert
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.04, 48), endCapMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = side * 0.435;
      head.add(cap);

      // Center stainless bolt recess
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.055, 32), chromeMat);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.x = side * 0.445;
      head.add(bolt);

      // Subtle anodized electric-blue identification band
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.017, 16, 64), machinedRimMat);
      band.rotation.y = Math.PI / 2;
      band.position.x = side * 0.435;
      head.add(band);

      const innerBand = new THREE.Mesh(new THREE.TorusGeometry(0.862, 0.012, 12, 64), chromeMat);
      innerBand.rotation.y = Math.PI / 2;
      innerBand.position.x = -side * 0.31;
      head.add(innerBand);

      head.position.x = side * 1.32;
      return head;
    };

    heroGroup.add(buildHead(-1));
    heroGroup.add(buildHead(1));
    heroGroup.rotation.set(0.24, -0.52, 0.12);
    scene.add(heroGroup);

    // Realistic grounded contact shadow plane underneath
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.25;
    scene.add(shadowPlane);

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

      heroGroup.rotation.y = -0.52 + Math.sin(t * 0.35) * 0.2 + pointer.x * 0.42;
      heroGroup.rotation.x = 0.24 + Math.cos(t * 0.28) * 0.06 - pointer.y * 0.2;
      heroGroup.position.y = Math.sin(t * 0.85) * 0.07;

      const s = 1 - heroGroup.position.y * 0.35;
      shadowPlane.scale.set(s, s, 1);

      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      knurlTex.dispose();
      grainTex.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      renderer?.dispose();
    };
  }, []);

  if (!webglReady) {
    return (
      <div className="relative w-full h-full min-h-[340px] rounded-2xl overflow-hidden bg-[#0B1020]">
        <SmartImage
          src={fallbackImageUrl}
          alt="MAX FITNESS training arena"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[360px] rounded-2xl overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#142038_0%,#0B1020_58%,#05070D_100%)]">
      <div ref={containerRef} className="relative w-full h-full" />
      <div className="pointer-events-none absolute bottom-4 left-4 glass-panel rounded-lg px-3 py-1.5 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[#00A3FF]" />
        <span className="text-[11px] font-medium text-[#A7B2C5]">
          3D Studio Equipment · Move cursor to inspect
        </span>
      </div>
    </div>
  );
}
