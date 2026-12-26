import { chapters, site } from "@/config/site";
import Link from "next/link";
import { OFFICES } from "@/config/offices";
import { GRADES } from "@/bale/grades";

// Footer (user 12-14, inspo unitedcarriers.com): a giant closing line, then brand / grades / services / offices columns
// and a legal bar. Privacy + Terms + Investors pages still to port from web/ (legacy zip): links hidden via site.*Live.
const SERVICES = ["Sourcing & quality check", "Loading & stuffing", "Trade finance & documents", "Port & loading", "Shipping & tracking", "ERIS trading platform"];

export function SiteFooter() {
  const hub = OFFICES[0];
  return (
    <footer className="site-footer">
      <p className="footer-giant" aria-hidden>
        Enabling paper <span>to live another day</span>
      </p>
      <div className="footer-grid">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/exim-logo-white.svg" alt="Exim Routes" className="h-12 w-auto" />
          <p className="mt-5 max-w-xs text-white/75">A global recyclable exchange: recovered paper and aluminium, from the supplier&apos;s yard to the mill.</p>
          <a href={site.linkedin} target="_blank" rel="noreferrer" aria-label="Exim Routes on LinkedIn" className="footer-social">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.06c.53-1 1.84-2.05 3.78-2.05 4.04 0 4.86 2.6 4.86 6v5.55h-4v-4.92c0-1.17-.02-2.68-1.67-2.68-1.66 0-1.92 1.27-1.92 2.6v5h-4V9.75Z" /></svg>
          </a>
        </div>
        <nav aria-label="Company" className="footer-col">
          <p>Company</p>
          {chapters.filter((c) => !c.hideInNav).map((c) => <Link key={c.id} href={`/#${c.id}`}>{c.navLabel}</Link>)}
          <Link href="/catalogue">Catalogue</Link>
          {site.investorsLive && <Link href="/investors">Investors</Link>}
          <Link href="/#contact">Contact us</Link>
        </nav>
        <div className="footer-col">
          <p>Grades we trade</p>
          {Object.values(GRADES).map((g) => <Link key={g.id} href={`/catalogue/${g.id}`}>{g.name}</Link>)}
        </div>
        <div className="footer-col">
          <p>Services</p>
          {SERVICES.map((s) => <Link key={s} href="/#services">{s}</Link>)}
        </div>
        <div className="footer-col footer-contact">
          <p>Head office</p>
          <address>{hub.addr.map((l) => <span key={l}>{l}</span>)}</address>
          <p>Operating across</p>
          <span>{OFFICES.map((o) => o.country).join(" / ")}</span>
          <p>Email</p>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <p>Phone</p>
          <a href={`tel:${hub.phone?.replace(/\s/g, "")}`}>{hub.phone}</a>
        </div>
      </div>
      <div className="footer-bar">
        <span>© {2026} Exim Routes. All rights reserved.</span>
        {(site.legalPagesLive || site.investorsLive) && (
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2">
            {site.legalPagesLive && <Link href="/privacy">Privacy policy</Link>}
            {site.legalPagesLive && <Link href="/terms">Terms of use</Link>}
            {site.investorsLive && <Link href="/investors">Investor relations</Link>}
          </nav>
        )}
      </div>
    </footer>
  );
}
