"use client";

// Overhead bridge crane in the warehouse: I-beam runways high on the walls, a yellow double-girder bridge
// that travels along x, a trolley (hoist drum + motor) along z, and a clamp that lifts the top bale off the
// pyramid. P4: detailed model, still procedural (no downloads); same motion as before (hookAt in world.ts).
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { scroll } from "./scroll";
import { DOCK, GRAB, RAILS_Z, RAIL_Y, WALL_X, hookAt } from "./world";

const YELLOW = "#e0a100";
const STEEL = "#2a2f3a";
const DARK = "#15181e";

/** Diagonal yellow/black hazard stripes, and a "SWL 10 T" capacity plate. Built once. */
let tex: { hazard: THREE.CanvasTexture; plate: THREE.CanvasTexture } | null = null;
function getTex() {
  if (tex) return tex;
  const mk = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const hazard = mk(128, 32, (g) => {
    g.fillStyle = YELLOW; g.fillRect(0, 0, 128, 32);
    g.fillStyle = "#16181c";
    for (let x = -32; x < 160; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); }
  });
  const plate = mk(256, 96, (g) => {
    g.fillStyle = "#16181c"; g.fillRect(0, 0, 256, 96);
    g.fillStyle = YELLOW; g.font = "bold 64px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("SWL 10 T", 128, 52);
  });
  tex = { hazard, plate };
  return tex;
}

const steel = (color = STEEL) => <meshStandardMaterial color={color} metalness={0.55} roughness={0.45} />;
const paint = <meshStandardMaterial color={YELLOW} roughness={0.5} metalness={0.15} />;

/** I-beam along z (web + two flanges), length `len`. */
function IBeam({ len, h = 0.45, w = 0.32 }: { len: number; h?: number; w?: number }) {
  return (
    <group>
      <mesh><boxGeometry args={[0.04, h - 0.06, len]} />{steel()}</mesh>
      <mesh position={[0, h / 2 - 0.03, 0]}><boxGeometry args={[w, 0.06, len]} />{steel()}</mesh>
      <mesh position={[0, -h / 2 + 0.03, 0]}><boxGeometry args={[w, 0.06, len]} />{steel()}</mesh>
    </group>
  );
}

export function OverheadCrane() {
  const bridge = useRef<THREE.Group>(null);
  const trolley = useRef<THREE.Group>(null);
  const cables = useRef<THREE.Group>(null);
  const block = useRef<THREE.Group>(null);
  const drum = useRef<THREE.Mesh>(null);
  const armA = useRef<THREE.Group>(null);
  const armB = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.MeshStandardMaterial>(null);
  const v = useRef([0, 0, 0, 0, 0]).current;
  const span = RAILS_Z[1] - RAILS_Z[0], midZ = (RAILS_Z[0] + RAILS_Z[1]) / 2;
  const runLen = DOCK.wallX - WALL_X, runMid = (DOCK.wallX + WALL_X) / 2;
  const { hazard, plate } = getTex();
  const brackets = useMemo(() => Array.from({ length: Math.floor(runLen / 4) + 1 }, (_, i) => WALL_X + 1 + i * 4), [runLen]);

  useFrame(() => {
    if (!bridge.current || !trolley.current || !cables.current || !block.current) return;
    hookAt(scroll.s, v);
    const [x, y, z, ry, open] = v;
    bridge.current.position.x = x;
    trolley.current.position.z = z;
    const top = RAIL_Y - 0.35, len = Math.max(0.1, top - (y + 0.42));
    cables.current.position.set(0, top - len / 2, z);
    cables.current.scale.y = len;
    block.current.position.set(0, y, z);
    block.current.rotation.y = ry;
    if (drum.current) drum.current.rotation.x = -len * 2.4; // drum turns as the rope pays out
    // clamp arms swing out from their hinge (open = 1) and hug the bale (half width 0.525) when closed
    const a = 0.06 + open * 0.32;
    armA.current?.rotation.set(0, 0, a);
    armB.current?.rotation.set(0, 0, -a);
    // amber beacon flashes while the crane carries the bale
    if (beacon.current) {
      const carrying = scroll.s > GRAB[0] - 10 && scroll.s < GRAB[1] + 10;
      beacon.current.emissiveIntensity = carrying ? 0.6 + 2.4 * Math.max(0, Math.sin(performance.now() / 140)) : 0.15;
    }
  });

  return (
    <group>
      {/* runways: I-beams on wall brackets along both long walls */}
      {RAILS_Z.map((rz) => (
        <group key={rz}>
          <group position={[runMid, RAIL_Y - 0.05, rz]} rotation={[0, Math.PI / 2, 0]}>
            <IBeam len={runLen} />
          </group>
          <mesh position={[runMid, RAIL_Y + 0.2, rz]}><boxGeometry args={[runLen, 0.05, 0.07]} />{steel(DARK)}</mesh>
          {brackets.map((bx) => (
            <mesh key={bx} position={[bx, RAIL_Y - 0.45, rz + (rz > midZ ? 0.25 : -0.25)]}>
              <boxGeometry args={[0.18, 0.4, 0.5]} />{steel()}
            </mesh>
          ))}
        </group>
      ))}

      <group ref={bridge}>
        {/* double box girders with stiffener ribs */}
        {[-0.42, 0.42].map((dx) => (
          <group key={dx}>
            <mesh position={[dx, RAIL_Y + 0.55, midZ]} castShadow>
              <boxGeometry args={[0.32, 0.75, span + 0.6]} />{paint}
            </mesh>
            {Array.from({ length: 9 }, (_, i) => (
              <mesh key={i} position={[dx + (dx > 0 ? 0.17 : -0.17), RAIL_Y + 0.55, RAILS_Z[0] + 0.6 + (i * (span - 1.2)) / 8]}>
                <boxGeometry args={[0.03, 0.7, 0.06]} />{paint}
              </mesh>
            ))}
          </group>
        ))}
        {/* capacity plates on both faces of the outer girders */}
        {[-0.59, 0.59].map((dx) => (
          <mesh key={dx} position={[dx, RAIL_Y + 0.55, midZ + 1.6]} rotation={[0, dx > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <planeGeometry args={[1.5, 0.56]} />
            <meshStandardMaterial map={plate} roughness={0.6} />
          </mesh>
        ))}
        {/* end trucks: hazard-striped, two wheels each on the rail */}
        {RAILS_Z.map((rz) => (
          <group key={rz} position={[0, RAIL_Y + 0.42, rz]}>
            <mesh castShadow>
              <boxGeometry args={[2.0, 0.42, 0.5]} />
              <meshStandardMaterial map={hazard} roughness={0.55} />
            </mesh>
            {[-0.7, 0.7].map((wx) => (
              <mesh key={wx} position={[wx, -0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.16, 0.16, 0.12, 16]} />{steel(DARK)}
              </mesh>
            ))}
            <mesh position={[1.08, 0, 0]}><boxGeometry args={[0.16, 0.3, 0.42]} />{steel(DARK)}</mesh>{/* buffer */}
            <mesh position={[-1.08, 0, 0]}><boxGeometry args={[0.16, 0.3, 0.42]} />{steel(DARK)}</mesh>
          </group>
        ))}

        {/* trolley: frame on the girders, hoist drum + motor + gearbox, amber beacon */}
        <group ref={trolley}>
          <group position={[0, RAIL_Y + 1.02, 0]}>
            <mesh castShadow><boxGeometry args={[1.25, 0.16, 1.2]} />{steel()}</mesh>
            <mesh ref={drum} position={[0, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 0.8, 20]} />{steel("#3a404c")}
            </mesh>
            <mesh position={[0.55, 0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.28, 0.28, 0.08, 20]} />{paint}
            </mesh>
            <mesh position={[-0.55, 0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.28, 0.28, 0.08, 20]} />{paint}
            </mesh>
            <mesh position={[0, 0.27, 0.46]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.15, 0.15, 0.6, 16]} />{steel("#4a5262")}
            </mesh>
            <mesh position={[0.4, 0.25, -0.44]}><boxGeometry args={[0.32, 0.34, 0.28]} />{paint}</mesh>
            <mesh position={[-0.45, 0.2, -0.45]}><cylinderGeometry args={[0.05, 0.06, 0.12, 10]} />
              <meshStandardMaterial ref={beacon} color="#ff9a1a" emissive="#ff8a00" emissiveIntensity={0.15} toneMapped={false} />
            </mesh>
          </group>
        </group>

        {/* four hoist ropes (scaled to the drop) */}
        <group ref={cables}>
          {[[-0.12, -0.08], [0.12, -0.08], [-0.12, 0.08], [0.12, 0.08]].map(([dx, dz]) => (
            <mesh key={`${dx},${dz}`} position={[dx, 0, dz]}>
              <cylinderGeometry args={[0.012, 0.012, 1, 6]} />
              <meshStandardMaterial color={DARK} metalness={0.6} roughness={0.35} />
            </mesh>
          ))}
        </group>

        {/* hook block: side plates + visible sheaves, spreader, hinged clamp arms with rubber pads */}
        <group ref={block}>
          <group position={[0, 0.34, 0]}>
            {[-0.17, 0.17].map((pz) => (
              <mesh key={pz} position={[0, 0, pz]} castShadow><boxGeometry args={[0.5, 0.36, 0.05]} />{paint}</mesh>
            ))}
            {[-0.12, 0.12].map((sx) => (
              <mesh key={sx} position={[sx, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.11, 0.11, 0.24, 18]} />{steel("#3a404c")}
              </mesh>
            ))}
            <mesh position={[0, -0.2, 0]}><boxGeometry args={[0.36, 0.06, 0.36]} />{steel()}</mesh>
          </group>
          <mesh position={[0, 0.06, 0]} castShadow><boxGeometry args={[1.55, 0.14, 0.24]} />{paint}</mesh>
          {/* hazard tips on the spreader ends */}
          {[-0.74, 0.74].map((tx) => (
            <mesh key={tx} position={[tx, 0.06, 0]}><boxGeometry args={[0.08, 0.145, 0.245]} />
              <meshStandardMaterial map={hazard} roughness={0.55} />
            </mesh>
          ))}
          {[
            { ref: armA, x: 0.6, s: 1 },
            { ref: armB, x: -0.6, s: -1 },
          ].map(({ ref, x, s }) => (
            <group key={x} ref={ref} position={[x, 0.02, 0]}>
              <mesh position={[0, -0.3, 0]} castShadow><boxGeometry args={[0.07, 0.62, 0.16]} />{steel()}</mesh>
              <mesh position={[-s * 0.04, -0.62, 0]} castShadow><boxGeometry args={[0.06, 0.32, 0.56]} />{steel()}</mesh>
              <mesh position={[-s * 0.075, -0.62, 0]}><boxGeometry args={[0.02, 0.3, 0.52]} />
                <meshStandardMaterial color="#111" roughness={0.95} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.2, 12]} />{steel(DARK)}</mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
