// Product catalogue (/catalogue): one entry per grade in bale/grades.ts, photos in public/bales/<id>/{front,side,top}.webp.
// PLACEHOLDER COPY + SPECS: written from common ISRI / mill practice, to be checked by the trade team before launch.
import { GRADES, type GradeId } from "@/bale/grades";

export type Family = "paper" | "metal";
export type Product = {
  id: GradeId;
  label: string;
  name: string;
  family: Family;
  /** reference standard, e.g. "ISRI 11" (or "Mill spec" where none applies) */
  standard: string;
  /** one line for the grid card */
  summary: string;
  /** a short paragraph for the grade page */
  about: string;
  specs: { moisture: string; prohibitives: string; outthrows: string; packing: string; load: string };
  origins: string[];
  uses: string[];
};

const PAPER_LOAD = "22–25 t per 40' HC";
const P = (id: GradeId, rest: Omit<Product, "id" | "label" | "name" | "family"> & { family?: Family }): Product => ({
  id, label: GRADES[id].label, name: GRADES[id].name, family: rest.family ?? "paper", ...rest,
});

export const PRODUCTS: Product[] = [
  P("occ", {
    standard: "ISRI 11",
    summary: "Baled corrugated boxes with kraft or jute liners. The workhorse of recycled packaging.",
    about: "Old corrugated containers collected from retail, warehouses and households, sorted and baled. The main fibre for recycled testliner and fluting, and our highest-volume grade.",
    specs: { moisture: "≤ 10%", prohibitives: "≤ 1%", outthrows: "≤ 5%", packing: "Wire-tied bales, 500–700 kg", load: PAPER_LOAD },
    origins: ["USA", "UK", "Europe", "Middle East"],
    uses: ["Testliner", "Fluting medium", "Kraft paper"],
  }),
  P("ndlkc", {
    standard: "ISRI 13",
    summary: "Clean, unprinted kraft cuttings from box plants. Long, strong virgin-like fibre.",
    about: "New double-lined kraft corrugated cuttings straight from converting plants: no ink, no wear, almost no contaminants. Prized by mills for strength and yield.",
    specs: { moisture: "≤ 10%", prohibitives: "None", outthrows: "≤ 2%", packing: "Wire-tied bales, 600–800 kg", load: PAPER_LOAD },
    origins: ["USA", "Europe"],
    uses: ["Kraft liner", "Sack kraft", "High-strength board"],
  }),
  P("swl", {
    standard: "ISRI 40",
    summary: "Sorted white office paper: printed, unprinted, free of groundwood.",
    about: "Sorted white ledger from offices and print shops. High brightness and clean fibre make it a direct substitute for pulp in writing and tissue grades.",
    specs: { moisture: "≤ 8%", prohibitives: "None", outthrows: "≤ 2%", packing: "Wire-tied bales, 600–900 kg", load: PAPER_LOAD },
    origins: ["USA", "UK", "Europe"],
    uses: ["Writing & printing paper", "Tissue", "Copier paper"],
  }),
  P("hws", {
    standard: "ISRI 30",
    summary: "Unprinted white trims and shavings from printers and converters.",
    about: "Hard white shavings: unprinted, uncoated white trim from print and converting lines. One of the cleanest secondary fibres available.",
    specs: { moisture: "≤ 8%", prohibitives: "None", outthrows: "≤ 1%", packing: "Wire-tied bales, 600–900 kg", load: PAPER_LOAD },
    origins: ["USA", "Europe"],
    uses: ["Tissue", "Fine paper", "Pulp substitute"],
  }),
  P("cbs", {
    standard: "ISRI 15",
    summary: "Coated book and magazine stock, free of groundwood-heavy grades.",
    about: "Coated book stock from publishers and printers: coated papers with good brightness and filler content that suits deinking lines.",
    specs: { moisture: "≤ 10%", prohibitives: "≤ 0.5%", outthrows: "≤ 2%", packing: "Wire-tied bales, 700–900 kg", load: PAPER_LOAD },
    origins: ["USA", "Europe"],
    uses: ["Coated board", "Printing paper", "Deinked pulp"],
  }),
  P("hogged", {
    standard: "Mill spec",
    summary: "Whole books and bound stock, shredded (hogged) with bindings removed.",
    about: "Hogged books: overissue and returned books shredded so covers and bindings can be separated. A dependable white-fibre grade for deinking mills.",
    specs: { moisture: "≤ 10%", prohibitives: "≤ 1%", outthrows: "≤ 3%", packing: "Wire-tied bales, 700–900 kg", load: PAPER_LOAD },
    origins: ["USA", "UK"],
    uses: ["Deinked pulp", "Printing paper", "Newsprint"],
  }),
  P("mix", {
    standard: "ISRI 54",
    summary: "Mixed paper from offices and households: a broad, economical furnish.",
    about: "Mixed paper: a blend of office paper, magazines, boxboard and other recovered papers. The most economical grade for board and packaging furnish.",
    specs: { moisture: "≤ 12%", prohibitives: "≤ 2%", outthrows: "≤ 10%", packing: "Wire-tied bales, 500–700 kg", load: PAPER_LOAD },
    origins: ["USA", "UK", "Europe", "Middle East"],
    uses: ["Duplex board", "Grey board", "Core board"],
  }),
  P("cupstock", {
    standard: "Mill spec",
    summary: "Poly-coated cup stock: trims and rejects from cup and plate converters.",
    about: "Cup stock: poly-coated paperboard from cup manufacturing, mostly unused trims. High-quality bleached fibre for mills equipped to separate the coating.",
    specs: { moisture: "≤ 8%", prohibitives: "≤ 0.5%", outthrows: "≤ 2%", packing: "Wire-tied bales, 500–700 kg", load: PAPER_LOAD },
    origins: ["USA", "Europe", "Asia"],
    uses: ["Bleached board", "Tissue", "Folding box board"],
  }),
  P("cores", {
    standard: "Mill spec",
    summary: "Spent paper tubes and cores from textile, film and paper reels.",
    about: "Fibre cores: used spiral-wound tubes and cores, cut and baled. A dense, strong brown fibre for board and core-board mills.",
    specs: { moisture: "≤ 12%", prohibitives: "≤ 1%", outthrows: "≤ 5%", packing: "Wire-tied bales, 600–800 kg", load: PAPER_LOAD },
    origins: ["USA", "Europe"],
    uses: ["Core board", "Grey board", "Fluting"],
  }),
  P("ubc", {
    family: "metal",
    standard: "ISRI Taldon",
    summary: "Used aluminium beverage cans, baled or briquetted for remelting.",
    about: "Used beverage cans: clean, magnetically separated aluminium cans, densely baled. Remelts into new can sheet with a fraction of the energy of primary aluminium.",
    specs: { moisture: "Dry, free of liquids", prohibitives: "Free of steel, lead, plastic", outthrows: "≤ 1%", packing: "Dense bales, 300–500 kg", load: "18–20 t per 40' HC" },
    origins: ["USA", "UK", "Middle East"],
    uses: ["Can sheet", "Aluminium alloys", "Secondary ingots"],
  }),
];

export const product = (id: string) => PRODUCTS.find((p) => p.id === id);
export const FAMILIES: { id: Family | "all"; label: string }[] = [
  { id: "all", label: "All grades" },
  { id: "paper", label: "Recovered paper" },
  { id: "metal", label: "Aluminium" },
];
export const PHOTOS = ["front", "side", "top"] as const;
export const photo = (id: GradeId, v: (typeof PHOTOS)[number] = "front") => `/bales/${id}/${v}.webp`;
