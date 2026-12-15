"use client";

// One smooth-scroll engine for the whole story: Lenis drives the page, GSAP's ticker drives Lenis,
// ScrollTrigger listens. The 3D stage reads `scroll.s` (viewport heights) every frame — no React state.
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { toPage, toStory } from "@/config/scrollMap";

export const scroll = {
  /** story position in viewport heights of the original story (config/scrollMap: the page is shorter) */
  s: 0,
  /** px per vh */
  vh: 1,
  lenis: null as Lenis | null,
};

const listeners = new Set<(s: number) => void>();
export const onScroll = (fn: (s: number) => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

function update(y: number) {
  scroll.vh = window.innerHeight / 100;
  scroll.s = toStory(y / scroll.vh);
  listeners.forEach((fn) => fn(scroll.s));
}

/** Start the engine. `smooth` false = native scroll (static/reduced-motion mode). Returns a stop fn. */
export function startScroll(smooth: boolean) {
  gsap.registerPlugin(ScrollTrigger);
  if (!smooth) {
    const onNative = () => update(window.scrollY);
    addEventListener("scroll", onNative, { passive: true });
    onNative();
    return () => removeEventListener("scroll", onNative);
  }
  // "Super smooth" (user 2026-12-13): low lerp = long, silky glide; native touch scrolling kept.
  const lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false });
  scroll.lenis = lenis;
  lenis.on("scroll", (l: Lenis) => {
    update(l.scroll);
    ScrollTrigger.update();
  });
  if (process.env.NODE_ENV === "development") {
    // review scripts: jump to a STORY position in vh (scripts/review/scroll-frames.mjs)
    (window as unknown as { __scrollTo: (s: number) => void }).__scrollTo = (s) =>
      lenis.scrollTo((toPage(s) * window.innerHeight) / 100, { immediate: true, force: true });
  }
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  update(window.scrollY);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    scroll.lenis = null;
  };
}

/** Jump to a chapter (nav links). Smooth in full mode, native otherwise. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (scroll.lenis) scroll.lenis.scrollTo(el, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else el.scrollIntoView({ behavior: "smooth" });
}
