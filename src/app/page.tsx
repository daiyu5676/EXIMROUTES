import type { CSSProperties, ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { DotGrid } from "@/components/ui/DotGrid";
import { StoryClient } from "@/story/StoryClient";
import { chapters, site, STORY_VH } from "@/config/site";
import { toPage } from "@/config/scrollMap";
import { OFFICES } from "@/config/offices";
import { ContactSection } from "@/components/sections/ContactSection";
import { SiteFooter } from "@/components/layout/SiteFooter";

// Copy is placeholder (working agreement: real copy later). Figures are demo values.

type Side = "left" | "right";

/** About: reads as a scroll; `at` (vh) = when each statement starts lighting up (≈ its sheet pinning, FLY.about + 20·i); the camera holds on the board until the last one is read (world.ts 330). */
const ABOUT_FLOW = [
  { k: "Our vision", n: "01", at: 264, d: "A world where recovered paper never becomes waste, and every bale finds the mill that needs it." },
  { k: "Our mission", n: "02", at: 284, d: "To make recyclable trade simple, transparent and on time, from the supplier's yard to the mill's gate." },
  { k: "Value proposition", n: "03", at: 304, d: "One partner, port to mill: lots graded at source, finance and documents handled, every container tracked." },
];
/** Figures count up from `at` (vh), each as its sheet pins (FLY.figures + 12·i). Demo values. */
const FIGURES = [
  { v: 15, s: "+", l: "countries", at: 346 },
  { v: 100, s: "k+", l: "tonnes a year", at: 358 },
  { v: 2000, s: "+", l: "containers", at: 370 },
  { v: 6, s: "", l: "offices", at: 382 },
];

/** One copy block, shown while the scroll is inside [from, to] vh (fixed overlay in motion modes). */
function Beat({ id, vh, side = "left", chapterStart, children }: { id: string; vh: [number, number]; side?: Side; chapterStart: number; children: ReactNode }) {
  // laid out in page vh (scrollMap); data-from/to stay in story vh for the timeline maths
  const style = { "--b-top": toPage(vh[0]) - toPage(chapterStart), "--b-len": toPage(vh[1]) - toPage(vh[0]) } as CSSProperties;
  return (
    <div className="beat" data-beat={id} data-from={vh[0]} data-to={vh[1]} style={style}>
      <div className={`copy copy-${side}`}>{children}</div>
    </div>
  );
}

function Chapter({ id, children }: { id: string; children: (start: number) => ReactNode }) {
  const c = chapters.find((ch) => ch.id === id)!;
  const style = { "--c-top": toPage(c.vh[0]), "--c-len": toPage(c.vh[1]) - toPage(c.vh[0]) } as CSSProperties;
  return (
    <section id={id} className="chapter" style={style} aria-labelledby={`${id}-title`}>
      {children(c.vh[0])}
    </section>
  );
}

const Eyebrow = ({ children }: { children: ReactNode }) => <p className="eyebrow">{children}</p>;
const H2 = ({ id, children }: { id?: string; children: ReactNode }) => (
  <h2 id={id} className="mt-2 font-display text-4xl leading-[0.95] uppercase md:text-5xl">
    {children}
  </h2>
);
const P = ({ children }: { children: ReactNode }) => <p className="mt-4 text-[1.25rem] font-medium leading-relaxed text-white">{children}</p>;

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <>
      <Eyebrow>Services · {n}</Eyebrow>
      <h3 className="mt-2 font-display text-4xl uppercase leading-[0.95]">{title}</h3>
      <P>{children}</P>
    </>
  );
}

export default function Home() {
  return (
    <>
      <a href="#about" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-marigold focus:px-4 focus:py-2 focus:text-navy-950">
        Skip to content
      </a>
      <Header />
      <div aria-hidden className="story-poster" />
      <StoryClient />

      <main id="story" style={{ "--story-vh": toPage(STORY_VH) + 100 } as CSSProperties /* +1 viewport so s = STORY_VH is reachable */}>
        <Chapter id="top">
          {(c) => (
            <Beat id="hero" vh={[0, 120]} chapterStart={c}>
              <h1 id="top-title" className="hero-title">
                {["Global", "recyclable", "exchange"].map((t, i) => (
                  <span key={t} className="hero-line">
                    <span className={`hero-text${i === 2 ? " hero-accent" : ""}`} style={{ "--i": i } as CSSProperties}>{t}</span>{" "}
                  </span>
                ))}
              </h1>
              <P>We source recovered paper and aluminium from suppliers around the world and deliver it to the mills that turn it into something new.</P>
              <div className="mt-9 flex flex-wrap gap-3">
                <a href="#contact" className="btn btn-primary">
                  Talk to our team <DotGrid />
                </a>
                <a href="#services" className="btn btn-ghost">
                  How we deliver
                  <svg className="btn-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                    <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
                  </svg>
                </a>
              </div>
            </Beat>
          )}
        </Chapter>

        <Chapter id="about">
          {(c) => (
            <>
              <Beat id="about-a" vh={[255, 340]} chapterStart={c}>
                <Eyebrow>About</Eyebrow>
                <H2 id="about-title">A global recyclable exchange</H2>
                {/* Reads like a scroll (inspo: unitedcarriers.com): the column drifts up through a soft mask while each
                    statement's words light up from dim to white, in step with its sheet pinning (wall.tsx, FLY.about) */}
                <div className="flow">
                  <div className="flow-rail" aria-hidden><span className="flow-fill" /></div>
                  <div className="flow-view">
                    <div className="flow-track">
                      {ABOUT_FLOW.map((f) => (
                        <div key={f.k} className="flow-item" data-at={f.at}>
                          <p className="flow-k"><span>{f.n}</span> {f.k}</p>
                          <p className="flow-text">{f.d}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Beat>
              <Beat id="about-b" vh={[340, 425]} side="right" chapterStart={c}>
                <Eyebrow>In numbers</Eyebrow>
                <H2>Trade at scale</H2>
                {/* Each figure appears and counts up with the scroll (StoryClient, [data-count]) */}
                <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-7">
                  {FIGURES.map((f) => (
                    <div key={f.l} className="stat" data-at={f.at}>
                      <dt className="sr-only">{f.l}</dt>
                      <dd className="font-mono text-5xl tabular-nums text-white" data-count={f.v} data-suffix={f.s}>
                        {f.v.toLocaleString("en-US")}{f.s}
                      </dd>
                      <dd className="mt-1 text-base font-medium text-white/85">{f.l}</dd>
                    </div>
                  ))}
                </dl>
              </Beat>
            </>
          )}
        </Chapter>

        <Chapter id="partners">
          {(c) => (
            <Beat id="partners" vh={[425, 530]} chapterStart={c}>
              <Eyebrow>Customers &amp; partners</Eyebrow>
              <H2 id="partners-title">Trusted from mill to port</H2>
              <P>India&apos;s paper mills buy through us, and freight partners carry our cargo across five continents. Every logo on the board is a lane we run.</P>
              {site.investorsLive && (
                <a href="/investors" className="btn btn-ghost mt-7">
                  Investor relations
                  <svg className="btn-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                    <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
                  </svg>
                </a>
              )}
            </Beat>
          )}
        </Chapter>

        <Chapter id="services">
          {(c) => (
            <>
              <Beat id="qc" vh={[530, 590]} chapterStart={c}>
                <h2 id="services-title" className="sr-only">How we deliver</h2>
                <Step n="01" title="Sourcing & quality check">Every lot is checked at the supplier&apos;s yard before we buy: weighed, moisture-tested and graded for outthrows and prohibitives.</Step>
              </Beat>
              <Beat id="forklift" vh={[590, 650]} chapterStart={c}>
                <Step n="02" title="Loading & stuffing">Bales are loaded and photographed container by container.</Step>
              </Beat>
              <Beat id="docs" vh={[650, 725]} chapterStart={c}>
                <Step n="03" title="Trade finance & documents">Bills of lading, invoices, letters of credit and seals, handled end to end.</Step>
              </Beat>
              <Beat id="crane" vh={[725, 775]} chapterStart={c}>
                <Step n="04" title="Port & loading">Containers are cleared and loaded at the port of origin.</Step>
              </Beat>
              <Beat id="sail" vh={[775, 860]} chapterStart={c}>
                <Step n="05" title="Shipping & tracking">Each shipment is tracked until it reaches the mill.</Step>
              </Beat>
              <Beat id="arrival" vh={[860, 940]} side="right" chapterStart={c}>
                <Eyebrow>Delivered</Eyebrow>
                <H2>At the mill, on time</H2>
              </Beat>
            </>
          )}
        </Chapter>

        <Chapter id="eris">
          {(c) => (
            <>
              <Beat id="eris-a" vh={[1000, 1053]} chapterStart={c}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/eris-logo-white.svg" alt="ERIS" className="mb-7 h-16 w-auto" />
                <Eyebrow>Exim Routes Intelligence System</Eyebrow>
                <H2 id="eris-title">Every bale, on record</H2>
                <P>ERIS is our closed B2B marketplace for recovered paper. Every lot carries its grade, photos, weight and contract, from the supplier&apos;s yard to the mill.</P>
              </Beat>
              <Beat id="eris-b" vh={[1053, 1106]} chapterStart={c}>
                <Eyebrow>How it works</Eyebrow>
                <H2>Trade in three taps</H2>
                <ol className="eris-steps">
                  {[
                    ["See the market", "Live prices by grade and port, with demand signals from the mills."],
                    ["Accept an offer", "Verified counterparties only. Terms are clear before you commit."],
                    ["Sign and track", "The contract signs in the app; the lot is tracked until it is delivered."],
                  ].map(([t, d], i) => (
                    <li key={t}><span>0{i + 1}</span><div><b>{t}</b><p>{d}</p></div></li>
                  ))}
                </ol>
              </Beat>
              <Beat id="eris-c" vh={[1106, 1160]} chapterStart={c}>
                <Eyebrow>Built for both sides</Eyebrow>
                <H2>Trade on ERIS</H2>
                <div className="eris-aud">
                  <div><p>For buyers</p><b>Paper mills</b><span>Consistent grades, landed on time, priced in the open.</span></div>
                  <div><p>For suppliers</p><b>Yards &amp; MRFs</b><span>Reach India&apos;s mills directly and get paid on delivery.</span></div>
                </div>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#contact" className="btn btn-primary">Request a demo <DotGrid /></a>
                </div>
              </Beat>
            </>
          )}
        </Chapter>

        <Chapter id="global">
          {(c) => (
            <Beat id="globe" vh={[1270, 1480]} chapterStart={c}>
              <Eyebrow>Global presence</Eyebrow>
              <H2 id="global-title">Six offices, one network</H2>
              <P>Hover an office on the globe for its address.</P>
              <ul className="mt-6 grid grid-cols-2 gap-x-8 gap-y-3 font-mono text-base text-white">
                {OFFICES.map((o) => (
                  <li key={o.name}>{o.name}, {o.country}</li>
                ))}
              </ul>
            </Beat>
          )}
        </Chapter>

      </main>

      {/* after the story: contact scrolls up over the globe, then the footer (user 12-14) */}
      <ContactSection />
      <SiteFooter />
      {process.env.NODE_ENV === "development" && <div id="dev-stats" className="fixed bottom-2 right-2 z-50 font-mono text-[10px] text-white/50" />}
    </>
  );
}
