"use client";

// Boots the story on the client: smooth scroll, the 3D stage (client-only) and the copy reveals.
import { useEffect } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { startScroll } from "./scroll";
import { markReady } from "./intro";
import { ErisApp } from "./ErisApp";
import { useMotionMode } from "./motion";

const Stage = dynamic(() => import("./Stage"), { ssr: false });

export function StoryClient() {
  const mode = useMotionMode();
  const moving = mode !== "static";

  useEffect(() => startScroll(moving), [moving]);
  // never leave the hero copy waiting forever (slow GPU / 3D off): reveal it after 6 s regardless
  useEffect(() => {
    const t = setTimeout(markReady, moving ? 6000 : 0);
    return () => clearTimeout(t);
  }, [moving]);

  // Copy blocks (P3, user: "text too monotonous"): each [data-beat] marks its scroll range. Scrubbed choreography:
  // heading words rise out of a mask, the other lines follow in a stagger; on exit the words lift away first.
  useGSAP(
    () => {
      if (!moving) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      const beats = gsap.utils.toArray<HTMLElement>("[data-beat]");
      beats.forEach((beat, i) => {
        const copy = beat.querySelector<HTMLElement>(".copy");
        if (!copy) return;
        const head = copy.querySelector<HTMLElement>("h1, h2");
        const isHero = beat.dataset.beat === "hero";
        // hero: a marigold bar wipes across each line and reveals it; other headings: words rise out of a mask
        const words = !head || isHero ? [] : SplitText.create(head, { type: "words", mask: "words" }).words;
        const texts = gsap.utils.toArray<HTMLElement>(".hero-text", copy);
        const rest = Array.from(copy.children).filter((el) => el !== head);
        // empty targets make GSAP warn; every tween below sits at an absolute position, so skipping one keeps timing
        const add = (list: Element[], fn: () => void) => { if (list.length) fn(); };
        const last = i === beats.length - 1; // contact stays on screen
        const tl = gsap.timeline({
          scrollTrigger: { trigger: beat, start: "top top", end: "bottom top", scrub: true },
          defaults: { ease: "none" },
        });
        if (isHero) {
          gsap.set(copy, { autoAlpha: 1 }); // intro is CSS (globals.css), see there
        } else {
          tl.fromTo(copy, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.005 }, 0);
          add(words, () => tl.fromTo(words, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, ease: "power3.out", duration: 0.08, stagger: 0.012 }, 0.005));
          add(rest, () => tl.fromTo(rest, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, ease: "power2.out", duration: 0.07, stagger: 0.02 }, 0.04));
        }
        // scroll position (vh) → timeline fraction of this beat
        const from = +(beat.dataset.from ?? 0), to = +(beat.dataset.to ?? 1);
        const f = (el: HTMLElement) => (+(el.dataset.at ?? from) - from) / (to - from);
        // flow (about, inspo unitedcarriers.com): the track drifts up through the masked view while the words of each
        // statement light up dim → white, one statement per sheet pinning; the rail fills alongside
        const flow = gsap.utils.toArray<HTMLElement>(".flow-item", copy);
        const track = copy.querySelector<HTMLElement>(".flow-track"), view = copy.querySelector<HTMLElement>(".flow-view");
        if (flow.length && track && view) {
          // the text scrolls as you read: statement k slides to the top of the view while its words light up,
          // then the next one takes over; the last one finishes before the camera moves on
          const T = flow.map(f), end = Math.min(0.84, T[T.length - 1] + 0.26);
          const topOf = (k: number) => () => -Math.min(flow[k].offsetTop - flow[0].offsetTop, Math.max(0, track.scrollHeight - view.clientHeight));
          flow.forEach((el, k) => {
            const a = T[k], b = k + 1 < flow.length ? T[k + 1] : end;
            if (k > 0) tl.to(track, { y: topOf(k), ease: "power1.inOut", duration: Math.min(0.08, b - a) }, a - 0.02);
            const ws = SplitText.create(el.querySelector(".flow-text")!, { type: "words" }).words;
            const span = Math.max(0.04, b - a - 0.03), d = 0.03;
            tl.fromTo(el.querySelector(".flow-k"), { opacity: 0.25 }, { opacity: 1, duration: 0.02 }, a);
            tl.fromTo(ws, { opacity: 0.14 }, { opacity: 1, duration: d, stagger: Math.max(0, span - d) / ws.length }, a);
          });
          const fill = copy.querySelector(".flow-fill");
          if (fill) tl.fromTo(fill, { scaleY: 0 }, { scaleY: 1, duration: end - T[0] }, T[0]);
        }
        // stats: each appears and counts up to its value
        gsap.utils.toArray<HTMLElement>(".stat", copy).forEach((st) => {
          const num = st.querySelector<HTMLElement>("[data-count]");
          if (!num) return;
          const a = f(st), target = +(num.dataset.count ?? 0), suf = num.dataset.suffix ?? "";
          const o = { v: 0 };
          tl.fromTo(st, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, ease: "power2.out", duration: 0.04 }, a);
          // scramble: every digit spins, then they lock left → right on the real number
          const final = target.toLocaleString("en-US") + suf;
          const digits = [...final].filter((ch) => ch >= "0" && ch <= "9").length;
          tl.fromTo(o, { v: 0 }, {
            v: 1, ease: "none", duration: 0.14,
            onUpdate: () => {
              let seen = 0;
              num.textContent = [...final].map((ch) => {
                if (ch < "0" || ch > "9") return ch;
                seen++;
                return o.v >= 0.25 + (0.7 * seen) / digits ? ch : String(Math.floor(Math.random() * 10));
              }).join("");
            },
          }, a);
        });
        tl.set({}, {}, 0.84); // hold until 84%
        if (last) return;
        if (isHero) add(texts, () => tl.fromTo(texts, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24, ease: "power2.in", duration: 0.07, stagger: 0.015, immediateRender: false }, 0.84));
        add(words, () => tl.fromTo(words, { yPercent: 0 }, { yPercent: -115, ease: "power2.in", duration: 0.07, stagger: 0.008, immediateRender: false }, 0.84));
        add(rest, () => tl.fromTo(rest, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -20, ease: "power2.in", duration: 0.06, stagger: 0.012, immediateRender: false }, 0.85));
        tl.to(copy, { autoAlpha: 0, duration: 0.005 }, 0.96).set({}, {}, 1);
      });
      ScrollTrigger.refresh();
      // counters write text directly: put the real values back when the timelines are reverted
      return () => gsap.utils.toArray<HTMLElement>("[data-count]").forEach((n) => {
        n.textContent = (+(n.dataset.count ?? 0)).toLocaleString("en-US") + (n.dataset.suffix ?? "");
      });
    },
    { dependencies: [moving] }, // useGSAP reverts every tween + trigger on change/unmount
  );

  return moving ? (
    <>
      <Stage mode={mode} />
      <ErisApp />
    </>
  ) : null;
}
