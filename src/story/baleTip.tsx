"use client";

// Hero: hover a bale in the pyramid → it lifts a touch and a tag shows its grade (code + name).
// One DOM tag, moved imperatively with the cursor (no React state per pointer move, no drei Html).
import { useEffect, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { GRADES, type GradeId } from "@/bale/grades";
import { scroll } from "./scroll";

/** Hover is only offered while the pyramid is the subject (hero, before the crane lifts). */
export const HOVER_UNTIL = 100;

const tip = { el: null as HTMLDivElement | null, grade: null as GradeId | null };

export function hoveredGrade() {
  return tip.grade;
}

function place(x: number, y: number) {
  if (tip.el) tip.el.style.translate = `${x + 18}px ${y + 18}px`;
}

/** Pointer handlers for one bale group. */
export function baleHover(grade: GradeId) {
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      if (scroll.s > HOVER_UNTIL || !tip.el) return;
      e.stopPropagation(); // front-most bale only
      tip.grade = grade;
      const G = GRADES[grade];
      tip.el.querySelector("b")!.textContent = G.label;
      tip.el.querySelector("span")!.textContent = G.name;
      place(e.nativeEvent.clientX, e.nativeEvent.clientY);
      tip.el.dataset.on = "1";
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      if (tip.grade !== grade) return;
      tip.grade = null;
      if (tip.el) tip.el.dataset.on = "";
      document.body.style.cursor = "";
    },
  };
}

/** The tag itself (render once, outside the Canvas). Follows the cursor; hides once the story moves on. */
export function BaleTip() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tip.el = ref.current;
    const move = (e: PointerEvent) => {
      if (!tip.grade) return;
      if (scroll.s > HOVER_UNTIL) {
        tip.grade = null;
        if (tip.el) tip.el.dataset.on = "";
        document.body.style.cursor = "";
        return;
      }
      place(e.clientX, e.clientY);
    };
    addEventListener("pointermove", move);
    return () => {
      removeEventListener("pointermove", move);
      tip.el = null;
    };
  }, []);
  return (
    <div ref={ref} className="bale-tip" aria-hidden>
      <b />
      <span />
    </div>
  );
}
