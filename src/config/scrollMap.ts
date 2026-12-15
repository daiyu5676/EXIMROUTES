// Scroll remap (user 12-15: "the scroll has become too long"). Every story timing in the code stays in STORY units
// (vh of the original 1480vh story: world.ts keys, beats, ERIS, globe…). The page itself is shorter: stretches with
// no copy on screen are compressed, so the same animation plays faster per wheel turn there. Text sections keep 1:1.
//   page px → vh → toStory() → scroll.s        layout (chapters/beats/main height) → toPage()
// Past the last knot the slope is 1 (contact + footer are normal DOM).

/** [story vh, page vh] knots; between knots the map is linear. */
const KNOTS: [number, number][] = [
  [0, 0],
  [120, 120], // hero copy: 1:1
  [255, 185], // crane lifts the bale to the About wall (no copy): 135 → 65
  [590, 520], // About, figures, Customers, quality check: 1:1
  [775, 640], // loading: forklift → dock door → container → quay crane (3 beats): 185 → 120 (user 12-15)
  [940, 739], // ship voyage + arrival (2 beats): 165 → 99 (user 12-15)
  [988, 761], // walk-up to the bale + scanner close-up (no copy): 48 → 22; the ERIS morph after it stays 1:1
  [1160, 933], // ERIS: 1:1
  [1226, 978], // phone map wraps into the globe: 66 → 45
  [1270, 990], // globe settles before its copy (no copy): 44 → 12
  [1480, 1070], // globe + offices (spin and arcs run on the clock): 210 → 80
];

function lerpKnots(x: number, from: 0 | 1) {
  const to = from === 0 ? 1 : 0;
  const n = KNOTS.length;
  if (x <= KNOTS[0][from]) return x;
  if (x >= KNOTS[n - 1][from]) return KNOTS[n - 1][to] + (x - KNOTS[n - 1][from]);
  let k = 0;
  while (x > KNOTS[k + 1][from]) k++;
  const A = KNOTS[k], B = KNOTS[k + 1];
  return A[to] + ((x - A[from]) / (B[from] - A[from])) * (B[to] - A[to]);
}

/** Story vh → page vh (layout, nav jumps). */
export const toPage = (s: number) => lerpKnots(s, 0);
/** Page vh → story vh (what the stage, copy and nav read). */
export const toStory = (p: number) => lerpKnots(p, 1);
