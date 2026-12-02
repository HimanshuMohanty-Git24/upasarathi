// What a page looks like when its link is shared: the title and description under the preview, the image (1200 × 630,
// from public/og, drawn by scripts/og/render.mjs, or /og/v/<text>/<ref>.png for a passage), its alt text, and the canonical address.
// Next replaces a parent's openGraph block whole when a page sets its own, so every page gets a complete one here.
import type { Metadata } from "next";

export const SITE_NAME = "UpaSārathi";

/** `path` (the canonical address) is left out in the root layout, so a page without its own never inherits "/". */
export function share({ title, description, image, alt, path }: { title: string; description: string; image: string; alt: string; path?: string }): Metadata {
  return {
    description,
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", ...(path ? { url: path } : {}), title, description, images: [{ url: image, width: 1200, height: 630, alt }] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt }] },
  };
}
