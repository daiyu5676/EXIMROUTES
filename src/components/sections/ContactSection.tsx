import { OFFICES, mapsUrl } from "@/config/offices";
import { site } from "@/config/site";
import { DotGrid } from "@/components/ui/DotGrid";

// Contact (user 12-14): no longer a 3D sheet at the end of the story. The story ends on the globe and this section
// scrolls up over it (inspo: unitedcarriers.com contact + "Ready to move smarter?"). Placeholder copy; form not wired.
const REASONS = ["Sell recovered paper", "Buy recovered paper", "ERIS access", "Logistics partnership", "Investor enquiry", "Other"];

export function ContactSection() {
  const hub = OFFICES[0];
  return (
    <section id="contact" aria-labelledby="contact-title" className="contact-section">
      <div className="contact-grid">
        <div>
          <p className="eyebrow">Contact</p>
          <h2 id="contact-title" className="contact-title">Let&apos;s trade</h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/85">
            Selling bales or buying for your mill? Tell us the grade and the volume. A trader gets back to you within one business day.
          </p>
          <dl className="contact-cards">
            <div><dt>Email</dt><dd><a href={`mailto:${site.email}`}>{site.email}</a></dd></div>
            <div><dt>Phone</dt><dd><a href={`tel:${hub.phone?.replace(/\s/g, "")}`}>{hub.phone}</a></dd></div>
            <div><dt>Head office</dt><dd>{hub.addr.join(", ")}</dd></div>
            <div><dt>Follow</dt><dd><a href={site.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></dd></div>
          </dl>
        </div>

        <form className="contact-card" action="#" aria-label="Contact form">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-navy-900/70">Send an enquiry</p>
          <label className="field">
            <span>I want to</span>
            <select name="reason" defaultValue={REASONS[0]}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="field"><span>Full name *</span><input name="name" required autoComplete="name" /></label>
            <label className="field"><span>Company</span><input name="company" autoComplete="organization" /></label>
            <label className="field"><span>Email *</span><input name="email" type="email" required autoComplete="email" /></label>
            <label className="field"><span>Phone</span><input name="phone" type="tel" autoComplete="tel" /></label>
          </div>
          <label className="field"><span>Grade, volume, port</span><textarea name="message" rows={3} /></label>
          <button type="submit" className="btn btn-primary mt-2 self-start">Send enquiry <DotGrid /></button>
        </form>
      </div>

      <div className="offices">
        <p className="eyebrow">Our offices</p>
        <ul className="office-grid">
          {OFFICES.map((o) => (
            <li key={o.name} className="office-card">
              <p className="office-card-k">{o.hub ? "Head office · " : ""}{o.country}</p>
              <p className="office-card-name">{o.name}</p>
              <address>{o.addr.map((l) => <span key={l}>{l}</span>)}</address>
              <a href={`mailto:${o.email}`} className="office-card-mail">{o.email}</a>
              <a href={mapsUrl(o)} target="_blank" rel="noreferrer" className="office-card-dir">Directions ↗</a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
