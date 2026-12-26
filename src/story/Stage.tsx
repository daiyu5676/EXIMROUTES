"use client";

// The one fixed 3D stage behind the page. Camera, fog and actors are functions of scroll.s.
import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor, useTexture } from "@react-three/drei";
import { EffectComposer, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RealBale, baleTextureUrls } from "@/bale/RealBale";
import { GRADES, type GradeId } from "@/bale/grades";
import { C } from "@/storyboard/props";
import { onScroll, scroll } from "./scroll";
import { STORY_VH } from "@/config/site";
import { markReady } from "./intro";
import { BaleTip, HOVER_UNTIL, baleHover, hoveredGrade } from "./baleTip";
import { VoidSets, YardSet, YardShell } from "./sets";
import { SkyDome } from "./sky";
import { ServicesWorld } from "./services";
import { useStagePortal } from "./stagePortal";
import { CAM_CUTS, HERO_BALE_VISIBLE, SKY, cameraAt, heroBaleAt, type CamPose } from "./world";
import { Html } from "@react-three/drei";
import { TAG } from "@/storyboard/beats";
import { WallSet } from "./wall";
import { OverheadCrane } from "./overhead";
import { Workers } from "./workers";
import { ErisAnchor, Scanner } from "./scanner";
import type { MotionMode } from "./motion";

// Start every bale texture at once (one batch), so the pyramid appears whole instead of bale by bale.
// hero SWL at full res (close-ups); the pyramid's other grades use the lighter far/ set
for (const g of Object.keys(GRADES) as GradeId[]) useTexture.preload(Object.values(baleTextureUrls(g, g !== "swl")));

/** Mounts only when everything in its <Suspense> has loaded → starts the pyramid load-in. */
/** Everything suspended is loaded. Upload textures ~8 ms per frame (one big upload froze the page on reload),
 *  then compile shaders, then reveal the hero copy (so text + pyramid arrive together). */
function Ready() {
  const get = useThree((s) => s.get);
  const queue = useRef<THREE.Texture[] | null>(null);
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    const { gl, scene, camera } = get();
    if (!queue.current) {
      const tex = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
          for (const v of Object.values(mat)) if (v instanceof THREE.Texture) tex.add(v);
        }
      });
      queue.current = [...tex];
      return;
    }
    // ~8 ms of uploads per frame (always at least one): adapts to the machine, never a long freeze
    const t0 = performance.now();
    let n = 0; // at least one per frame; an empty queue (nothing to upload) falls straight through to compile
    while (queue.current.length && (n++ === 0 || performance.now() - t0 < 8)) gl.initTexture(queue.current.pop()!);
    if (queue.current.length) return;
    done.current = true;
    gl.compileAsync(scene, camera).catch(() => {}).finally(markReady);
  });
  return null;
}

const SKY_COLS = SKY.map((k) => ({ at: k.at, c: new THREE.Color(k.c) }));
const sky = new THREE.Color();
/** Background + fog colour along the story (warehouse air → quay daylight → dusk → night → dawn → void). */
function skyAt(s: number, out: THREE.Color) {
  if (s <= SKY_COLS[0].at) return out.copy(SKY_COLS[0].c);
  for (let i = 0; i < SKY_COLS.length - 1; i++) {
    const A = SKY_COLS[i], B = SKY_COLS[i + 1];
    if (s <= B.at) return out.copy(A.c).lerp(B.c, (s - A.at) / (B.at - A.at));
  }
  return out.copy(SKY_COLS[SKY_COLS.length - 1].c);
}

/** Warehouse air: warm steel grey, lighter than the old navy void. */
const HAZE = "#3a322c";

function Env() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.7;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [get]);
  return null;
}

const HEMI_SKY = new THREE.Color("#dfe6f2"), HEMI_GROUND = new THREE.Color("#4a4238");
const WARM_SKY = new THREE.Color("#f3d6b4"), NAVY_GROUND = new THREE.Color("#1c2644");
const KEY_COL = new THREE.Color("#fff0dc"), SUN_COL = new THREE.Color("#ffc27a");

/** Stops the render loop while an opaque DOM layer covers the canvas: the ERIS stage (≈1001–1145) and the contact
 *  section + footer (past the story). Saves the GPU entirely there; the first frame back snaps the camera (large dt). */
function StoryPause() {
  const setFrameloop = useThree((st) => st.setFrameloop);
  useEffect(() => {
    let cur: "always" | "never" = "always";
    const check = (s: number) => {
      const covered = (s > 1001 && s < 1145) || s > STORY_VH + 100;
      const want = covered ? "never" : "always";
      if (want !== cur) { cur = want; setFrameloop(want); }
    };
    check(scroll.s);
    const off = onScroll(check);
    return () => { off(); setFrameloop("always"); };
  }, [setFrameloop]);
  return null;
}

/** Camera follows the beat poses (damped on top of Lenis for extra silk); hero adds cursor parallax. */
function CameraRig() {
  const pose = useRef<CamPose>({ pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 38, fogNear: 10, fogFar: 30 }).current;
  const look = useRef(new THREE.Vector3()).current;
  const ptr = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const first = useRef(true);
  const prevS = useRef(0);
  const key = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);

  useEffect(() => {
    const m = (e: PointerEvent) => {
      ptr.current.x = (e.clientX / innerWidth) * 2 - 1;
      ptr.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", m);
    return () => removeEventListener("pointermove", m);
  }, []);

  useFrame(({ camera, scene }, dt) => {
    const pointer = ptr.current;
    cameraAt(scroll.s, pose);
    // hero: cursor orbits the camera ±4° (fades out as the story starts)
    const k = 1 - THREE.MathUtils.clamp(scroll.s / 100, 0, 1);
    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 3));
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 3));
    pose.pos.x += pointer.sx * 0.42 * k; // subtle (P3): pyramid slides gently against the wall
    pose.pos.y -= pointer.sy * 0.2 * k;

    const cam = camera as THREE.PerspectiveCamera;
    // snap (no damping) on the first frame and whenever the scroll crossed a set cut since the last frame:
    // damping across a cut would fly the camera through empty space (and misalign the DOM-anchored overlays)
    const s0 = Math.min(prevS.current, scroll.s), s1 = Math.max(prevS.current, scroll.s);
    const crossed = CAM_CUTS.some((c) => c > s0 && c <= s1);
    prevS.current = scroll.s;
    const a = first.current || crossed ? 1 : 1 - Math.exp(-dt * 7);
    first.current = false;
    cam.position.lerp(pose.pos, a);
    look.lerp(pose.target, a);
    cam.lookAt(look);
    if (Math.abs(cam.fov - pose.fov) > 0.01) {
      cam.fov += (pose.fov - cam.fov) * a;
      cam.updateProjectionMatrix();
    }
    const fog = scene.fog as THREE.Fog;
    skyAt(scroll.s, sky);
    fog.color.copy(sky);
    if (scene.background instanceof THREE.Color) scene.background.copy(sky);
    fog.near = pose.fogNear;
    fog.far = pose.fogFar;
    // key light rides along with what we look at, so every set gets the same warm light + shadows
    // P3 warm industrial: inside the warehouse the key is a low late-afternoon sun from the skylights (behind-left),
    // the hemisphere goes warm sky / navy ground; both ease back to neutral as we leave through the dock door.
    const w = 1 - THREE.MathUtils.smoothstep(scroll.s, 600, 700);
    if (hemi.current) {
      hemi.current.color.copy(HEMI_SKY).lerp(WARM_SKY, w);
      hemi.current.groundColor.copy(HEMI_GROUND).lerp(NAVY_GROUND, w);
      hemi.current.intensity = 0.75 - 0.3 * w; // deeper shadows inside
    }
    if (key.current) {
      key.current.color.copy(KEY_COL).lerp(SUN_COL, w);
      key.current.intensity = 2.2 + 0.9 * w;
      key.current.position.set(look.x - 3 - 3 * w, look.y + 5 - 0.5 * w, look.z + 3.5 - 6.5 * w);
      key.current.target.position.copy(look);
      key.current.target.updateMatrixWorld();
    }
  });

  return (
    <>
    <hemisphereLight ref={hemi} args={["#dfe6f2", "#4a4238", 0.75]} />
    <directionalLight
      ref={key}
      intensity={2.2}
      color="#fff0dc"
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
      shadow-camera-left={-12}
      shadow-camera-right={12}
      shadow-camera-top={12}
      shadow-camera-bottom={-12}
    />
    </>
  );
}

function HeroBale() {
  const g = useRef<THREE.Group>(null);
  const hover = useRef(0);
  const v = useRef([0, 0, 0, 0, 0, 0]).current;
  useFrame((_, dt) => {
    const el = g.current;
    if (!el) return;
    const s = scroll.s;
    el.visible = s >= HERO_BALE_VISIBLE[0] && s <= HERO_BALE_VISIBLE[1];
    heroBaleAt(s, v);
    const lift = s <= HOVER_UNTIL && hoveredGrade() === "swl" ? 0.06 : 0; // hero hover (baleTip.tsx)
    hover.current += (lift - hover.current) * (1 - Math.exp(-dt * 12));
    el.position.set(v[0], v[1] + hover.current, v[2]);
    el.rotation.set(v[3], v[4], v[5]);
  });
  return (
    <group ref={g} {...baleHover("swl")}>
      <RealBale grade="swl" />
      <BaleLabel />
    </group>
  );
}

const LABEL_FROM = 600; // tagged when it leaves the warehouse floor; read at the destination (label close-up)

/** Paper lot label on the bale's top face: what the camera zooms into before the contract. */
function BaleLabel() {
  const [on, setOn] = useState(false);
  const portal = useStagePortal();
  useFrame(() => {
    const inside = scroll.s >= LABEL_FROM && scroll.s <= HERO_BALE_VISIBLE[1];
    if (inside !== on) setOn(inside);
  });
  if (!on) return null;
  return (
    <group position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, Math.PI]}>
      <mesh>
        <planeGeometry args={[0.5, 0.34]} />
        <meshStandardMaterial color={C.paper} roughness={0.9} />
      </mesh>
      <Html portal={portal} transform position={[0, 0, 0.002]} distanceFactor={0.91} style={{ width: 240, pointerEvents: "none" }}>
        <div className="p-3 text-navy-900">
          {TAG}
          {/* barcode the worker scans at the mill (ERIS hand-off) */}
          <div className="mt-1.5 flex h-6 items-stretch gap-[1px]">
            {Array.from({ length: 38 }, (_, i) => <span key={i} className="bg-navy-900" style={{ width: (i * 7) % 3 === 0 ? 3 : 1 }} />)}
          </div>
          <p className="font-mono text-[7px] tracking-[0.3em]">ER58C1 0842</p>
        </div>
      </Html>
    </group>
  );
}

/** Dev-only: fps + draw calls, bottom-right. */
function DevStats() {
  const gl = useThree((s) => s.gl);
  const acc = useRef({ t: 0, n: 0 }).current;
  useFrame((_, dt) => {
    acc.t += dt;
    acc.n++;
    if (acc.t > 0.5) {
      const el = document.getElementById("dev-stats");
      if (el) el.textContent = `${Math.round(acc.n / acc.t)} fps · ${gl.info.render.calls} calls · s ${scroll.s.toFixed(0)}vh`;
      acc.t = 0;
      acc.n = 0;
    }
  });
  return null;
}

export default function Stage({ mode }: { mode: MotionMode }) {
  const full = mode === "full";
  // Render at the screen's real pixel ratio (browser zoom raises it too), capped at 2. Was a fixed 1.5 → blurry on
  // zoom / 4K / retina (user 12-15). PerformanceMonitor drops to 1 on slow machines and climbs back when it can.
  const [cap, setCap] = useState(1);
  const [low, setLow] = useState(false);
  useEffect(() => {
    const read = () => setCap(Math.min(2, Math.max(1, window.devicePixelRatio || 1)));
    read();
    window.addEventListener("resize", read); // zoom fires resize and changes devicePixelRatio
    return () => window.removeEventListener("resize", read);
  }, []);
  const dpr = low ? 1 : full ? cap : Math.min(cap, 1.5);
  return (
    <>
    <BaleTip />
    <div aria-hidden className="stage fixed inset-0 -z-10">
      <Canvas
        shadows="percentage"
        dpr={dpr}
        camera={{ fov: 32, near: 0.05, far: 600, position: [0, 2, 10.5] }}
        gl={{ antialias: !full, powerPreference: "high-performance" }}
        eventSource={document.body /* the copy layer sits above the canvas: listen on the page */}
        eventPrefix="client"
      >
        <StoryPause />
        <PerformanceMonitor onDecline={() => setLow(true)} onIncline={() => setLow(false)} />
        <color attach="background" args={[HAZE]} />
        <fog attach="fog" args={[HAZE, 12, 30]} />
        <Env />
        <directionalLight position={[4, 6, -8]} intensity={1.2} color={C.rim} />
        <CameraRig />
        <SkyDome />
        <YardShell />
        <Suspense fallback={null}>
          <YardSet />
          <HeroBale />
          <Ready />
        </Suspense>
        <WallSet />
        <OverheadCrane />
        <Workers />
        <ServicesWorld />
        <VoidSets />
        <Scanner />
        <ErisAnchor />
        {process.env.NODE_ENV === "development" && <DevStats />}
        {full && (
          <EffectComposer multisampling={4}>
            <N8AO aoRadius={0.35} distanceFalloff={0.6} intensity={2} quality="performance" halfRes />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            <Vignette offset={0.35} darkness={0.55} />
            <Noise opacity={0.035} blendFunction={BlendFunction.OVERLAY} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
    </>
  );
}


