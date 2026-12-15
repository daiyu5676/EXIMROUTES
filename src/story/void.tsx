"use client";

// Look pass for the "void" acts (ERIS → globe → contact): paper texture/sheet, drifting dust, backlight,
// starfield and the globe's atmosphere glow. All procedural. (Fold + paper plane removed 12-14: ERIS map → dot globe.)
import { useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { C } from "@/storyboard/props";
import { useStagePortal } from "./stagePortal";

/* ---------- paper ---------- */

let paperTex: THREE.CanvasTexture | null = null;
/** Warm paper with fibres + faint grain. Built once. */
export function getPaperTex() {
  if (paperTex) return paperTex;
  const N = 512, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f2ece0"; g.fillRect(0, 0, N, N);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 6000; i++) { // grain
    g.fillStyle = `rgba(${rnd() < 0.5 ? "120,100,70" : "255,255,255"},${0.03 + rnd() * 0.05})`;
    g.fillRect(rnd() * N, rnd() * N, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  g.lineCap = "round";
  for (let i = 0; i < 700; i++) { // fibres
    const x = rnd() * N, y = rnd() * N, a = rnd() * Math.PI, l = 4 + rnd() * 14;
    g.strokeStyle = `rgba(150,130,100,${0.06 + rnd() * 0.08})`;
    g.lineWidth = 0.5 + rnd() * 0.7;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  paperTex = new THREE.CanvasTexture(c);
  paperTex.colorSpace = THREE.SRGBColorSpace;
  paperTex.wrapS = paperTex.wrapT = THREE.RepeatWrapping;
  paperTex.anisotropy = 4;
  return paperTex;
}

const paperMat = () => <meshStandardMaterial map={getPaperTex()} roughness={0.92} side={THREE.DoubleSide} />;

/** A sheet of real-looking paper (thin slab, so its edge catches light). Optional HTML content on the face. */
export function PaperSheet({ w, h, children, ...p }: { w: number; h: number; children?: ReactNode; position?: [number, number, number]; rotation?: [number, number, number] }) {
  const portal = useStagePortal();
  return (
    <group {...p}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.004]} />
        {paperMat()}
      </mesh>
      {children && (
        <Html portal={portal} transform position={[0, 0, 0.004]} distanceFactor={1.15} style={{ width: 240, pointerEvents: "none" }}>
          <div className="p-4 text-navy-900">{children}</div>
        </Html>
      )}
    </group>
  );
}


/* ---------- atmosphere ---------- */

/** Slow paper dust drifting in the dark around the void set (idle on the clock). */
export function VoidDust({ n = 260, size = [9, 5, 8] as [number, number, number] }) {
  const pts = useRef<THREE.Points>(null);
  const [seed] = useState(() => {
    const base = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      base[i * 3] = (Math.random() - 0.5) * size[0];
      base[i * 3 + 1] = (Math.random() - 0.5) * size[1];
      base[i * 3 + 2] = (Math.random() - 0.7) * size[2];
      ph[i] = Math.random() * 100;
    }
    return { base, ph, init: base.slice() };
  });
  useFrame(() => {
    const p = pts.current;
    if (!p) return;
    const attr = p.geometry.attributes.position as THREE.BufferAttribute, pos = attr.array as Float32Array;
    const t = performance.now() / 1000, { base, ph } = seed;
    for (let i = 0; i < n; i++) {
      const f = ph[i] + t * 0.08;
      pos[i * 3] = base[i * 3] + Math.sin(f * 1.1) * 0.3;
      pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(f * 0.6) * 0.4;
      pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(f * 0.8) * 0.3;
    }
    attr.needsUpdate = true;
  });
  return (
    <points ref={pts}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[seed.init, 3]} /></bufferGeometry>
      <pointsMaterial color="#f2ece0" size={0.02} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

/** Soft cool backlight behind the paper so the void has depth (not a flat colour). */
export function VoidGlow({ z = -4, color = "#1d3a7a", r = 6 }: { z?: number; color?: string; r?: number }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.4, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    return t;
  }, []);
  return (
    <mesh position={[0, 0, z]}>
      <planeGeometry args={[r * 2, r * 2]} />
      <meshBasicMaterial map={tex} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </mesh>
  );
}

/** Starfield shell around the globe. */
export function Stars({ n = 1400, r = 45 }: { n?: number; r?: number }) {
  const geo = useMemo(() => {
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = r * (0.8 + rnd() * 0.4);
      p.set([rr * s * Math.cos(a), rr * u, rr * s * Math.sin(a)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, [n, r]);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#cfd8ff" size={0.09} sizeAttenuation transparent opacity={0.8} depthWrite={false} fog={false} />
    </points>
  );
}

/** Fresnel rim glow around the globe (BackSide shell). */
export function Atmosphere({ r = 2.0, color = C.rim }: { r?: number; color?: string }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { c: { value: new THREE.Color(color) } },
        vertexShader: `varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 c; varying vec3 vN; varying vec3 vV;
          void main(){ float f = pow(clamp(0.72 + dot(vN, vV), 0.0, 1.0), 4.0); gl_FragColor = vec4(c, f * 0.85); }`,
        transparent: true,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [color],
  );
  return (
    <mesh material={mat} scale={1.07}>
      <sphereGeometry args={[r, 48, 32]} />
    </mesh>
  );
}
