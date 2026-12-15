"use client";

// The warehouse side wall: About board and Team board. The fallen bale lies in front of the About
// board; its sheets peel off one by one and fly onto the boards (scroll-scrubbed, reversible).
import { useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { C, Lines } from "@/storyboard/props";
import { PaperSheet } from "./void";
import { scroll } from "./scroll";
import { ABOUT_BOARD, FIGURES_BOARD, FLY, LAND, TEAM_BOARD, WALL_X, type V3 } from "./world";

const FLIGHT = 30; // vh from leaving the bale to pinned
const BOARD_ROT: V3 = [0, Math.PI / 2, 0]; // boards face +x (into the warehouse)

type Board = { pos: V3; w: number; h: number };

/** Ribbed side wall, same cladding as the back wall. */
function SideWall({ zFrom = -12, zTo = 16, height = 11 }: { zFrom?: number; zTo?: number; height?: number }) {
  const len = zTo - zFrom;
  const ribs = Math.floor(len / 0.6);
  return (
    <group position={[WALL_X, 0, (zFrom + zTo) / 2]} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, height / 2, 0]} receiveShadow>
        <planeGeometry args={[len, height]} />
        <meshStandardMaterial color="#454c59" roughness={0.85} metalness={0.15} />
      </mesh>
      <instancedMesh
        args={[undefined, undefined, ribs]}
        ref={(m) => {
          if (!m) return;
          const o = new THREE.Object3D();
          for (let i = 0; i < ribs; i++) {
            o.position.set(-len / 2 + i * 0.6, height * 0.42, 0.03);
            o.updateMatrix();
            m.setMatrixAt(i, o.matrix);
          }
          m.instanceMatrix.needsUpdate = true;
        }}
      >
        <boxGeometry args={[0.07, height * 0.84, 0.06]} />
        <meshStandardMaterial color="#535a67" roughness={0.7} metalness={0.3} />
      </instancedMesh>
      <mesh position={[0, height - 1.1, 0.05]}>
        <planeGeometry args={[len, 1.3]} />
        <meshBasicMaterial color="#fff4de" toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * A sheet that leaves the top of the bale at `at` (vh) and flies to (x, y) on `board`
 * (board-local, metres from its centre), fluttering on the way. Mounted only once it has left,
 * so its printed Html never shows early.
 */
/** Original-site logos (public/partners): paper-mill customers, then logistics partners. */
const CUSTOMERS = ["nr-agarwal-logo.jpg", "sripathi_paper_and_boards_pvt_ltd___india_logo.jpeg"];
const PARTNERS = ["slider11.png", "slider6.png", "slider13.png", "slider16.png", "slider1.png", "slider5.png",
  "slider15.png", "slider10.png", "slider3.png", "slider12-300x53.png", "slider8-300x53.png", "slider9.png"];

function FlySheet({ board, x, y, tilt = 0, at, w = 0.63, h = 0.89, children }: { board: Board; x: number; y: number; tilt?: number; at: number; w?: number; h?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const [on, setOn] = useState(() => scroll.s >= at);
  const path = useMemo(() => {
    // board-local (x, y, z) → world: boards are turned +90° about y, so local +x = world −z
    const end = new THREE.Vector3(board.pos[0] + 0.045, board.pos[1] + y, board.pos[2] - x);
    const j = (Math.sin(at * 12.9898) * 43758.5453) % 1; // stable per-sheet jitter
    const start = new THREE.Vector3(LAND[0] + j * 0.2, LAND[1] + 0.47, LAND[2] + j * 0.25);
    const ctrl = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0.7, 1.1, 0));
    const qEnd = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, tilt));
    const qStart = new THREE.Quaternion()
      .setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2 + j)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)); // flat on the bale
    return { start, ctrl, end, qStart, qEnd, j };
  }, [board, x, y, tilt, at]);
  const p3 = useRef(new THREE.Vector3()).current;
  const q = useRef(new THREE.Quaternion()).current;
  const flutter = useRef(new THREE.Quaternion()).current;
  const axis = useRef(new THREE.Vector3(1, 0, 0)).current;

  useFrame(() => {
    const s = scroll.s;
    const inside = s >= at;
    if (inside !== on) setOn(inside);
    const el = g.current;
    if (!el || !inside) return;
    const t = ease(Math.min(1, (s - at) / FLIGHT));
    const { start, ctrl, end, qStart, qEnd, j } = path;
    // quadratic Bézier: lifts off, arcs toward the camera, lands flat on the board
    const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    p3.set(a * start.x + b * ctrl.x + c * end.x, a * start.y + b * ctrl.y + c * end.y, a * start.z + b * ctrl.z + c * end.z);
    el.position.copy(p3);
    q.slerpQuaternions(qStart, qEnd, t);
    flutter.setFromAxisAngle(axis, Math.sin(t * Math.PI * 3 + j * 6) * 0.45 * (1 - t) * t * 4);
    el.quaternion.copy(q).multiply(flutter);
  });

  return (
    <group ref={g}>
      {on && (
        <>
          <PaperSheet w={w} h={h}>{children}</PaperSheet>
          <mesh position={[0, h / 2 - 0.06, 0.02]}>
            <sphereGeometry args={[0.028, 12, 10]} />
            <meshStandardMaterial color={C.marigold} emissive={C.marigold} emissiveIntensity={0.2} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}

/* ---------- cork board (P4 look): granular cork, aluminium frame, old pin holes + tape scraps ---------- */

let corkTex: THREE.CanvasTexture | null = null;
function getCorkTex() {
  if (corkTex) return corkTex;
  const N = 512, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  g.fillStyle = "#9a7148"; g.fillRect(0, 0, N, N);
  let seed = 21;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cols = ["#7d5a37", "#b48a5c", "#6a4a2c", "#c49a68", "#8a6540"];
  for (let i = 0; i < 26000; i++) { // cork granules
    g.fillStyle = cols[(rnd() * cols.length) | 0];
    g.globalAlpha = 0.35 + rnd() * 0.5;
    const r = 0.6 + rnd() * 2.2;
    g.beginPath(); g.arc(rnd() * N, rnd() * N, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = "rgba(30,20,10,0.55)"; // old pin holes
  for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(rnd() * N, rnd() * N, 1.3, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "rgba(240,235,220,0.55)"; // tape scraps
  for (let i = 0; i < 7; i++) { g.save(); g.translate(rnd() * N, rnd() * N); g.rotate(rnd() * Math.PI); g.fillRect(-10, -4, 20, 8); g.restore(); }
  corkTex = new THREE.CanvasTexture(c);
  corkTex.colorSpace = THREE.SRGBColorSpace;
  corkTex.wrapS = corkTex.wrapT = THREE.RepeatWrapping;
  corkTex.anisotropy = 4;
  return corkTex;
}

function CorkBoard({ w, h, position, rotation }: { w: number; h: number; position: V3; rotation: V3 }) {
  const map = useMemo(() => {
    const t = getCorkTex().clone();
    t.repeat.set(w / 1.3, h / 1.3);
    t.needsUpdate = true;
    return t;
  }, [w, h]);
  const alu = <meshStandardMaterial color="#b9bec8" metalness={0.8} roughness={0.32} />;
  const f = 0.06;
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.05]} />
        <meshStandardMaterial map={map} roughness={0.95} />
      </mesh>
      {/* aluminium frame */}
      {[h / 2 + f / 2, -h / 2 - f / 2].map((y) => <mesh key={y} position={[0, y, 0.01]}><boxGeometry args={[w + f * 2, f, 0.08]} />{alu}</mesh>)}
      {[w / 2 + f / 2, -w / 2 - f / 2].map((x) => <mesh key={x} position={[x, 0, 0.01]}><boxGeometry args={[f, h, 0.08]} />{alu}</mesh>)}
      {/* wall brackets */}
      {[-w / 2 + 0.3, w / 2 - 0.3].map((x) => <mesh key={x} position={[x, h / 2 - 0.1, -0.06]}><boxGeometry args={[0.12, 0.2, 0.08]} /><meshStandardMaterial color="#2a2f3a" /></mesh>)}
    </group>
  );
}

const tilt = (i: number) => (((i * 37) % 7) - 3) * 0.02;

export function WallSet() {
  return (
    <group>
      <SideWall />
      {[ABOUT_BOARD, FIGURES_BOARD, TEAM_BOARD].map((b, i) => (
        <CorkBoard key={i} position={b.pos} rotation={BOARD_ROT} w={b.w} h={b.h} />
      ))}

      {/* About: board on the right of the frame, copy left */}
      <FlySheet board={ABOUT_BOARD} x={-0.55} y={0.42} tilt={tilt(1)} at={FLY.about}>
        <p className="font-display text-lg leading-tight">Our vision</p>
        <Lines n={5} dark />
      </FlySheet>
      <FlySheet board={ABOUT_BOARD} x={0.5} y={0.45} tilt={tilt(2)} at={FLY.about + 20}>
        <p className="font-display text-lg leading-tight">Our mission</p>
        <Lines n={5} dark />
      </FlySheet>
      <FlySheet board={ABOUT_BOARD} x={-0.05} y={-0.5} tilt={tilt(3)} at={FLY.about + 40}>
        <p className="font-display text-lg leading-tight">Value proposition</p>
        <Lines n={4} dark />
      </FlySheet>

      {/* Figures: next board along, on the left of the frame, copy right */}
      {[
        ["15+", "countries", -0.55, 0.42],
        ["100k+", "tonnes a year", 0.5, 0.45],
        ["2000+", "containers", -0.05, -0.5],
      ].map(([v, l, x, y], i) => (
        <FlySheet key={l} board={FIGURES_BOARD} x={x as number} y={y as number} tilt={tilt(i + 4)} at={FLY.figures + i * 12}>
          <p className="font-mono text-3xl">{v}</p>
          <p className="text-xs">{l}</p>
        </FlySheet>
      ))}

      {/* Customers & partners (user 12-14, replaces the team): customers' cards first, then partner logos pin in a grid.
          Logos from the original site (public/partners). */}
      {CUSTOMERS.map((src, i) => (
        <FlySheet key={src} board={TEAM_BOARD} x={-0.86} y={0.5 - i * 0.92} w={0.62} h={0.72} tilt={tilt(i + 7)} at={FLY.team + i * 6}>
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] opacity-60">Customer</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/partners/${src}`} alt="" className="mt-1 aspect-square w-full object-contain mix-blend-multiply" />
        </FlySheet>
      ))}
      {PARTNERS.map((src, i) => (
        <FlySheet key={src} board={TEAM_BOARD} x={-0.2 + (i % 3) * 0.5} y={0.66 - Math.floor(i / 3) * 0.44} w={0.44} h={0.32}
          tilt={tilt(i + 10) * 0.6} at={FLY.team + 12 + i * 4}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/partners/${src}`} alt="" className="h-full w-full object-contain mix-blend-multiply" />
        </FlySheet>
      ))}
    </group>
  );
}
