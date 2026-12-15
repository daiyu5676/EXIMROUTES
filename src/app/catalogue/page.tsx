import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CatalogueGrid } from "@/components/catalogue/CatalogueGrid";
import { PRODUCTS } from "@/config/catalogue";

export const metadata: Metadata = {
  title: "Catalogue",
  description: "Recovered paper and aluminium grades traded by Exim Routes: OCC, SWL, NDLKC, mixed paper, UBC and more, with specifications.",
};

export default function CataloguePage() {
  const origins = new Set(PRODUCTS.flatMap((p) => p.origins)).size;
  return (
    <>
      <Header page="catalogue" />
      <main className="cat-page">
        <section className="cat-hero">
          <p className="eyebrow">Catalogue</p>
          <h1 className="cat-h1">What we trade</h1>
          <p className="cat-lead">
            Recovered paper and aluminium, graded at the supplier&apos;s yard and shipped to mills worldwide.
            Every lot is weighed, moisture-tested and photographed before it is loaded.
          </p>
          <dl className="cat-stats">
            <div><dt>Grades</dt><dd>{PRODUCTS.length}</dd></div>
            <div><dt>Families</dt><dd>2</dd></div>
            <div><dt>Source regions</dt><dd>{origins}+</dd></div>
            <div><dt>Inspection</dt><dd>100%</dd></div>
          </dl>
        </section>

        <section aria-label="Grades" className="cat-wrap">
          <CatalogueGrid />
        </section>

        <section className="cat-cta">
          <div>
            <p className="eyebrow">Can&apos;t see your grade?</p>
            <h2 className="cat-h2">We source to your mill&apos;s spec</h2>
            <p className="cat-lead">Tell us the grade, volume and port, and our trade team will come back with availability and a quote.</p>
          </div>
          <Link href="/#contact" className="btn btn-primary">
            Talk to our team
            <svg className="btn-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" /></svg>
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
