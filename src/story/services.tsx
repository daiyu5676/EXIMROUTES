"use client";

// Services + voyage, one continuous world (world coords): the warehouse's dock door opens onto the
// quay; a forklift carries the bale into our container; the quay crane puts it on the ship; the ship
// runs down the coast to the destination port, whose crane sets the container on the dock.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { C } from "@/storyboard/props";
import { scroll } from "./scroll";
import { CARGO, cargoEndTex, cargoSideTex, foamTex, heroDoorTex, heroSideTex, ribTex, seaNormalTex, shipNameTex } from "./textures";
import {
  DEST_Z, DOCK, FORKLIFT, SEALED_AT, SHIP, STACK, containerAt, spline, stackPos, type V3,
} from "./world";

const CONCRETE = "#5d5b57";
const CLAD = "#454c59";
const CRANE_BLUE = "#1b4ba8";
const L = 6.06, H = 2.59, W = 2.44; // 20ft container

/* ---------- ground: warehouse floor, quays, coast ---------- */

function Slab({ x0, x1, z0, z1, color = CONCRETE, top = 0, depth = 3 }: { x0: number; x1: number; z0: number; z1: number; color?: string; top?: number; depth?: number }) {
  return (
    <mesh position={[(x0 + x1) / 2, top - depth / 2, (z0 + z1) / 2]} receiveShadow>
      <boxGeometry args={[x1 - x0, depth, z1 - z0]} />
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
  );
}

/* ---------- P3: worn concrete warehouse floor (user 12-13) ---------- */

/** Procedural 8 m concrete tile: blotches, scuffs and tyre marks; alpha = shine (lower roughness). Built once. */
let floorTex: { map: THREE.CanvasTexture; rough: THREE.CanvasTexture } | null = null;
function getFloorTex() {
  if (floorTex) return floorTex;
  const N = 512, rnd = mulberry(7);
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = N; return c; };
  const a = mk(), r = mk(), g = a.getContext("2d")!, h = r.getContext("2d")!;
  g.fillStyle = "#7a6a5a"; g.fillRect(0, 0, N, N);
  h.fillStyle = "#e6e6e6"; h.fillRect(0, 0, N, N);
  const blot = (ctx: CanvasRenderingContext2D, col: string, n: number, rmin: number, rmax: number) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * N, y = rnd() * N, rad = rmin + rnd() * (rmax - rmin);
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { // wrap so the tile repeats seamlessly
        const gr = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr; ctx.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      }
    }
  };
  blot(g, "rgba(40,30,22,0.18)", 40, 20, 90);   // stains
  blot(g, "rgba(170,150,125,0.12)", 30, 30, 110); // dusty patches
  blot(h, "rgba(110,110,110,0.5)", 18, 30, 90);  // polished/worn = shinier
  g.strokeStyle = "rgba(25,20,15,0.22)"; g.lineCap = "round";
  for (let i = 0; i < 26; i++) { // scuffs + tyre arcs
    g.lineWidth = 1 + rnd() * 3;
    g.beginPath();
    const x = rnd() * N, y = rnd() * N, len = 30 + rnd() * 120, ang = rnd() * Math.PI;
    g.arc(x, y, len, ang, ang + 0.4 + rnd() * 0.6);
    g.stroke();
  }
  g.strokeStyle = "rgba(30,24,18,0.35)"; g.lineWidth = 2; // saw-cut joints at the tile edges (every 4 m)
  g.strokeRect(0, 0, N, N); g.beginPath(); g.moveTo(N / 2, 0); g.lineTo(N / 2, N); g.moveTo(0, N / 2); g.lineTo(N, N / 2); g.stroke();
  const map = new THREE.CanvasTexture(a), rough = new THREE.CanvasTexture(r);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, rough]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  floorTex = { map, rough };
  return floorTex;
}
function mulberry(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const PAINT = "#d9a520";
/** Warehouse floor: worn concrete + painted storage bay around the pyramid and the forklift lane to the dock. */
function WarehouseFloor() {
  const { map, rough } = getFloorTex();
  const x0 = -35, x1 = DOCK.wallX, z0 = -40, z1 = 45, w = x1 - x0, d = z1 - z0;
  const [m, r] = useMemo(() => {
    const mm = map.clone(), rr = rough.clone();
    mm.repeat.set(w / 8, d / 8); rr.repeat.set(w / 8, d / 8);
    mm.needsUpdate = rr.needsUpdate = true;
    return [mm, rr];
  }, [map, rough, w, d]);
  const line = (x: number, z: number, lx: number, lz: number) => (
    <mesh key={`${x},${z},${lx}`} position={[x, 0.006, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[lx, lz]} />
      <meshStandardMaterial color={PAINT} roughness={0.7} transparent opacity={0.55} />
    </mesh>
  );
  const bx = 2.4, bz = 0, bw = 7.4, bd = 3.4, t = 0.045; // bay around the pyramid; line width (m), was 0.1 (user 12-25: too broad)
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, 0.003, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={m} roughnessMap={r} roughness={0.9} metalness={0.05} color="#9a8676" />
      </mesh>
      {line(bx, bz - bd / 2, bw, t)}{line(bx, bz + bd / 2, bw, t)}
      {line(bx - bw / 2, bz, t, bd)}{line(bx + bw / 2, bz, t, bd)}
      {line(-0.5, 2.6, 29, t)}{line(-0.5, 11.2, 29, t)} {/* forklift lane to the dock door */}
    </group>
  );
}

/** Low buildings along the coast: parallax reference while sailing. One instanced draw. */
function Coast() {
  const n = 46;
  const boxes = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (let i = 0; i < n; i++) {
      const z = 30 - i * 10.5 + Math.sin(i * 3.1) * 3;
      const w = 6 + ((i * 7) % 5) * 2, h = 4 + ((i * 11) % 7) * 2.2, d = 5 + ((i * 5) % 4) * 2;
      out.push({ p: [-6 - ((i * 13) % 5) * 7, h / 2, z - 30], s: [w, h, d] });
    }
    return out.filter((b) => b.p[2] < -24 && b.p[2] > DEST_Z + 40); // between the two ports
  }, []);
  return (
    <instancedMesh
      args={[undefined, undefined, boxes.length]}
      ref={(m) => {
        if (!m) return;
        const o = new THREE.Object3D();
        boxes.forEach((b, i) => {
          o.position.set(...b.p);
          o.scale.set(...b.s);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }}
    >
      <boxGeometry />
      <meshStandardMaterial color="#58606e" roughness={0.9} />
    </instancedMesh>
  );
}

/** Sea that follows the camera (snapped), so it never runs out. P5: drifting normal-mapped swell + glints. */
function Sea() {
  const m = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const normal = useMemo(() => {
    const t = seaNormalTex().clone();
    t.repeat.set(140, 140); // 10 m tiles over the 1400 m plane
    t.needsUpdate = true;
    return t;
  }, []);
  useFrame(({ camera }) => {
    if (!m.current) return;
    m.current.visible = scroll.s < 998; // it follows the camera: never into the void / globe acts
    m.current.position.set(Math.round(camera.position.x / 40) * 40, DOCK.water, Math.round(camera.position.z / 40) * 40);
    const t = performance.now() / 1000;
    normal.offset.set(t * 0.006, t * 0.011); // swell drifts on the clock
  });
  return (
    <mesh ref={m} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[1400, 1400]} />
      <meshStandardMaterial ref={mat} color="#173049" roughness={0.22} metalness={0.3}
        normalMap={normal} normalScale={new THREE.Vector2(0.55, 0.55)} />
    </mesh>
  );
}

/** Warehouse right wall with the dock door (z doorZ, height doorH). */
function DockWall() {
  const [z0, z1] = DOCK.doorZ;
  const x = DOCK.wallX, h = 11, t = 0.3;
  const parts: { p: V3; s: V3 }[] = [
    { p: [x, h / 2, (-12 + z0) / 2], s: [t, h, z0 + 12] },
    { p: [x, h / 2, (z1 + 16) / 2], s: [t, h, 16 - z1] },
    { p: [x, (DOCK.doorH + h) / 2, (z0 + z1) / 2], s: [t, h - DOCK.doorH, z1 - z0] },
  ];
  return (
    <group>
      {parts.map((b, i) => (
        <mesh key={i} position={b.p} receiveShadow>
          <boxGeometry args={b.s} />
          <meshStandardMaterial color={CLAD} roughness={0.85} metalness={0.15} />
        </mesh>
      ))}
      {/* rolled-up door drum + marigold door frame */}
      <mesh position={[x - 0.3, DOCK.doorH + 0.35, (z0 + z1) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.35, 0.35, z1 - z0, 16]} />
        <meshStandardMaterial color="#3a4150" metalness={0.5} roughness={0.5} />
      </mesh>
      {[z0, z1].map((z) => (
        <mesh key={z} position={[x - 0.2, DOCK.doorH / 2, z]}>
          <boxGeometry args={[0.12, DOCK.doorH, 0.2]} />
          <meshStandardMaterial color={C.marigold} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- forklift ---------- */

function Forklift() {
  const g = useRef<THREE.Group>(null);
  const forks = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.MeshStandardMaterial>(null);
  const v = useRef([0, 0, 0, 0]).current;
  useFrame(() => {
    if (!g.current || !forks.current) return;
    const s = scroll.s;
    g.current.visible = s > 540 && s < 760;
    if (!g.current.visible) return;
    spline(FORKLIFT, s, v);
    g.current.position.set(v[0], 0, v[1]);
    g.current.rotation.y = v[2];
    forks.current.position.y = v[3];
    if (beacon.current) beacon.current.emissiveIntensity = 0.5 + 2.5 * Math.max(0, Math.sin(performance.now() / 160));
  });
  const YEL = "#d99a00", BLK = "#1d2129", STL = "#9aa1ad";
  const paint = <meshStandardMaterial color={YEL} roughness={0.5} metalness={0.1} />;
  const black = <meshStandardMaterial color={BLK} roughness={0.6} metalness={0.3} />;
  return (
    <group ref={g}>
      {/* chassis + engine hood + rounded counterweight with hazard stripe */}
      <mesh position={[0.05, 0.55, 0]} castShadow><boxGeometry args={[1.7, 0.5, 1.12]} />{paint}</mesh>
      <mesh position={[-0.35, 0.92, 0]} castShadow><boxGeometry args={[0.8, 0.28, 1.05]} />{paint}</mesh>
      <mesh position={[-0.82, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.48, 0.48, 1.1, 24, 1, false, Math.PI / 2, Math.PI]} />{black}
      </mesh>
      <mesh position={[-0.82, 0.38, 0]}><boxGeometry args={[0.2, 0.12, 1.12]} /><meshStandardMaterial color="#e8b400" /></mesh>
      {/* seat + steering wheel + dash */}
      <mesh position={[-0.25, 1.15, 0]}><boxGeometry args={[0.42, 0.12, 0.5]} />{black}</mesh>
      <mesh position={[-0.42, 1.38, 0]}><boxGeometry args={[0.1, 0.42, 0.5]} />{black}</mesh>
      <mesh position={[0.32, 1.2, 0]} rotation={[0, 0, 0.9]}><cylinderGeometry args={[0.03, 0.03, 0.5, 8]} />{black}</mesh>
      <mesh position={[0.2, 1.42, 0]} rotation={[0, 0, 0.9 - Math.PI / 2]}><torusGeometry args={[0.15, 0.02, 6, 20]} />{black}</mesh>
      {/* overhead guard: 4 posts + slatted roof */}
      {[-0.48, 0.48].flatMap((z) =>
        [-0.6, 0.48].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 1.62, z]}><boxGeometry args={[0.07, 1.25, 0.07]} />{black}</mesh>
        )),
      )}
      {[-0.4, -0.2, 0, 0.2, 0.4].map((z) => (
        <mesh key={z} position={[-0.06, 2.26, z]}><boxGeometry args={[1.18, 0.05, 0.07]} />{black}</mesh>
      ))}
      <mesh position={[-0.06, 2.26, 0]}><boxGeometry args={[1.2, 0.04, 1.02]} /><meshStandardMaterial color={BLK} transparent opacity={0.35} /></mesh>
      {/* amber beacon + headlights */}
      <mesh position={[-0.5, 2.35, 0.4]}><cylinderGeometry args={[0.06, 0.07, 0.12, 12]} />
        <meshStandardMaterial ref={beacon} color="#ff9a1a" emissive="#ff8a00" toneMapped={false} />
      </mesh>
      {[-0.4, 0.4].map((z) => (
        <mesh key={z} position={[0.52, 2.18, z]}><boxGeometry args={[0.06, 0.1, 0.14]} />
          <meshStandardMaterial color="#fff6dd" emissive="#fff1c4" emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
      ))}
      {/* mast: outer + inner channels, tilt cylinder, chain */}
      {[-0.36, 0.36].map((z) => (
        <group key={z}>
          <mesh position={[0.95, 1.35, z]} castShadow><boxGeometry args={[0.12, 2.7, 0.1]} />{black}</mesh>
          <mesh position={[0.98, 1.6, z * 0.78]}><boxGeometry args={[0.08, 2.4, 0.08]} />{black}</mesh>
          <mesh position={[0.62, 1.0, z]} rotation={[0, 0, -0.5]}><cylinderGeometry args={[0.04, 0.04, 0.6, 8]} />
            <meshStandardMaterial color={STL} metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.92, 1.4, 0]}><cylinderGeometry args={[0.05, 0.05, 2.4, 10]} />
        <meshStandardMaterial color={STL} metalness={0.8} roughness={0.25} />
      </mesh>
      {[-0.7, 0.4, 1.4, 2.4].map((y) => (
        <mesh key={y} position={[0.98, 0.3 + y * 0.6, 0]}><boxGeometry args={[0.1, 0.06, 0.78]} />{black}</mesh>
      ))}
      {/* carriage + backrest + forks (y = lift) */}
      <group ref={forks}>
        <mesh position={[1.07, 0.45, 0]}><boxGeometry args={[0.08, 0.7, 1.0]} />{black}</mesh>
        {[-0.4, -0.2, 0, 0.2, 0.4].map((z) => (
          <mesh key={z} position={[1.08, 1.05, z]}><boxGeometry args={[0.04, 0.6, 0.04]} />{black}</mesh>
        ))}
        <mesh position={[1.08, 1.35, 0]}><boxGeometry args={[0.05, 0.05, 1.0]} />{black}</mesh>
        {[-0.3, 0.3].map((z) => (
          <group key={z}>
            <mesh position={[1.65, 0.07, z]} castShadow><boxGeometry args={[1.2, 0.05, 0.12]} />
              <meshStandardMaterial color={STL} metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[1.1, 0.35, z]}><boxGeometry args={[0.05, 0.6, 0.12]} />
              <meshStandardMaterial color={STL} metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>
      {/* wheels: tyre + yellow hub; drive wheels bigger at the front */}
      {[[0.55, 0.32], [-0.6, 0.26]].flatMap(([x, r]) =>
        [-0.62, 0.62].map((z) => (
          <group key={`${x}${z}`} position={[x, r, z]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh><cylinderGeometry args={[r, r, 0.24, 22]} /><meshStandardMaterial color="#141a26" roughness={0.95} /></mesh>
            <mesh><cylinderGeometry args={[r * 0.5, r * 0.5, 0.25, 14]} />{paint}</mesh>
          </group>
        )),
      )}
    </group>
  );
}

/* ---------- our container ---------- */

function HeroContainer() {
  const g = useRef<THREE.Group>(null);
  const doorL = useRef<THREE.Group>(null);
  const doorR = useRef<THREE.Group>(null);
  const seal = useRef<THREE.Mesh>(null);
  const v = useRef([0, 0, 0, 0, 0]).current;
  useFrame(() => {
    if (!g.current) return;
    const s = scroll.s;
    containerAt(s, v);
    g.current.position.set(v[0], v[1], v[2]);
    g.current.rotation.y = v[4];
    const a = v[3] * Math.PI * 0.55; // doors swing out toward −x
    if (doorL.current) doorL.current.rotation.y = a;
    if (doorR.current) doorR.current.rotation.y = -a;
    if (seal.current) {
      const k = THREE.MathUtils.clamp((s - SEALED_AT) / 4, 0, 1) * (v[3] < 0.05 ? 1 : 0);
      seal.current.scale.setScalar(Math.max(0.001, k));
    }
  });
  // P5: ours is navy with EXIM ROUTES + a marigold band, so it reads in any stack (was plain rust)
  const NAVY = "#13306b";
  const side = heroSideTex(), door = heroDoorTex();
  const body = <meshStandardMaterial color={NAVY} roughness={0.6} metalness={0.3} side={THREE.DoubleSide} />;
  const rail = <meshStandardMaterial color="#0d1f45" roughness={0.6} metalness={0.4} />;
  return (
    <group ref={g}>
      {/* shell: roof, floor, front end (inside faces dark navy) */}
      <mesh position={[0, H, 0]} castShadow receiveShadow><boxGeometry args={[L, 0.05, W]} />{body}</mesh>
      <mesh position={[0, 0.03, 0]} receiveShadow><boxGeometry args={[L, 0.06, W]} /><meshStandardMaterial color="#5a4632" roughness={0.9} /></mesh>
      <mesh position={[L / 2, H / 2, 0]} castShadow><boxGeometry args={[0.05, H, W]} />{body}</mesh>
      {/* long sides: textured (ribs, logo, band) outside, plain navy inside */}
      {[-1, 1].map((sz) => (
        <group key={sz}>
          <mesh position={[0, H / 2, (sz * W) / 2]} castShadow receiveShadow><boxGeometry args={[L, H, 0.04]} />{body}</mesh>
          <mesh position={[0, H / 2, sz * (W / 2 + 0.025)]} rotation={[0, sz > 0 ? 0 : Math.PI, 0]}>
            <planeGeometry args={[L, H]} />
            <meshStandardMaterial map={side} roughness={0.55} metalness={0.3} />
          </mesh>
        </group>
      ))}
      {/* corner posts + top/bottom rails + corner castings */}
      {[-L / 2, L / 2].flatMap((x) => [-W / 2, W / 2].map((z) => (
        <group key={`${x}${z}`}>
          <mesh position={[x, H / 2, z]}><boxGeometry args={[0.16, H, 0.16]} />{rail}</mesh>
          {[0.08, H - 0.08].map((y) => (
            <mesh key={y} position={[x, y, z]}><boxGeometry args={[0.2, 0.16, 0.2]} /><meshStandardMaterial color="#2a2f3a" /></mesh>
          ))}
        </group>
      )))}
      {[0.06, H - 0.06].flatMap((y) => [-W / 2, W / 2].map((z) => (
        <mesh key={`${y}${z}`} position={[0, y, z]}><boxGeometry args={[L, 0.12, 0.1]} />{rail}</mesh>
      )))}
      {/* doors: textured face, 2 lock rods each with handles */}
      {[
        { ref: doorL, s: 1 },
        { ref: doorR, s: -1 },
      ].map(({ ref, s }) => (
        <group key={s} ref={ref} position={[-L / 2, H / 2, (s * W) / 2]}>
          <mesh position={[-0.02, 0, (-s * W) / 4]}><boxGeometry args={[0.05, H - 0.1, W / 2]} />{body}</mesh>
          <mesh position={[-0.05, 0, (-s * W) / 4]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[W / 2, H - 0.1]} />
            <meshStandardMaterial map={door} roughness={0.55} metalness={0.3} />
          </mesh>
          {[0.3, 0.8].map((f) => (
            <group key={f}>
              <mesh position={[-0.09, 0, -s * f * (W / 2)]}><cylinderGeometry args={[0.022, 0.022, H - 0.15, 8]} />
                <meshStandardMaterial color="#b9bec8" metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[-0.12, -0.15, -s * f * (W / 2) + s * 0.08]}><boxGeometry args={[0.04, 0.04, 0.2]} />
                <meshStandardMaterial color="#b9bec8" metalness={0.8} roughness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <mesh ref={seal} position={[-L / 2 - 0.1, H * 0.45, 0]}>
        <boxGeometry args={[0.04, 0.22, 0.12]} />
        <meshStandardMaterial color={C.marigold} emissive={C.marigold} emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

/* ---------- quay crane (boom along +x over the water) ---------- */

function QuayCrane({ z, active }: { z: number; active: [number, number] }) {
  const trolley = useRef<THREE.Group>(null);
  const cable = useRef<THREE.Mesh>(null);
  const v = useRef([0, 0, 0, 0, 0]).current;
  const TOP = 26.4;
  useFrame(() => {
    if (!trolley.current || !cable.current) return;
    const s = scroll.s;
    const on = s >= active[0] && s <= active[1];
    let x = 42, top = TOP - 3, ry = 0;
    if (on) {
      containerAt(s, v);
      x = v[0];
      top = v[1] + H + 0.25;
      ry = v[4];
    }
    trolley.current.position.x = x;
    const len = Math.max(0.2, TOP - top);
    cable.current.scale.y = len;
    cable.current.position.set(0, -len / 2, 0);
    // spreader rides at the cable end
    const spreader = trolley.current.children[2];
    if (spreader) {
      spreader.position.y = -len;
      spreader.rotation.y = ry; // turns with the box (fore-aft on the ship)
    }
  });
  const legs: V3[] = [[37, 0, z - 7], [37, 0, z + 7], [45, 0, z - 7], [45, 0, z + 7]];
  const blue = <meshStandardMaterial color={CRANE_BLUE} roughness={0.55} metalness={0.35} />;
  const brace = (a: V3, b: V3, k: string, r = 0.16) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return (
      <mesh key={k} position={A.clone().addScaledVector(d, 0.5).toArray()} quaternion={q}>
        <cylinderGeometry args={[r, r, d.length(), 8]} />{blue}
      </mesh>
    );
  };
  const APEX: V3 = [41, 38, z];
  return (
    <group>
      {legs.map((p, i) => (
        <mesh key={i} position={[p[0], 13.5, p[2]]} castShadow><boxGeometry args={[0.9, 27, 0.9]} />{blue}</mesh>
      ))}
      {/* sill beams at the base (with bogies) + portal beams + X-bracing between leg pairs */}
      {[z - 7, z + 7].map((bz) => (
        <group key={bz}>
          <mesh position={[41, 0.6, bz]}><boxGeometry args={[10.5, 1.2, 1.1]} />{blue}</mesh>
          {[36.2, 45.8].map((bx) => (
            <mesh key={bx} position={[bx, 0.35, bz]}><boxGeometry args={[1.8, 0.7, 1.5]} /><meshStandardMaterial color="#2a2f3a" /></mesh>
          ))}
          <mesh position={[41, 6, bz]}><boxGeometry args={[9, 0.7, 0.7]} />{blue}</mesh>
          {brace([37, 6.5, bz], [45, 26.5, bz], `x1${bz}`)}
          {brace([45, 6.5, bz], [37, 26.5, bz], `x2${bz}`)}
          {brace([37, 27, bz], APEX, `a1${bz}`, 0.3)}
          {brace([45, 27, bz], APEX, `a2${bz}`, 0.3)}
        </group>
      ))}
      {[37, 45].map((bx) => (
        <group key={bx}>{brace([bx, 7, z - 7], [bx, 25, z + 7], `y${bx}`)}</group>
      ))}
      {/* boom girders + back girders + apex tie */}
      {[z - 1.9, z + 1.9].map((bz) => (
        <mesh key={bz} position={[52, 27.5, bz]} castShadow><boxGeometry args={[66, 1.2, 0.9]} />{blue}</mesh>
      ))}
      {[z - 7, z + 7].map((bz) => (
        <mesh key={bz} position={[41, 27.5, bz]}><boxGeometry args={[9, 1.2, 0.9]} />{blue}</mesh>
      ))}
      <mesh position={[APEX[0], APEX[1], z]}><boxGeometry args={[1.4, 1.2, 4.6]} />{blue}</mesh>
      {/* forestays to the boom tip + backstays to the machinery end (thin cables) */}
      {[z - 1.9, z + 1.9].map((bz) => (
        <group key={`st${bz}`}>
          {brace([41, 38, bz], [84, 28, bz], `f${bz}`, 0.07)}
          {brace([41, 38, bz], [64, 28, bz], `g${bz}`, 0.07)}
          {brace([41, 38, bz], [22, 28, bz], `b${bz}`, 0.07)}
        </group>
      ))}
      {/* machinery house on the back reach + operator cab under the trolley path */}
      <mesh position={[26, 29.6, z]} castShadow><boxGeometry args={[8, 3.2, 5.2]} /><meshStandardMaterial color="#e8e2d4" roughness={0.7} /></mesh>
      <mesh position={[26, 31.3, z]}><boxGeometry args={[8.2, 0.2, 5.4]} />{blue}</mesh>
      {/* warning lights on the boom tip + apex */}
      {[[85, 28.3, z], [41, 38.8, z]].map((p, i) => (
        <mesh key={i} position={p as V3}><sphereGeometry args={[0.25, 10, 8]} />
          <meshStandardMaterial color="#ff4d3a" emissive="#ff2a14" emissiveIntensity={2} toneMapped={false} />
        </mesh>
      ))}
      <group ref={trolley} position={[42, TOP, z]}>
        <mesh>
          <boxGeometry args={[3, 1, 3]} />
          <meshStandardMaterial color={C.marigold} roughness={0.5} />
        </mesh>
        <mesh ref={cable}>
          <boxGeometry args={[0.06, 1, 0.06]} />
          <meshStandardMaterial color="#20242c" />
        </mesh>
        {/* spreader: frame + twistlock corners + hazard-tip ends */}
        <group>
          <mesh><boxGeometry args={[L, 0.22, 0.5]} /><meshStandardMaterial color={C.marigold} roughness={0.5} /></mesh>
          {[-L / 2 + 0.15, L / 2 - 0.15].map((x) => (
            <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.3, 0.24, W]} /><meshStandardMaterial color={C.marigold} roughness={0.5} /></mesh>
          ))}
          <mesh position={[0, 0.25, 0]}><boxGeometry args={[1.4, 0.4, 1.2]} /><meshStandardMaterial color="#2a2f3a" /></mesh>
        </group>
        <mesh position={[0, -1.4, -2.2]}><boxGeometry args={[1.6, 1.6, 1.4]} />
          <meshStandardMaterial color="#e8e2d4" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- the ship ---------- */


/** Container ship, long axis x (bow +x): tidy 3-tier deck stack with one empty top slot for ours.
 *  P5: ribbed boxes, lashing bridges, deck rail, bridge windows (lit at night), funnel with marigold band, name. */
function CargoShip() {
  const boxes = useMemo(() => {
    const out: V3[] = [];
    for (let b = 0; b < STACK.bays; b++)
      for (let r = 0; r < STACK.rows; r++)
        for (let t = 0; t < STACK.tiers; t++) {
          if (b === STACK.slot.bay && r === STACK.slot.row && t === STACK.tiers - 1) continue; // our slot
          const p = stackPos(b, r, t);
          out.push([p[0], p[1] + H / 2, p[2]]);
        }
    return out;
  }, []);
  const bays = useMemo(() => Array.from({ length: STACK.bays + 1 }, (_, b) => stackPos(b, 0, 0)[0] - L / 2 - 0.15), []);
  const deckY = stackPos(0, 0, 0)[1];
  const name = shipNameTex();
  const win = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    // windows glow after dusk (SKY: dusk ~820, night 850–905)
    if (win.current) win.current.emissiveIntensity = THREE.MathUtils.smoothstep(scroll.s, 815, 850) * 1.6;
  });
  return (
    <group>
      {/* hull: dark navy topsides, red antifouling at the waterline, pointed bow, raked stern */}
      <mesh position={[0, 3, 0]} castShadow receiveShadow><boxGeometry args={[100, 6, 12]} /><meshStandardMaterial color="#1c2538" roughness={0.75} /></mesh>
      <mesh position={[0, 0.6, 0]}><boxGeometry args={[100.2, 1.2, 12.2]} /><meshStandardMaterial color="#7a2b2b" roughness={0.8} /></mesh>
      <mesh position={[52, 3.5, 0]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[8.5, 5, 8.5]} /><meshStandardMaterial color="#1c2538" /></mesh>
      <mesh position={[0, 6.05, 0]}><boxGeometry args={[100, 0.1, 12]} /><meshStandardMaterial color="#5a2626" roughness={0.9} /></mesh>
      {/* white sheer line + deck rail */}
      {[-6.05, 6.05].map((z) => (
        <group key={z}>
          <mesh position={[0, 5.4, z]}><boxGeometry args={[100, 0.18, 0.04]} /><meshStandardMaterial color="#d9d4c7" /></mesh>
          <mesh position={[0, 6.6, z * 0.98]}><boxGeometry args={[100, 0.05, 0.05]} /><meshStandardMaterial color="#d9d4c7" /></mesh>
          <mesh position={[-20, 3.6, z + Math.sign(z) * 0.03]} rotation={[0, z > 0 ? 0 : Math.PI, 0]}>
            <planeGeometry args={[18, 2.25]} /><meshBasicMaterial map={name} transparent toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* lashing bridges between bays */}
      {bays.map((x) => (
        <mesh key={x} position={[x, deckY + 1.6, 0]}><boxGeometry args={[0.2, 3.2, 11.4]} /><meshStandardMaterial color="#c9c2b2" roughness={0.8} /></mesh>
      ))}
      {/* accommodation block with bridge wings + window band, funnel behind */}
      <mesh position={[-42, 13, 0]} castShadow><boxGeometry args={[8, 14, 11]} /><meshStandardMaterial color="#d9d4c7" roughness={0.7} /></mesh>
      <mesh position={[-42, 18.4, 0]}><boxGeometry args={[8.4, 1.2, 15]} /><meshStandardMaterial color="#20242c" /></mesh>
      <mesh position={[-37.95, 18.4, 0]}><boxGeometry args={[0.1, 0.9, 14.6]} />
        <meshStandardMaterial ref={win} color="#2b3a52" emissive="#ffcf8a" emissiveIntensity={0} roughness={0.2} metalness={0.5} toneMapped={false} />
      </mesh>
      {[9, 12, 15].map((y) => (
        <mesh key={y} position={[-37.98, y, 0]}><boxGeometry args={[0.06, 0.5, 9.5]} /><meshStandardMaterial color="#2b3a52" roughness={0.3} metalness={0.4} /></mesh>
      ))}
      <mesh position={[-46.5, 21, 0]} castShadow><cylinderGeometry args={[1.3, 1.6, 6, 18]} /><meshStandardMaterial color="#13306b" roughness={0.6} /></mesh>
      <mesh position={[-46.5, 22.6, 0]}><cylinderGeometry args={[1.32, 1.36, 1, 18]} /><meshStandardMaterial color={C.marigold} roughness={0.5} /></mesh>
      <mesh position={[-46.5, 24.05, 0]}><cylinderGeometry args={[1.25, 1.3, 0.2, 18]} /><meshStandardMaterial color="#111" /></mesh>
      {/* mast + nav lights */}
      <mesh position={[-42, 22, 0]}><cylinderGeometry args={[0.12, 0.15, 6, 8]} /><meshStandardMaterial color="#d9d4c7" /></mesh>
      <mesh position={[-42, 25, 0]}><sphereGeometry args={[0.2, 8, 6]} /><meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={1.5} toneMapped={false} /></mesh>
      <mesh position={[51, 8.6, 0]}><cylinderGeometry args={[0.1, 0.12, 4, 8]} /><meshStandardMaterial color="#d9d4c7" /></mesh>
      <LabelledBoxes boxes={boxes} size={[L - 0.04, H - 0.03, W - 0.04]} cast />
    </group>
  );
}

/** Speed (m per vh) of the ship along its path: drives the wake. */
const shipSpeed = (s: number, a: number[], b: number[]) => {
  spline(SHIP, s - 1, a);
  spline(SHIP, s + 1, b);
  return Math.hypot(b[0] - a[0], b[2] - a[2]) / 2;
};

function SailingShip() {
  const g = useRef<THREE.Group>(null);
  const wake = useRef<THREE.MeshBasicMaterial>(null);
  const bow = useRef<THREE.MeshBasicMaterial>(null);
  const v = useRef([0, 0, 0, 0]).current;
  const tmp = useRef([[0, 0, 0, 0], [0, 0, 0, 0]]).current;
  const foam = foamTex();
  useFrame(() => {
    if (!g.current) return;
    spline(SHIP, scroll.s, v);
    g.current.position.set(v[0], v[1], v[2]);
    g.current.rotation.set(v[3], Math.PI / 2, 0, "YXZ"); // bow toward −z; v[3] = gentle roll
    const k = THREE.MathUtils.clamp(shipSpeed(scroll.s, tmp[0], tmp[1]) / 2.2, 0, 1);
    if (wake.current) wake.current.opacity = 0.75 * k;
    if (bow.current) bow.current.opacity = 0.9 * k;
  });
  return (
    <group ref={g}>
      <CargoShip />
      {/* wake fans out behind the stern (local −x); bow wave hugs the stem */}
      <mesh position={[-50 - 45, 0.06, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} /* dense foam (texture top) at the stern */>
        <planeGeometry args={[40, 90]} />
        <meshBasicMaterial ref={wake} map={foam} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[52, 0.07, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
        <planeGeometry args={[18, 16]} />
        <meshBasicMaterial ref={bow} map={foam} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Labelled cargo boxes (user 12-15): CARGO variants (grade, material, lane), one instanced draw per variant.
 *  Labels are canvas textures drawn on the client, so no download. Long sides are the ±z faces. */
function LabelledBoxes({ boxes, size = [L, H, W], rotY = 0, cast }: { boxes: V3[]; size?: V3; rotY?: number; cast?: boolean }) {
  const groups = useMemo(() => CARGO.map((_, v) => boxes.filter((_, i) => (i * 7 + (i >> 2) * 3) % CARGO.length === v)), [boxes]);
  const mats = useMemo(
    () => CARGO.map((c, v) => {
      const end = new THREE.MeshStandardMaterial({ map: cargoEndTex(v), roughness: 0.7, metalness: 0.2 });
      const side = new THREE.MeshStandardMaterial({ map: cargoSideTex(v), roughness: 0.7, metalness: 0.2 });
      const roof = new THREE.MeshStandardMaterial({ color: c.c, map: ribTex(), roughness: 0.8, metalness: 0.2 });
      return [end, end, roof, roof, side, side]; // BoxGeometry groups: +x −x +y −y +z −z
    }),
    [],
  );
  return (
    <>
      {groups.map((g, v) =>
        g.length ? (
          <instancedMesh
            key={v}
            args={[undefined, undefined, g.length]}
            material={mats[v]}
            castShadow={cast}
            ref={(m) => {
              if (!m) return;
              const o = new THREE.Object3D();
              g.forEach((p, i) => {
                o.position.set(...p);
                o.rotation.y = rotY;
                o.updateMatrix();
                m.setMatrixAt(i, o.matrix);
              });
              m.instanceMatrix.needsUpdate = true;
            }}
          >
            <boxGeometry args={size} />
          </instancedMesh>
        ) : null,
      )}
    </>
  );
}

/** Other boxes on the quays (origin yard + mill port): labelled cargo. */
function StackedBoxes({ z }: { z: number }) {
  const boxes = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) for (let y = 0; y < 1 + ((i + k) % 3); y++) out.push([20 + i * 3.1, H / 2 + y * H, z - 14 - k * 6.6]);
    return out;
  }, [z]);
  return <LabelledBoxes boxes={boxes} rotY={Math.PI / 2} />;
}

export function ServicesWorld() {
  return (
    <group>
      {/* warehouse floor (x −35…14) + origin quay (14…46) + the coast + destination quay */}
      <Slab x0={-35} x1={DOCK.wallX} z0={-40} z1={45} color="#463a30" />
      <WarehouseFloor />
      <Slab x0={DOCK.wallX} x1={DOCK.quayEdge} z0={-40} z1={45} />
      <Slab x0={-80} x1={DOCK.quayEdge - 6} z0={DEST_Z + 50} z1={-40} color="#4e5548" top={0.5} depth={4} />
      <Slab x0={-40} x1={DOCK.quayEdge} z0={DEST_Z - 50} z1={DEST_Z + 50} />
      <Sea />
      <Coast />
      <DockWall />
      <Forklift />
      <HeroContainer />
      <QuayCrane z={6.5} active={[726, 772]} />
      <QuayCrane z={DEST_Z + 6.5} active={[903, 937]} />
      <StackedBoxes z={6.5} />
      <StackedBoxes z={DEST_Z + 6.5} />
      {/* destination warehouse */}
      <mesh position={[-6, 7, DEST_Z - 16]}>
        <boxGeometry args={[34, 14, 22]} />
        <meshStandardMaterial color={CLAD} roughness={0.85} />
      </mesh>
      <SailingShip />
    </group>
  );
}
