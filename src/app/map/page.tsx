import type { Metadata } from "next";
import { preload } from "react-dom";
import { ExploreApp } from "@/components/explore/ExploreApp";

export const metadata: Metadata = {
  title: "Map · Veda → Upanishad",
  description:
    "The four Vedas, the thirteen Principal Upanishads that distil them, and every mantra, idea, story and key word between them. Focus on one idea at a time, find the path between two, or ask a question and watch the evidence light up.",
};

export default function MapPage() {
  // The map's two data files start downloading with the HTML, in parallel with its code (the same request the
  // client's fetch() then reuses: cors mode, same-origin credentials).
  preload("/data/graph.json", { as: "fetch", crossOrigin: "anonymous" });
  preload("/data/index.json", { as: "fetch", crossOrigin: "anonymous" });
  return <ExploreApp />;
}
