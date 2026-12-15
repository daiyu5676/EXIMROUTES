// Lean copies of bale textures for bales only seen at a distance: public/bales/<g>/far/*.webp
// colour 384px q72, relief (normal) 256px q70. Sources (public/bales/<g>/*.webp) are untouched.
import sharp from "sharp";
import { readdirSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
const root = "public/bales";
let total = 0;
for (const g of readdirSync(root)) {
  if (g === "swl") continue; // hero bale keeps full res
  const dir = join(root, g);
  if (!statSync(dir).isDirectory()) continue;
  mkdirSync(join(dir, "far"), { recursive: true });
  for (const k of ["front", "side", "top"]) for (const n of [false, true]) {
    const src = join(dir, `${k}${n ? "_n" : ""}.webp`);
    const out = join(dir, "far", `${k}${n ? "_n" : ""}.webp`);
    const info = await sharp(src).resize(n ? 256 : 384, n ? 256 : 384, { fit: "inside" }).webp({ quality: n ? 70 : 72, effort: 6 }).toFile(out);
    total += info.size;
  }
}
console.log("far total KB", Math.round(total / 1024));
