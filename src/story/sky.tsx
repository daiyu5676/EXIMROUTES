"use client";

// Sky over the port + voyage (user 12-14: "any texture in the sky around the ships?"). A camera-centred dome:
// horizon = the story's sky/fog colour (so fogged props melt into it), deeper zenith, drifting procedural clouds
// lit warm at dusk, and stars at night. Fog off; drawn first, behind everything.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { scroll } from "./scroll";

const RANGE: [number, number] = [684, 998];
const sm = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

const vert = /* glsl */ `
  varying vec3 vDir;
  void main(){
    vDir = position;
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww; // on the far plane
  }`;
const frag = /* glsl */ `
  uniform vec3 uHorizon, uZenith, uCloud, uGlow;
  uniform float uNight, uTime, uCover, uGlowAmt;
  uniform vec3 uSunDir;
  varying vec3 vDir;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  void main(){
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 col = mix(uHorizon, uZenith, pow(h, 0.55));
    // low sun glow (dusk / dawn)
    float sg = max(dot(d, uSunDir), 0.0);
    col += uGlow * uGlowAmt * (pow(sg, 6.0) * 0.55 + pow(sg, 60.0) * 0.6) * (1.0 - h * 0.6);
    // clouds on a flat layer above: project the view ray
    vec2 uv = d.xz / (d.y + 0.08) * 1.4 + vec2(uTime * 0.012, uTime * 0.004);
    float c = fbm(uv);
    c = smoothstep(1.0 - uCover, 1.0 - uCover + 0.32, c);
    float horizonFade = smoothstep(0.0, 0.18, d.y);
    float lit = 0.75 + 0.25 * fbm(uv * 2.0 + 3.0);
    vec3 cc = uCloud * lit + uGlow * uGlowAmt * pow(sg, 3.0) * 0.6;
    col = mix(col, cc, c * horizonFade * 0.85);
    // stars at night (hidden behind clouds)
    vec2 sp = d.xz / (d.y + 1.0) * 220.0;
    vec2 cell = floor(sp), f = fract(sp) - 0.5;
    // round, soft points (a lit cell alone reads as a grey square), jittered inside the cell, varied size
    vec2 jit = (vec2(h21(cell + 7.0), h21(cell + 13.0)) - 0.5) * 0.5;
    float r = 0.12 + 0.16 * h21(cell + 5.0);
    float st = step(0.9965, h21(cell)) * smoothstep(r, r * 0.25, length(f - jit)) * smoothstep(0.05, 0.3, d.y) * (1.0 - c);
    st *= 0.6 + 0.4 * sin(uTime * 2.0 + h21(cell + 3.0) * 40.0);
    col += vec3(st) * uNight * 0.9;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const ZEN_DAY = new THREE.Color("#3f5b86"), ZEN_NIGHT = new THREE.Color("#050a1c");
const CLOUD_DAY = new THREE.Color("#c9ced8"), CLOUD_NIGHT = new THREE.Color("#2a3352");
const GLOW = new THREE.Color("#ff9a4d");

export function SkyDome() {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: {
          uHorizon: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() },
          uGlow: { value: GLOW.clone() }, uNight: { value: 0 }, uTime: { value: 0 }, uCover: { value: 0.5 }, uGlowAmt: { value: 0 },
          uSunDir: { value: new THREE.Vector3(-0.6, 0.08, -0.8).normalize() },
        },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
      }),
    [],
  );
  useFrame(({ camera, scene, clock }) => {
    const m = mesh.current;
    if (!m) return;
    const s = scroll.s;
    m.visible = s > RANGE[0] && s < RANGE[1];
    if (!m.visible) return;
    m.position.copy(camera.position);
    const u = (m.material as THREE.ShaderMaterial).uniforms;
    const bg = scene.background instanceof THREE.Color ? scene.background : (scene.fog as THREE.Fog).color;
    // night 840–900, dusk/dawn glow either side
    const night = sm(828, 852, s) * (1 - sm(890, 910, s));
    const glow = sm(800, 822, s) * (1 - sm(842, 856, s)) + sm(888, 900, s) * (1 - sm(912, 934, s)) * 0.7;
    (u.uHorizon.value as THREE.Color).copy(bg);
    (u.uZenith.value as THREE.Color).copy(ZEN_DAY).lerp(ZEN_NIGHT, night).lerp(bg, 0.35);
    (u.uCloud.value as THREE.Color).copy(CLOUD_DAY).lerp(CLOUD_NIGHT, night).lerp(bg, 0.3);
    u.uNight.value = night;
    u.uGlowAmt.value = glow;
    u.uCover.value = 0.55 - 0.2 * night;
    u.uTime.value = clock.elapsedTime + s * 0.6; // drifts on the clock and with scroll
  });
  return (
    <mesh ref={mesh} material={mat} renderOrder={-10} frustumCulled={false} visible={false}>
      <sphereGeometry args={[500, 48, 24]} />
    </mesh>
  );
}
