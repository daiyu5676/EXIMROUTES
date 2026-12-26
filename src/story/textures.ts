// Procedural canvas textures for the services + voyage act (P5). Built once, lazily, client-side only.
// No downloads: everything is drawn here so the scene stays light.
import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();

export function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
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

/* ---------- labelled cargo containers (user 12-15: label the boxes in the yard / mill / ship) ---------- */

/** 8 label variants: box colour, made-up box code, grade, material, lane. Placeholder cargo, not real shipments.
 *  Box codes use our own fictional EXRU prefix (user 12-25): real owner prefixes (BMOU, CAIU…) belong to leasing firms. */
export const CARGO = [
  { c: "#3f566b", code: "EXRU 418220 7", grade: "OCC", mat: "Old corrugated containers", from: "USA", to: "INDIA" },
  { c: "#7a3b2e", code: "EXRU 302918 4", grade: "UBC", mat: "Aluminium beverage cans", from: "UK", to: "KOREA" },
  { c: "#566072", code: "EXRU 771045 1", grade: "SWL", mat: "Sorted white ledger", from: "UAE", to: "INDIA" },
  { c: "#6b6250", code: "EXRU 560332 9", grade: "HWS", mat: "Hard white shavings", from: "GERMANY", to: "INDONESIA" },
  { c: "#2f4d7a", code: "EXRU 239871 0", grade: "NDLKC", mat: "Double-lined kraft cuttings", from: "NETHERLANDS", to: "THAILAND" },
  { c: "#4a5d3f", code: "EXRU 884120 3", grade: "MIX", mat: "Mixed paper", from: "SINGAPORE", to: "VIETNAM" },
  { c: "#5e4a44", code: "EXRU 615507 6", grade: "CBS", mat: "Coated book stock", from: "AUSTRALIA", to: "INDIA" },
  { c: "#8a6a2c", code: "EXRU 407763 2", grade: "HOGGED", mat: "Hogged books", from: "SAUDI ARABIA", to: "MALAYSIA" },
] as const;

/** Long side of a cargo box: colour, ribs, box code, big grade, material, origin ▸ destination. */
export function cargoSideTex(i: number) {
  const v = CARGO[i % CARGO.length];
  return canvasTex(`cargoSide${i}`, 768, 330, (g) => {
    g.fillStyle = v.c; g.fillRect(0, 0, 768, 330);
    for (let x = 0; x < 768; x++) {
      const k = Math.sin((x / 768) * Math.PI * 2 * 18);
      g.fillStyle = k > 0 ? `rgba(255,255,255,${0.06 * k})` : `rgba(0,0,0,${-0.22 * k})`;
      g.fillRect(x, 0, 1, 330);
    }
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, 0, 768, 9); g.fillRect(0, 321, 768, 9);
    g.textBaseline = "middle";
    g.fillStyle = "rgba(240,236,226,0.9)"; g.font = "bold 24px Arial, sans-serif";
    g.fillText(v.code, 40, 40);
    g.textAlign = "right"; g.fillText("22G1  MAX 30 480 KG", 728, 40); g.textAlign = "left";
    g.fillStyle = "#f0ece2"; g.font = "bold 112px Arial, sans-serif";
    g.fillText(v.grade, 40, 140);
    // origin flag beside the grade (user 12-15: flags with the grades)
    drawFlag(g, v.from, 40 + g.measureText(v.grade).width + 28, 104, 96, 64);
    g.font = "bold 30px Arial, sans-serif"; g.fillStyle = "rgba(240,236,226,0.85)";
    g.fillText(v.mat.toUpperCase(), 42, 215);
    g.fillStyle = "#ffab01"; g.fillRect(40, 248, 6, 44);
    // lane: [flag] FROM ▸ [flag] TO
    g.font = "bold 32px Arial, sans-serif";
    let x = 62;
    drawFlag(g, v.from, x, 256, 45, 30); x += 57;
    g.fillStyle = "#f0ece2"; g.fillText(v.from, x, 271); x += g.measureText(v.from).width + 16;
    g.fillStyle = "#ffab01"; g.fillText("\u25B8", x, 271); x += 40;
    drawFlag(g, v.to, x, 256, 45, 30); x += 57;
    g.fillStyle = "#f0ece2"; g.fillText(v.to, x, 271);
  });
}

/** Door / end of a cargo box: the same colour, horizontal ribs, box code. */
export function cargoEndTex(i: number) {
  const v = CARGO[i % CARGO.length];
  return canvasTex(`cargoEnd${i}`, 256, 256, (g) => {
    g.fillStyle = v.c; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const k = Math.sin((y / 256) * Math.PI * 2 * 7);
      g.fillStyle = k > 0 ? `rgba(255,255,255,${0.05 * k})` : `rgba(0,0,0,${-0.18 * k})`;
      g.fillRect(0, y, 256, 1);
    }
    g.fillStyle = "rgba(240,236,226,0.85)"; g.font = "bold 18px Arial, sans-serif";
    g.fillText(v.code, 20, 36);
    g.fillStyle = "#d8d8d0"; g.fillRect(150, 80, 60, 36);
  });
}

/* ---------- simplified flags, drawn on canvas (no downloads, no emoji: Windows has no flag emoji) ---------- */

function star(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, n = 5, inner = 0.4) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * inner : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}
const bands = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cols: string[], vertical = false) =>
  cols.forEach((c, i) => {
    g.fillStyle = c;
    if (vertical) g.fillRect(x + (i * w) / cols.length, y, w / cols.length + 0.5, h);
    else g.fillRect(x, y + (i * h) / cols.length, w, h / cols.length + 0.5);
  });
function unionJack(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = "#012169"; g.fillRect(x, y, w, h);
  const diag = (col: string, lw: number) => {
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(x + w, y); g.lineTo(x, y + h); g.stroke();
  };
  diag("#fff", h * 0.2); diag("#c8102e", h * 0.08);
  g.fillStyle = "#fff"; g.fillRect(x + w * 0.42, y, w * 0.16, h); g.fillRect(x, y + h * 0.36, w, h * 0.28);
  g.fillStyle = "#c8102e"; g.fillRect(x + w * 0.46, y, w * 0.08, h); g.fillRect(x, y + h * 0.42, w, h * 0.16);
  g.restore();
}

/** Simplified national flag at (x, y), w×h, with a thin light border. Unknown country → grey. */
export function drawFlag(g: CanvasRenderingContext2D, country: string, x: number, y: number, w: number, h: number) {
  g.save();
  switch (country) {
    case "USA": {
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#fff" : "#b22234"; g.fillRect(x, y + (i * h) / 13, w, h / 13 + 0.5); }
      g.fillStyle = "#3c3b6e"; g.fillRect(x, y, w * 0.4, h * (7 / 13));
      g.fillStyle = "#fff";
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) star(g, x + w * 0.04 + c * w * 0.08, y + h * 0.07 + r * h * 0.12, h * 0.035);
      break;
    }
    case "UK": unionJack(g, x, y, w, h); break;
    case "UAE":
      bands(g, x, y, w, h, ["#00732f", "#fff", "#000"]);
      g.fillStyle = "#ff0000"; g.fillRect(x, y, w * 0.25, h);
      break;
    case "GERMANY": bands(g, x, y, w, h, ["#000", "#dd0000", "#ffce00"]); break;
    case "NETHERLANDS": bands(g, x, y, w, h, ["#ae1c28", "#fff", "#21468b"]); break;
    case "INDONESIA": bands(g, x, y, w, h, ["#ce1126", "#fff"]); break;
    case "THAILAND": bands(g, x, y, w, h, ["#a51931", "#f4f5f8", "#2d2a4a", "#2d2a4a", "#f4f5f8", "#a51931"]); break;
    case "SINGAPORE": {
      bands(g, x, y, w, h, ["#ef3340", "#fff"]);
      g.fillStyle = "#fff";
      g.beginPath(); g.arc(x + w * 0.2, y + h * 0.25, h * 0.17, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ef3340";
      g.beginPath(); g.arc(x + w * 0.25, y + h * 0.25, h * 0.16, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff";
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; star(g, x + w * 0.31 + Math.cos(a) * h * 0.08, y + h * 0.25 + Math.sin(a) * h * 0.08, h * 0.03); }
      break;
    }
    case "AUSTRALIA": {
      g.fillStyle = "#012169"; g.fillRect(x, y, w, h);
      unionJack(g, x, y, w / 2, h / 2);
      g.fillStyle = "#fff";
      star(g, x + w * 0.25, y + h * 0.75, h * 0.12, 7, 0.45);
      for (const [sx, sy] of [[0.75, 0.2], [0.62, 0.48], [0.88, 0.42], [0.75, 0.82]]) star(g, x + w * sx, y + h * sy, h * 0.06, 7, 0.45);
      break;
    }
    case "SAUDI ARABIA": {
      g.fillStyle = "#006c35"; g.fillRect(x, y, w, h);
      g.fillStyle = "#fff"; // script + sword, simplified
      g.fillRect(x + w * 0.22, y + h * 0.3, w * 0.56, h * 0.12);
      g.fillRect(x + w * 0.25, y + h * 0.62, w * 0.5, h * 0.05);
      break;
    }
    case "INDIA": {
      bands(g, x, y, w, h, ["#ff9933", "#fff", "#138808"]);
      g.strokeStyle = "#000080"; g.lineWidth = Math.max(1, h * 0.03);
      g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.13, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#000080"; g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.03, 0, Math.PI * 2); g.fill();
      break;
    }
    case "KOREA": {
      g.fillStyle = "#fff"; g.fillRect(x, y, w, h);
      const cx = x + w / 2, cy = y + h / 2, r = h * 0.25;
      g.fillStyle = "#cd2e3a"; g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.fill();
      g.fillStyle = "#0047a0"; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI); g.fill();
      g.fillStyle = "#000";
      for (const [tx, ty, a] of [[0.2, 0.22, 1], [0.8, 0.78, 1], [0.8, 0.22, -1], [0.2, 0.78, -1]]) {
        g.save(); g.translate(x + w * tx, y + h * ty); g.rotate(a * 0.98);
        for (let k = -1; k <= 1; k++) g.fillRect(-w * 0.07, k * h * 0.06 - h * 0.02, w * 0.14, h * 0.04);
        g.restore();
      }
      break;
    }
    case "VIETNAM":
      g.fillStyle = "#da251d"; g.fillRect(x, y, w, h);
      g.fillStyle = "#ffcd00"; star(g, x + w / 2, y + h / 2, h * 0.3);
      break;
    case "MALAYSIA": {
      for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? "#fff" : "#cc0001"; g.fillRect(x, y + (i * h) / 14, w, h / 14 + 0.5); }
      g.fillStyle = "#010066"; g.fillRect(x, y, w * 0.5, h * (8 / 14));
      g.fillStyle = "#fc0"; g.beginPath(); g.arc(x + w * 0.2, y + h * 0.29, h * 0.17, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#010066"; g.beginPath(); g.arc(x + w * 0.24, y + h * 0.29, h * 0.15, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fc0"; star(g, x + w * 0.37, y + h * 0.29, h * 0.11, 14, 0.5);
      break;
    }
    default: g.fillStyle = "#888"; g.fillRect(x, y, w, h);
  }
  g.strokeStyle = "rgba(240,236,226,0.6)"; g.lineWidth = 1.5; g.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
  g.restore();
}
