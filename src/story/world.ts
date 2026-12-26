// The story world: where each set sits, the camera pose per beat, and keyframed actors.
// Everything is a pure function of scroll position `s` (in viewport heights, 0 … STORY_VH).
import * as THREE from "three";

export type V3 = [number, number, number];

/** World offsets of each set (metres). The warehouse act (yard) is one continuous space. */
export const SETS = {
  yard: [0, 0, 0], // the whole bale journey: warehouse → quay → ship → voyage → destination dock (world coords)
  void: [400, 0, 0],
  globe: [400, 0, -40],
} satisfies Record<string, V3>;
export type SetId = keyof typeof SETS;

export type Beat = {
  id: string;
  vh: [number, number];
  set: SetId;
  cam: { pos: V3; target: V3; fov: number };
  fog: [number, number];
};

const b = (id: string, vh: [number, number], set: SetId, pos: V3, target: V3, fov: number, fog: [number, number]): Beat => ({
  id, vh, set, cam: { pos, target, fov }, fog,
});

/* ---------- the warehouse act (one continuous space, world coords) ---------- */

/** Side wall (x = WALL_X) carries the boards; the bale lands in front of the About board. */
export const WALL_X = -10;
// Three boards along the wall; the camera trucks along it, each board on the side opposite its copy.
export const ABOUT_BOARD = { pos: [WALL_X + 0.15, 2.0, 6.0] as V3, w: 2.6, h: 2.0 };
export const FIGURES_BOARD = { pos: [WALL_X + 0.15, 2.0, 2.6] as V3, w: 2.6, h: 2.0 };
export const TEAM_BOARD = { pos: [WALL_X + 0.15, 2.0, -1.0] as V3, w: 2.6, h: 2.0 };
export const LAND: V3 = [-7.9, 0.45, 6.0];

/** Camera path, continuous (spline): every key flows into the next, no holds-then-jumps. */
export type CamKey = { at: number; pos: V3; target: V3; fov: number; fog: [number, number]; hold?: boolean; cut?: boolean };
const WH_FOG: [number, number] = [14, 42];
const WAREHOUSE_CAM: CamKey[] = [
  { at: 0, pos: [0, 2.0, 10.5], target: [0.6, 1.7, 0], fov: 32, fog: WH_FOG, hold: true },
  { at: 110, pos: [0.3, 2.5, 10.0], target: [1.8, 3.4, 0], fov: 33, fog: WH_FOG }, // the hook comes down
  { at: 140, pos: [0.8, 3.2, 9.6], target: [2.0, 4.4, 0.4], fov: 35, fog: WH_FOG }, // lifted off the pyramid
  { at: 182, pos: [-0.6, 3.4, 11.2], target: [-2.6, 5.0, 3.4], fov: 38, fog: WH_FOG }, // across the warehouse
  { at: 216, pos: [-3.4, 2.8, 10.8], target: [-7.4, 3.6, 6.0], fov: 38, fog: WH_FOG }, // over the spot
  { at: 240, pos: [-3.4, 1.9, 9.8], target: [-7.6, 0.9, 6.0], fov: 37, fog: WH_FOG }, // set down
  // Looking at the wall (−x): screen right = world −z. Board on the right ⇒ camera z = board z + 1.1.
  { at: 262, pos: [-4.6, 1.9, 7.4], target: [-9.85, 1.8, 7.4], fov: 36, fog: WH_FOG }, // About board right, copy left
  { at: 330, pos: [-4.6, 1.9, 7.25], target: [-9.85, 1.8, 7.25], fov: 36, fog: WH_FOG, hold: true }, // held while the About text reads (page.tsx ABOUT_FLOW ends ~326)
  { at: 352, pos: [-4.6, 1.9, 1.7], target: [-9.85, 1.8, 1.7], fov: 36, fog: WH_FOG }, // Figures board left, copy right
  { at: 412, pos: [-4.6, 1.9, 1.3], target: [-9.85, 1.8, 1.3], fov: 36, fog: WH_FOG },
  { at: 438, pos: [-4.6, 1.9, 0.2], target: [-9.85, 1.8, 0.2], fov: 36, fog: WH_FOG }, // Team board right, copy left
  { at: 512, pos: [-4.6, 1.9, -0.1], target: [-9.85, 1.8, -0.1], fov: 36, fog: WH_FOG },
  { at: 560, pos: [-3.8, 2.1, 9.8], target: [-7.4, 0.8, 6.4], fov: 40, fog: WH_FOG }, // back to the bale: quality check
];

/* ---------- services + voyage (world coords, one continuous space) ---------- */

/** Warehouse right wall (dock door z 3…10.5), quay to the water's edge, ship berth, destination port. */
export const DOCK = { wallX: 14, doorZ: [3, 10.5] as [number, number], doorH: 6, quayEdge: 46, water: -1.5 };
export const BERTH_X = 56;
export const DEST_Z = -440; // destination port, straight down the coast
const QUAY_Z = 6.5; // container lane on both quays

/** Forklift [x, z, ry, lift]: picks the bale up, turns, drives out of the dock door into the container. */
export const FORKLIFT: Key[] = [
  { at: 560, v: [8, 9.5, Math.PI, 0.5], hold: true },
  { at: 588, v: [0, 7.6, Math.PI, 0.1] },
  { at: 602, v: [-5.85, 6.0, Math.PI, 0], hold: true }, // forks under the bale
  { at: 618, v: [-5.85, 6.0, Math.PI, 0.5], hold: true }, // lift
  { at: 634, v: [-3.6, 7.6, 2.6, 0.5], hold: true }, // reverse + turn
  { at: 650, v: [-1.6, 9.6, 1.3, 0.5] },
  { at: 663, v: [2.4, 9.8, 0.2, 0.5] },
  { at: 676, v: [10.5, 8.2, 0.02, 0.5] },
  { at: 686, v: [17, QUAY_Z, 0, 0.5] }, // through the dock door
  { at: 697, v: [30.8, QUAY_Z, 0, 0.5], hold: true }, // forks inside the container
  { at: 703, v: [30.8, QUAY_Z, 0, 0.06], hold: true }, // set down
  { at: 714, v: [25.5, QUAY_Z, 0, 0.06], hold: true }, // back out
];
export const BALE_PICKUP = 605, BALE_STOWED = 701;
/** Bale slot inside the container (container-local x). */
export const SLOT_X = -2.25;

/** Ship [x, y, z, roll]: berthed, casts off, runs down the coast to the destination berth. */
export const SHIP: Key[] = [
  { at: 0, v: [BERTH_X, DOCK.water, 0, 0], hold: true },
  { at: 776, v: [BERTH_X, DOCK.water, 0, 0], hold: true },
  { at: 800, v: [BERTH_X + 2, DOCK.water, -20, 0.01] },
  { at: 840, v: [BERTH_X + 14, DOCK.water, -170, -0.015] },
  { at: 880, v: [BERTH_X + 4, DOCK.water, -390, 0.01] },
  { at: 900, v: [BERTH_X, DOCK.water, DEST_Z, 0], hold: true },
];
/**
 * The ship's deck stack: 14 bays × 4 rows × 3 tiers (fore-aft), one empty slot on the top tier for
 * our container. Ship-local: long axis x (bow +x); the ship is turned so local x = world −z.
 */
export const STACK = { bays: 14, rows: 4, tiers: 3, slot: { bay: 3, row: 0 } }; // row 0 = quay side: you see it drop in
export const stackPos = (bay: number, row: number, tier: number): V3 => [-26 + bay * 6.3, 6.0 + tier * 2.59, -3.7 + row * 2.48];
const SLOT = stackPos(STACK.slot.bay, STACK.slot.row, STACK.tiers - 1);
/** Our container in the slot, relative to the ship's centre in world axes (ship-local (x,z) → world (z, −x)). */
export const ON_DECK: V3 = [SLOT[2], SLOT[1], -SLOT[0]];

/** Container [x, y, z, doors 0 shut … 1 open, ry], before it boards and after it lands. Turns fore-aft on the hoist. */
export const CONTAINER_ORIGIN: Key[] = [
  { at: 0, v: [35, 0, QUAY_Z, 1, 0], hold: true },
  { at: 712, v: [35, 0, QUAY_Z, 1, 0], hold: true },
  { at: 724, v: [35, 0, QUAY_Z, 0, 0], hold: true }, // doors shut + sealed
  { at: 730, v: [35, 0, QUAY_Z, 0, 0], hold: true },
  { at: 744, v: [35, 23, QUAY_Z, 0, Math.PI / 2], hold: true }, // hoist
  { at: 760, v: [BERTH_X + ON_DECK[0], 23, ON_DECK[2], 0, Math.PI / 2], hold: true }, // trolley out over the ship
  { at: 772, v: [BERTH_X + ON_DECK[0], DOCK.water + ON_DECK[1], ON_DECK[2], 0, Math.PI / 2], hold: true }, // on deck
];
export const CONTAINER_DEST: Key[] = [
  { at: 903, v: [BERTH_X + ON_DECK[0], DOCK.water + ON_DECK[1], DEST_Z + ON_DECK[2], 0, Math.PI / 2], hold: true },
  { at: 914, v: [BERTH_X + ON_DECK[0], 23, DEST_Z + ON_DECK[2], 0, Math.PI / 2], hold: true },
  { at: 926, v: [30, 23, DEST_Z + QUAY_Z, 0, 0], hold: true },
  { at: 936, v: [30, 0, DEST_Z + QUAY_Z, 0, 0], hold: true }, // on the dock
  { at: 946, v: [30, 0, DEST_Z + QUAY_Z, 1, 0], hold: true }, // doors open
];
export const SEALED_AT = 722;

const shipTmp = [0, 0, 0, 0];
/** Container pose at s: quay → crane → on the ship (rides with it) → crane → destination dock. */
export function containerAt(s: number, out: number[]) {
  if (s < 772) return spline(CONTAINER_ORIGIN, s, out);
  if (s < 903) {
    spline(SHIP, s, shipTmp);
    out[0] = shipTmp[0] + ON_DECK[0];
    out[1] = shipTmp[1] + ON_DECK[1];
    out[2] = shipTmp[2] + ON_DECK[2];
    out[3] = 0;
    out[4] = Math.PI / 2;
    return out;
  }
  return spline(CONTAINER_DEST, s, out);
}

const fl = [0, 0, 0, 0], ct = [0, 0, 0, 0, 0];
const FORK_REACH = 1.95;
/** Hero bale [x,y,z, rx,ry,rz]: the fall, then on the forks, then stowed in the container. */
export function heroBaleAt(s: number, out: number[]) {
  if (s < BALE_PICKUP) return heroBaleWarehouse(s, out);
  if (s < BALE_STOWED) {
    spline(FORKLIFT, s, fl);
    const [x, z, ry, lift] = fl;
    out[0] = x + Math.cos(ry) * FORK_REACH;
    out[1] = LAND[1] + lift;
    out[2] = z - Math.sin(ry) * FORK_REACH;
    out[3] = 0; out[4] = ry - Math.PI / 2 + 0.1; out[5] = 0;
    return out;
  }
  containerAt(s, ct);
  const ry = ct[4]; // container-local slot → world
  out[0] = ct[0] + Math.cos(ry) * SLOT_X; out[1] = ct[1] + 0.51; out[2] = ct[2] - Math.sin(ry) * SLOT_X;
  out[3] = 0; out[4] = ry + Math.PI / 2 + 0.1; out[5] = 0;
  return out;
}

/** Where the camera rides relative to the ship during the voyage. */
const shipAt = (at: number) => spline(SHIP, at, [0, 0, 0, 0]);
const ride = (at: number, off: V3, look: V3, fov = 42): CamKey => {
  const p = shipAt(at);
  return { at, pos: [p[0] + off[0], off[1], p[2] + off[2]], target: [p[0] + look[0], look[1], p[2] + look[2]], fov, fog: SEA_FOG };
};
const SEA_FOG: [number, number] = [70, 320];
const PORT_FOG: [number, number] = [40, 200];
const DZ = DEST_Z;

/* ---------- ERIS hand-off (user 12-14): a worker scans the bale's barcode, camera pushes into the scanner ---------- */
/** Where the scanning worker ends up (doorway) and what they look at. */
export const SCAN_WORKER: { from: V3; to: V3; walk: [number, number]; raise: [number, number] } = {
  from: [24.6, 0, DZ + QUAY_Z + 1.4],
  to: [26.3, 0, DZ + QUAY_Z + 0.42],
  walk: [946, 956],
  raise: [954, 962],
};
export const SCAN_BEEP = 964; // laser flash; screen shows the match after this
const EYE = new THREE.Vector3(26.3, 1.62, DZ + QUAY_Z + 0.42);
/** Scanner screen centre + basis at the raised pose (screen faces the worker's eyes, head points at the bale top). */
export const SCAN_SCREEN = new THREE.Vector3(26.72, 1.16, DZ + QUAY_Z + 0.3);
export const SCAN_N = EYE.clone().sub(SCAN_SCREEN).normalize(); // screen normal
const toBale = new THREE.Vector3(27.75, 0.96, DZ + QUAY_Z).sub(SCAN_SCREEN).normalize();
export const SCAN_UP = toBale.clone().addScaledVector(SCAN_N, -toBale.dot(SCAN_N)).normalize(); // device +y (scan head)
export const SCAN_RIGHT = SCAN_UP.clone().cross(SCAN_N).normalize(); // device +x
export const SCAN_SIZE = { w: 0.072, h: 0.135 }; // screen (m)
/** Over-the-shoulder: behind + right of the worker's head (never on the screen normal, which runs through the head). */
const FWD = new THREE.Vector3(27.75 - EYE.x, 0, DZ + QUAY_Z - 0.3 - EYE.z).normalize();
const SIDE = new THREE.Vector3(-FWD.z, 0, FWD.x); // worker's right
const v3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const SHOULDER = v3(EYE.clone().addScaledVector(FWD, -0.65).addScaledVector(SIDE, 0.42).add(new THREE.Vector3(0, 0.16, 0)));
const NEAR_SCREEN = v3(SCAN_SCREEN.clone().addScaledVector(SCAN_N, 0.42).addScaledVector(SCAN_RIGHT, 0.2));
const off = (d: number, side = 0, up = 0): V3 => {
  const p = SCAN_SCREEN.clone().addScaledVector(SCAN_N, d).addScaledVector(SCAN_RIGHT, side).add(new THREE.Vector3(0, up, 0));
  return [p.x, p.y, p.z];
};
const SS: V3 = [SCAN_SCREEN.x, SCAN_SCREEN.y, SCAN_SCREEN.z];
/** Screen → ERIS panel morph (DOM) and the dark scrim that hides the cut to the void. */
export const ERIS_MORPH: [number, number] = [990, 1000];
/** The DOM screen takes over from the 3D screen texture only once the camera faces the screen square-on. */
export const ERIS_DOM_FROM = 987;

const VOYAGE_CAM: CamKey[] = [
  { at: 600, pos: [-2.5, 2.6, 11.5], target: [-6.0, 0.8, 6.2], fov: 40, fog: WH_FOG }, // pull back: forklift arrives
  { at: 622, pos: [-3.0, 2.2, 10.6], target: [-6.4, 1.0, 6.2], fov: 40, fog: WH_FOG }, // lift
  { at: 652, pos: [1.0, 2.4, 14.0], target: [0.5, 1.0, 8.5], fov: 40, fog: WH_FOG }, // track alongside
  { at: 676, pos: [12.0, 2.6, 15.0], target: [13.5, 1.2, 8.0], fov: 40, fog: WH_FOG },
  { at: 692, pos: [24.0, 2.8, 14.5], target: [29.5, 1.2, QUAY_Z], fov: 40, fog: PORT_FOG }, // out on the quay
  { at: 718, pos: [25.0, 2.3, 11.6], target: [31.0, 1.4, QUAY_Z], fov: 38, fog: PORT_FOG }, // doors shut, seal
  { at: 745, pos: [16.0, 9.0, 40.0], target: [42.0, 15.0, QUAY_Z], fov: 44, fog: PORT_FOG }, // crane lifts
  { at: 774, pos: [28.0, 14.0, 44.0], target: [BERTH_X, 13.0, 2.0], fov: 44, fog: PORT_FOG }, // onto the ship
  ride(800, [36, 20, 48], [0, 10, -6], 44), // casts off: stern quarter, high
  ride(828, [34, 7, 10], [0, 10, -14], 40), // low beside the hull
  ride(858, [20, 17, -14], [-4, 8, -150], 40), // up by the bow, looking ahead: the coast to the port
  ride(886, [34, 18, 10], [-14, 8, -30], 42),
  { at: 906, pos: [14.0, 16.0, DZ + 40], target: [44.0, 14.0, DZ + QUAY_Z], fov: 44, fog: PORT_FOG }, // destination crane
  { at: 934, pos: [16.0, 5.0, DZ + 20], target: [30.0, 1.5, DZ + QUAY_Z], fov: 40, fog: PORT_FOG }, // set on the dock
  { at: 946, pos: [22.5, 2.3, DZ + QUAY_Z + 0.4], target: [27.0, 1.0, DZ + QUAY_Z], fov: 38, fog: PORT_FOG }, // doors open
  { at: 962, pos: SHOULDER, target: [27.2, 0.98, DZ + QUAY_Z + 0.15], fov: 36, fog: [4, 40] }, // over the shoulder: the scan
  { at: 978, pos: NEAR_SCREEN, target: SS, fov: 32, fog: [3, 30] }, // the scanner screen
  { at: 990, pos: off(0.3), target: SS, fov: 30, fog: [2, 30], hold: true }, // screen fills the frame → ERIS
];

/** Sky / haze colour along the story (warehouse → overcast quay → dusk → night → dawn → the void). */
export const SKY: { at: number; c: string }[] = [
  { at: 0, c: "#3a322c" },
  { at: 676, c: "#3a322c" },
  { at: 700, c: "#6f7d90" },
  { at: 780, c: "#7d8799" },
  { at: 820, c: "#6b5a6e" },
  { at: 850, c: "#1a2440" },
  { at: 880, c: "#24304f" },
  { at: 905, c: "#8a7f86" },
  { at: 950, c: "#8a7f86" },
  { at: 990, c: "#8a7f86" },
  { at: 1000, c: "#000a22" },
];

/** Mirrors the approved P0 storyboard (20 frames; the cursor-only frame 2 has no scroll range). */
export const BEATS: Beat[] = [
  b("contract", [1000, 1150], "void", [0, 0, 4.2], [0, 0, 0], 38, [5, 14]), // ERIS app (DOM) over the void
];


/** Later acts still use beats (hold then move); converted to camera keys until they are rebuilt. */
const HOLD = 0.62;
const add = (a: V3, o: V3): V3 => [a[0] + o[0], a[1] + o[1], a[2] + o[2]];
const beatKeys = (bs: Beat[]): CamKey[] =>
  bs.flatMap((b) => {
    const k = { pos: add(b.cam.pos, SETS[b.set]), target: add(b.cam.target, SETS[b.set]), fov: b.cam.fov, fog: b.fog };
    const len = b.vh[1] - b.vh[0];
    return [
      { at: b.vh[0], ...k, hold: true, cut: true }, // separate scenes: fog hides the jump
      { at: b.vh[0] + len * HOLD, ...k, pos: [k.pos[0] + 0.12, k.pos[1], k.pos[2]] as V3, hold: true },
    ];
  });

/* ---------- ERIS map → dot globe (user 12-14): the tracking map becomes the original site's dot map, wraps, revolves ---------- */
/** Globe centre inside the globe set. */
export const GLOBE_POS: V3 = [0.8, -0.2, 0];
export const GLOBE_IN: [number, number] = [1150, 1164]; // the globe image fades + settles in as the ERIS panel fades (no map wrap since 12-25)
export const GLOBE_MORPH: [number, number] = [1164, 1226]; // the phone map wraps straight into the globe
const gk = (at: number, pos: V3, target: V3, fov: number, extra: Partial<CamKey> = {}): CamKey => ({
  at, pos: add(add(pos, GLOBE_POS), SETS.globe), target: add(add(target, GLOBE_POS), SETS.globe), fov, fog: [12, 40], ...extra,
});
const GLOBE_CAM: CamKey[] = [
  // one straight-on pose (looking down -z): the dots are laid onto the phone map's screen rect (dotGlobe), so the camera
  // must not move or tilt while they wrap; the globe sits right of centre, where the phone was, copy on the left
  // cut at 1144: the canvas is paused 1001–1145 (StoryPause), so it is in place before the ERIS stage fades (1146)
  gk(1144, [-1.7, 0.25, 9.4], [-1.7, 0.25, 0], 38, { hold: true, cut: true }),
  gk(1480, [-1.7, 0.25, 9.4], [-1.7, 0.25, 0], 38, { hold: true }),
]

export const CAM: CamKey[] = [...WAREHOUSE_CAM, ...VOYAGE_CAM, ...beatKeys(BEATS)].concat(GLOBE_CAM).sort((a, b) => a.at - b.at);
const camPos = CAM.map((k) => ({ at: k.at, v: k.pos, hold: k.hold, cut: k.cut }));
const camTgt = CAM.map((k) => ({ at: k.at, v: k.target, hold: k.hold, cut: k.cut }));
/** Scroll positions where the camera jumps between sets (the rig snaps instead of damping across them). */
export const CAM_CUTS = CAM.filter((k) => k.cut).map((k) => k.at);

export type CamPose = { pos: THREE.Vector3; target: THREE.Vector3; fov: number; fogNear: number; fogFar: number };
const tmp3 = [0, 0, 0];

/** Camera pose + fog at scroll `s`. Writes into `o` (no allocation per frame). */
export function cameraAt(s: number, o: CamPose) {
  spline(camPos, s, tmp3);
  o.pos.set(tmp3[0], tmp3[1], tmp3[2]);
  spline(camTgt, s, tmp3);
  o.target.set(tmp3[0], tmp3[1], tmp3[2]);
  let i = 0;
  while (i < CAM.length - 2 && s >= CAM[i + 1].at) i++;
  const A = CAM[i], B = CAM[i + 1];
  // a cut is a step: hold A's lens + fog until the cut (DOM covers the jump)
  const u = B.cut ? 0 : THREE.MathUtils.clamp((s - A.at) / (B.at - A.at), 0, 1);
  const e = u * u * (3 - 2 * u);
  o.fov = A.fov + (B.fov - A.fov) * e;
  o.fogNear = A.fog[0] + (B.fog[0] - A.fog[0]) * e;
  o.fogFar = A.fog[1] + (B.fog[1] - A.fog[1]) * e;
  return o;
}

/* ---------- keyframed actors ---------- */

export type Key = { at: number; v: number[]; hold?: boolean; cut?: boolean };

/**
 * Continuous interpolation (cubic Hermite, Catmull-Rom tangents on non-uniform times): motion flows
 * through keys instead of stopping at each one. `hold` (and the ends) = zero velocity at that key;
 * `cut` = a step: the value stays at the previous key until the cut, then jumps (no flight between sets).
 */
export function spline(keys: Key[], s: number, out: number[]) {
  const n = keys.length;
  if (s <= keys[0].at) return copy(keys[0].v, out);
  if (s >= keys[n - 1].at) return copy(keys[n - 1].v, out);
  let k = 0;
  while (s > keys[k + 1].at) k++;
  const A = keys[k], B = keys[k + 1];
  if (B.cut) return copy(A.v, out);
  const h = B.at - A.at, u = (s - A.at) / h;
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  for (let j = 0; j < A.v.length; j++) {
    out[j] = h00 * A.v[j] + h01 * B.v[j] + h * (h10 * tangent(keys, k, j) + h11 * tangent(keys, k + 1, j));
  }
  return out;
}
function tangent(keys: Key[], k: number, j: number) {
  const K = keys[k];
  if (K.hold || k === 0 || k === keys.length - 1) return 0;
  const P = keys[k - 1], N = keys[k + 1];
  return (N.v[j] - P.v[j]) / (N.at - P.at);
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Piecewise interpolation with smoothstep per segment (stops at each key; prefer spline for motion). */
export function sample(keys: Key[], s: number, out: number[]) {
  if (s <= keys[0].at) return copy(keys[0].v, out);
  for (let k = 0; k < keys.length - 1; k++) {
    const A = keys[k], B = keys[k + 1];
    if (s <= B.at) {
      const t = smooth((s - A.at) / (B.at - A.at));
      for (let j = 0; j < A.v.length; j++) out[j] = A.v[j] + (B.v[j] - A.v[j]) * t;
      return out;
    }
  }
  return copy(keys[keys.length - 1].v, out);
}
function copy(v: number[], out: number[]) {
  for (let j = 0; j < v.length; j++) out[j] = v[j];
  return out;
}

const TOP_Y = 0.45 + 3 * 0.92; // top slot of the pyramid (BALE_SIZE h + 0.02 gap)

/* ---------- overhead crane: lifts the top bale off the pyramid, sets it in front of the board ---------- */

/** Bridge crane hook [x, y, z] (world). Rails run along x high on the walls; the bridge spans z. */
export const RAIL_Y = 8.6;
export const RAILS_Z: [number, number] = [-3, 10.5];
const CLAMP = 0.75; // hook block → bale centre
export const HOOK: Key[] = [
  { at: 0, v: [2.4, RAIL_Y - 0.9, 0], hold: true },
  { at: 100, v: [2.4, RAIL_Y - 0.9, 0], hold: true },
  { at: 122, v: [2.4, TOP_Y + CLAMP, 0], hold: true }, // down onto the top bale
  { at: 130, v: [2.4, TOP_Y + CLAMP, 0], hold: true }, // clamps close
  { at: 146, v: [2.3, 6.3, 0.4] }, // lift clear
  { at: 178, v: [-2.2, 6.5, 3.2] },
  { at: 206, v: [-6.6, 6.2, 5.5] },
  { at: 218, v: [-7.9, 6.0, 6.0], hold: true }, // over the spot in front of the board
  { at: 236, v: [-7.9, LAND[1] + CLAMP, 6.0], hold: true }, // lowered
  { at: 242, v: [-7.9, LAND[1] + CLAMP, 6.0], hold: true }, // clamps open
  { at: 262, v: [-7.9, RAIL_Y - 0.9, 6.0], hold: true }, // hook back up
];
export const GRAB: [number, number] = [128, 240]; // bale hangs from the hook in this range
const LAND_RY = Math.PI / 2 + 0.1;
const hk = [0, 0, 0];
/** Bale [x,y,z, rx,ry,rz] while on the crane: below the hook, turning to face the camera, swaying a little. */
function onCrane(s: number, out: number[]) {
  spline(HOOK, s, hk);
  const t = THREE.MathUtils.clamp((s - GRAB[0]) / (GRAB[1] - GRAB[0]), 0, 1);
  const travel = Math.sin(Math.PI * THREE.MathUtils.clamp((s - 140) / 80, 0, 1)); // sway only while moving
  out[0] = hk[0]; out[1] = hk[1] - CLAMP; out[2] = hk[2];
  out[3] = Math.sin(s * 0.32) * 0.05 * travel;
  out[4] = LAND_RY * (t * t * (3 - 2 * t));
  out[5] = Math.sin(s * 0.27 + 1) * 0.06 * travel;
  return out;
}
/** Hook block [x, y, z, ry, clampOpen 0…1] for the crane model. */
export function hookAt(s: number, out: number[]) {
  spline(HOOK, s, hk);
  out[0] = hk[0]; out[1] = hk[1]; out[2] = hk[2];
  const t = THREE.MathUtils.clamp((s - GRAB[0]) / (GRAB[1] - GRAB[0]), 0, 1);
  out[3] = LAND_RY * (t * t * (3 - 2 * t));
  const closing = THREE.MathUtils.clamp((s - 122) / 6, 0, 1), opening = THREE.MathUtils.clamp((s - 236) / 5, 0, 1);
  out[4] = 1 - closing + opening;
  return out;
}
/** Hero bale before the forklift: on the pyramid → on the crane → set down in front of the board. */
export const HERO_BALE: Key[] = [{ at: 0, v: [2.4, TOP_Y, 0, 0, 0, 0] }];
function heroBaleWarehouse(s: number, out: number[]) {
  if (s < GRAB[0]) { out[0] = 2.4; out[1] = TOP_Y; out[2] = 0; out[3] = out[4] = out[5] = 0; return out; }
  if (s < GRAB[1]) return onCrane(s, out);
  out[0] = LAND[0]; out[1] = LAND[1]; out[2] = LAND[2]; out[3] = 0; out[4] = LAND_RY; out[5] = 0;
  return out;
}

export const HERO_BALE_VISIBLE: [number, number] = [0, 1002]; // to the label close-up; then the contract takes over

/** Sheets peeling off the bale onto the boards: when each one leaves the bale (vh). */
export const FLY = { about: 262, figures: 336, team: 420 };


/** Things that appear/disappear inside a set: [from, to] in vh. */
export const SHOW = {
  globe: [1148, 99999], // dot map + globe (only in its own section, else it shows through the void scenes)
  globeExtras: [1222, 99999], // offices, routes, atmosphere: once it is a sphere
} satisfies Record<string, [number, number]>;
