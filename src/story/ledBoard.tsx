"use client";

// Customers & partners as a warehouse shipment LED board (user 12-15, replaces the cork board of logos):
// dot-matrix panel (amber chrome, full-colour logos), two marquee rows — SHIPPED TO (customers) and SHIPPED WITH (partners) — scrolling
// in opposite directions. Logos are re-lit for a black LED panel on a canvas strip; the strips scroll
// by texture offset (no per-frame redraw); a dot-mask plane on top gives the LED pixel look.
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { scroll } from "./scroll";
import type { V3 } from "./world";

export const LED_CUSTOMERS = ["nr-agarwal-logo.jpg", "sripathi_paper_and_boards_pvt_ltd___india_logo.jpeg"];
export const LED_PARTNERS = ["slider11.png", "slider6.png", "slider13.png", "slider16.png", "slider1.png", "slider5.png",
  "slider15.png", "slider10.png", "slider3.png", "slider12-300x53.png", "slider8-300x53.png", "slider9.png"];

const AMBER: [number, number, number] = [255, 176, 0];
const ROW_PX = 300; // strip height (px); was 200, raised for zoom / big screens (user 12-15)
const RS = ROW_PX / 200; // spacing below was tuned at 200px
const PANEL = { w: 2.7, h: 2.0 };
const ROW_H = 0.56; // marquee height (m)
const ROW_W = 2.5;

const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => {
  const im = new Image();
  im.onload = () => res(im);
  im.onerror = () => res(null);
  im.src = src;
});

/** Logo → full-colour LED glyph on black (user 12-15): white/transparent background drops out, black/grey ink
 *  turns white, dark colours are lifted (navy → bright blue) so every mark lights up. */
function ledGlyph(im: HTMLImageElement, maxH: number, maxW: number) {
  const k = Math.min(maxH / im.height, maxW / im.width);
  const w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; // the partner logos are small rasters, upscaled
  g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], gr = p[i + 1], bl = p[i + 2], a = p[i + 3] / 255;
    const mx = Math.max(r, gr, bl), mn = Math.min(r, gr, bl);
    const sat = mx === 0 ? 0 : (mx - mn) / mx, lum = (0.3 * r + 0.59 * gr + 0.11 * bl) / 255;
    let o: [number, number, number];
    if (sat < 0.2) {
      // greys: invert (black ink → white light, white paper → off)
      const v = 1 - lum, on = v > 0.25 ? Math.min(1, v * 1.25) : 0;
      o = [255 * on, 255 * on, 255 * on];
    } else {
      // colours: keep the hue, lift to LED brightness; near-white tints still drop out
      const f = lum > 0.92 ? 0 : 235 / Math.max(mx, 1);
      o = [Math.min(255, r * f), Math.min(255, gr * f), Math.min(255, bl * f)];
    }
    p[i] = o[0] * a; p[i + 1] = o[1] * a; p[i + 2] = o[2] * a; p[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

/** One marquee strip: glyphs separated by ◆, repeated until it is wider than the visible window. */
async function buildStrip(files: string[]) {
  const imgs = (await Promise.all(files.map((f) => loadImg(`/partners/${f}`)))).filter(Boolean) as HTMLImageElement[];
  const glyphs = imgs.map((im) => ledGlyph(im, ROW_PX * 0.78, ROW_PX * 2.8)); // bigger logos (user 12-15)
  const gap = 110 * RS;
  const unit = glyphs.reduce((a, g) => a + g.width + gap, 0) || 1;
  const visible = (ROW_W / ROW_H) * ROW_PX;
  const reps = Math.max(1, Math.ceil((visible * 1.2) / unit));
  const c = document.createElement("canvas");
  c.width = Math.round(unit * reps); c.height = ROW_PX;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
  let x = gap / 2;
  for (let r = 0; r < reps; r++) for (const gl of glyphs) {
    g.drawImage(gl, Math.round(x), Math.round((ROW_PX - gl.height) / 2));
    x += gl.width;
    g.fillStyle = `rgb(${AMBER.join(",")})`; // separator
    g.save(); g.translate(x + gap / 2, ROW_PX / 2); g.rotate(Math.PI / 4); g.fillRect(-7 * RS, -7 * RS, 14 * RS, 14 * RS); g.restore();
    x += gap;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(visible / c.width, 1);
  t.anisotropy = 8;
  return t;
}

/** Static chrome: header, row labels, divider, status line. */
function chromeTexture() {
  // drawn in 1350×1000 layout units at 2× pixels so the text stays crisp when zoomed / on big screens
  const W = 1350, H = 1000, K = 2, c = document.createElement("canvas");
  c.width = W * K; c.height = H * K;
  const g = c.getContext("2d")!;
  g.scale(K, K);
  g.fillStyle = "#050505"; g.fillRect(0, 0, W, H);
  const amber = `rgb(${AMBER.join(",")})`;
  g.fillStyle = amber; g.textBaseline = "middle";
  g.font = "700 54px ui-monospace, Menlo, Consolas, monospace";
  g.fillText("EXIM ROUTES", 40, 70);
  g.font = "700 36px ui-monospace, Menlo, Consolas, monospace";
  g.fillText("SHIPMENT BOARD", 440, 72);
  g.fillRect(40, 122, W - 80, 4); // header rule
  g.font = "700 44px ui-monospace, Menlo, Consolas, monospace";
  g.fillText("SHIPPED TO", 40, 178);
  g.fillStyle = "#ffd36b"; g.font = "700 32px ui-monospace, Menlo, Consolas, monospace";
  g.fillText("CUSTOMERS · PAPER MILLS", 370, 180);
  g.fillStyle = amber;
  g.fillRect(40, 497, W - 80, 3); // divider
  g.font = "700 44px ui-monospace, Menlo, Consolas, monospace";
  g.fillText("SHIPPED WITH", 40, 548);
  g.fillStyle = "#ffd36b"; g.font = "700 32px ui-monospace, Menlo, Consolas, monospace";
  g.fillText("FREIGHT & LOGISTICS PARTNERS", 425, 550);
  g.fillStyle = amber;
  g.fillRect(40, 880, W - 80, 3);
  g.font = "600 32px ui-monospace, Menlo, Consolas, monospace";
  g.fillText("ER-58C1  SWL  842 KG", 40, 935);
  g.textAlign = "right";
  g.fillText("ON SCHEDULE", W - 40, 935);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Dot mask: black with round holes, tiled over the panel. */
function dotMask() {
  const N = 16, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = "destination-out";
  g.beginPath(); g.arc(N / 2, N / 2, N * 0.36, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const pitch = 0.0105; // m per LED
  t.repeat.set(PANEL.w / pitch, PANEL.h / pitch);
  return t;
}

/** The chrome canvas is 1350×1000 for the 2.7×2.0 m panel: px → panel-local metres. */
const pxY = (py: number) => PANEL.h / 2 - (py / 1000) * PANEL.h;

export function LedBoard({ pos, rot, on }: { pos: V3; rot: V3; on: number }) {
  const [strips, setStrips] = useState<[THREE.CanvasTexture, THREE.CanvasTexture] | null>(null);
  const chrome = useMemo(() => chromeTexture(), []);
  const mask = useMemo(() => dotMask(), []);
  const strip = useRef<THREE.CanvasTexture[]>([]); // the same textures, for the per-frame offset
  const lit = useRef<THREE.Group>(null); // panel + marquees: dimmed together on power-on
  const live = useRef<THREE.Mesh>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([buildStrip(LED_CUSTOMERS), buildStrip(LED_PARTNERS)]).then((s) => {
      if (!alive) { s.forEach((t) => t.dispose()); return; }
      strip.current = s;
      setStrips(s);
    });
    return () => { alive = false; };
  }, []);
  useEffect(() => () => { chrome.dispose(); mask.dispose(); }, [chrome, mask]);
  useEffect(() => () => strips?.forEach((t) => t.dispose()), [strips]);

  useFrame(({ clock }, dt) => {
    const s = scroll.s;
    if (s < on - 60 || s > on + 200) return; // off-screen: nothing to animate
    // power-on: a couple of flickers, then full brightness (scroll-scrubbed, reversible)
    const u = THREE.MathUtils.clamp((s - on) / 10, 0, 1);
    const flick = u >= 1 ? 1 : u * (0.55 + 0.45 * Math.sign(Math.sin(u * 37)));
    lit.current?.children.forEach((o) => ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setScalar(0.08 + 0.92 * flick));
    const [a, b] = strip.current;
    if (a && b && u > 0) {
      a.offset.x = (a.offset.x + dt * 0.05) % 1; // customers scroll left
      b.offset.x = (b.offset.x - dt * 0.035 + 1) % 1; // partners scroll right
    }
    if (live.current) live.current.visible = flick > 0.5 && Math.sin(clock.elapsedTime * 4) > -0.3;
  });

  const rowY = [pxY(345), pxY(722)]; // marquee centres, clear of the row labels
  return (
    <group position={pos} rotation={rot}>
      {/* housing */}
      <mesh position={[0, 0, -0.04]} castShadow receiveShadow>
        <boxGeometry args={[PANEL.w + 0.16, PANEL.h + 0.16, 0.1]} />
        <meshStandardMaterial color="#14161b" roughness={0.55} metalness={0.5} />
      </mesh>
      {[-PANEL.w / 2 + 0.4, PANEL.w / 2 - 0.4].map((x) => (
        <mesh key={x} position={[x, PANEL.h / 2 + 0.5, -0.04]}><boxGeometry args={[0.03, 1, 0.03]} /><meshStandardMaterial color="#2a2f3a" metalness={0.6} /></mesh>
      ))}
      <group ref={lit}>
        {/* panel */}
        <mesh position={[0, 0, 0.012]}>
          <planeGeometry args={[PANEL.w, PANEL.h]} />
          <meshBasicMaterial map={chrome} toneMapped={false} />
        </mesh>
        {strips && strips.map((t, i) => (
          <mesh key={i} position={[0, rowY[i], 0.014]}>
            <planeGeometry args={[ROW_W, ROW_H]} />
            <meshBasicMaterial map={t} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {/* LIVE lamp (green) */}
      <mesh ref={live} position={[PANEL.w / 2 - 0.13, pxY(70), 0.015]}>
        <circleGeometry args={[0.035, 20]} />
        <meshBasicMaterial color="#38e27a" toneMapped={false} />
      </mesh>
      {/* LED dot mask */}
      <mesh position={[0, 0, 0.017]}>
        <planeGeometry args={[PANEL.w, PANEL.h]} />
        <meshBasicMaterial map={mask} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* glass sheen */}
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[PANEL.w, PANEL.h]} />
        <meshStandardMaterial color="#000" transparent opacity={0.12} roughness={0.15} metalness={0.9} depthWrite={false} />
      </mesh>
    </group>
  );
}
