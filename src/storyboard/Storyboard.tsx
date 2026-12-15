"use client";

// P0 storyboard viewer: one grey-box frame per beat. ←/→ or #n in the URL.
import { useEffect, useLayoutEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import { BEATS, type Beat, type Copy } from "./beats";
import { C, Lines } from "./props";

function CameraRig({ cam }: { cam: Beat["cam"] }) {
  const get = useThree((s) => s.get);
  useLayoutEffect(() => {
    const { camera: c, invalidate } = get();
    const camera = c as PerspectiveCamera;
    camera.position.set(...cam.pos);
    camera.fov = cam.fov ?? 38;
    camera.near = 0.05;
    camera.far = 600;
    camera.updateProjectionMatrix();
    camera.lookAt(...cam.target);
    invalidate();
  }, [get, cam]);
  return null;
}

/** Depth lighting: warm key from top-left front, navy rim from behind, cool fill. */
function Lights() {
  return (
    <>
      <hemisphereLight args={["#3a5cae", "#0b1530", 0.9]} />
      <directionalLight
        position={[-6, 9, 7]}
        intensity={2.1}
        color={C.key}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      <directionalLight position={[4, 6, -8]} intensity={2.2} color={C.rim} />
    </>
  );
}

function CopyBox({ c }: { c: Copy }) {
  const style = { left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, height: c.h ? `${c.h}%` : undefined };
  if (c.kind === "hero")
    return (
      <div className="absolute" style={style}>
        <div className="font-display text-5xl leading-[0.95] uppercase">
          Recyclable <span className="text-marigold">exchange</span>
        </div>
        <p className="mt-3 font-mono text-[11px] text-white/50">{c.title}</p>
        <Lines n={c.n ?? 2} />
        <div className="mt-6 inline-block bg-marigold px-4 py-2 font-display text-sm text-navy-950">Primary CTA</div>
      </div>
    );
  const card = c.kind === "card" || c.kind === "form";
  return (
    <div
      className={`absolute border border-dashed p-4 ${card ? "border-navy-900/40 bg-paper text-navy-900 shadow-[0_24px_60px_-20px_#000a22]" : "border-white/25 bg-navy-950/40 backdrop-blur-[2px]"}`}
      style={style}
    >
      <p className="font-mono text-[11px] opacity-70">{c.kind === "form" ? "FORM" : card ? "CARD" : "DOM COPY"}</p>
      <p className="font-display text-lg">{c.title}</p>
      <Lines n={c.n ?? 3} dark={card} />
      {c.kind === "form" && (
        <div className="mt-4 space-y-2">
          {["Name", "Company", "Email", "Message"].map((f) => (
            <div key={f} className="border-b border-navy-900/30 pb-1 text-xs opacity-60">{f}</div>
          ))}
          <div className="mt-3 inline-block bg-marigold px-3 py-1.5 font-display text-xs text-navy-950">Send</div>
        </div>
      )}
    </div>
  );
}

const fmt = (b: Beat) => (b.vh === "cursor" ? "cursor (no scroll)" : `${b.vh[0]}–${b.vh[1]}vh`);

export function Storyboard() {
  const [i, setI] = useState(0);
  const beat = BEATS[i];

  useEffect(() => {
    const read = () => {
      const n = parseInt(location.hash.slice(1), 10);
      if (n >= 1 && n <= BEATS.length) setI(n - 1);
    };
    read();
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") location.hash = String(Math.min(BEATS.length, i + 2));
      if (e.key === "ArrowLeft") location.hash = String(Math.max(1, i));
    };
    addEventListener("hashchange", read);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("hashchange", read);
      removeEventListener("keydown", key);
    };
  }, [i]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-navy-950">
      <Canvas shadows="percentage" dpr={[1, 1.5]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <color attach="background" args={[C.fog]} />
        {beat.fog && <fog attach="fog" args={[C.fog, ...beat.fog]} />}
        <CameraRig cam={beat.cam} />
        <Lights />
        <group key={i}>{beat.scene}</group>
      </Canvas>

      {/* vignette: depth at the edges */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_45%,transparent_45%,#000a22cc_100%)]" />

      {/* header placeholder (72px, as in web/) */}
      <div className="absolute inset-x-0 top-0 flex h-[72px] items-center justify-between border-b border-white/10 bg-navy-950/40 pl-8">
        <span className="font-display text-sm tracking-wide text-white/80">EXIM ROUTES (logo)</span>
        <span className="flex h-full items-center bg-marigold px-8 font-display text-sm text-navy-950">Contact us</span>
      </div>

      {beat.copy?.map((c, k) => (
        <CopyBox key={`${i}-${k}`} c={c} />
      ))}

      {/* storyboard HUD */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-950 via-navy-950/90 to-transparent px-8 pb-5 pt-14">
        <div className="flex items-baseline gap-4 font-mono text-xs text-marigold">
          <span>P0 · {String(i + 1).padStart(2, "0")}/{BEATS.length}</span>
          <span className="text-white/70">{beat.chapter}</span>
          <span className="text-white/50">{fmt(beat)}</span>
        </div>
        <p className="mt-1 font-display text-2xl">{beat.title}</p>
        <p className="mt-1 max-w-3xl text-sm text-white/70">→ {beat.motion}</p>
        <div className="mt-3 flex gap-1">
          {BEATS.map((b, k) => (
            <a
              key={k}
              href={`#${k + 1}`}
              title={`${k + 1}. ${b.chapter}: ${b.title}`}
              className={`h-1.5 flex-1 ${k === i ? "bg-marigold" : k < i ? "bg-white/40" : "bg-white/15"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
