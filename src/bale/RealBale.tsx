"use client";

// Photo-textured bale. Box with per-face photo maps, relief from the photo's own luminance
// (normal map), the press bulge baked into the geometry (no displacement map → light mesh),
// rounded wavy edges, wire ties that hug the surface. Ragged edge strips are optional (off:
// user wants smooth edges, 2026-12-13).
import { useMemo } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import { BALE_SIZE, GRADES, type GradeId } from "./grades";

type V3 = [number, number, number];
type Props = { grade?: GradeId; size?: V3; relief?: number; fringe?: boolean; small?: boolean; position?: V3; rotation?: V3 };

const FACE_KEYS = ["side", "side", "top", "top", "front", "front"] as const; // +x −x +y −y +z −z
const ROUND = 0.07, WOBBLE = 0.018;

/** Outward bulge (fraction of `relief`) at u,v ∈ 0..1 on a face; matches make_bale_textures.py. */
const bulge = (u: number, v: number) => Math.max(0, Math.sin(Math.PI * u)) ** 0.6 * Math.max(0, Math.sin(Math.PI * v)) ** 0.6 * 0.8; // max: float error at edges → NaN
/** Edge pin of the height map (0 within 4% of a face edge). */
const edgeFade = (u: number, v: number) => Math.min(1, Math.min(u, 1 - u, v, 1 - v) / 0.04);

/** Deterministic PRNG (Park–Miller). */
function makeRng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Cheap smooth 3D noise (deterministic), for a wavy silhouette. */
function noise3(x: number, y: number, z: number) {
  return Math.sin(x * 5.1 + y * 1.7) * 0.5 + Math.sin(y * 7.3 + z * 2.9 + 1.3) * 0.3 + Math.sin(z * 6.2 + x * 3.7 + 2.1) * 0.2;
}

/** Rounded edges + wobble for a point on the raw box surface (position-only, so faces meet). */
function shapePoint(p: THREE.Vector3, w: number, h: number, d: number) {
  const hw = w / 2 - ROUND, hh = h / 2 - ROUND, hd = d / 2 - ROUND;
  const inner = new THREE.Vector3(
    THREE.MathUtils.clamp(p.x, -hw, hw), THREE.MathUtils.clamp(p.y, -hh, hh), THREE.MathUtils.clamp(p.z, -hd, hd),
  );
  const dir = p.clone().sub(inner);
  const len = dir.length();
  if (len > 1e-6) p.copy(inner).addScaledVector(dir.divideScalar(len), ROUND);
  const n = noise3(p.x, p.y, p.z) * WOBBLE; // layers squeezed unevenly by the press
  p.x *= 1 + n / w; p.z *= 1 + n / d; p.y *= 1 + (n * 0.4) / h;
  return p;
}

/** ~20k triangles: enough for the rounded edges and the bulge; fine relief comes from the normal map. */
function roundedNoisyBox(w: number, h: number, d: number, relief: number) {
  const g = new THREE.BoxGeometry(w, h, d, 44, 36, 40);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nrm, i);
    const [u, v] = faceUV(p, n, w, h, d);
    const out = n.y < 0 ? 0 : relief * bulge(u, v) * edgeFade(u, v); // bottom sits flat
    shapePoint(p, w, h, d).addScaledVector(n, out);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  return g;
}
/** All bales share one geometry per size. */
const geoCache = new Map<string, THREE.BufferGeometry>();
function baleGeometry(w: number, h: number, d: number, relief: number) {
  const k = `${w},${h},${d},${relief}`;
  let g = geoCache.get(k);
  if (!g) geoCache.set(k, (g = roundedNoisyBox(w, h, d, relief)));
  return g;
}

/** u,v of a raw-box surface point on the face with normal n. */
function faceUV(p: THREE.Vector3, n: THREE.Vector3, w: number, h: number, d: number): [number, number] {
  if (n.x) return [p.z / d + 0.5, p.y / h + 0.5];
  if (n.y) return [p.x / w + 0.5, p.z / d + 0.5];
  return [p.x / w + 0.5, p.y / h + 0.5];
}

/**
 * One closed wire loop. "h": around the four sides at height `at`; "v": over the top and under the
 * bottom at x = `at`. Follows the rounded, wobbled, bulged surface so it bites in instead of floating.
 */
function wireLoop(dir: "h" | "v", at: number, w: number, h: number, d: number, relief: number) {
  const [A, Bv] = dir === "h" ? [w, d] : [d, h];
  const to3 = (a: number, b: number): V3 => (dir === "h" ? [a, at, b] : [at, b, a]);
  const per = 2 * (A + Bv);
  const pts: THREE.Vector3[] = [];
  const N = 160;
  for (let i = 0; i < N; i++) {
    let s = (i / N) * per;
    let a: number, b: number, na: number, nb: number;
    if (s < A) { a = -A / 2 + s; b = Bv / 2; na = 0; nb = 1; }
    else if ((s -= A) < Bv) { a = A / 2; b = Bv / 2 - s; na = 1; nb = 0; }
    else if ((s -= Bv) < A) { a = A / 2 - s; b = -Bv / 2; na = 0; nb = -1; }
    else { s -= A; a = -A / 2; b = -Bv / 2 + s; na = -1; nb = 0; }
    const raw = new THREE.Vector3(...to3(a, b));
    const n = dir === "h" ? new THREE.Vector3(na, 0, nb) : new THREE.Vector3(0, nb, na);
    const [u, v] = faceUV(raw, n, w, h, d);
    const out = relief * (bulge(u, v) + 0.1) * edgeFade(u, v) + 0.0015;
    pts.push(shapePoint(raw.clone(), w, h, d).addScaledVector(n, out));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 220, 0.0028, 5, true);
}

/** Torn-paper alpha: opaque at the bottom, ragged sheet tips toward the top. One shared texture. */
let frayAlpha: THREE.CanvasTexture | null = null;
function getFrayAlpha() {
  if (frayAlpha || typeof document === "undefined") return frayAlpha;
  const W = 1024, H = 128;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const rnd = makeRng(11);
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff";
  // solid band at the bottom (inside the bale), then overlapping sheet corners: wide, mostly short
  g.fillRect(0, H * 0.78, W, H);
  for (let x = -20; x < W; ) {
    const cw = 22 + rnd() * 70; // sheet width (~2–9 cm)
    const t1 = H * (0.22 + rnd() * 0.5), t2 = H * (0.22 + rnd() * 0.5); // two corner heights → slanted torn edge
    g.beginPath();
    g.moveTo(x, H * 0.8);
    g.lineTo(x + cw * (0.05 + rnd() * 0.1), t1);
    g.lineTo(x + cw * (0.5 + (rnd() - 0.5) * 0.3), Math.min(t1, t2) + H * 0.06 * rnd()); // torn notch
    g.lineTo(x + cw * (0.9 - rnd() * 0.1), t2);
    g.lineTo(x + cw, H * 0.8);
    g.closePath();
    g.fill();
    x += cw * (0.55 + rnd() * 0.5); // overlap or small gap
  }
  frayAlpha = new THREE.CanvasTexture(c);
  frayAlpha.wrapS = THREE.RepeatWrapping;
  return frayAlpha;
}

type Edge = { mid: V3; along: V3; out: V3; len: number; face: "front" | "side" };

/** The 4 top edges + 4 vertical edges (bottom edges sit on the ground / are hidden). */
function visibleEdges(w: number, h: number, d: number): Edge[] {
  const s = Math.SQRT1_2;
  return [
    { mid: [0, h / 2, d / 2], along: [1, 0, 0], out: [0, s, s], len: w, face: "front" },
    { mid: [0, h / 2, -d / 2], along: [-1, 0, 0], out: [0, s, -s], len: w, face: "front" },
    { mid: [w / 2, h / 2, 0], along: [0, 0, -1], out: [s, s, 0], len: d, face: "side" },
    { mid: [-w / 2, h / 2, 0], along: [0, 0, 1], out: [-s, s, 0], len: d, face: "side" },
    { mid: [w / 2, 0, d / 2], along: [0, 1, 0], out: [s, 0, s], len: h, face: "front" },
    { mid: [-w / 2, 0, d / 2], along: [0, -1, 0], out: [-s, 0, s], len: h, face: "front" },
    { mid: [w / 2, 0, -d / 2], along: [0, -1, 0], out: [s, 0, -s], len: h, face: "side" },
    { mid: [-w / 2, 0, -d / 2], along: [0, 1, 0], out: [-s, 0, -s], len: h, face: "side" },
  ];
}

/** Texture urls for a grade (colour + normal per face). Use with useTexture.preload to load all bales together. */
export const baleTextureUrls = (grade: GradeId, small = false) => {
  // small: lighter copies (public/bales/<grade>/far: 1024px colour q62 / 384px relief, scripts/assets/far-textures.mjs) for the pyramid + backdrop
  const b = `/bales/${grade}${small ? "/far" : ""}`;
  return {
    front: `${b}/front.webp`, front_n: `${b}/front_n.webp`,
    side: `${b}/side.webp`, side_n: `${b}/side_n.webp`,
    top: `${b}/top.webp`, top_n: `${b}/top_n.webp`,
  };
};

/** Photo bale: the story's pyramid + hero bale, /spike, storyboard. */
export function RealBale({ grade = "swl", small = false, ...p }: Props) {
  const tex = useTexture(
    baleTextureUrls(grade, small),
    (loaded) => {
      // colour maps are sRGB; relief maps stay linear
      for (const t of Array.isArray(loaded) ? loaded : [loaded]) {
        t.anisotropy = 8;
        if (!/_n\.webp$/.test(t.image?.src ?? "")) t.colorSpace = THREE.SRGBColorSpace;
      }
    },
  );
  return <BaleBody grade={grade} tex={tex} {...p} />;
}

type FaceTex = Partial<Record<"front" | "side" | "top" | "front_n" | "side_n" | "top_n", THREE.Texture>>;

function BaleBody({ grade = "swl", size = BALE_SIZE, relief = 0.05, fringe = false, tex, ...p }: Omit<Props, "small"> & { tex: FaceTex }) {
  const [w, h, d] = size;
  const G = GRADES[grade];

  const geo = useMemo(() => baleGeometry(w, h, d, relief), [w, h, d, relief]);

  const materials = useMemo(
    () =>
      FACE_KEYS.map(
        (k, i) =>
          new THREE.MeshStandardMaterial({
            map: tex[k] ?? null,
            normalMap: tex[`${k}_n`] ?? null,
            normalScale: new THREE.Vector2(0.4, 0.4),
            roughness: G.metal ? 0.42 : 0.9,
            metalness: G.metal ? 0.55 : 0,
            color: i === 3 ? "#555" : "#fff", // bottom never seen: darker
          }),
      ),
    [tex, G.metal],
  );

  const wires = useMemo(() => {
    const n = G.wires;
    const span = G.wireDir === "h" ? h : w;
    return Array.from({ length: n }, (_, i) => wireLoop(G.wireDir, ((i + 0.5) / n - 0.5) * span * 0.84, w, h, d, relief));
  }, [G.wires, G.wireDir, w, h, d, relief]);

  // Ragged strips along the visible edges: the face's own photo, torn-paper alpha.
  const frays = useMemo(() => {
    const alpha = getFrayAlpha();
    if (!fringe || !alpha || G.fray <= 0) return [];
    const depth = 0.075 * G.fray;
    return visibleEdges(w, h, d).map((e, i) => {
      const x = new THREE.Vector3(...e.along), y = new THREE.Vector3(...e.out), z = x.clone().cross(y);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      const src = tex[e.face];
      if (!src) return null;
      const map = src.clone();
      map.wrapS = THREE.RepeatWrapping;
      map.repeat.set(1, 0.12);
      map.offset.set(i * 0.17, 0.85);
      const a = alpha.clone();
      a.repeat.set(e.len * 0.8, 1);
      a.offset.set(i * 0.31, 0);
      const mat = new THREE.MeshStandardMaterial({
        map, alphaMap: a, alphaTest: 0.5, side: THREE.DoubleSide,
        roughness: G.metal ? 0.45 : 0.9, metalness: G.metal ? 0.5 : 0,
      });
      const dep = e.along[1] ? depth * 0.55 : depth; // vertical edges: shorter lips
      const pos = new THREE.Vector3(...e.mid).addScaledVector(y, dep * 0.5 - 0.035);
      return { pos, q, len: e.len * 0.96, depth: dep, mat };
    }).filter((x) => x !== null);
  }, [fringe, G.fray, G.metal, w, h, d, tex]);

  return (
    <group {...p}>
      <mesh geometry={geo} material={materials} castShadow receiveShadow />
      {wires.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshStandardMaterial color="#8d939c" metalness={0.85} roughness={0.35} />
        </mesh>
      ))}
      {frays.map((f, i) => (
        <mesh key={i} position={f.pos} quaternion={f.q} material={f.mat} castShadow>
          <planeGeometry args={[f.len, f.depth]} />
        </mesh>
      ))}
    </group>
  );
}
