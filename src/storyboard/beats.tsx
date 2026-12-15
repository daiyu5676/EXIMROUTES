"use client";

import type { ReactNode } from "react";
import { Html, Line } from "@react-three/drei";
import {
  BALE, Bale, C, Container, Crane, FoldingSheet, Forklift, Globe, Ground, Lines, PaperPlane, PinBoard, Pyramid, Sheet, Ship, YardBackdrop,
} from "./props";

type V3 = [number, number, number];

/** DOM copy block (real text in the build), in viewport %. */
export type Copy = { x: number; y: number; w: number; h?: number; title: string; n?: number; kind?: "copy" | "card" | "form" | "hero" };

export type Beat = {
  chapter: string;
  title: string;
  /** scroll range in vh from the top of the page */
  vh: [number, number] | "cursor";
  cam: { pos: V3; target: V3; fov?: number };
  fog?: [number, number];
  scene: ReactNode;
  copy?: Copy[];
  /** what moves between this frame and the next */
  motion: string;
};

const yard = (
  <>
    <Ground />
    <YardBackdrop />
  </>
);

/* ---------- About / Team pin board ---------- */

const BOARD: V3 = [2, 1.75, -0.6];
const PZ = BOARD[2] + 0.045;

function Chip({ children }: { children: ReactNode }) {
  return (
    <Html center distanceFactor={6}>
      <span className="whitespace-nowrap bg-navy-950/90 px-2 py-1 font-mono text-[12px] text-paper ring-1 ring-marigold">{children}</span>
    </Html>
  );
}

/** stage 1 = About (copy left), 2 = figures (copy right), 3 = Team (whole board). */
function Board({ stage }: { stage: 1 | 2 | 3 }) {
  const tilt = (i: number) => ((i * 37) % 7 - 3) * 0.02;
  return (
    <>
      <PinBoard position={BOARD} />
      <Sheet pin position={[-0.45, 2.35, PZ]} rotation={[0, 0, tilt(1)]}>
        <p className="font-display text-lg leading-tight">Who we are</p>
        <Lines n={5} dark />
      </Sheet>
      <Sheet pin position={[-0.35, 1.25, PZ]} rotation={[0, 0, tilt(2)]}>
        <p className="font-display text-lg leading-tight">What we trade</p>
        <Lines n={5} dark />
      </Sheet>
      {stage >= 2 && (
        <>
          <Sheet pin position={[0.6, 2.32, PZ]} rotation={[0, 0, tilt(3)]}>
            <p className="font-mono text-3xl">15+</p>
            <p className="text-xs">countries</p>
          </Sheet>
          <Sheet pin position={[0.7, 1.28, PZ]} rotation={[0, 0, tilt(4)]}>
            <p className="font-mono text-3xl">100k+</p>
            <p className="text-xs">tonnes a year</p>
          </Sheet>
        </>
      )}
      {stage === 1 && (
        <>
          <Sheet position={[0.4, 1.9, 0.7]} rotation={[-0.3, -0.5, 0.4]} />
          <Sheet position={[-1.3, 1.3, 1.0]} rotation={[-0.7, 0.3, -0.3]} scale={0.9} />
        </>
      )}
      {stage === 2 && <Sheet position={[2.2, 1.8, 0.5]} rotation={[-0.2, -0.6, 0.3]} />}
      {stage === 3 &&
        [2.0, 2.95, 3.9].flatMap((x, c) =>
          [2.3, 1.22].map((y, r) => (
            <Sheet key={`${c}${r}`} pin position={[x, y, PZ]} rotation={[0, 0, tilt(c * 2 + r + 5)]}>
              <div className="mb-2 aspect-[4/3] w-full bg-navy-900/25" />
              <p className="font-display text-sm">Name Surname</p>
              <p className="text-[10px] opacity-70">Role</p>
            </Sheet>
          )),
        )}
    </>
  );
}

/* ---------- Services ---------- */

export function QualityCheck({ bale = true }: { bale?: boolean }) {
  return (
    <>
      {/* weighbridge plate */}
      <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.6, 0.12, 1.8]} />
        <meshStandardMaterial color={C.steel} metalness={0.5} roughness={0.5} />
      </mesh>
      {[-0.91, 0.91].map((z) => (
        <mesh key={z} position={[0, 0.125, z]}>
          <boxGeometry args={[2.6, 0.01, 0.06]} />
          <meshStandardMaterial color={C.marigold} />
        </mesh>
      ))}
      {bale && <Bale hero h={0.7} position={[0, 0.12 + 0.35, 0]} rotation={[0, -0.1, 0]} />}
      {/* grade tag on the front face */}
      <group position={[-0.25, 0.5, 0.52]}>
        <mesh>
          <planeGeometry args={[0.22, 0.14]} />
          <meshStandardMaterial color={C.paper} />
        </mesh>
      </group>
      {/* moisture probe stuck in the top */}
      <mesh position={[0.25, 1.05, 0.05]} rotation={[0, 0, -0.35]}>
        <cylinderGeometry args={[0.015, 0.015, 0.9, 8]} />
        <meshStandardMaterial color="#c9ced8" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.4, 1.46, 0.05]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.1, 0.2, 0.06]} />
        <meshStandardMaterial color="#1a1f2b" />
      </mesh>
      {/* readout post */}
      <mesh position={[1.75, 0.7, 0.3]}>
        <boxGeometry args={[0.1, 1.4, 0.1]} />
        <meshStandardMaterial color={C.machine} />
      </mesh>
      <mesh position={[1.75, 1.45, 0.3]}>
        <boxGeometry args={[0.5, 0.3, 0.08]} />
        <meshStandardMaterial color="#10151f" emissive={C.marigold} emissiveIntensity={0.08} />
      </mesh>
      <group position={[1.75, 1.85, 0.3]}>
        <Chip>WEIGHT 842 kg</Chip>
      </group>
      <group position={[0.55, 1.8, 0.05]}>
        <Chip>MOISTURE 9.2% ✓</Chip>
      </group>
      <group position={[-0.9, 0.95, 0.6]}>
        <Chip>GRADE: SWL · OUTTHROWS 2% ✓</Chip>
      </group>
      <Bale position={[-2.6, 0.45, -1.6]} />
      <Bale position={[-2.6, 1.37, -1.6]} />
      <Bale position={[-1.36, 0.45, -1.6]} />
      <Bale position={[2.9, 0.45, -1.8]} />
    </>
  );
}

/** Bale's top-face label: the doorway into ERIS. */
export const TAG = (
  <div className="font-mono text-[10px] leading-snug">
    <div className="flex items-start justify-between">
      <div>
        <p className="font-display text-[13px]">EXIM ROUTES</p>
        <p>GRADE · SWL</p>
        <p>LOT 2412-07 · 842 kg</p>
        <p className="mt-1 text-burgundy">ERIS · ER-58C1</p>
      </div>
      <div className="grid h-14 w-14 grid-cols-5 gap-px bg-navy-900/80 p-1">
        {Array.from({ length: 25 }, (_, i) => (
          <span key={i} className={(i * 7) % 3 ? "bg-paper" : "bg-navy-900"} />
        ))}
      </div>
    </div>
  </div>
);

export const BEATS: Beat[] = [
  {
    chapter: "Hero",
    title: "Pyramid of grades",
    vh: [0, 100],
    cam: { pos: [0, 2.0, 10.5], target: [0.6, 1.7, 0], fov: 32 },
    fog: [12, 30],
    scene: (
      <>
        {yard}
        <Pyramid position={[2.4, 0, 0]} />
      </>
    ),
    copy: [{ x: 6, y: 30, w: 34, title: "Hero line, 2 rows, Aldrich caps", n: 3, kind: "hero" }],
    motion: "Idle: warm key light breathes, dust in the light beam. Header + preloader dock above.",
  },
  {
    chapter: "Hero",
    title: "Cursor parallax + grade on hover",
    vh: "cursor",
    cam: { pos: [0.7, 2.35, 10.5], target: [0.75, 1.75, 0], fov: 32 },
    fog: [12, 30],
    scene: (
      <>
        {yard}
        <Pyramid position={[2.4, 0, 0]} hover="UBC" />
      </>
    ),
    copy: [{ x: 6, y: 30, w: 34, title: "Hero line", n: 3, kind: "hero" }],
    motion: "Pointer right/up → camera orbits ±4°, backdrop layers shift slower. Hover a bale → grade chip + short spec (UBC = aluminium).",
  },
  {
    chapter: "Fall",
    title: "SWL tips over",
    vh: [100, 130],
    cam: { pos: [0, 2.2, 10], target: [0.8, 1.9, 0], fov: 32 },
    fog: [12, 30],
    scene: (
      <>
        {yard}
        <Pyramid position={[2.4, 0, 0]} top="tip" />
      </>
    ),
    copy: [{ x: 6, y: 30, w: 34, title: "Hero line fades up + out", n: 1, kind: "hero" }],
    motion: "Top bale rocks once, tips forward off its front edge.",
  },
  {
    chapter: "Fall",
    title: "Falls toward the camera",
    vh: [130, 160],
    cam: { pos: [-0.4, 1.9, 9.4], target: [0.8, 1.5, 0], fov: 34 },
    fog: [12, 30],
    scene: (
      <>
        {yard}
        <Pyramid position={[2.4, 0, 0]} top="gone" />
        <Bale hero position={[1.9, 1.9, 4]} rotation={[1.1, 0.35, 0.45]} />
      </>
    ),
    motion: "Tumbles 1.5 turns, camera dollies back + down to catch it. Motion blur on the bale only.",
  },
  {
    chapter: "Fall",
    title: "Lands. Thud.",
    vh: [160, 200],
    cam: { pos: [0.4, 1.25, 4.6], target: [0, 0.6, 0], fov: 36 },
    fog: [6, 22],
    scene: (
      <>
        {yard}
        <Pyramid position={[3.2, 0, -7]} top="gone" />
        <Bale hero position={[0, BALE.h / 2, 0]} rotation={[0, 0.18, 0]} />
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} position={[Math.cos(i) * (0.7 + (i % 3) * 0.15), 0.05 + (i % 4) * 0.04, Math.sin(i) * 0.6 + 0.2]}>
            <sphereGeometry args={[0.06 + (i % 3) * 0.03, 8, 6]} />
            <meshStandardMaterial color="#9aa0aa" transparent opacity={0.35} />
          </mesh>
        ))}
      </>
    ),
    motion: "Impact: 2px camera shake, dust ring, bale squashes 3% and settles. Camera turns to find a pin board beside it.",
  },
  {
    chapter: "About",
    title: "Straps snap, sheets fly onto the pin board",
    vh: [200, 300],
    cam: { pos: [-0.2, 1.7, 7.4], target: [0.8, 1.5, 0], fov: 36 },
    fog: [6, 22],
    scene: (
      <>
        {yard}
        <Bale hero snapped h={0.78} position={[-1.9, 0.39, 1.0]} rotation={[0, 0.3, 0]} />
        <Board stage={1} />
      </>
    ),
    copy: [{ x: 6, y: 14, w: 24, title: "About: H2 + intro (LEFT)", n: 5 }],
    motion: "Straps snap one by one; top sheets lift off and fly to the board, pinned with a tick. Copy block 1 enters on the LEFT.",
  },
  {
    chapter: "About",
    title: "Figures pinned, copy swaps side",
    vh: [300, 400],
    cam: { pos: [3.0, 1.7, 7.4], target: [3.7, 1.5, 0], fov: 36 },
    fog: [6, 22],
    scene: (
      <>
        {yard}
        <Bale hero snapped h={0.78} position={[-1.9, 0.39, 1.0]} rotation={[0, 0.3, 0]} />
        <Board stage={2} />
      </>
    ),
    copy: [{ x: 62, y: 14, w: 28, title: "Figures + what sets us apart (RIGHT)", n: 5 }],
    motion: "Camera pans along the board; figure sheets pin; copy block 2 enters on the RIGHT. Next block → left again.",
  },
  {
    chapter: "Team",
    title: "Team cards fill the board",
    vh: [400, 530],
    cam: { pos: [1.7, 1.7, 8.6], target: [1.9, 1.6, 0], fov: 38 },
    fog: [8, 24],
    scene: (
      <>
        {yard}
        <Bale hero h={0.7} position={[-2.4, 0.35, 1.2]} rotation={[0, 0.3, 0]} />
        <Board stage={3} />
      </>
    ),
    copy: [{ x: 6, y: 14, w: 22, title: "People: H2 (LEFT)", n: 2 }],
    motion: "Pull back: whole board, team cards pinned one by one. Bale core (re-strapped, smaller) waits bottom-left → it's what we ship.",
  },
  {
    chapter: "Services",
    title: "01 Sourcing & QC at the supplier yard",
    vh: [530, 590],
    cam: { pos: [2.4, 1.9, 5.4], target: [0.3, 0.8, 0], fov: 38 },
    fog: [8, 26],
    scene: (
      <>
        {yard}
        <QualityCheck />
      </>
    ),
    copy: [{ x: 6, y: 18, w: 26, title: "01 Sourcing & QC: inspected at the supplier's yard before we buy", n: 4 }],
    motion: "Bale drops onto the weighbridge → weight counts up; probe goes in → moisture reads; grade tag stapled on. Each check ticks ✓.",
  },
  {
    chapter: "Services",
    title: "02 Forklift into the container",
    vh: [590, 650],
    cam: { pos: [-2.5, 3.4, 12.5], target: [0.4, 1.2, 0], fov: 40 },
    fog: [8, 28],
    scene: (
      <>
        {yard}
        <Forklift load position={[-3.6, 0, 0]} />
        <Container hero open position={[3.2, 0, 0]}>
          <Bale position={[2.3, 0.45, 0.6]} />
          <Bale position={[2.3, 0.45, -0.6]} />
          <Bale position={[1.05, 0.45, 0.6]} />
        </Container>
      </>
    ),
    copy: [{ x: 6, y: 20, w: 28, title: "02 Loading & stuffing", n: 4 }],
    motion: "Forklift drives our bale into the open container (camera tracks sideways). Doors swing shut.",
  },
  {
    chapter: "Services",
    title: "03 Trade finance & documents",
    vh: [650, 710],
    cam: { pos: [1.5, 2.2, 13], target: [0.6, 1.4, 0], fov: 38 },
    fog: [8, 28],
    scene: (
      <>
        {yard}
        <Container hero position={[-1.6, 0, 0]} rotation={[0, 0.25, 0]} />
      </>
    ),
    copy: [
      { x: 6, y: 20, w: 26, title: "03 Trade finance & docs", n: 4 },
      { x: 62, y: 22, w: 26, title: "Card: B/L · invoice · LC · seal no.", n: 5, kind: "card" },
    ],
    motion: "Seal clicks on the doors. A paper doc card (DOM) slides in beside it: B/L, invoice, finance.",
  },
  {
    chapter: "Services",
    title: "04 Crane onto the ship",
    vh: [710, 770],
    cam: { pos: [34, 20, 42], target: [-2, 10, -8], fov: 40 },
    fog: [60, 220],
    scene: (
      <>
        <Ground color={C.water} />
        <mesh position={[0, 0.5, 30]} receiveShadow>
          <boxGeometry args={[200, 1, 60]} />
          <meshStandardMaterial color={C.ground} />
        </mesh>
        <Crane hang={<Container hero position={[0, -1.3, 0]} rotation={[0, Math.PI / 2, 0]} />} />
        <Ship position={[0, 0, -14]} />
        <Crane position={[-24, 0, 0]} />
      </>
    ),
    copy: [{ x: 6, y: 20, w: 26, title: "04 Port & loading", n: 3 }],
    motion: "Camera cranes up with the box; trolley runs out over the water, spreader lowers it onto the stack.",
  },
  {
    chapter: "Services",
    title: "05 Ship sails into the fog",
    vh: [770, 830],
    cam: { pos: [0, 4, 30], target: [-8, 6, -40], fov: 38 },
    fog: [50, 200],
    scene: (
      <>
        <Ground color={C.water} />
        <Ship position={[-18, 0, -55]} rotation={[0, 0.5, 0]} />
      </>
    ),
    copy: [{ x: 6, y: 20, w: 26, title: "05 Shipping & tracking", n: 3 }],
    motion: "Ship pulls away into the fog… fog clears on the far side: the destination port.",
  },
  {
    chapter: "Arrival",
    title: "Destination port: crane sets our container on the dock",
    vh: [830, 900],
    cam: { pos: [26, 12, 30], target: [-1, 5, 0], fov: 40 },
    fog: [50, 200],
    scene: (
      <>
        <Ground color={C.water} />
        <mesh position={[0, 0.5, 30]} receiveShadow>
          <boxGeometry args={[200, 1, 60]} />
          <meshStandardMaterial color={C.ground} />
        </mesh>
        <Ship position={[0, 0, -14]} />
        <Crane hangZ={4} hangY={5.2} hang={<Container hero position={[0, -1.3, 0]} rotation={[0, Math.PI / 2, 0]} />} />
        <Container position={[-10, 1, 8]} />
        <Container position={[-10, 3.6, 8]} />
      </>
    ),
    copy: [{ x: 62, y: 18, w: 26, title: "Delivered: mill name / country (RIGHT)", n: 2 }],
    motion: "Ship docks; crane lifts OUR container (marigold) off the stack and sets it on the quay. Doors open, our bale is wheeled out.",
  },
  {
    chapter: "ERIS",
    title: "Zoom into the label on the bale's top face",
    vh: [900, 960],
    cam: { pos: [0.24, 1.45, 0.42], target: [0.18, 0.36, 0.12], fov: 40 },
    fog: [4, 16],
    scene: (
      <>
        <Ground />
        <Container hero open position={[0.2, 0, -3.5]} />
        <Bale hero h={0.7} tag={TAG} position={[0, 0.35, 0]} />
      </>
    ),
    motion: "Camera dives top-down onto the label: grade, lot, weight, ERIS ID + QR. The label grows to fill the screen…",
  },
  {
    chapter: "ERIS",
    title: "The label becomes the ERIS contract",
    vh: [960, 1120],
    cam: { pos: [0, 0, 4.2], target: [0, 0, 0], fov: 38 },
    fog: [5, 14],
    scene: (
      <Sheet w={1.26} h={1.78} position={[-0.75, 0, 0]}>
        <p className="font-display text-base">Purchase contract</p>
        <p className="font-mono text-[9px] opacity-70">ERIS · ER-58C1 · SWL · 842 kg</p>
        <Lines n={8} dark />
        <div className="mt-6 flex items-end justify-between">
          <div className="h-8 w-20 border-b border-navy-900/50" />
          <div className="grid h-12 w-12 place-items-center rounded-full border-2 border-burgundy/60 text-[9px] text-burgundy">ERIS</div>
        </div>
      </Sheet>
    ),
    copy: [{ x: 58, y: 18, w: 32, title: "ERIS: what it is (RIGHT) → advantages (LEFT) → buyers/suppliers (RIGHT) → CTA", n: 6 }],
    motion: "…into a contract, pinned centre (DOM, crisp). ERIS copy enters on alternating sides as you scroll; terms type in, signature draws, ERIS stamp lands.",
  },
  {
    chapter: "Plane",
    title: "The same contract folds",
    vh: [1120, 1180],
    cam: { pos: [0.6, 0.5, 4.0], target: [0, 0, 0], fov: 38 },
    fog: [5, 14],
    scene: <FoldingSheet t={0.6} rotation={[-0.45, 0.5, 0.1]} />,
    motion: "Swap back to GL. 6 rigid folds: corners, corners again, halve, wings down. Each fold = a crisp scroll step.",
  },
  {
    chapter: "Plane",
    title: "Plane takes off",
    vh: [1180, 1220],
    cam: { pos: [1.6, 0.8, 3.4], target: [0, 0.2, 0], fov: 38 },
    fog: [5, 14],
    scene: (
      <>
        <PaperPlane rotation={[0.45, 0.9, -0.35]} position={[0, 0.3, 0]} scale={1.2} />
        <Line points={[[-1.6, -0.3, -1.6], [-0.9, 0.0, -0.9], [-0.4, 0.2, -0.35]]} color={C.paper} lineWidth={1} transparent opacity={0.4} />
      </>
    ),
    motion: "Plane banks and dives away from camera; camera follows into the dark.",
  },
  {
    chapter: "Global",
    title: "Plane circles the globe, routes draw",
    vh: [1220, 1440],
    cam: { pos: [0, 1.4, 9.5], target: [0.6, 0.3, 0], fov: 38 },
    fog: [6, 20],
    scene: (
      <>
        <Globe position={[0.8, -0.2, 0]} faceLon={45} />
        <PaperPlane position={[-0.4, 2.05, 1.2]} rotation={[0.5, -1.3, 0.35]} scale={0.28} />
        <Line points={[[2.4, 1.2, 1.0], [1.2, 1.95, 1.4], [-0.3, 2.05, 1.2]]} color={C.paper} lineWidth={1.2} transparent opacity={0.5} />
      </>
    ),
    copy: [{ x: 6, y: 22, w: 24, title: "Global presence: 6 offices list", n: 6 }],
    motion: "Globe turns hub to hub; contrail lays each route; office pin glows as the plane passes; list item highlights in sync.",
  },
  {
    chapter: "Contact",
    title: "Plane unfolds into the form",
    vh: [1440, 1560],
    cam: { pos: [0, 0, 4.2], target: [0, 0, 0], fov: 38 },
    fog: [5, 14],
    scene: <Sheet w={1.26} h={1.78} position={[0.7, 0, 0]} />,
    copy: [
      { x: 6, y: 26, w: 30, title: "Contact: H2 + email + offices", n: 4 },
      { x: 51.3, y: 19.2, w: 24.5, h: 61.6, title: "Real <form> on the sheet", n: 2, kind: "form" },
    ],
    motion: "Plane glides in, lands flat, unfolds (folds in reverse) onto the form rect → swap to real form. Footer below.",
  },
];
