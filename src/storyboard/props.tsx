"use client";

// P0 grey-box props. Real-world metres. Grey = placeholder, marigold tint = the hero bale
// (and what carries it), so the eye can follow one object through the story.
import { useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { Html, Line } from "@react-three/drei";

export const C = {
  bale: "#7d8594",
  hero: "#c39a52",
  machine: "#566072",
  steel: "#3d4658",
  paper: "#f2ebdd",
  ground: "#0c1834",
  water: "#051238",
  strap: "#1d2433",
  fog: "#000a22",
  rim: "#1b4ba8",
  key: "#fff0d8",
  marigold: "#ffab01",
};

type V3 = [number, number, number];
type P = { position?: V3; rotation?: V3; scale?: number | V3 };

export const BALE = { w: 1.05, h: 0.9, d: 0.85 }; // same as RealBale (user: 1.2 wide looked broad)

/** Paper bale: box + 3 wire straps. `snapped` = straps hang loose (About beat). */
export function Bale({ hero, h = BALE.h, snapped, label, tag, ...p }: P & { hero?: boolean; h?: number; snapped?: boolean; label?: string; tag?: ReactNode }) {
  const { w, d } = BALE;
  return (
    <group {...p}>
      {tag && (
        <group position={[0.18, h / 2 + 0.004, 0.12]} rotation={[-Math.PI / 2, 0, 0.12]}>
          <mesh>
            <planeGeometry args={[0.42, 0.3]} />
            <meshStandardMaterial color={C.paper} roughness={0.85} />
          </mesh>
          <Html transform position={[0, 0, 0.002]} distanceFactor={0.77} style={{ width: 240, pointerEvents: "none" }}>
            <div className="p-3 text-navy-900">{tag}</div>
          </Html>
        </group>
      )}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={hero ? C.hero : C.bale} roughness={0.95} />
      </mesh>
      {!snapped &&
        [-0.33, 0, 0.33].map((z) => (
          <mesh key={z} position={[0, 0, z]}>
            <boxGeometry args={[w + 0.02, h + 0.02, 0.025]} />
            <meshStandardMaterial color={C.strap} metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
      {snapped &&
        [-0.33, 0, 0.33].map((z, i) => (
          <Line
            key={z}
            points={[
              [-w / 2 - 0.01, h / 2, z],
              [-w / 2 - 0.05, 0, z + 0.05],
              [-w / 2 - 0.25 - i * 0.08, -h / 2 + 0.05, z + 0.25],
            ]}
            color={C.strap}
            lineWidth={2}
          />
        ))}
      {label && (
        <Html position={[0, h / 2 + 0.12, d / 2]} center>
          <span className="whitespace-nowrap bg-navy-950/90 px-2 py-1 font-mono text-[11px] text-paper ring-1 ring-marigold">
            {label}
          </span>
        </Html>
      )}
    </group>
  );
}

// Pyramid rows bottom → top (10 bales, SWL on top: user 2026-12-13, "looks more breakable"). UBC = aluminium.
export const PYRAMID = [
  ["OCC", "UBC", "HOGGED", "HWS"], // HOGGED (books) replaced SOP: looked the same as SWL
  ["NDLKC", "CBS", "MIX"],
  ["CUPSTOCK", "CORES"],
  ["SWL"],
];
const PITCH_X = BALE.w + 0.04;
const PITCH_Y = BALE.h + 0.02;

/** `top`: "on" | "tip" | "gone". `hover`: grade that shows its chip. */
export function Pyramid({ top = "on", hover, labels, ...p }: P & { top?: "on" | "tip" | "gone"; hover?: string; labels?: boolean }) {
  return (
    <group {...p}>
      {PYRAMID.map((row, r) =>
        row.map((g, i) => {
          const x = (i - (row.length - 1) / 2) * PITCH_X;
          const y = BALE.h / 2 + r * PITCH_Y;
          const isTop = g === "SWL";
          if (isTop && top === "gone") return null;
          const tip = isTop && top === "tip";
          return (
            <Bale
              key={g}
              hero={isTop}
              position={[x, y + (tip ? 0.12 : 0), tip ? 0.32 : 0]}
              rotation={[tip ? 0.42 : 0, (r * 7 + i * 13) % 5 === 0 ? 0.03 : -0.02, 0]}
              label={labels || hover === g ? g : undefined}
            />
          );
        }),
      )}
    </group>
  );
}

/** Background yard: loose stacks of bales fading into the fog (depth layers). */
export function YardBackdrop({ z = -9 }: { z?: number }) {
  const stacks: V3[] = [
    [-9, 0, z], [-5.5, 0, z - 4], [-1, 0, z - 7], [4, 0, z - 3], [8.5, 0, z - 6], [12, 0, z],
  ];
  return (
    <group>
      {stacks.map(([x, , sz], s) =>
        Array.from({ length: 6 }, (_, k) => (
          <Bale key={`${s}-${k}`} position={[x + (k % 3) * 1.24, BALE.h / 2 + Math.floor(k / 3) * 0.92, sz]} />
        )),
      )}
    </group>
  );
}

export function Ground({ color = C.ground, size = 200, y = 0 }: { color?: string; size?: number; y?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

/** A sheet of ivory paper. Children = Html "printed" on it. */
export function Sheet({ w = 0.63, h = 0.89, pin, children, ...p }: P & { w?: number; h?: number; pin?: boolean; children?: ReactNode }) {
  return (
    <group {...p}>
      {pin && (
        <mesh position={[0, h / 2 - 0.06, 0.02]}>
          <sphereGeometry args={[0.028, 12, 10]} />
          <meshStandardMaterial color={C.marigold} emissive={C.marigold} emissiveIntensity={0.2} />
        </mesh>
      )}
      <mesh castShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color={C.paper} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {children && (
        <Html transform position={[0, 0, 0.002]} distanceFactor={1.15} style={{ width: 240, pointerEvents: "none" }}>
          <div className="p-4 text-navy-900">{children}</div>
        </Html>
      )}
    </group>
  );
}

/** Grey bars standing for lines of copy. */
export function Lines({ n = 4, dark }: { n?: number; dark?: boolean }) {
  return (
    <div className="mt-2 space-y-1.5">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={`h-1.5 ${dark ? "bg-navy-900/30" : "bg-white/25"}`} style={{ width: `${92 - ((i * 17) % 35)}%` }} />
      ))}
    </div>
  );
}

export function Forklift({ load, ...p }: P & { load?: boolean }) {
  return (
    <group {...p}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <boxGeometry args={[2.2, 1.1, 1.2]} />
        <meshStandardMaterial color={C.machine} />
      </mesh>
      <mesh position={[-0.3, 1.75, 0]} castShadow>
        <boxGeometry args={[1.2, 0.08, 1.1]} />
        <meshStandardMaterial color={C.steel} />
      </mesh>
      {[-0.45, 0.45].map((z) => (
        <mesh key={z} position={[-0.8, 1.25, z]}>
          <boxGeometry args={[0.06, 1.0, 0.06]} />
          <meshStandardMaterial color={C.steel} />
        </mesh>
      ))}
      {[-0.35, 0.35].map((z) => (
        <mesh key={z} position={[1.25, 1.3, z]}>
          <boxGeometry args={[0.12, 2.6, 0.12]} />
          <meshStandardMaterial color={C.steel} />
        </mesh>
      ))}
      {[-0.3, 0.3].map((z) => (
        <mesh key={z} position={[1.85, 0.75, z]}>
          <boxGeometry args={[1.1, 0.05, 0.12]} />
          <meshStandardMaterial color={C.steel} />
        </mesh>
      ))}
      {[-0.65, 0.65].flatMap((x) =>
        [-0.62, 0.62].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.3, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.2, 20]} />
            <meshStandardMaterial color="#141a26" />
          </mesh>
        )),
      )}
      {load && <Bale hero h={0.72} position={[1.95, 0.78 + 0.36, 0]} />}
    </group>
  );
}

/** 20ft container, long axis = x. `open`: doors at -x end swung toward camera. */
export function Container({ open, hero, children, ...p }: P & { open?: boolean; hero?: boolean; children?: ReactNode }) {
  const L = 6.06, H = 2.59, W = 2.44;
  const col = hero ? "#8a5a2b" : C.machine;
  return (
    <group {...p}>
      {/* shell: 4 walls so the open end shows the inside */}
      {[
        { pos: [0, H / 2, -W / 2] as V3, size: [L, H, 0.05] as V3 },
        { pos: [0, H / 2, W / 2] as V3, size: [L, H, 0.05] as V3 },
        { pos: [0, H, 0] as V3, size: [L, 0.05, W] as V3 },
        { pos: [0, 0.03, 0] as V3, size: [L, 0.06, W] as V3 },
        { pos: [L / 2, H / 2, 0] as V3, size: [0.05, H, W] as V3 },
      ].map((s, i) => (
        <mesh key={i} position={s.pos} castShadow receiveShadow>
          <boxGeometry args={s.size} />
          <meshStandardMaterial color={col} roughness={0.7} metalness={0.2} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={open ? [-L / 2 - 0.6, H / 2, s * (W / 2 + 0.02)] : [-L / 2, H / 2, s * (W / 4)]}
          rotation={[0, open ? s * -Math.PI / 2.4 : 0, 0]}
        >
          <boxGeometry args={open ? [1.22, H, 0.05] : [0.05, H, W / 2]} />
          <meshStandardMaterial color={col} roughness={0.7} />
        </mesh>
      ))}
      {children}
    </group>
  );
}

/** Ship-to-shore crane. Legs on the quay (z>0), boom out over the water (-z). */
export function Crane({ hang, hangZ = -14, hangY = 7.5, ...p }: P & { hang?: ReactNode; hangZ?: number; hangY?: number }) {
  const legs: V3[] = [[-6, 9, 4], [6, 9, 4], [-6, 9, -6], [6, 9, -6]];
  return (
    <group {...p}>
      {legs.map((l, i) => (
        <mesh key={i} position={l} castShadow>
          <boxGeometry args={[0.8, 18, 0.8]} />
          <meshStandardMaterial color={C.machine} />
        </mesh>
      ))}
      {[-6, 6].map((x) => (
        <mesh key={x} position={[x, 18.5, -10]} castShadow>
          <boxGeometry args={[1, 1.4, 34]} />
          <meshStandardMaterial color={C.machine} />
        </mesh>
      ))}
      <mesh position={[0, 21, 2]}>
        <boxGeometry args={[13, 6, 2]} />
        <meshStandardMaterial color={C.steel} />
      </mesh>
      <mesh position={[0, 17.6, hangZ]}>
        <boxGeometry args={[4, 1.2, 3]} />
        <meshStandardMaterial color={C.steel} />
      </mesh>
      <Line points={[[0, 17, hangZ], [0, hangY + 2.7, hangZ]]} color="#9aa3b5" lineWidth={1.5} />
      <group position={[0, hangY, hangZ]}>{hang}</group>
    </group>
  );
}

const BOX_COLS = ["#566072", "#5e4a44", "#3f566b", "#6b6250", "#4a5265"];

/** Container ship, long axis = x, bow at +x. */
export function Ship(p: P) {
  const stacks = useMemo(() => {
    const out: { pos: V3; c: string }[] = [];
    for (let x = 0; x < 14; x++)
      for (let z = 0; z < 4; z++)
        for (let y = 0; y < 2 + ((x * 3 + z) % 3); y++)
          out.push({ pos: [-26 + x * 6.3, 7.3 + y * 2.6, -3.7 + z * 2.48], c: BOX_COLS[(x * 7 + z * 3 + y) % BOX_COLS.length] });
    return out;
  }, []);
  return (
    <group {...p}>
      <mesh position={[0, 3, 0]} castShadow>
        <boxGeometry args={[100, 6, 12]} />
        <meshStandardMaterial color="#1c2538" roughness={0.8} />
      </mesh>
      <mesh position={[52, 3.5, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[8.5, 5, 8.5]} />
        <meshStandardMaterial color="#1c2538" />
      </mesh>
      <mesh position={[-42, 13, 0]} castShadow>
        <boxGeometry args={[8, 14, 11]} />
        <meshStandardMaterial color="#9aa1ad" />
      </mesh>
      {stacks.map((s, i) => (
        <mesh key={i} position={s.pos}>
          <boxGeometry args={[6.06, 2.59, 2.44]} />
          <meshStandardMaterial color={s.c} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

/** Cork pin board on two legs, in the yard. Centre = board middle. */
export function PinBoard({ w = 6.2, h = 2.7, ...p }: P & { w?: number; h?: number }) {
  return (
    <group {...p}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.06]} />
        <meshStandardMaterial color="#5b4630" roughness={1} />
      </mesh>
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[w + 0.12, h + 0.12, 0.04]} />
        <meshStandardMaterial color={C.steel} />
      </mesh>
      {[-w / 2 + 0.4, w / 2 - 0.4].map((x) => (
        <mesh key={x} position={[x, -h / 2 - 0.4, -0.05]}>
          <boxGeometry args={[0.1, 0.8 + 0.1, 0.1]} />
          <meshStandardMaterial color={C.steel} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- paper folding ---------- */

const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
/** Rotate p around the line a→b by `angle` (rigid fold about a crease). */
function aroundLine(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, angle: number) {
  const axis = b.clone().sub(a).normalize();
  return p.clone().sub(a).applyAxisAngle(axis, angle).add(a);
}
function polyGeo(pts: THREE.Vector3[]) {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) [pts[0], pts[i], pts[i + 1]].forEach((q) => pos.push(q.x, q.y, q.z));
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function PaperPoly({ pts }: { pts: THREE.Vector3[] }) {
  const geo = useMemo(() => polyGeo(pts), [pts]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={C.paper} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Contract sheet mid first fold: top corners folding down along the diagonals. t = 0..1. */
export function FoldingSheet({ t = 0.75, w = 1.26, h = 1.78, ...p }: P & { t?: number; w?: number; h?: number }) {
  const parts = useMemo(() => {
    const W = w / 2, H = h / 2;
    const top = v(0, H), l = v(-W, H - W), r = v(W, H - W);
    const body = [top, l, v(-W, -H), v(W, -H), r];
    const ang = Math.PI * t;
    const cl = [top, v(-W, H), l].map((q) => aroundLine(q, top, l, -ang));
    const cr = [top, r, v(W, H)].map((q) => aroundLine(q, top, r, ang));
    return [body, cl, cr];
  }, [t, w, h]);
  return (
    <group {...p}>
      {parts.map((pts, i) => (
        <PaperPoly key={i} pts={pts} />
      ))}
    </group>
  );
}

/** Finished dart plane, nose = +z. */
export function PaperPlane(p: P) {
  const parts = useMemo(() => {
    const N = v(0, 0, 0.8), TL = v(-0.55, 0.07, -0.8), TR = v(0.55, 0.07, -0.8), K0 = v(0, 0, -0.8), KB = v(0, -0.22, -0.8);
    return [[N, TL, K0], [N, K0, TR], [N, K0, KB]];
  }, []);
  return (
    <group {...p}>
      {parts.map((pts, i) => (
        <PaperPoly key={i} pts={pts} />
      ))}
    </group>
  );
}

/* ---------- globe ---------- */

export const OFFICES = [
  { name: "Gurugram", lat: 28.46, lon: 77.03, hub: true },
  { name: "Singapore", lat: 1.35, lon: 103.82 },
  { name: "Delaware", lat: 39.0, lon: -75.5 },
  { name: "London", lat: 51.5, lon: -0.13 },
  { name: "Berlin", lat: 52.52, lon: 13.4 },
  { name: "Durban", lat: -29.86, lon: 31.02 },
];
export function ll(lat: number, lon: number, r: number) {
  const a = THREE.MathUtils.degToRad(lat), b = THREE.MathUtils.degToRad(lon);
  return v(r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b));
}
function arc(a: THREE.Vector3, b: THREE.Vector3, r: number, upto = 1) {
  const pts: THREE.Vector3[] = [];
  const ua = a.clone().normalize(), ub = b.clone().normalize();
  const ang = ua.angleTo(ub);
  for (let i = 0; i <= 48 * upto; i++) {
    const t = i / 48;
    const q = new THREE.Quaternion().setFromAxisAngle(ua.clone().cross(ub).normalize(), ang * t);
    pts.push(ua.clone().applyQuaternion(q).multiplyScalar(r * (1 + Math.sin(Math.PI * t) * 0.12 * ang)));
  }
  return pts;
}

/** Night globe. `faceLon` = longitude turned to the camera. */
export function Globe({ r = 2, faceLon = 45, routes = true, ...p }: P & { r?: number; faceLon?: number; routes?: boolean }) {
  const hub = OFFICES[0];
  return (
    <group {...p}>
      <group rotation={[0.35, THREE.MathUtils.degToRad(-faceLon), 0]}>
        <mesh>
          <sphereGeometry args={[r, 64, 48]} />
          <meshStandardMaterial color="#071d52" roughness={0.6} emissive="#020a24" />
        </mesh>
        <mesh>
          <sphereGeometry args={[r * 1.002, 36, 18]} />
          <meshBasicMaterial color={C.rim} wireframe transparent opacity={0.18} />
        </mesh>
        <mesh scale={1.08}>
          <sphereGeometry args={[r, 48, 32]} />
          <meshBasicMaterial color={C.rim} transparent opacity={0.08} side={THREE.BackSide} />
        </mesh>
        {OFFICES.map((o) => (
          <group key={o.name} position={ll(o.lat, o.lon, r)}>
            <mesh>
              <sphereGeometry args={[o.hub ? 0.06 : 0.04, 16, 12]} />
              <meshBasicMaterial color={C.marigold} />
            </mesh>
            <Html center distanceFactor={7}>
              <span className="whitespace-nowrap pl-10 font-mono text-[13px] text-paper">{o.name}</span>
            </Html>
          </group>
        ))}
        {routes &&
          OFFICES.slice(1).map((o) => (
            <Line
              key={o.name}
              points={arc(ll(hub.lat, hub.lon, r), ll(o.lat, o.lon, r), r)}
              color={C.marigold}
              lineWidth={1.5}
              transparent
              opacity={0.75}
            />
          ))}
      </group>
    </group>
  );
}
