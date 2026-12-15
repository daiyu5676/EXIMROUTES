"use client";

// Bale lab: one bale or the hero pyramid, real lighting, cursor parallax. Keys: G grade · P pyramid · F fray · T turntable · L light. ?p = pyramid, ?g=<id> = grade.
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { EffectComposer, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RealBale } from "./RealBale";
import { BALE_SIZE, GRADES, PYRAMID_ROWS, type GradeId } from "./grades";

const IDS = Object.keys(GRADES) as GradeId[];

const TARGET = new THREE.Vector3(0, 0.45, 0);
const PYR_TARGET = new THREE.Vector3(0, 1.45, 0);

/** The hero pyramid, every grade in its slot (grades.ts PYRAMID_ROWS). */
function PyramidCheck({ fringe }: { fringe: boolean }) {
  const pitchX = BALE_SIZE[0] + 0.05, pitchY = BALE_SIZE[1] + 0.02;
  return (
    <>
      {PYRAMID_ROWS.flatMap((row, r) =>
        row.map((g, i, { length: n }) => (
          <RealBale
            key={g}
            grade={g}
            fringe={fringe}
            position={[(i - (n - 1) / 2) * pitchX, 0.45 + r * pitchY, 0]}
            rotation={[0, ((r * 5 + i * 3) % 5 - 2) * 0.02, 0]}
          />
        )),
      )}
    </>
  );
}

/** Soft indirect light from a procedural studio (no network HDRI). */
function Env({ intensity }: { intensity: number }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [get, intensity]);
  return null;
}

/** Cursor parallax: camera orbits ±10° yaw / ±5° pitch around the bale, eased. */
function Rig({ turntable, pyramid }: { turntable: boolean; pyramid: boolean }) {
  const pointer = useRef({ x: 0, y: 0 });
  const yaw = useRef(0);
  useEffect(() => {
    const m = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", m);
    return () => removeEventListener("pointermove", m);
  }, []);
  useFrame(({ camera }, dt) => {
    if (turntable) yaw.current += dt * 0.35;
    const a = 0.62 + yaw.current + pointer.current.x * 0.18;
    const e = 0.2 - pointer.current.y * 0.09;
    const r = pyramid ? 11 : 3.6;
    const tgt = pyramid ? PYR_TARGET : TARGET;
    const aa = pyramid ? pointer.current.x * 0.08 : a;
    const ee = pyramid ? 0.08 - pointer.current.y * 0.05 : e;
    const want = new THREE.Vector3(Math.sin(aa) * Math.cos(ee) * r, tgt.y + Math.sin(ee) * r, Math.cos(aa) * Math.cos(ee) * r);
    camera.position.lerp(want, 1 - Math.exp(-dt * 4));
    camera.lookAt(tgt);
  });
  return null;
}

const LIGHTS = {
  yard: { key: "#fff0dc", keyI: 2.2, env: 0.45, rim: 0.9, exposure: 0.95 },
  overcast: { key: "#f1f4ff", keyI: 1.2, env: 0.9, rim: 0.6, exposure: 1.05 },
};

function Exposure({ v }: { v: number }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    get().gl.toneMappingExposure = v;
  }, [get, v]);
  return null;
}

export function BaleSpike() {
  const [fringe, setFringe] = useState(false);
  const [turn, setTurn] = useState(false);
  const [pyramid, setPyramid] = useState(false);
  const [grade, setGrade] = useState<GradeId>("swl");
  const [light, setLight] = useState<keyof typeof LIGHTS>("yard");
  const L = LIGHTS[light];

  useEffect(() => {
    // ?p opens straight in pyramid mode (for screenshots)
    const boot = setTimeout(() => {
      const q = new URLSearchParams(location.search);
      if (q.has("p")) setPyramid(true);
      const g = q.get("g") as GradeId | null;
      if (g && g in GRADES) setGrade(g);
    });
    const k = (e: KeyboardEvent) => {
      if (e.key === "f") setFringe((v) => !v);
      if (e.key === "t") setTurn((v) => !v);
      if (e.key === "p") setPyramid((v) => !v);
      if (e.key === "g") setGrade((v) => IDS[(IDS.indexOf(v) + 1) % IDS.length]);
      if (e.key === "l") setLight((v) => (v === "yard" ? "overcast" : "yard"));
    };
    addEventListener("keydown", k);
    return () => {
      clearTimeout(boot);
      removeEventListener("keydown", k);
    };
  }, []);

  const shadowProps = useMemo(
    () => ({ "shadow-mapSize": [2048, 2048] as [number, number], "shadow-bias": -0.0004, "shadow-normalBias": 0.02 }),
    [],
  );

  return (
    <div className="fixed inset-0 bg-navy-950">
      <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 30, position: [2.1, 1.2, 2.9], near: 0.05, far: 60 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <color attach="background" args={["#000a22"]} />
        <fog attach="fog" args={["#000a22", pyramid ? 12 : 5, pyramid ? 30 : 14]} />
        <Exposure v={L.exposure} />
        <Env intensity={L.env} />
        <hemisphereLight args={["#2a4c9a", "#05091a", 0.35]} />
        <directionalLight position={[-3, 4.5, 3.2]} intensity={L.keyI} color={L.key} castShadow {...shadowProps} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} />
        <directionalLight position={[2.5, 2.2, -3.5]} intensity={L.rim} color="#1b4ba8" />
        <Suspense fallback={null}>
          {pyramid ? <PyramidCheck fringe={fringe} /> : <RealBale key={grade} grade={grade} fringe={fringe} position={[0, 0.45, 0]} />}
        </Suspense>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#141b2e" roughness={0.95} />
        </mesh>
        <ContactShadows position={[0, 0.002, 0]} scale={4} blur={2.2} opacity={0.7} far={1.2} />
        <Rig turntable={turn} pyramid={pyramid} />
        <EffectComposer multisampling={4}>
          <N8AO aoRadius={0.35} distanceFalloff={0.6} intensity={2.4} quality="high" />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.35} darkness={0.55} />
          <Noise opacity={0.035} blendFunction={BlendFunction.OVERLAY} />
        </EffectComposer>
      </Canvas>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_50%,#000a22d0_100%)]" />

      <div className="absolute left-8 top-8 max-w-sm">
        <p className="font-mono text-xs text-marigold">Bale lab</p>
        <h1 className="mt-1 font-display text-2xl">{pyramid ? "Hero pyramid" : `${GRADES[grade].label} · ${GRADES[grade].name}`}</h1>
        <p className="mt-2 text-sm text-white/70">
          Move the cursor to look around. <kbd className="font-mono text-marigold">F</kbd> ragged edges {fringe ? "on" : "off"} ·{" "}
          <kbd className="font-mono text-marigold">T</kbd> turntable {turn ? "on" : "off"} · <kbd className="font-mono text-marigold">L</kbd> light: {light} · <kbd className="font-mono text-marigold">P</kbd> pyramid {pyramid ? "on" : "off"} · <kbd className="font-mono text-marigold">G</kbd> next grade
        </p>
      </div>

      {!pyramid && (
        <figure className="absolute bottom-8 left-8 w-44">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/bales/${grade}/front.webp`} alt={`${GRADES[grade].label} front face, cut from your photo`} className="w-full ring-1 ring-white/20" />
          <figcaption className="mt-1 font-mono text-[10px] text-white/50">front face, cut from your photo</figcaption>
        </figure>
      )}
    </div>
  );
}
