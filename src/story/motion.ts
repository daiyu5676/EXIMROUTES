"use client";

import { useSyncExternalStore } from "react";

/**
 * full   = desktop: 3D stage + smooth scroll + post FX
 * lite   = phones / coarse pointers: same story, lighter render (no post FX, DPR 1)
 * static = reduced motion (production): no stage, content in normal flow
 * The gate script in layout.tsx sets html[data-motion]; dev always forces motion
 * (the author's Windows has animation effects off → Chrome reports reduced motion).
 */
export type MotionMode = "full" | "lite" | "static";

function read(): MotionMode {
  const m = document.documentElement.dataset.motion;
  if (!m) return "static";
  return matchMedia("(pointer: coarse), (max-width: 767px)").matches ? "lite" : "full";
}

function subscribe(cb: () => void) {
  const mq = matchMedia("(pointer: coarse), (max-width: 767px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Server render = static (content only); the client upgrades after hydration. */
export function useMotionMode(): MotionMode {
  return useSyncExternalStore(subscribe, read, () => "static");
}
