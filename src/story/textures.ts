// Procedural canvas textures for the services + voyage act (P5). Built once, lazily, client-side only.
// No downloads: everything is drawn here so the scene stays light.
import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();

function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}

/** Vertical corrugation shading (multiplies an instance colour): any container in the stacks. */
export function ribTex() {
  return canvasTex("rib", 256, 64, (g) => {
    for (let x = 0; x < 256; x++) {
      const k = 0.78 + 0.22 * Math.sin((x / 256) * Math.PI * 2 * 18); // 18 ribs across 6 m
      const v = Math.round(255 * k);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, 0, 1, 64);
    }
    g.fillStyle = "rgba(0,0,0,0.25)"; // top/bottom rails
    g.fillRect(0, 0, 256, 4); g.fillRect(0, 60, 256, 4);
  });
}

/** Our container's long side: deep navy, ribs, marigold band, EXIM ROUTES, box code. Stands out in any stack. */
export function heroSideTex() {
  return canvasTex("heroSide", 1024, 440, (g) => {
    g.fillStyle = "#13306b"; g.fillRect(0, 0, 1024, 440);
    for (let x = 0; x < 1024; x++) {
      const k = Math.sin((x / 1024) * Math.PI * 2 * 18);
      g.fillStyle = k > 0 ? `rgba(255,255,255,${0.07 * k})` : `rgba(0,0,0,${-0.22 * k})`;
      g.fillRect(x, 0, 1, 440);
    }
    g.fillStyle = "#ffab01"; g.fillRect(0, 300, 1024, 34); // marigold band
    g.fillStyle = "#ffffff"; g.font = "bold 128px Arial, sans-serif"; g.textBaseline = "middle";
    g.fillText("EXIM", 70, 175);
    g.fillStyle = "#ffab01"; g.fillText("ROUTES", 405, 175);
    g.fillStyle = "rgba(255,255,255,0.85)"; g.font = "bold 30px Arial, sans-serif";
    g.fillText("ERXU 210486 2   22G1", 70, 385);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 430, 1024, 10);
  });
}

/** Container doors: ribs, lock rods, CSC plate, marigold logo strip. */
export function heroDoorTex() {
  return canvasTex("heroDoor", 512, 512, (g) => {
    g.fillStyle = "#13306b"; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y++) {
      const k = Math.sin((y / 512) * Math.PI * 2 * 7);
      g.fillStyle = k > 0 ? `rgba(255,255,255,${0.05 * k})` : `rgba(0,0,0,${-0.18 * k})`;
      g.fillRect(0, y, 512, 1);
    }
    g.fillStyle = "#ffab01"; g.fillRect(0, 380, 512, 18);
    g.fillStyle = "#ffffff"; g.font = "bold 34px Arial, sans-serif"; g.fillText("ERXU 210486 2", 40, 80);
    g.fillStyle = "#d8d8d0"; g.fillRect(300, 150, 120, 70); // CSC plate
  });
}

/** Tileable sea normal map: a few travelling sine octaves → height → normals. 10 m per tile. */
export function seaNormalTex() {
  const hit = cache.get("sea");
  if (hit) return hit;
  const N = 256;
  const hgt = new Float32Array(N * N);
  const waves = [
    [1, 0, 2, 0.5], [0, 1, 3, 0.35], [1, 1, 4, 0.25], [2, -1, 6, 0.18], [-3, 2, 9, 0.1], [5, 3, 13, 0.06],
  ];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let h = 0;
      for (const [a, b, f, amp] of waves) h += amp * Math.sin(((a * x + b * y) / N) * Math.PI * 2 * (f / Math.hypot(a, b)) + f);
      hgt[y * N + x] = h;
    }
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const l = hgt[y * N + ((x - 1 + N) % N)], r = hgt[y * N + ((x + 1) % N)];
      const d = hgt[((y - 1 + N) % N) * N + x], u = hgt[((y + 1) % N) * N + x];
      const nx = (l - r) * 1.2, ny = (d - u) * 1.2, nz = 1;
      const len = Math.hypot(nx, ny, nz), i = (y * N + x) * 4;
      data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  cache.set("sea", t);
  return t;
}

/** Foam for the wake: white streaks fanning out, fading toward the far end + edges (alpha in the texture). */
export function foamTex() {
  return canvasTex("foam", 256, 512, (g) => {
    g.clearRect(0, 0, 256, 512);
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) {
      const v = rnd(); // 0 at the stern, 1 far behind
      const y = v * 512;
      const spread = 30 + v * 110;
      const side = rnd() < 0.5 ? -1 : 1;
      const x = 128 + side * (rnd() * spread * (rnd() < 0.6 ? 1 : 0.3));
      const a = (1 - v) * (0.25 + rnd() * 0.5);
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.beginPath();
      g.ellipse(x, y, 1 + rnd() * 4, 2 + rnd() * 9, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Hull name board (white on navy, transparent background). */
export function shipNameTex() {
  return canvasTex("shipName", 1024, 128, (g) => {
    g.clearRect(0, 0, 1024, 128);
    g.fillStyle = "#f2ebdd"; g.font = "bold 84px Arial, sans-serif"; g.textBaseline = "middle";
    g.fillText("EXIM VOYAGER", 20, 66);
  });
}
