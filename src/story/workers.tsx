"use client";

// Low-poly workers (one template): hard hat, hi-vis vest, optional clipboard. They idle on the clock,
// not on scroll: weight shift, head turns, one talker gestures, so a held frame still feels alive.
import { useMemo, useRef, type ReactNode, type Ref } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { scroll } from "./scroll";
import { DEST_Z, LAND, SCAN_WORKER, type V3 } from "./world";

type Look = { skin: string; hat: string; vest: string; pants: string; shirt: string };
const LOOKS: Look[] = [
  { skin: "#c58c62", hat: "#ffab01", vest: "#ff7a1a", pants: "#1f2a44", shirt: "#2c3a5c" },
  { skin: "#8d5a3b", hat: "#f2ebdd", vest: "#c7e23a", pants: "#2b2f38", shirt: "#d9d4c7" },
  { skin: "#e0b08a", hat: "#ffab01", vest: "#ff7a1a", pants: "#3a3f4a", shirt: "#5b6472" },
];

// P4: rounded low-poly body (capsules), shared geometry across every worker.
const G = {
  leg: new THREE.CapsuleGeometry(0.075, 0.62, 4, 10),
  hip: new THREE.CapsuleGeometry(0.12, 0.12, 4, 12).rotateZ(Math.PI / 2),
  boot: new THREE.BoxGeometry(0.13, 0.1, 0.27),
  torso: new THREE.CapsuleGeometry(0.165, 0.3, 6, 14),
  vest: new THREE.CapsuleGeometry(0.175, 0.24, 6, 14),
  band: new THREE.CylinderGeometry(0.182, 0.182, 0.035, 18, 1, true),
  strap: new THREE.BoxGeometry(0.05, 0.36, 0.02),
  upper: new THREE.CapsuleGeometry(0.052, 0.22, 4, 8),
  fore: new THREE.CapsuleGeometry(0.046, 0.2, 4, 8),
  hand: new THREE.SphereGeometry(0.048, 10, 8),
  neck: new THREE.CylinderGeometry(0.05, 0.055, 0.08, 10),
  head: new THREE.SphereGeometry(0.105, 16, 12),
  glasses: new THREE.BoxGeometry(0.17, 0.035, 0.02),
  hat: new THREE.SphereGeometry(0.13, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  brim: new THREE.CylinderGeometry(0.15, 0.155, 0.018, 18),
  ridge: new THREE.BoxGeometry(0.035, 0.03, 0.24),
  board: new THREE.BoxGeometry(0.22, 0.012, 0.3),
  sheet: new THREE.BoxGeometry(0.19, 0.004, 0.25),
};
const BAND = new THREE.MeshStandardMaterial({ color: "#e8eef5", emissive: "#9aa8b8", emissiveIntensity: 0.3, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide });
const DARK = new THREE.MeshStandardMaterial({ color: "#16171a", roughness: 0.8 });
const LENS = new THREE.MeshStandardMaterial({ color: "#1b2230", roughness: 0.15, metalness: 0.6 });
const PAPER = new THREE.MeshStandardMaterial({ color: "#f2ebdd", roughness: 0.9 });
const BOARD = new THREE.MeshStandardMaterial({ color: "#6b4a2b", roughness: 0.8 });

/**
 * One worker standing at `position`, facing `face` (world point). `talk` = gestures while speaking;
 * `clipboard` = holds a clipboard; `phase` de-syncs the idle motion.
 */
export function Worker({ position, face, look = 0, talk, clipboard, phase = 0, reachAt }: { position: V3; face: V3; look?: number; talk?: boolean; clipboard?: boolean; phase?: number; reachAt?: () => number }) {
  const L = LOOKS[look % LOOKS.length];
  const M = useMemo(() => {
    const m = (color: string, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
    return { skin: m(L.skin, 0.7), hat: m(L.hat, 0.4), vest: m(L.vest, 0.75), pants: m(L.pants, 0.9), shirt: m(L.shirt, 0.9) };
  }, [L]);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const elbowR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const elbowL = useRef<THREE.Group>(null);
  const ry = Math.atan2(face[0] - position[0], face[2] - position[2]); // +z of the model faces `face`

  useFrame(() => {
    const t = performance.now() / 1000 + phase;
    if (body.current) {
      body.current.position.y = Math.sin(t * 1.3) * 0.006;
      body.current.rotation.z = Math.sin(t * 0.45) * 0.025; // weight shift
    }
    if (head.current) {
      head.current.rotation.y = Math.sin(t * 0.6) * 0.35 + Math.sin(t * 1.7) * 0.06;
      head.current.rotation.x = Math.sin(t * 0.37) * 0.06;
    }
    const g = talk ? Math.max(0, Math.sin(t * 2.2)) : 0;
    if (armR.current) armR.current.rotation.set(talk ? -0.35 - g * 0.45 : -0.05, 0, talk ? -0.12 : -0.08);
    if (elbowR.current) elbowR.current.rotation.x = talk ? -0.9 - g * 0.5 : -0.15;
    // reach (0..1): both hands come up in front of the chest (holding the scanner)
    const r = reachAt ? reachAt() : 0;
    if (reachAt && armR.current && elbowR.current && armL.current && elbowL.current) {
      armR.current.rotation.set(-0.05 - r * 0.85, 0, -0.08 + r * 0.32);
      elbowR.current.rotation.x = -0.15 - r * 0.95;
      armL.current.rotation.set(-0.05 - r * 0.85, 0, 0.08 - r * 0.32);
      elbowL.current.rotation.x = -0.12 - r * 0.95;
      if (head.current) head.current.rotation.set(r * 0.45, head.current.rotation.y * (1 - r), 0); // looks down at the screen
    }
  });

  // arm = shoulder group (upper arm) → elbow group (forearm + hand)
  const arm = (elbowX: number, children?: ReactNode, elbowRef?: Ref<THREE.Group>) => (
    <>
      <mesh geometry={G.upper} material={M.shirt} position={[0, -0.16, 0]} castShadow />
      <group ref={elbowRef} position={[0, -0.33, 0]} rotation={[elbowX, 0, 0]}>
        <mesh geometry={G.fore} material={M.shirt} position={[0, -0.14, 0]} />
        <mesh geometry={G.hand} material={M.skin} position={[0, -0.3, 0]} />
        {children}
      </group>
    </>
  );

  return (
    <group position={position} rotation={[0, ry, 0]}>
      <group ref={body}>
        {/* legs + boots */}
        {[-0.095, 0.095].map((x) => (
          <group key={x}>
            <mesh geometry={G.leg} material={M.pants} position={[x, 0.46, 0]} castShadow />
            <mesh geometry={G.boot} material={DARK} position={[x, 0.05, 0.04]} />
          </group>
        ))}
        <mesh geometry={G.hip} material={M.pants} position={[0, 0.84, 0]} scale={[1, 1, 0.8]} />
        {/* torso: work shirt under a hi-vis vest with two reflective bands + shoulder straps */}
        <mesh geometry={G.torso} material={M.shirt} position={[0, 1.13, 0]} scale={[1, 1, 0.72]} castShadow />
        <group position={[0, 1.1, 0]} scale={[1, 1, 0.74]}>
          <mesh geometry={G.vest} material={M.vest} />
          <mesh geometry={G.band} material={BAND} position={[0, -0.12, 0]} />
          <mesh geometry={G.band} material={BAND} position={[0, -0.01, 0]} />
        </group>
        {[-0.08, 0.08].map((x) => (
          <group key={x}>
            <mesh geometry={G.strap} material={BAND} position={[x, 1.22, 0.128]} />
            <mesh geometry={G.strap} material={BAND} position={[x, 1.22, -0.128]} />
          </group>
        ))}
        {/* arms: left holds the clipboard (or hangs), right gestures when talking */}
        <group ref={armL} position={[-0.215, 1.36, 0]} rotation={clipboard ? [-0.25, 0, 0.12] : [-0.05, 0, 0.08]}>
          {arm(clipboard ? -1.45 : -0.12, clipboard ? (
            <group position={[0.06, -0.3, 0.05]} rotation={[1.45, 0, -0.2]}>
              <mesh geometry={G.board} material={BOARD} />
              <mesh geometry={G.sheet} material={PAPER} position={[0, 0.008, 0.01]} />
            </group>
          ) : undefined, elbowL)}
        </group>
        <group ref={armR} position={[0.215, 1.36, 0]}>
          {arm(-0.15, undefined, elbowR)}
        </group>
        {/* neck, head, safety glasses, hard hat (dome + brim + ridge) */}
        <mesh geometry={G.neck} material={M.skin} position={[0, 1.47, 0]} />
        <group ref={head} position={[0, 1.5, 0]}>
          <mesh geometry={G.head} material={M.skin} position={[0, 0.1, 0]} scale={[0.95, 1.12, 1]} castShadow />
          <mesh geometry={G.glasses} material={LENS} position={[0, 0.12, 0.1]} />
          <mesh geometry={G.hat} material={M.hat} position={[0, 0.17, -0.005]} scale={[1, 0.95, 1.08]} />
          <mesh geometry={G.brim} material={M.hat} position={[0, 0.17, 0.025]} scale={[1, 1, 1.12]} />
          <mesh geometry={G.ridge} material={M.hat} position={[0, 0.295, 0]} />
        </group>
      </group>
    </group>
  );
}

/** Three people talking over a bale at `at`, on the camera side (+x) so the boards stay clear. They
 *  step aside (`aside` = [from, to] vh) when the forklift comes for the bale. */
function Huddle({ at, phase = 0, aside }: { at: V3; phase?: number; aside?: [number, number] }) {
  const [x, , z] = at;
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current || !aside) return;
    const t = THREE.MathUtils.clamp((scroll.s - aside[0]) / (aside[1] - aside[0]), 0, 1);
    const e = t * t * (3 - 2 * t);
    g.current.position.set(0.4 * e, Math.abs(Math.sin(t * Math.PI * 6)) * 0.03 * (t > 0 && t < 1 ? 1 : 0), 1.9 * e);
  });
  return (
    <group ref={g}>
      {/* beside the bale toward the next board (−z): out of the About frame, clear of the forklift lane */}
      <Worker position={[x + 0.35, 0, z - 1.15]} face={[x, 1, z]} look={0} talk phase={phase} />
      <Worker position={[x - 0.55, 0, z - 1.45]} face={[x, 1, z]} look={1} clipboard phase={phase + 2.1} />
      <Worker position={[x + 0.55, 0, z - 2.05]} face={[x - 0.2, 1, z - 1.2]} look={2} phase={phase + 4.3} />
    </group>
  );
}

/** Where the bale sits inside the received container's doorway, at the destination dock. */
const DEST_DOOR: V3 = [26.4, 0, DEST_Z + 6.5];

const smooth = (t: number) => t * t * (3 - 2 * t);
const kOf = (s: number, [a, b]: [number, number]) => smooth(THREE.MathUtils.clamp((s - a) / (b - a), 0, 1));

/** Destination: walks into the doorway and raises the scanner over the bale's barcode (scanner.tsx). */
function ScanWorker() {
  const g = useRef<THREE.Group>(null);
  const { from, to, walk, raise } = SCAN_WORKER;
  const target = new THREE.Vector3(27.75, 0, to[2] - 0.3);
  useFrame(() => {
    if (!g.current) return;
    const s = scroll.s;
    g.current.visible = s > 900 && s < 1004;
    const k = kOf(s, walk);
    const x = from[0] + (to[0] - from[0]) * k, z = from[2] + (to[2] - from[2]) * k;
    const step = k > 0 && k < 1 ? Math.abs(Math.sin(k * Math.PI * 6)) * 0.025 : 0;
    g.current.position.set(x, step, z);
    g.current.rotation.y = Math.atan2(target.x - x, target.z - z);
  });
  return (
    <group ref={g}>
      <Worker position={[0, 0, 0]} face={[0, 0, 1]} look={2} phase={2.4} reachAt={() => kOf(scroll.s, raise)} />
    </group>
  );
}

export function Workers() {
  return (
    <>
      {/* warehouse: discussing the bale the crane just set down, while the boards fill */}
      <Huddle at={LAND} />
      {/* destination dock: reviewing the container as it's opened */}
      <Worker position={[DEST_DOOR[0] - 1.6, 0, DEST_DOOR[2] + 1.7]} face={DEST_DOOR} look={0} talk phase={1} />
      <Worker position={[DEST_DOOR[0] - 2.2, 0, DEST_DOOR[2] - 1.5]} face={DEST_DOOR} look={1} clipboard phase={3} />
      <Worker position={[DEST_DOOR[0] - 2.9, 0, DEST_DOOR[2] + 0.4]} face={DEST_DOOR} look={2} phase={5} />
      <ScanWorker />
    </>
  );
}
