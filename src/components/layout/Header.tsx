"use client";

// Ported from web/ as is (user rejected a chameleon/slim header there): navy bar, nav, marigold
// Contact block. Links glide through the story (Lenis); active chapter follows the scroll.
import { useEffect, useState } from "react";
import { chapters } from "@/config/site";
import { DotGrid } from "@/components/ui/DotGrid";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { onScroll, scrollToId } from "@/story/scroll";

const navChapters = chapters.filter((c) => !c.hideInNav);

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

/** Pages beside the story (catalogue, investors): links go back to the story's chapters; `page` lights its own link. */
type Page = "catalogue" | "investors";
const PAGES: { id: Page; href: string; label: string }[] = [
  { id: "catalogue", href: "/catalogue", label: "Catalogue" },
  { id: "investors", href: "/investors", label: "Investors" },
];

export function Header({ page }: { page?: Page } = {}) {
  const home = !page;
  const storyActive = useActiveChapter();
  const active = home ? storyActive : "";
  const [open, setOpen] = useState(false);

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
    scrollToId(id);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-[72px] border-b border-white/10 bg-navy-900 text-white">
      <div className="flex h-full items-stretch">
        <a href={home ? "#top" : "/"} onClick={go("top")} className="flex items-center px-5 md:px-8">
          <BrandLogo className="h-[39px] w-[140px]" />
        </a>

        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
          {navChapters.map((c) => {
            const isActive = active === c.id;
            return (
              <a
                key={c.id}
                href={href(c.id)}
                onClick={go(c.id)}
                aria-current={isActive ? "location" : undefined}
                className={`relative px-3 py-2 text-[0.95rem] transition-colors hover:text-marigold ${isActive ? "text-marigold" : ""}`}
              >
                {c.navLabel}
                <span
                  aria-hidden
                  className={`absolute inset-x-3 -bottom-0.5 h-0.5 bg-marigold transition-transform duration-300 ${isActive ? "scale-x-100" : "scale-x-0"}`}
                />
              </a>
            );
          })}
          {/* Investors area is ported from web/ in P8 */}
          <span className="ml-auto" />
          {PAGES.map((p) => (
            <a key={p.id} href={p.href} aria-current={page === p.id ? "page" : undefined}
              className={`relative px-4 py-2 text-[0.95rem] hover:text-marigold ${page === p.id ? "text-marigold" : ""}`}>
              {p.label}
              <span aria-hidden className={`absolute inset-x-4 -bottom-0.5 h-0.5 bg-marigold transition-transform duration-300 ${page === p.id ? "scale-x-100" : "scale-x-0"}`} />
            </a>
          ))}
        </nav>

        <a
          href={href("contact")}
          onClick={go("contact")}
          className="ml-auto hidden items-center gap-3 bg-marigold px-8 font-semibold text-navy-950 transition-colors hover:bg-white lg:ml-0 lg:flex"
        >
          Contact us
          <DotGrid />
        </a>

        <button
          type="button"
          className="ml-auto px-5 lg:hidden"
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
          {navChapters.map((c) => (
            <a key={c.id} href={href(c.id)} onClick={go(c.id)} className="border-b border-white/10 py-4 font-display text-3xl">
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
