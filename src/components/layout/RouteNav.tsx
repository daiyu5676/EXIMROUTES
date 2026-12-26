"use client";

// Route nav (2026-12-15): the story's chapters are containers waiting on one quay line; a ship sails the line with
// the scroll (bobbing, wake while it moves, turns round when you scroll back) and docks under the active chapter.
// The water behind it fills marigold. Per-frame work is imperative (refs + onScroll); React state only changes
// with the active chapter. Container + ship styles: globals.css "route nav".
import { useEffect, useRef } from "react";
import { chapters } from "@/config/site";
import { onScroll, scroll } from "@/story/scroll";

export const stops = chapters.filter((c) => !c.hideInNav);
const contactStart = chapters.find((c) => c.id === "contact")!.vh[0];
/** Where the ship docks: each stop, then the route's end (contact). */
const arrivals = [...stops.map((c) => c.vh[0]), contactStart];
/** The scroll-spy lights a chapter at s + 40 ≥ start, so the ship sails [start-80, start-40] and docks with it. */
const LEAD = 40;
const LEG = 40;

/** Ship position in legs: -1 = route origin, i = stop i, stops.length = route end. */
function legAt(s: number, snap: boolean) {
  let f = -1;
  for (let k = 0; k < arrivals.length; k++) {
    const t = (s - (arrivals[k] - LEAD - LEG)) / LEG;
    if (t <= 0) break;
    const u = Math.min(1, t);
    f = k - 1 + (snap ? (u >= 1 ? 1 : 0) : u * u * (3 - 2 * u));
    if (t < 1) break;
  }
  return f;
}

/** Side view, bow to the right: hull, bridge at the stern, a deck of containers. */
function Ship() {
  return (
    <svg viewBox="0 0 30 15" width="30" height="15" className="route-ship-hull" aria-hidden>
      <path d="M0.5 9.5h29l-3.6 5H3.4z" fill="var(--color-marigold)" />
      <path d="M2.2 11.6h25.6" stroke="var(--color-navy-900)" strokeWidth="0.8" />
      <rect x="2.5" y="2" width="4" height="7.5" fill="#fff" />
      <rect x="3.3" y="3" width="2.4" height="1.4" fill="var(--color-navy-900)" />
      <rect x="8" y="5.2" width="5.6" height="4.3" fill="var(--color-marigold)" />
      <rect x="14.2" y="5.2" width="5.6" height="4.3" fill="#fff" fillOpacity="0.85" />
      <rect x="20.4" y="5.2" width="5.6" height="4.3" fill="var(--color-marigold)" />
      <rect x="11" y="1" width="5.6" height="4.2" fill="#fff" fillOpacity="0.85" />
      <rect x="17.2" y="1" width="5.6" height="4.2" fill="var(--color-marigold)" />
    </svg>
  );
}

type Props = {
  /** active chapter id (scroll-spy) */
  active: string;
  /** false off the story (catalogue, investors): plain links, no ship */
  live: boolean;
  href: (id: string) => string;
  go: (id: string) => (e: React.MouseEvent) => void;
  /** mobile strip: dots and ship only, decorative (the menu carries the links) */
  compact?: boolean;
};

export function RouteNav({ active, live, href, go, compact = false }: Props) {
  const routeRef = useRef<HTMLDivElement>(null);
  const stopRefs = useRef<(HTMLElement | null)[]>([]);
  const shipRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!live) return;
    const route = routeRef.current!;
    const ship = shipRef.current!;
    let xs: number[] = []; // origin, stop centres, end (px inside the route)
    let lastX = -1;
    let still = 0;
    const snap = document.documentElement.dataset.motion !== "on";

    const measure = () => {
      xs = [0, ...stopRefs.current.map((el) => (el ? el.offsetLeft + el.offsetWidth / 2 : 0)), route.clientWidth];
      draw(scroll.s);
    };
    const draw = (s: number) => {
      if (xs.length < 2) return;
      const f = legAt(s, snap) + 1; // 0 … xs.length - 1
      const i = Math.min(Math.floor(f), xs.length - 2);
      const x = xs[i] + (xs[i + 1] - xs[i]) * (f - i);
      ship.style.transform = `translate3d(${x}px,0,0)`;
      fillRef.current!.style.transform = `scaleX(${xs[xs.length - 1] ? x / xs[xs.length - 1] : 0})`;
      if (lastX >= 0 && Math.abs(x - lastX) > 0.2) {
        ship.dataset.moving = "";
        ship.dataset.dir = x < lastX ? "back" : "ahead";
        clearTimeout(still);
        still = window.setTimeout(() => delete ship.dataset.moving, 220);
      }
      lastX = x;
    };

    const ro = new ResizeObserver(measure);
    ro.observe(route);
    document.fonts?.ready.then(measure);
    measure();
    const off = onScroll(draw);
    return () => {
      ro.disconnect();
      off();
      clearTimeout(still);
    };
  }, [live]);

  const activeIdx = active === "contact" ? stops.length : stops.findIndex((c) => c.id === active);
  // the waterline: full bar = 12px above the bottom edge; mobile strip = middle
  const line = compact ? "top-[60%]" : "top-[calc(100%-13px)]";

  return (
    <div ref={routeRef} className={`relative flex h-full flex-1 items-stretch justify-between ${compact ? "mx-4" : "mx-6"}`}>
      {/* water: origin buoy, line, end tick; the wake behind the ship fills marigold */}
      <span aria-hidden className={`pointer-events-none absolute inset-x-0 h-px bg-white/15 ${line}`}>
        <span ref={fillRef} className="absolute inset-0 origin-left bg-marigold/70" style={{ transform: "scaleX(0)" }} />
        <span className="absolute left-0 top-1/2 size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/40" />
        <span className="absolute right-0 top-1/2 h-[7px] w-px -translate-y-1/2 bg-white/40" />
      </span>

      <span aria-hidden className="w-3 shrink-0" />

      {stops.map((c, i) => {
        const state = i === activeIdx ? "active" : i < activeIdx ? "passed" : "ahead";
        const dot = (
          <span
            aria-hidden
            className={`absolute left-1/2 size-[6px] -translate-x-1/2 -translate-y-1/2 rotate-45 border transition-colors duration-300 ${line} ${
              state === "ahead" ? "border-white/45 bg-navy-900" : "border-marigold bg-marigold"
            }`}
          />
        );
        if (compact)
          return (
            <span key={c.id} ref={(el) => void (stopRefs.current[i] = el)} aria-hidden className="relative w-px">
              {dot}
            </span>
          );
        const short = c.navLabel.split(" ")[0];
        return (
          <a
            key={c.id}
            ref={(el) => void (stopRefs.current[i] = el)}
            href={href(c.id)}
            onClick={go(c.id)}
            aria-current={state === "active" ? "location" : undefined}
            className="group relative flex flex-col items-center px-1 pt-[15px] outline-none"
          >
            {/* the container: door end with the number, ribbed side with the name, corner castings */}
            <span data-state={state} className="route-box">
              <span className="route-box-door">{String(i + 1).padStart(2, "0")}</span>
              <span className="route-box-side">
                {short !== c.navLabel ? (
                  <>
                    <span className="xl:hidden">{short}</span>
                    <span className="hidden xl:inline">{c.navLabel}</span>
                  </>
                ) : (
                  c.navLabel
                )}
              </span>
            </span>
            {dot}
          </a>
        );
      })}

      <span aria-hidden className="w-3 shrink-0" />

      {live && (
        <span ref={shipRef} aria-hidden data-dir="ahead" className={`route-ship pointer-events-none absolute left-0 ${line}`}>
          <span className="route-ship-body">
            <span className="route-wake" />
            <Ship />
          </span>
        </span>
      )}
    </div>
  );
}
