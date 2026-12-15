// Bale grades: textures in public/bales/<id>/ (scripts/make_all_bales.sh). Names are placeholder copy.
export type GradeId = "swl" | "occ" | "ubc" | "hogged" | "hws" | "mix" | "cupstock" | "ndlkc" | "cbs" | "cores";

export type Grade = {
  id: GradeId;
  label: string;
  name: string;
  /** wire ties seen in the user's photos: count + direction (h = around the sides, v = over the top) */
  wires: number;
  wireDir: "h" | "v";
  /** how ragged the edges are (0 = clean) */
  fray: number;
  metal?: boolean;
};

export const GRADES: Record<GradeId, Grade> = {
  swl: { id: "swl", label: "SWL", name: "Sorted white ledger", wires: 7, wireDir: "h", fray: 1 },
  occ: { id: "occ", label: "OCC", name: "Old corrugated containers", wires: 4, wireDir: "v", fray: 1.2 },
  ubc: { id: "ubc", label: "UBC", name: "Used beverage cans (aluminium)", wires: 4, wireDir: "h", fray: 0.3, metal: true },
  hogged: { id: "hogged", label: "HOGGED", name: "Hogged books", wires: 5, wireDir: "v", fray: 1.2 },
  hws: { id: "hws", label: "HWS", name: "Hard white shavings", wires: 6, wireDir: "h", fray: 1.3 },
  mix: { id: "mix", label: "MIX", name: "Mixed paper", wires: 5, wireDir: "v", fray: 1.3 },
  cupstock: { id: "cupstock", label: "CUPSTOCK", name: "Cup stock", wires: 5, wireDir: "h", fray: 1.5 },
  ndlkc: { id: "ndlkc", label: "NDLKC", name: "Double-lined kraft cuttings", wires: 6, wireDir: "h", fray: 1.2 },
  cbs: { id: "cbs", label: "CBS", name: "Coated book stock", wires: 6, wireDir: "h", fray: 1.1 },
  cores: { id: "cores", label: "CORES", name: "Fibre cores", wires: 4, wireDir: "h", fray: 0.9 },
};

/** Hero pyramid, bottom row first (user 2026-12-13: SWL on top; HOGGED replaced SOP). */
export const PYRAMID_ROWS: GradeId[][] = [
  ["occ", "ubc", "hogged", "hws"],
  ["ndlkc", "cbs", "mix"],
  ["cupstock", "cores"],
  ["swl"],
];

/** Real-world bale size in metres (user: 1.2 wide looked broad). */
export const BALE_SIZE: [number, number, number] = [1.05, 0.9, 0.85];
