"use client";

// The sets of the story world, each placed at its SETS offset. Grey-box props from the storyboard,
// real photo bales in the yard. Things that appear inside a set use <Show>.
import { useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { YardBackdrop } from "@/storyboard/props";
import { RealBale } from "@/bale/RealBale";
import { BALE_SIZE, PYRAMID_ROWS, type GradeId } from "@/bale/grades";
import { baleHover, hoveredGrade } from "./baleTip";
import { scroll } from "./scroll";
import { GLOBE_POS, SETS, SHOW, type SetId } from "./world";
import { Stars, VoidDust, VoidGlow } from "./void";
import { DotGlobe, GlobeExtras } from "./dotGlobe";

export function At({ set, children }: { set: SetId; children: ReactNode }) {
  return <group position={SETS[set]}>{children}</group>;
}

/** Visible while scroll is inside [from, to]; grows in over 8vh (placeholder for real motion in P3+). */
export function Show({ range, children }: { range: [number, number]; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  // Children mount only inside the range: drei <Html> ignores a hidden parent and would ghost.
  // State flips only at the range edges, never per frame.
  const [on, setOn] = useState(() => scroll.s >= range[0] && scroll.s <= range[1]);
  useFrame(() => {
    const s = scroll.s;
    const inside = s >= range[0] && s <= range[1];
    if (inside !== on) setOn(inside);
    const el = g.current;
    if (el && inside) el.scale.setScalar(Math.max(0.001, Math.min(1, (s - range[0]) / 8)));
  });
  return <group ref={g}>{on ? children : null}</group>;
}

/* ---------- warehouse shell (user 12-13: "too dark and dull … feel like a warehouse") ---------- */

/** Back wall with ribbed cladding, a skylight band and steel columns. Cheap: a few boxes, no shadows. */
function WarehouseShell({ x = 0, z = -12, width = 60, height = 11 }: { x?: number; z?: number; width?: number; height?: number }) {
  const ribs = Math.floor(width / 0.6);
  const cols = Array.from({ length: 9 }, (_, i) => (i - 4) * (width / 8));
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, height / 2, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color="#454c59" roughness={0.85} metalness={0.15} />
      </mesh>
      {/* cladding ribs */}
      <instancedMesh args={[undefined, undefined, ribs]} ref={(m) => {
        if (!m) return;
        const o = new THREE.Object3D();
        for (let i = 0; i < ribs; i++) { o.position.set(-width / 2 + i * 0.6, height * 0.42, 0.03); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
        m.instanceMatrix.needsUpdate = true;
      }}>
        <boxGeometry args={[0.07, height * 0.84, 0.06]} />
        <meshStandardMaterial color="#535a67" roughness={0.7} metalness={0.3} />
      </instancedMesh>
      {/* skylight band: soft daylight from high up */}
      <mesh position={[0, height - 1.1, 0.05]}>
        <planeGeometry args={[width, 1.3]} />
        <meshBasicMaterial color="#ffd9a8" toneMapped={false} fog={false} />
      </mesh>
      {cols.map((x) => (
        <mesh key={x} position={[x, height / 2, 0.35]}>
          <boxGeometry args={[0.45, height, 0.45]} />
          <meshStandardMaterial color="#2f3f63" roughness={0.6} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

/** Hover in the hero: the bale eases up a few cm while its grade tag shows (baleTip.tsx). */
function HoverLift({ grade, children }: { grade: GradeId; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    const to = hoveredGrade() === grade ? 0.06 : 0;
    g.current.position.y += (to - g.current.position.y) * (1 - Math.exp(-dt * 12));
  });
  return <group ref={g} {...baleHover(grade)}>{children}</group>;
}

/* ---------- yard: hero pyramid ---------- */

/** Walls + backdrop: no textures, so they render on the very first frame (outside Stage's Suspense). */
export function YardShell() {
  return (
    <At set="yard">
      <WarehouseShell x={2} width={24} /> {/* side wall x −10 … dock wall x 14 */}
      <YardBackdrop />
    </At>
  );
}

export function YardSet() {
  const pitchX = BALE_SIZE[0] + 0.05, pitchY = BALE_SIZE[1] + 0.02;
  return (
    <At set="yard">
      {/* suspends with the hero bale in Stage's one <Suspense>, so the whole pyramid appears at once */}
        <group position={[2.4, 0, 0]}>
          {PYRAMID_ROWS.flatMap((row, r) =>
            row.map((g, i, { length: n }) =>
              g === "swl" ? null : ( // the top bale is the hero actor
                <HoverLift key={g} grade={g}>
                  <RealBale
                    grade={g}
                    small
                    position={[(i - (n - 1) / 2) * pitchX, BALE_SIZE[1] / 2 + r * pitchY, 0]}
                    rotation={[0, ((r * 5 + i * 3) % 5 - 2) * 0.02, 0]}
                  />
                </HoverLift>
              ),
            ),
          )}
        </group>
    </At>
  );
}

/* ---------- the void: ERIS → dot globe (contact is a normal DOM section after the story) ---------- */


export function VoidSets() {
  return (
    <>
      <At set="void">
        {/* void atmosphere: cool backlight + drifting paper dust (contract → plane, contact) */}
        <Show range={[990, 9999]}>
          <VoidGlow />
          <VoidDust />
        </Show>
      </At>
      <At set="globe">
        <Show range={SHOW.globe}>
          <group position={GLOBE_POS}><DotGlobe /></group>
          <Stars />
        </Show>
        <Show range={SHOW.globeExtras}>
          <group position={GLOBE_POS}><GlobeExtras /></group>
        </Show>
      </At>
    </>
  );
}
