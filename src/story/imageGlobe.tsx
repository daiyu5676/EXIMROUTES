"use client";

// Global presence globe = the original site's artwork (user 12-25: "use the real image from og website"; the 3D
// cardboard rebuild and the ERIS map → globe dot wrap were dropped). A flat image of a cardboard globe that fades and
// settles in as the ERIS panel leaves, then floats gently. No office pins (user 12-25): the art faces the Atlantic, so
// Gurugram would be round the back; the section copy lists the offices instead.
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { scroll } from "./scroll";
import { GLOBE_IN } from "./world";

const URL = "/globe/recycling-globe.webp"; // public/globe, from assets/original-site/globe-untitled-design-4.png
const SIZE = 4.2; // plane width (m); the ball fills ~98% of the square image

const k01 = (s: number, a: number, b: number) => {
  const t = THREE.MathUtils.clamp((s - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function Globe() {
  const tex = useTexture(URL, (t) => {
    const x = Array.isArray(t) ? t[0] : t;
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 8;
  });
  const g = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const a = k01(scroll.s, GLOBE_IN[0], GLOBE_IN[1]); // simple fade + settle in as the ERIS panel leaves
    if (mat.current) mat.current.opacity = a;
    if (g.current) {
      const t = clock.elapsedTime;
      g.current.scale.setScalar(0.9 + 0.1 * a);
      g.current.position.y = Math.sin(t * 0.6) * 0.05; // gentle float
      g.current.rotation.z = Math.sin(t * 0.25) * 0.015;
    }
  });
  return (
    <group ref={g}>
      <mesh>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshBasicMaterial ref={mat} map={tex} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Own Suspense: the image loads on its own and never blanks the rest of the stage. */
export function ImageGlobe() {
  return (
    <Suspense fallback={null}>
      <Globe />
    </Suspense>
  );
}

if (typeof window !== "undefined") useTexture.preload(URL);
