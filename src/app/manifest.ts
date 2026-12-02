// The web app manifest: how UpaSārathi looks when it is added to a phone's home screen or installed.
import type { MetadataRoute } from "next";

export const dynamic = "force-static";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UpaSārathi · Sit near the Upanishads",
    short_name: "UpaSārathi",
    description: "All 13 Principal Upanishads in Sanskrit and English, with the chant, Śaṅkara’s commentary and a map of every idea.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0c0a",
    theme_color: "#0d0c0a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
