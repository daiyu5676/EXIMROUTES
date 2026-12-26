"use client";

// ERIS chapter (DOM, crisp). The app first sits exactly over the 3D scanner screen (ErisAnchor writes --ex/--ey/--ew/--eh/--es),
// then grows into a rugged phone (bezel matches the scanner) on its own stage: navy → burgundy backdrop, ERIS watermark,
// drifting dot grid. The six ERIS advantages (original site) pop out around the phone one by one, and the screens scrub
// with the scroll. While the backdrop covers the screen the 3D canvas pauses (Stage: StoryPause). Placeholder data.
import { useEffect, useRef, type CSSProperties } from "react";
import { scroll } from "./scroll";
import { ERIS_DOM_FROM, ERIS_MORPH, SCAN_BEEP, SCAN_SIZE, SCAN_WORKER } from "./world";

export const ERIS_BASE_W = 360; // design width (px); scaled to the projected rect
/** The phone's final rect (px), right side, phone aspect: shared with ErisAnchor so the morph lands exactly here. */
export function erisPanelRect(W: number, H: number) {
  const ph = H * 0.74, pw = ph * (SCAN_SIZE.w / SCAN_SIZE.h);
  return { x: W * 0.69 - pw / 2, y: H * 0.54 - ph / 2, w: pw, h: ph };
}

const SCREENS: { id: string; from: number }[] = [
  { id: "scan", from: SCAN_WORKER.raise[1] - 2 },
  { id: "match", from: SCAN_BEEP },
  { id: "record", from: 1000 },
  { id: "trade", from: 1053 },
  { id: "done", from: 1106 },
  { id: "track", from: 1130 }, // the world map (then the panel fades; the globe image fades in)
];
const SHOW_FROM = ERIS_DOM_FROM, HIDE: [number, number] = [1150, 1162];
/** Backdrop: in while the screen grows, opaque through the chapter, out as the dot globe takes over. */
const STAGE_IN: [number, number] = [ERIS_MORPH[0], ERIS_MORPH[1] - 2], STAGE_OUT: [number, number] = [1146, 1160];

/** ERIS advantages (original site); `at` = vh when each pops out (in step with the screen it relates to). */
const PERKS = [
  { at: 1006, side: "l", t: "Closed marketplace", d: "Verified mills and suppliers only.", icon: "lock" },
  { at: 1024, side: "r", t: "Quality assurance", d: "Inspection photos and moisture reports on every lot.", icon: "check" },
  { at: 1058, side: "l", t: "Price discovery", d: "Live prices by grade and port.", icon: "chart" },
  { at: 1072, side: "r", t: "AI-driven insights", d: "Demand and price signals before you quote.", icon: "spark" },
  { at: 1088, side: "l", t: "On-the-go trading", d: "Offer, accept and sign from your phone.", icon: "phone" },
  { at: 1110, side: "r", t: "Multichannel", d: "Updates on email, WhatsApp and in the app.", icon: "chat" },
] as const;
const ICON: Record<string, string> = {
  lock: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z",
  check: "M4 12.5l5 5L20 6.5",
  chart: "M4 19h16M6 15l4-5 4 3 5-7",
  spark: "M12 3v5M12 16v5M3 12h5M16 12h5M6.5 6.5l3 3M14.5 14.5l3 3M17.5 6.5l-3 3M9.5 14.5l-3 3",
  phone: "M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2",
  chat: "M4 5h16v11H9l-5 4z",
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function ErisApp() {
  const app = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const perks = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0, last = "", lastPerk = "", lastO = -1, lastStage = -1;
    const perkEls = Array.from(perks.current?.querySelectorAll<HTMLElement>(".eris-perk") ?? []);
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = app.current, st = stage.current, pk = perks.current;
      if (!el || !st || !pk) return;
      const s = scroll.s;
      // far outside the chapter: nothing to do (keeps the loop ~free)
      if (s < SCAN_WORKER.raise[0] - 10 || s > HIDE[1] + 10) {
        if (lastO !== 0) { el.style.opacity = "0"; el.style.visibility = "hidden"; st.style.opacity = "0"; pk.style.opacity = "0"; lastO = 0; lastStage = 0; }
        return;
      }
      const o = s < SHOW_FROM || s > HIDE[1] ? 0 : clamp01((s - SHOW_FROM) / 2) * (1 - clamp01((s - HIDE[0]) / (HIDE[1] - HIDE[0])));
      if (Math.abs(o - lastO) > 0.002) {
        el.style.opacity = String(o);
        el.style.visibility = o > 0 ? "visible" : "hidden";
        lastO = o;
      }
      const so = clamp01((s - STAGE_IN[0]) / (STAGE_IN[1] - STAGE_IN[0])) * (1 - clamp01((s - STAGE_OUT[0]) / (STAGE_OUT[1] - STAGE_OUT[0])));
      if (Math.abs(so - lastStage) > 0.002) { st.style.opacity = String(so); lastStage = so; }
      st.style.setProperty("--p", String(s - 1000)); // parallax / drift of the backdrop
      // after the morph the phone rect is pure layout (the 3D canvas may be paused): write it here
      const m = clamp01((s - ERIS_MORPH[0]) / (ERIS_MORPH[1] - ERIS_MORPH[0]));
      el.style.setProperty("--em", String(m));
      if (s >= ERIS_MORPH[1]) {
        const r = erisPanelRect(innerWidth, innerHeight);
        el.style.setProperty("--ex", `${r.x}px`); el.style.setProperty("--ey", `${r.y}px`);
        el.style.setProperty("--ew", `${r.w}px`); el.style.setProperty("--eh", `${r.h}px`);
        el.style.setProperty("--es", String(r.w / ERIS_BASE_W));
        pk.style.setProperty("--pl", `${r.x}px`); pk.style.setProperty("--pr", `${r.x + r.w}px`);
        pk.style.setProperty("--pt", `${r.y}px`); pk.style.setProperty("--ph", `${r.h}px`);
      }
      pk.style.opacity = String(o * clamp01((s - 1002) / 3) * (1 - clamp01((s - 1140) / 8)));  // perks leave before the map wraps
      // screens + scrubbed details
      let id = SCREENS[0].id;
      for (const k of SCREENS) if (s >= k.from) id = k.id;
      if (id !== last) { el.dataset.screen = id; last = id; }
      el.style.setProperty("--rec", String(clamp01((s - 1004) / 40)));
      el.style.setProperty("--trade", String(clamp01((s - 1055) / 44)));
      el.style.setProperty("--done", String(clamp01((s - 1108) / 14)));
      // advantages: each pops out at its `at`; the newest is highlighted
      let act = -1;
      PERKS.forEach((p, i) => { if (s >= p.at) act = i; });
      const key = String(act);
      if (key !== lastPerk) {
        perkEls.forEach((p, i) => { p.classList.toggle("is-on", i <= act); p.classList.toggle("is-active", i === act); });
        lastPerk = key;
      }
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      {/* ERIS's own stage: replaces the empty void while the app is on screen */}
      <div ref={stage} className="eris-stage" aria-hidden>
        <div className="eris-stage-grid" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="eris-stage-mark" src="/brand/eris-logo-white.svg" alt="" />
        <div className="eris-stage-glow" />
      </div>

      <div ref={perks} className="eris-perks" aria-hidden>
        {PERKS.map((p, i) => (
          <div key={p.t} className={`eris-perk eris-perk-${p.side}`} style={{ "--i": Math.floor(i / 2) } as CSSProperties}>
            <span className="eris-perk-ic">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[p.icon]} /></svg>
            </span>
            <span className="eris-perk-tx"><b>{p.t}</b><small>{p.d}</small></span>
            <i className="eris-perk-line" />
          </div>
        ))}
      </div>

      <div ref={app} id="eris-app" className="eris-app" aria-hidden data-screen="scan">
        <div className="eris-inner">
          <div className="eris-status"><span>9:41</span><span className="eris-notch" /><span>5G ▮▮▮</span></div>
          <header className="eris-bar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="eris-logo" src="/brand/eris-logo-white.svg" alt="ERIS" />
            <span className="eris-avatar">NR</span>
          </header>

          <section data-s="scan" className="eris-screen">
            <p className="eris-k">Scan lot</p>
            <div className="eris-viewfinder"><i /><i /><i /><i /><span className="eris-laser" /><div className="eris-bars" /></div>
            <p className="eris-hint">Point at the barcode on the bale</p>
          </section>

          <section data-s="match" className="eris-screen">
            <p className="eris-ok">✓ Match found</p>
            <div className="eris-card">
              <p className="eris-k">Lot</p>
              <p className="eris-big">ER-58C1</p>
              <dl className="eris-dl">
                <dt>Grade</dt><dd>SWL · Sorted white ledger</dd>
                <dt>Weight</dt><dd>842 kg</dd>
                <dt>Box</dt><dd>ERXU 210486 2</dd>
                <dt>Status</dt><dd className="eris-chip">Arrived at mill</dd>
              </dl>
            </div>
          </section>

          <section data-s="record" className="eris-screen">
            <div className="eris-row"><span className="eris-k">Lot record</span><span className="eris-chip">Verified</span></div>
            <p className="eris-big">ER-58C1 <small>SWL · 842 kg</small></p>
            <div className="eris-photos">{[0, 1, 2].map((i) => <span key={i} style={{ "--i": i } as CSSProperties} />)}</div>
            <ol className="eris-timeline">
              {[
                ["Baled & graded", "Supplier yard"],
                ["Quality checked", "Moisture 8% · prohibitives nil"],
                ["Contract signed", "CIF · 30 days"],
                ["Shipped", "EXIM VOYAGER"],
                ["Arrived", "Mill dock · scanned"],
              ].map(([t, d], i) => (
                <li key={t} style={{ "--i": i } as CSSProperties}>
                  <b>{t}</b><span>{d}</span>
                </li>
              ))}
            </ol>
          </section>

          <section data-s="trade" className="eris-screen">
            <p className="eris-k">Market · SWL · CIF India</p>
            <div className="eris-card">
              <div className="eris-row"><span>Today</span><b className="eris-up">▲ 2.4%</b></div>
              <p className="eris-big">$ 312 <small>/ t</small></p>
              <svg viewBox="0 0 200 60" className="eris-spark" aria-hidden>
                <polyline className="eris-spark-fill" points="0,60 0,46 25,42 50,44 75,32 100,35 125,25 150,27 175,15 200,10 200,60" />
                <polyline className="eris-spark-line" pathLength={1} points="0,46 25,42 50,44 75,32 100,35 125,25 150,27 175,15 200,10" />
              </svg>
              <p className="eris-ai">✦ Mills in Gujarat are buying: demand up this week</p>
            </div>
            <div className="eris-card eris-split eris-step" style={{ "--k": 0.35 } as CSSProperties}>
              <div><p className="eris-k">New offer</p><p>120 t · OCC · Mundra</p></div>
              <span className="eris-btn"><span>Accept</span><span>Accepted ✓</span></span>
            </div>
            <div className="eris-card eris-split eris-step" style={{ "--k": 0.7 } as CSSProperties}>
              <div><p className="eris-k">Contract</p><p>Signed in the app</p></div>
              <span className="eris-chip">✓ e-signed</span>
            </div>
          </section>

          <section data-s="done" className="eris-screen eris-done">
            <div className="eris-check">✓</div>
            <p className="eris-big">Delivered &amp; verified</p>
            <p className="eris-hint">Payment released · documents filed</p>
            <div className="eris-card eris-split">
              <div><p className="eris-k">Lot</p><p>ER-58C1 · 842 kg</p></div>
              <span className="eris-chip">Closed</span>
            </div>
          </section>

          <section data-s="track" className="eris-screen">
            <p className="eris-k">Network · live</p>
            <p className="eris-big">6 offices <small>40+ countries</small></p>
            <div className="eris-map">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/maps/world-dots.svg" alt="" />
              <i style={{ left: "71.4%", top: "39%" }} />
              <i style={{ left: "78.8%", top: "58%" }} />
            </div>
            <p className="eris-hint">Every lot, every lane, one app</p>
          </section>

          <nav className="eris-tabs" aria-hidden>
            {[["Lots", "record"], ["Market", "trade"], ["Deals", "done"], ["Track", "track"]].map(([t, k]) => (
              <span key={k} data-tab={k}><i />{t}</span>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
