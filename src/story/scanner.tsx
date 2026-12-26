"use client";

// ERIS hand-off (user 12-14): at the mill dock a worker raises a rugged phone-style scanner over the bale's
// barcode; a red laser flashes, the screen lights, the camera pushes in, and the screen's UI (real DOM, see
// ErisApp) grows out of the device into the ERIS panel. This file: the 3D device + the screen→DOM projection.
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { scroll } from "./scroll";
import { ERIS_BASE_W, erisPanelRect } from "./ErisApp";
import { ERIS_MORPH, SCAN_BEEP, SCAN_N, SCAN_RIGHT, SCAN_SCREEN, SCAN_SIZE, SCAN_UP, SCAN_WORKER } from "./world";

const smooth = (t: number) => t * t * (3 - 2 * t);
const k01 = (s: number, a: number, b: number) => smooth(THREE.MathUtils.clamp((s - a) / (b - a), 0, 1));

/** Device orientation at the raised pose: +x right, +y scan head (toward the bale), +z screen normal. */
const RAISED = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(SCAN_RIGHT, SCAN_UP, SCAN_N));
/** The 3D screen shows the scanner UI itself until the camera is square-on (then the DOM takes over, ErisApp).
 *  Two states: scanning (viewfinder + laser) and match. Drawn once per state change. */
function drawScreen(cv: HTMLCanvasElement, match: boolean) {
  // laid out in 360×675 units; the canvas is 2× that so the screen stays crisp on zoom / big screens
  const K = cv.width / 360, W = 360, H = cv.height / K, x = cv.getContext("2d")!;
  x.setTransform(K, 0, 0, K, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0b1a3d"); g.addColorStop(1, "#050d22");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.textBaseline = "middle";
  x.fillStyle = "#ffab01"; x.font = "800 30px system-ui, sans-serif"; x.fillText("ERIS", 26, 44);
  x.fillStyle = "rgba(255,255,255,.55)"; x.font = "600 16px system-ui, sans-serif"; x.textAlign = "right";
  x.fillText("EXIM ROUTES", W - 26, 44); x.textAlign = "left";
  x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(0, 76, W, 2);
  if (!match) {
    x.fillStyle = "rgba(255,255,255,.6)"; x.font = "700 18px system-ui, sans-serif"; x.fillText("SCAN LOT", 26, 120);
    const vx = 40, vy = 170, vw = W - 80, vh = 300;
    x.fillStyle = "#020814"; x.fillRect(vx, vy, vw, vh);
    // barcode in the viewfinder
    let bx = vx + 40; let seed = 7;
    while (bx < vx + vw - 40) {
      seed = (seed * 16807) % 2147483647;
      const bw = 2 + (seed % 5);
      x.fillStyle = "#e8e2d4"; x.fillRect(bx, vy + 95, bw, 110);
      bx += bw + 2 + ((seed >> 3) % 5);
    }
    x.strokeStyle = "#ffab01"; x.lineWidth = 6;
    const c = 34;
    [[vx, vy, 1, 1], [vx + vw, vy, -1, 1], [vx, vy + vh, 1, -1], [vx + vw, vy + vh, -1, -1]].forEach(([px, py, dx, dy]) => {
      x.beginPath(); x.moveTo(px + dx * c, py); x.lineTo(px, py); x.lineTo(px, py + dy * c); x.stroke();
    });
    x.fillStyle = "#ff3b30"; x.shadowColor = "#ff3b30"; x.shadowBlur = 14; x.fillRect(vx + 14, vy + vh / 2 - 2, vw - 28, 4); x.shadowBlur = 0;
    x.fillStyle = "rgba(255,255,255,.6)"; x.font = "500 18px system-ui, sans-serif"; x.textAlign = "center";
    x.fillText("Point at the barcode on the bale", W / 2, vy + vh + 50); x.textAlign = "left";
  } else {
    x.fillStyle = "#3ddc84"; x.font = "800 26px system-ui, sans-serif"; x.fillText("\u2713  Match found", 26, 124);
    x.fillStyle = "rgba(255,255,255,.06)"; x.fillRect(22, 160, W - 44, 380);
    x.fillStyle = "rgba(255,255,255,.5)"; x.font = "700 15px system-ui, sans-serif"; x.fillText("LOT", 44, 196);
    x.fillStyle = "#fff"; x.font = "800 48px system-ui, sans-serif"; x.fillText("ER-58C1", 44, 246);
    const rows = [["Grade", "SWL"], ["Weight", "842 kg"], ["Box", "ERXU 210486 2"], ["Status", "Arrived at mill"]];
    rows.forEach(([k, v], i) => {
      const y = 310 + i * 56;
      x.fillStyle = "rgba(255,255,255,.5)"; x.font = "500 18px system-ui, sans-serif"; x.fillText(k, 44, y);
      x.fillStyle = i === 3 ? "#ffab01" : "#fff"; x.font = "700 19px system-ui, sans-serif"; x.textAlign = "right"; x.fillText(v, W - 44, y); x.textAlign = "left";
    });
  }
}

/** Body centre sits a little behind the screen surface. */
const BODY_D = 0.026;

export function Scanner() {
  const g = useRef<THREE.Group>(null);
  const laser = useRef<THREE.Mesh>(null);
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  const ui = useRef<{ cv: HTMLCanvasElement; t: THREE.CanvasTexture; match: boolean } | null>(null);
  const low = useRef(new THREE.Vector3()).current;
  const pos = useRef(new THREE.Vector3()).current;
  const qLow = useRef(new THREE.Quaternion()).current;
  const q = useRef(new THREE.Quaternion()).current;

  useFrame(() => {
    const el = g.current;
    if (!el) return;
    const s = scroll.s;
    el.visible = s > 900 && s < 1004;
    if (!el.visible) return;
    // lowered at the hip while walking (follows the worker), raised into the scan pose
    const w = k01(s, SCAN_WORKER.walk[0], SCAN_WORKER.walk[1]);
    const { from, to } = SCAN_WORKER;
    low.set(from[0] + (to[0] - from[0]) * w + 0.12, 0.95, from[2] + (to[2] - from[2]) * w - 0.18);
    qLow.setFromEuler(new THREE.Euler(-0.2, Math.atan2(1, -0.4), 0));
    const r = k01(s, SCAN_WORKER.raise[0], SCAN_WORKER.raise[1]);
    pos.copy(SCAN_SCREEN).addScaledVector(SCAN_N, -BODY_D / 2);
    el.position.lerpVectors(low, pos, r);
    q.slerpQuaternions(qLow, RAISED, r);
    el.quaternion.copy(q);
    // laser: flickers on for ~5vh before the beep
    if (laser.current) {
      const on = s > SCAN_BEEP - 5 && s < SCAN_BEEP + 0.5;
      laser.current.visible = on;
      if (on) laser.current.scale.x = 0.6 + 0.4 * Math.abs(Math.sin(performance.now() / 40));
    }
    // screen lights up as it is raised; swaps to the match state at the beep
    const mat = screen.current;
    if (!mat) return;
    const match = s >= SCAN_BEEP;
    if (!ui.current) { // built on first use (canvas → texture), then redrawn only when the state flips
      const cv = document.createElement("canvas");
      cv.width = 720; cv.height = 1350;
      drawScreen(cv, match);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      ui.current = { cv, t, match };
      mat.map = t;
      mat.needsUpdate = true;
    } else if (match !== ui.current.match) {
      ui.current.match = match;
      drawScreen(ui.current.cv, match);
      ui.current.t.needsUpdate = true;
    }
    mat.color.setScalar(0.25 + 0.75 * r);
  });

  const { w, h } = SCAN_SIZE;
  return (
    <group ref={g}>
      {/* rugged body: navy shell, marigold corner bumpers, grip ridges */}
      <mesh castShadow>
        <boxGeometry args={[w + 0.016, h + 0.05, BODY_D]} />
        <meshStandardMaterial color="#14203a" roughness={0.55} metalness={0.2} />
      </mesh>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sy) => (
        <mesh key={`${sx}${sy}`} position={[sx * (w / 2 + 0.006), sy * (h / 2 + 0.02), 0]}>
          <boxGeometry args={[0.018, 0.026, BODY_D + 0.006]} />
          <meshStandardMaterial color="#ffab01" roughness={0.6} />
        </mesh>
      )))}
      {/* scan head (top) with the exit window */}
      <mesh position={[0, h / 2 + 0.04, -0.004]}>
        <boxGeometry args={[w * 0.7, 0.03, BODY_D * 0.8]} />
        <meshStandardMaterial color="#0d1424" roughness={0.4} />
      </mesh>
      <mesh position={[0, h / 2 + 0.056, -0.004]}>
        <boxGeometry args={[w * 0.45, 0.004, BODY_D * 0.5]} />
        <meshStandardMaterial color="#ff3b30" emissive="#ff2a14" emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
      {/* screen: scanner UI texture; from ERIS_DOM_FROM the ERIS DOM panel is projected exactly over this rectangle */}
      <mesh position={[0, 0, BODY_D / 2 + 0.0005]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={screen} color="#3a3f4a" toneMapped={false} />
      </mesh>
      {/* trigger buttons */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (w / 2 + 0.009), 0.02, 0]}>
          <boxGeometry args={[0.004, 0.03, 0.012]} />
          <meshStandardMaterial color="#ffab01" />
        </mesh>
      ))}
      {/* laser fan toward the barcode on the bale (along device +y) */}
      <mesh ref={laser} position={[0, h / 2 + 0.06 + 0.3, -0.004]} visible={false}>
        <planeGeometry args={[0.06, 0.6]} />
        <meshBasicMaterial color="#ff2a14" transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false}
          blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Projects the scanner screen's corners to px and writes them on #eris-app (CSS vars); from ERIS_MORPH the
 *  rect eases into the panel rect (right side, phone proportion). ErisApp reads the vars. */
export function ErisAnchor() {
  const corners = useRef([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]).current;
  const p = useRef(new THREE.Vector3()).current;
  const elRef = useRef<HTMLElement | null>(null);
  useFrame(({ camera, size }) => {
    const s = scroll.s;
    // after the morph ErisApp owns the rect (pure layout, works while the canvas is paused)
    if (s < SCAN_WORKER.raise[0] || s >= ERIS_MORPH[1]) return;
    const el = elRef.current ?? (elRef.current = document.getElementById("eris-app"));
    if (!el) return;
    // screen rect on the device (raised pose; before that the panel is hidden anyway)
    const { w, h } = SCAN_SIZE;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    [-1, 1].forEach((sx, i) => [-1, 1].forEach((sy, j) => {
      const c = corners[i * 2 + j].copy(SCAN_SCREEN).addScaledVector(SCAN_RIGHT, (sx * w) / 2).addScaledVector(SCAN_UP, (sy * h) / 2);
      p.copy(c).project(camera);
      const px = (p.x * 0.5 + 0.5) * size.width, py = (-p.y * 0.5 + 0.5) * size.height;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }));
    // panel target: the phone rect (ErisApp), same aspect as the screen
    const { x: tx, y: ty, w: pw, h: ph } = erisPanelRect(size.width, size.height);
    const m = k01(s, ERIS_MORPH[0], ERIS_MORPH[1]);
    const L = x0 + (tx - x0) * m, T = y0 + (ty - y0) * m, W = (x1 - x0) + (pw - (x1 - x0)) * m, H = (y1 - y0) + (ph - (y1 - y0)) * m;
    el.style.setProperty("--ex", `${L}px`);
    el.style.setProperty("--ey", `${T}px`);
    el.style.setProperty("--ew", `${W}px`);
    el.style.setProperty("--eh", `${H}px`);
    el.style.setProperty("--es", String(W / ERIS_BASE_W));
  });
  return null;
}
