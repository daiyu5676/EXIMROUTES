import type { Metadata } from "next";
import { BaleSpike } from "@/bale/BaleSpike";

export const metadata: Metadata = { title: "P1 realism test", robots: { index: false } };

export default function SpikePage() {
  return <BaleSpike />;
}
