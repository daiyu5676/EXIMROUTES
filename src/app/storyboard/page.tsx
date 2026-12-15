import type { Metadata } from "next";
import { Storyboard } from "@/storyboard/Storyboard";

export const metadata: Metadata = { title: "P0 storyboard", robots: { index: false } };

export default function StoryboardPage() {
  return <Storyboard />;
}
