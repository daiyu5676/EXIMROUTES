"""Bale face textures from a user photo.

Usage: python -I scripts/make_bale_textures.py <grade> <photo> <front> <side> <top>
  each crop = "x0,y0,x1,y1" as fractions of the photo (0..1).
Writes public/bales/<grade>/{front,side,top}{,_n,_h}.webp:
  colour (sRGB), normal map (from luminance relief), height (relief + face bulge, edges pinned to 0
  so neighbouring faces of the box meet without cracks).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

OUT_W = 1024  # longest side of each face texture


def crop(im: Image.Image, frac: str) -> Image.Image:
    x0, y0, x1, y1 = (float(v) for v in frac.split(","))
    W, H = im.size
    return im.crop((round(x0 * W), round(y0 * H), round(x1 * W), round(y1 * H)))


def upscale(im: Image.Image) -> Image.Image:
    s = OUT_W / max(im.size)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))


def even_light(rgb: np.ndarray, target: np.ndarray | None) -> np.ndarray:
    """Flatten the photo's baked large-scale lighting so our own key light reads (keep small detail).
    `target` = the grade's own mean colour (from its front face) so side/top match it; None = keep."""
    lum = rgb.mean(axis=2)
    low = ndimage.gaussian_filter(lum, sigma=lum.shape[0] / 6)
    gain = np.clip(low.mean() / np.maximum(low, 1e-3), 0.8, 1.25)
    rgb = rgb * gain[..., None]
    if target is not None:  # match this face to the grade's front (keeps OCC brown, SWL white)
        rgb = rgb * (target / rgb.reshape(-1, 3).mean(axis=0))
    return np.clip(rgb, 0, 1)


def maps(rgb: np.ndarray):
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    # relief: dark gaps between sheets = low, bright sheet edges = high
    fine = ndimage.gaussian_filter(lum, 1.2)
    broad = ndimage.gaussian_filter(lum, 12)
    relief = np.clip((fine - broad) * 2.2 + 0.5, 0, 1)

    # normal from relief
    dx = ndimage.sobel(ndimage.gaussian_filter(relief, 1.0), axis=1)
    dy = ndimage.sobel(ndimage.gaussian_filter(relief, 1.0), axis=0)
    k = 1.4
    n = np.dstack([-dx * k, dy * k, np.ones_like(relief)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    normal = (n * 0.5 + 0.5)

    # height = relief detail + gentle bulge, pinned to 0 at the edges
    h, w = relief.shape
    yy, xx = np.mgrid[0:h, 0:w]
    u, v = xx / (w - 1), yy / (h - 1)
    bulge = np.sin(np.pi * u) ** 0.6 * np.sin(np.pi * v) ** 0.6
    edge = np.clip(np.minimum.reduce([u, 1 - u, v, 1 - v]) / 0.04, 0, 1)
    soft = ndimage.gaussian_filter(relief, 3.0)  # displacement wants big forms, not pixel noise
    height = np.clip((0.8 * bulge + 0.2 * soft * (0.4 + 0.6 * bulge)) * edge, 0, 1)
    return normal, height


def save(arr: np.ndarray, path: Path, gray=False):
    a = (np.clip(arr, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(a, "L" if gray else "RGB").save(path, "WEBP", quality=88, method=6)


def main():
    grade, photo, *crops = sys.argv[1:]
    src = Image.open(photo).convert("RGB")
    out = Path(__file__).resolve().parent.parent / "public" / "bales" / grade
    out.mkdir(parents=True, exist_ok=True)
    target = None
    for name, frac in zip(["front", "side", "top"], crops):
        face = upscale(crop(src, frac))
        rgb = even_light(np.asarray(face, dtype=np.float32) / 255, target)
        if target is None:
            target = rgb.reshape(-1, 3).mean(axis=0)
        normal, height = maps(rgb)
        save(rgb, out / f"{name}.webp")
        save(normal, out / f"{name}_n.webp")
        save(height, out / f"{name}_h.webp", gray=True)
        print(name, face.size)


if __name__ == "__main__":
    main()
