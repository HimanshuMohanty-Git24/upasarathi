import type { Metadata } from "next";
import { share } from "@/lib/share";
import { preload } from "react-dom";
import { ExploreApp } from "@/components/explore/ExploreApp";

export const metadata: Metadata = {
  title: "Map · Veda → Upanishad",
  ...share({
    title: "Every idea, every verse, one map · UpaSārathi",
    description: "The four Vedas, the thirteen Principal Upanishads that distil them, and every mantra, idea, story and key word between them, in 3D. Ask a question and watch the evidence light up.",
    image: "/og/map.jpg",
    alt: "The 3D map of the Upanishads: thirteen glowing clusters of verses around a ring of ideas.",
    path: "/map",
  }),
};

export default function MapPage() {
  // The map's two data files start downloading with the HTML, in parallel with its code (the same request the
  // client's fetch() then reuses: cors mode, same-origin credentials).
  preload("/data/graph.json", { as: "fetch", crossOrigin: "anonymous" });
  preload("/data/index.json", { as: "fetch", crossOrigin: "anonymous" });
  return <ExploreApp />;
}
