import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { BaleGallery } from "@/components/catalogue/BaleGallery";
import { PRODUCTS, photo, product } from "@/config/catalogue";
import { site } from "@/config/site";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ grade: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/catalogue/[grade]">): Promise<Metadata> {
  const p = product((await params).grade);
  if (!p) return {};
  return { title: `${p.label}: ${p.name}`, description: p.summary };
}

const Arrow = () => (
  <svg className="btn-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" /></svg>
);

export default async function GradePage({ params }: PageProps<"/catalogue/[grade]">) {
  const p = product((await params).grade);
  if (!p) notFound();
  const i = PRODUCTS.indexOf(p);
  const others = [1, 2, 3].map((k) => PRODUCTS[(i + k) % PRODUCTS.length]);
  const quote = `mailto:${site.email}?subject=${encodeURIComponent(`Quote request: ${p.label} (${p.name})`)}&body=${encodeURIComponent(
    `Grade: ${p.label}\nVolume (t / month):\nDestination port:\nIncoterm:\n`,
  )}`;
  const specs: [string, string][] = [
    ["Standard", p.standard],
    ["Moisture", p.specs.moisture],
    ["Prohibitives", p.specs.prohibitives],
    ["Outthrows", p.specs.outthrows],
    ["Packing", p.specs.packing],
    ["Container load", p.specs.load],
  ];

  return (
    <>
      <Header page="catalogue" />
      <main className="cat-page">
        <nav aria-label="Breadcrumb" className="cat-crumbs">
          <Link href="/catalogue">Catalogue</Link>
          <span aria-hidden>/</span>
          <span aria-current="page">{p.label}</span>
        </nav>

        <section className="grade-top">
          <BaleGallery id={p.id} name={p.name} />
          <div className="grade-info">
            <p className="eyebrow">{p.family === "metal" ? "Aluminium" : "Recovered paper"} · {p.standard}</p>
            <h1 className="cat-h1">{p.label}</h1>
            <p className="grade-name">{p.name}</p>
            <p className="cat-lead">{p.about}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={quote} className="btn btn-primary">Request a quote <Arrow /></a>
              <Link href="/#contact" className="btn btn-ghost">Talk to our team</Link>
            </div>
          </div>
        </section>

        <section className="grade-specs" aria-labelledby="specs">
          <h2 id="specs" className="cat-h2">Specifications</h2>
          <dl className="spec-grid">
            {specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <div className="grade-lists">
            <div>
              <h3>Sourced from</h3>
              <ul className="chips">{p.origins.map((o) => <li key={o}>{o}</li>)}</ul>
            </div>
            <div>
              <h3>Used for</h3>
              <ul className="chips">{p.uses.map((u) => <li key={u}>{u}</li>)}</ul>
            </div>
          </div>
          <p className="spec-note">Specifications are indicative. Every lot ships with its own inspection report: weight, moisture, photos and contaminant check.</p>
        </section>

        <section className="cat-wrap" aria-labelledby="more">
          <h2 id="more" className="cat-h2">More grades</h2>
          <ul className="more-grid">
            {others.map((o) => (
              <li key={o.id}>
                <Link href={`/catalogue/${o.id}`} className="more-card">
                  <span className="more-shot"><Image src={photo(o.id)} alt="" fill sizes="(min-width: 768px) 25vw, 45vw" /></span>
                  <span className="more-tx"><b>{o.label}</b><span>{o.name}</span></span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/catalogue" className="btn btn-ghost mt-8">All grades <Arrow /></Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
