"use client";

// The sets of the story world, each placed at its SETS offset. Grey-box props from the storyboard,
// real photo bales in the yard. Things that appear inside a set use <Show>.
import { useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { RealBale, baleTextureUrls } from "@/bale/RealBale";
import { BALE_SIZE, GRADES, PYRAMID_ROWS, type GradeId } from "@/bale/grades";
import { baleHover, hoveredGrade } from "./baleTip";
import { scroll } from "./scroll";
import { GLOBE_POS, SETS, SHOW, type SetId } from "./world";
import { Stars, VoidDust, VoidGlow } from "./void";
import { canvasTex } from "./textures";
import { ImageGlobe } from "./imageGlobe";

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
    </At>
  );
}

/* ---------- warehouse dressing (user 12-25: "the background is very empty") ----------
 * Pallet racking along the back wall stocked with bales, floor stacks at the sides, a safety sign and empty
 * pallets (drums removed, user 12-25). Procedural + instanced; the bales reuse the pyramid's far textures (already loaded): nothing extra to download. */
const BACK_WALL_Z = -12; // WarehouseShell z
// racks stand clear in front of the wall columns (column front face at wall + 0.575), so no column pierces them
const RACK = { z: BACK_WALL_Z + 0.7 + 0.55, depth: 1.1, bay: 2.55, levels: [0.12, 1.72, 3.32], top: 4.9 };
const RACK_RUNS = [{ x0: -9.6, bays: 3 }, { x0: 8.0, bays: 2 }]; // left of the pyramid; right run starts well clear of it (user 12-25: keep behind the bales emptier)
const SHELF_GRADES: GradeId[] = ["occ", "mix", "ubc", "hws", "cbs", "ndlkc", "hogged", "cupstock", "cores"];
const BOX_FACES = ["side", "side", "top", "top", "front", "front"] as const; // BoxGeometry groups: +x −x +y −y +z −z
type Slot = { p: [number, number, number]; ry: number };

/** Bale positions: two per rack bay per level (a few left empty), plus two floor stacks at the sides. Grouped by grade. */
const BALE_SLOTS: Map<GradeId, Slot[]> = (() => {
  const by = new Map<GradeId, Slot[]>();
  const put = (g: GradeId, p: Slot["p"], ry: number) => (by.get(g) ?? by.set(g, []).get(g)!).push({ p, ry });
  const h = BALE_SIZE[1];
  let n = 0;
  for (const run of RACK_RUNS)
    for (let b = 0; b < run.bays; b++)
      RACK.levels.forEach((ly, l) => {
        for (let k = 0; k < 2; k++, n++) {
          if ((n * 7 + l) % 9 === 4) continue; // the odd empty slot reads as a working store
          const x = run.x0 + b * RACK.bay + 0.1 + 0.62 + k * 1.15;
          put(SHELF_GRADES[(n * 5 + b) % SHELF_GRADES.length], [x, ly + 0.1 + h / 2, RACK.z], (((n * 3) % 5) - 2) * 0.02);
        }
      });
  // floor stacks at the edges of the frame (2 high × 3 wide)
  for (const [x, z, g] of [[-9.2, -8.6, "occ"], [11.0, -8.2, "ndlkc"]] as const)
    for (let k = 0; k < 6; k++) put(g, [x + (k % 3) * 1.12, h / 2 + Math.floor(k / 3) * (h + 0.02), z], (((k * 3) % 5) - 2) * 0.03);
  return by;
})();

function BaleInstances({ g, slots }: { g: GradeId; slots: Slot[] }) {
  const tex = useTexture(baleTextureUrls(g, true), (loaded) => {
    for (const t of Array.isArray(loaded) ? loaded : [loaded]) if (!/_n\.webp$/.test(t.image?.src ?? "")) t.colorSpace = THREE.SRGBColorSpace;
  });
  const mats = useMemo(
    () => BOX_FACES.map((k, f) => new THREE.MeshStandardMaterial({
      map: tex[k], normalMap: tex[`${k}_n`], normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: GRADES[g].metal ? 0.42 : 0.9, metalness: GRADES[g].metal ? 0.55 : 0, color: f === 3 ? "#555" : "#fff",
    })),
    [tex, g],
  );
  const [w, h, d] = BALE_SIZE;
  return (
    <instancedMesh
      args={[undefined, undefined, slots.length]}
      material={mats}
      ref={(m) => {
        if (!m) return;
        const o = new THREE.Object3D();
        slots.forEach((s, k) => {
          o.position.set(...s.p);
          o.rotation.set(0, s.ry, 0);
          o.updateMatrix();
          m.setMatrixAt(k, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }}
    >
      <boxGeometry args={[w, h, d]} />
    </instancedMesh>
  );
}

/** Instanced unit boxes from {p, s} parts (racking steel, pallets): one draw per colour. */
function Parts({ parts, color, rough = 0.6, metal = 0 }: { parts: { p: [number, number, number]; s: [number, number, number] }[]; color: string; rough?: number; metal?: number }) {
  return (
    <instancedMesh
      args={[undefined, undefined, parts.length]}
      ref={(m) => {
        if (!m) return;
        const o = new THREE.Object3D();
        parts.forEach((pt, k) => {
          o.position.set(...pt.p);
          o.scale.set(...pt.s);
          o.updateMatrix();
          m.setMatrixAt(k, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }}
    >
      <boxGeometry />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
    </instancedMesh>
  );
}

const RACK_STEEL = (() => {
  const up: { p: [number, number, number]; s: [number, number, number] }[] = [];
  const beam: typeof up = [];
  const zf = RACK.z + RACK.depth / 2, zb = RACK.z - RACK.depth / 2;
  for (const run of RACK_RUNS) {
    const len = run.bays * RACK.bay;
    for (let b = 0; b <= run.bays; b++) {
      const x = run.x0 + b * RACK.bay;
      for (const z of [zf, zb]) up.push({ p: [x, RACK.top / 2, z], s: [0.09, RACK.top, 0.07] });
      for (let k = 0; k < 4; k++) up.push({ p: [x, 0.6 + k * 1.2, RACK.z], s: [0.04, 0.04, RACK.depth] }); // frame bracing
    }
    for (const y of [...RACK.levels, RACK.top - 0.1])
      for (const z of [zf, zb]) beam.push({ p: [run.x0 + len / 2, y, z], s: [len, 0.11, 0.05] });
  }
  return { up, beam };
})();

/** Empty pallet stacks on the floor, at the sides (clear of the pyramid and the crane's path). */
const FLOOR_PROPS = (() => {
  const wood: { p: [number, number, number]; s: [number, number, number] }[] = [];
  for (const [x, z, n] of [[-3.6, -6.8, 7], [-6.4, -3.2, 4]] as const)
    for (let k = 0; k < n; k++) {
      const y = k * 0.145;
      for (let b = 0; b < 5; b++) wood.push({ p: [x, y + 0.133, z - 0.45 + b * 0.225], s: [1.2, 0.022, 0.1] });
      for (const dz of [-0.45, 0, 0.45]) wood.push({ p: [x, y + 0.061, z + dz], s: [1.2, 0.1, 0.1] });
    }
  return wood;
})();
/** Bay placards + a forklift-zone safety sign. Canvas textures, built once. */
function Signs() {
  // (the navy "EXIM ROUTES" wall board above the racking was removed, user 12-25)
  const zone = canvasTex("whZone", 512, 512, (g) => {
    g.fillStyle = "#ffcc00"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#111";
    for (let i = -512; i < 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 0); g.lineTo(i - 480, 512); g.lineTo(i - 512, 512); g.fill(); }
    g.fillStyle = "#ffcc00"; g.fillRect(40, 40, 432, 432);
    g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 92px Arial, sans-serif"; g.fillText("CAUTION", 256, 150);
    g.font = "bold 64px Arial, sans-serif"; g.fillText("FORKLIFT", 256, 270); g.fillText("ZONE", 256, 350);
  });
  const placards = RACK_RUNS.flatMap((run, r) => Array.from({ length: run.bays }, (_, b) => ({
    x: run.x0 + (b + 0.5) * RACK.bay,
    t: canvasTex(`whBay${r}${b}`, 256, 128, (g) => {
      g.fillStyle = "#f0ece2"; g.fillRect(0, 0, 256, 128);
      g.fillStyle = "#13306b"; g.font = "bold 76px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(`${"AB"[r]}${b + 1}`, 128, 68);
    }),
  })));
  const zf = RACK.z + RACK.depth / 2 + 0.04;
  return (
    <group>
      {/* between the two rack runs, just left of the pyramid */}
      <mesh position={[-0.9, 2.2, BACK_WALL_Z + 0.62]}><planeGeometry args={[1.1, 1.1]} /><meshStandardMaterial map={zone} roughness={0.8} /></mesh>
      {placards.map((pl) => (
        <mesh key={pl.x} position={[pl.x, RACK.top - 0.1, zf]}><planeGeometry args={[0.6, 0.3]} /><meshStandardMaterial map={pl.t} roughness={0.8} /></mesh>
      ))}
    </group>
  );
}

function WarehouseDressing() {
  return (
    <group>
      <Parts parts={RACK_STEEL.up} color="#2b4f8f" rough={0.5} metal={0.3} />
      <Parts parts={RACK_STEEL.beam} color="#e0701a" rough={0.5} metal={0.2} />
      <Parts parts={FLOOR_PROPS} color="#a07a4f" rough={0.9} />
      {[...BALE_SLOTS].map(([g, slots]) => <BaleInstances key={g} g={g} slots={slots} />)}
      <Signs />
    </group>
  );
}

export function YardSet() {
  const pitchX = BALE_SIZE[0] + 0.05, pitchY = BALE_SIZE[1] + 0.02;
  return (
    <At set="yard">
      <WarehouseDressing />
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
        {/* user 12-25: the original site's cardboard globe artwork; no ERIS map → globe dot wrap any more */}
        <Show range={SHOW.globe}>
          <group position={GLOBE_POS}><ImageGlobe /></group>
          <Stars />
        </Show>
      </At>
    </>
  );
}
