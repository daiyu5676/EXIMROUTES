"use client";

// ERIS → globe (user 12-14). The phone's tracking map hands over to the original site's dot map (worldDots): the 3D dots
// start exactly on top of the phone map (same rect on screen), fade in as the panel fades out, then wrap straight into the
// globe. The globe keeps revolving; routes shoot out from Gurugram as each office turns into view; offices pulse, carry
// a name tag, and show the full address on hover (R3F raycast: the stage sits under the page, so DOM hover can't reach it).
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import { C, ll } from "@/storyboard/props";
import { scroll } from "./scroll";
import { WORLD_DOTS } from "./worldDots";
import { GLOBE_IN, GLOBE_MORPH } from "./world";
import { Atmosphere } from "./void";

const R = 2;
const FACE_LON = 0; // the flat map's centre (lon 0) lands on the globe's front, so the wrap reads as one motion
const TILT = 0.3;
const SPIN = 0.11; // rad/s once it is a globe

import { OFFICES, type Office } from "@/config/offices";

/** Shared turn so the separately mounted markers/routes (GlobeExtras) ride the same rotation as the dots. */
const spinState = { v: 0 };
const k01 = (s: number, a: number, b: number) => {
  const t = THREE.MathUtils.clamp((s - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const vert = /* glsl */ `
  attribute vec2 ll;
  uniform float uMorph, uSpin, uTilt, uR, uScale, uFlatSize, uSphSize;
  uniform vec4 uFlat; // phone-map rect on the plane z = R (globe-local): left, top, width, height
  varying float vFace;
  const float PI = 3.14159265;
  void main(){
    // flat: same layout as /maps/world-dots.svg (x = lon + 180, y = 84 - lat, 360 x 142)
    vec2 uv = vec2((ll.x + 180.0) / 360.0, (84.0 - ll.y) / 142.0);
    vec3 fl = vec3(uFlat.x + uv.x * uFlat.z, uFlat.y - uv.y * uFlat.w, uR);
    float lat = radians(ll.y);
    float lo = radians(ll.x) - radians(${FACE_LON.toFixed(1)}) + uSpin;
    vec3 sph = vec3(uR * cos(lat) * sin(lo), uR * sin(lat), uR * cos(lat) * cos(lo));
    float t = uTilt * uMorph, c = cos(t), s = sin(t);
    sph = vec3(sph.x, c * sph.y - s * sph.z, s * sph.y + c * sph.z);
    // centre of the map wraps first, the edges follow: reads as the sheet curling onto the ball
    float e = clamp(uMorph * 1.35 - abs(uv.x - 0.5) * 0.7, 0.0, 1.0);
    e = e * e * (3.0 - 2.0 * e);
    vec3 p = mix(fl, sph, e);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 n = normalize((modelViewMatrix * vec4(sph, 0.0)).xyz);
    vFace = mix(1.0, smoothstep(-0.2, 0.3, dot(n, normalize(-mv.xyz))), e);
    gl_PointSize = mix(uFlatSize, uSphSize, e) * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const frag = /* glsl */ `
  uniform vec3 uCol; uniform float uAlpha;
  varying float vFace;
  void main(){
    float a = smoothstep(0.5, 0.36, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(uCol, a * uAlpha * (0.1 + 0.9 * vFace));
  }`;

const _cam = new THREE.Vector3();

export function DotGlobe() {
  const spin = useRef(0);
  const ocean = useRef<THREE.MeshBasicMaterial>(null);
  const shell = useRef<THREE.Group>(null);
  const pts = useRef<THREE.Points>(null);
  const rect = useRef<DOMRect | null>(null);
  const mapEl = useRef<HTMLElement | null>(null);
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("ll", new THREE.BufferAttribute(WORLD_DOTS, 2));
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(WORLD_DOTS.length * 1.5), 3)); // unused, for counts
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        uMorph: { value: 0 }, uSpin: { value: 0 }, uTilt: { value: TILT }, uR: { value: R },
        uScale: { value: 800 }, uFlatSize: { value: 0.01 }, uSphSize: { value: 0.048 },
        uFlat: { value: new THREE.Vector4(-1, 1, 2, 0.8) },
        uCol: { value: new THREE.Color("#d6e4ff") }, uAlpha: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
    });
    return { geo: g, mat: m };
  }, []);

  useFrame(({ size, camera, gl }, dt) => {
    const p = pts.current;
    const u = (p?.material as THREE.ShaderMaterial | undefined)?.uniforms;
    if (!p || !u) return;
    const s = scroll.s;
    const m = k01(s, GLOBE_MORPH[0], GLOBE_MORPH[1]);
    if (m >= 1) spin.current = (spin.current + dt * SPIN) % (Math.PI * 2);
    else spin.current *= 0.85; // back to the map's framing when scrubbing up
    spinState.v = spin.current;

    // the phone map's rect (px) → the plane z = R in globe space. The camera looks straight down -z here (GLOBE_CAM).
    // read the DOM only while the dots are (partly) flat; afterwards the rect is irrelevant
    if (m < 1) {
      const img = mapEl.current?.isConnected ? mapEl.current : (mapEl.current = document.querySelector<HTMLElement>("#eris-app .eris-map"));
      const r = img?.getBoundingClientRect();
      if (r && r.width > 4) rect.current = r;
    }
    const cam = camera as THREE.PerspectiveCamera;
    p.worldToLocal(_cam.copy(cam.position));
    const d = Math.max(0.5, _cam.z - R);
    const k = (2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / size.height; // world units per px at that depth
    const rc = rect.current;
    if (rc) {
      const left = _cam.x + (rc.left - size.width / 2) * k, top = _cam.y - (rc.top - size.height / 2) * k;
      u.uFlat.value.set(left, top, rc.width * k, rc.height * k);
      u.uFlatSize.value = ((rc.width * k) / 360) * 1.24;
    }
    u.uMorph.value = m;
    u.uSpin.value = spin.current;
    u.uAlpha.value = k01(s, GLOBE_IN[0], GLOBE_IN[1]) * (0.6 + 0.4 * m);
    u.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    if (ocean.current) {
      ocean.current.opacity = 0.94 * m * m;
      ocean.current.depthWrite = m > 0.85; // an (invisible) early ocean would hide dots that pass inside the ball mid-wrap
    }
    if (shell.current) shell.current.visible = m > 0.02;
  });

  return (
    <group>
      <group ref={shell}>
        <mesh renderOrder={-1}>
          <sphereGeometry args={[R * 0.985, 64, 48]} />
          <meshBasicMaterial ref={ocean} color="#06163f" transparent opacity={0} />
        </mesh>
      </group>
      <points ref={pts} geometry={geo} material={mat} frustumCulled={false} />
    </group>
  );
}

/* ---------- offices + routes ---------- */

const _w = new THREE.Vector3(), _c = new THREE.Vector3(), _dir = new THREE.Vector3();
/** How much a globe-surface object faces the camera (1 = dead centre, < 0 = far side). */
function facing(obj: THREE.Object3D, center: THREE.Object3D, camera: THREE.Camera) {
  obj.getWorldPosition(_w);
  center.getWorldPosition(_c);
  _dir.copy(camera.position).sub(_c).normalize();
  return _w.sub(_c).normalize().dot(_dir);
}

function OfficePin({ o, center }: { o: Office; center: React.RefObject<THREE.Group | null> }) {
  const g = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const dot = useRef<THREE.Mesh>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);
  // Portal into the fixed stage: with eventSource=document.body drei would mount the tag in <body>, offset by the scroll.
  const stageEl = useThree((st) => st.gl.domElement.parentElement);
  const portal = useMemo(() => ({ current: stageEl as HTMLElement }), [stageEl]);
  const pos = useMemo(() => ll(o.lat, o.lon, R * 1.004), [o]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize()), [pos]);
  useFrame(({ camera, clock }) => {
    if (!g.current || !center.current) return;
    const f = facing(g.current, center.current, camera);
    const vis = THREE.MathUtils.clamp((f - 0.08) * 5, 0, 1);
    if (tag.current) {
      tag.current.style.opacity = String(vis);
      tag.current.style.visibility = vis > 0.02 ? "visible" : "hidden";
    }
    if (dot.current) dot.current.visible = f > -0.02; // behind the globe: hide (the ocean only writes depth late)
    if (ring.current) {
      const t = (clock.elapsedTime * 0.8 + o.lon * 0.01) % 1;
      ring.current.scale.setScalar(1 + t * 2.4);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8 * vis;
    }
  });
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; };
  const out = () => { setHover(false); document.body.style.cursor = ""; };
  return (
    <group ref={g} position={pos} quaternion={quat}>
      <mesh ref={dot}>
        <sphereGeometry args={[o.hub ? 0.07 : 0.055, 20, 14]} />
        <meshBasicMaterial color={C.marigold} toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[0.07, 0.085, 40]} />
        <meshBasicMaterial color={C.marigold} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {/* generous invisible hit target */}
      <mesh onPointerOver={over} onPointerOut={out}>
        <sphereGeometry args={[0.22, 10, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Html portal={portal} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
        <div ref={tag} className={`office-tag${o.hub ? " is-hub" : ""}${hover ? " is-open" : ""}`}>
          <span className="office-name">{o.name}<em>{o.country}</em></span>
          <span className="office-addr">
            {o.hub && <b>Head office</b>}
            {o.addr.map((l) => <span key={l}>{l}</span>)}
          </span>
        </div>
      </Html>
    </group>
  );
}

const SEG = 64;
function arcPoints(a: THREE.Vector3, b: THREE.Vector3) {
  const ua = a.clone().normalize(), ub = b.clone().normalize(), ang = ua.angleTo(ub);
  const axis = ua.clone().cross(ub).normalize();
  return Array.from({ length: SEG + 1 }, (_, i) => {
    const t = i / SEG;
    return ua.clone().applyAxisAngle(axis, ang * t).multiplyScalar(R * (1.005 + Math.sin(Math.PI * t) * Math.min(0.2, 0.1 * ang)));
  });
}

/** A route that shoots out from the hub when its office turns into view, and resets once it has gone round the back. */
function Route({ to, center, delay }: { to: Office; center: React.RefObject<THREE.Group | null>; delay: number }) {
  const hub = OFFICES[0];
  const points = useMemo(() => arcPoints(ll(hub.lat, hub.lon, R), ll(to.lat, to.lon, R)), [hub, to]);
  const line = useRef<THREE.Object3D>(null);
  const head = useRef<THREE.Mesh>(null);
  const probe = useRef<THREE.Object3D>(null);
  const prog = useRef(-delay);
  useFrame(({ camera }, dt) => {
    const ln = line.current as unknown as { geometry: THREE.InstancedBufferGeometry } | null;
    if (!ln || !probe.current || !center.current) return;
    const f = facing(probe.current, center.current, camera);
    if (f > 0.05) prog.current = Math.min(1, prog.current + dt / 1.6);
    else if (f < -0.35) prog.current = -delay; // gone round the back: reload for the next pass
    const p = Math.max(0, prog.current), e = 1 - Math.pow(1 - p, 3);
    const n = Math.floor(e * SEG);
    ln.geometry.instanceCount = n;
    if (head.current) {
      head.current.visible = p > 0 && p < 1;
      head.current.position.copy(points[Math.min(SEG, n)]);
    }
  });
  return (
    <>
      <object3D ref={probe} position={points[SEG]} />
      <Line ref={line as never} points={points} color={C.marigold} lineWidth={2} transparent opacity={0.9} toneMapped={false} />
      <mesh ref={head} visible={false}>
        <sphereGeometry args={[0.035, 12, 8]} />
        <meshBasicMaterial color="#fff3cf" toneMapped={false} />
      </mesh>
    </>
  );
}

/** Offices, routes and the atmosphere: mount (via <Show>) once the dots are a globe; drei Html ignores hidden parents. */
export function GlobeExtras() {
  const center = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  // tilt, then turn about Y: the same order as the vertex shader
  useFrame(() => { if (turn.current) turn.current.rotation.y = spinState.v - THREE.MathUtils.degToRad(FACE_LON); });
  return (
    <group ref={center} rotation={[TILT, 0, 0]}>
      <Atmosphere r={R} />
      <group ref={turn}>
        {OFFICES.map((o) => <OfficePin key={o.name} o={o} center={center} />)}
        {OFFICES.slice(1).map((o, i) => <Route key={o.name} to={o} center={center} delay={0.15 * i} />)}
      </group>
    </group>
  );
}
