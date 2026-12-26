"use client";

// Route nav header (2026-12-15). Same bar as web/ (the user rejected a chameleon/slim header there): faint container
// ribs, chapters as containers on a quay line with a sailing ship (RouteNav), marigold Contact with a seal. It hides
// on scroll down and comes back on scroll up or when the mouse nears the top (not during a nav glide or with the menu open).
import { useEffect, useState } from "react";
import { chapters, site } from "@/config/site";
import { DotGrid } from "@/components/ui/DotGrid";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { onScroll, scrollToId } from "@/story/scroll";
import { RouteNav, stops } from "./RouteNav";

function useActiveChapter() {
  const [active, setActive] = useState("top");
  useEffect(
    () =>
      onScroll((s) => {
        const probe = s + 40; // a chapter counts once it fills ~40% of the screen
        const c = [...chapters].reverse().find((ch) => probe >= ch.vh[0]);
        setActive((prev) => (c && c.id !== prev ? c.id : prev));
      }),
    [],
  );
  return active;
}

/** Until when a nav click is gliding the page: the header stays put so the marker can be watched. */
let glideUntil = 0;

/** Pointer within this many px of the top edge brings the header back (and keeps it while scrolling there). */
const REVEAL_ZONE = 88;

function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let pointerTop = false;
    const on = () => {
      const y = window.scrollY;
      const d = y - last;
      if (Math.abs(d) < 6) return;
      last = y;
      setHidden(!pointerTop && performance.now() > glideUntil && d > 0 && y > 160);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerTop = e.clientY < REVEAL_ZONE;
      if (pointerTop) setHidden(false);
    };
    const leave = () => void (pointerTop = false);
    addEventListener("scroll", on, { passive: true });
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
  return [hidden, setHidden] as const;
}

/** Pages beside the story (catalogue, investors): links go back to the story's chapters; `page` lights its own link. */
type Page = "catalogue" | "investors";
const ALL_PAGES: { id: Page; href: string; label: string }[] = [
  { id: "catalogue", href: "/catalogue", label: "Catalogue" },
  { id: "investors", href: "/investors", label: "Investors" },
];
/** Investors stays hidden until that area is ported (site.investorsLive). */
const PAGES = ALL_PAGES.filter((p) => p.id !== "investors" || site.investorsLive);

export function Header({ page }: { page?: Page } = {}) {
  const home = !page;
  const storyActive = useActiveChapter();
  const active = home ? storyActive : "";
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useHideOnScroll();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  const href = (id: string) => (home ? `#${id}` : `/#${id}`);
  const go = (id: string) => (e: React.MouseEvent) => {
    if (!home) return; // plain link back to the story
    e.preventDefault();
    setOpen(false);
    setHidden(false);
    glideUntil = performance.now() + 2600; // scrollToId glides for 2.2 s
    scrollToId(id);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <header
      data-hidden={hidden && !open ? "" : undefined}
      onFocusCapture={() => setHidden(false)}
      className="site-header fixed inset-x-0 top-0 z-40 h-[72px] border-b border-white/10 bg-navy-900 text-white"
    >
      <div className="flex h-full items-stretch">
        <a href={home ? "#top" : "/"} onClick={go("top")} className="flex shrink-0 items-center px-5 md:px-8">
          <BrandLogo className="h-[39px] w-[140px]" />
        </a>

        <nav aria-label="Main" className="hidden min-w-0 flex-1 items-stretch lg:flex">
          <RouteNav active={active} live={home} href={href} go={go} />
          <span aria-hidden className="my-5 w-px shrink-0 bg-white/10" />
          {PAGES.map((p) => (
            <a
              key={p.id}
              href={p.href}
              aria-current={page === p.id ? "page" : undefined}
              className={`relative flex items-center px-3 font-display text-[0.78rem] uppercase tracking-[0.09em] transition-colors hover:text-marigold xl:px-4 ${
                page === p.id ? "text-marigold" : "text-white/75"
              }`}
            >
              {p.label}
              <span
                aria-hidden
                className={`absolute inset-x-3 bottom-[16px] h-0.5 bg-marigold transition-transform duration-300 xl:inset-x-4 ${page === p.id ? "scale-x-100" : "scale-x-0"}`}
              />
            </a>
          ))}
        </nav>

        <a
          href={href("contact")}
          onClick={go("contact")}
          className="group ml-auto hidden shrink-0 items-center gap-3 bg-marigold px-6 font-semibold text-navy-950 transition-colors hover:bg-white lg:ml-0 lg:flex xl:px-8"
        >
          Contact us
          {/* the seal: presses in like a stamp on hover */}
          <span
            aria-hidden
            className="grid size-9 place-items-center rounded-full border border-dashed border-navy-950/55 transition-transform duration-300 ease-[cubic-bezier(.3,1.6,.5,1)] group-hover:-rotate-12 group-hover:scale-90"
          >
            <DotGrid />
          </span>
        </a>

        {/* mobile: a short route strip, no labels (the menu carries the links) */}
        <div aria-hidden className="hidden min-w-0 flex-1 sm:flex lg:hidden">
          <RouteNav active={active} live={home} href={href} go={go} compact />
        </div>

        <button
          type="button"
          className="ml-auto px-5 sm:ml-0 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <span aria-hidden className="block h-0.5 w-6 bg-white" />
          <span aria-hidden className="mt-1.5 block h-0.5 w-6 bg-white" />
          <span aria-hidden className="mt-1.5 block h-0.5 w-4 bg-marigold" />
        </button>
      </div>

      <div id="mobile-menu" hidden={!open} className="fixed inset-x-0 bottom-0 top-[72px] overflow-y-auto bg-navy-900 lg:hidden">
        <nav aria-label="Mobile" className="flex flex-col p-6">
          {stops.map((c, i) => (
            <a
              key={c.id}
              href={href(c.id)}
              onClick={go(c.id)}
              aria-current={active === c.id ? "location" : undefined}
              className={`flex items-baseline gap-4 border-b border-white/10 py-4 font-display text-3xl ${active === c.id ? "text-marigold" : ""}`}
            >
              <span className="font-mono text-sm text-marigold/80">{String(i + 1).padStart(2, "0")}</span>
              {c.navLabel}
            </a>
          ))}
          {PAGES.map((p) => (
            <a key={p.id} href={p.href} className={`border-b border-white/10 py-4 font-display text-3xl ${page === p.id ? "text-marigold" : ""}`}>
              {p.label}
            </a>
          ))}
          <a
            href={href("contact")}
            onClick={go("contact")}
            className="mt-8 flex items-center justify-between bg-marigold px-6 py-4 font-semibold text-navy-950"
          >
            Contact us <DotGrid />
          </a>
        </nav>
      </div>
    </header>
  );
}
