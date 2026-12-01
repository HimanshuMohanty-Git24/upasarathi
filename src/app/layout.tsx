import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Inter, Source_Serif_4, Tiro_Devanagari_Sanskrit } from "next/font/google";
import { TopNav } from "@/components/layout/TopNav";
import { Footer } from "@/components/layout/Footer";
import { DrawerProvider } from "@/components/verse/Drawer";
import { Overlays } from "@/components/layout/Overlays";
import { GlossaryProvider } from "@/components/ui/Glossary";
import { PlayerBar } from "@/components/verse/PlayerBar";
import { getIndex } from "@/lib/server/data";
import { share } from "@/lib/share";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], axes: ["opsz"], variable: "--font-inter", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-source-serif", display: "swap" });
const tiro = Tiro_Devanagari_Sanskrit({ subsets: ["devanagari", "latin", "latin-ext"], weight: "400", style: ["normal", "italic"], variable: "--font-tiro", display: "swap" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL;
export const metadata: Metadata = {
  metadataBase: new URL(SITE || "http://localhost:3210"),
  title: { default: "UpaSārathi · Sit near the Upanishads", template: "%s · UpaSārathi" },
  ...share({
    title: "UpaSārathi: read, hear and ask the 13 Principal Upanishads",
    description: "All 13 Principal Upanishads in Sanskrit and English, with the chant, Śaṅkara’s commentary and a 3D map of every idea. Ask anything and get answers that cite the verses. Free.",
    image: "/og/home.jpg",
    alt: "UpaSārathi: Sit near the Upanishads. Two golden birds on one tree, from the Muṇḍaka Upaniṣad.",
  }),
  applicationName: "UpaSārathi",
  keywords: ["Upanishads", "Principal Upanishads", "Vedanta", "Sanskrit", "Katha Upanishad", "Isha Upanishad", "Mundaka Upanishad", "Shankara", "Bhashya", "Vedas", "Indian philosophy"],
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: { url: "/icons/apple-touch-icon.png", sizes: "180x180" },
  },
  appleWebApp: { title: "UpaSārathi", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d0c0a",
};

// Before first paint: the pinned theme (dark unless the reader chose light); capture mode for video (?capture=1, also ?theme=light|dark).
const boot = `try{var q=new URLSearchParams(location.search),d=document.documentElement,p=q.get('theme')||localStorage.getItem('upasarathi:theme');d.dataset.theme=p==='light'?'light':'dark';d.dataset.route=location.pathname.indexOf('/map')===0?'map':'page';if(q.get('capture')==='1')d.dataset.capture='1';var h=localStorage.getItem('upasarathi:hide');if(h)d.dataset.hide=h}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { glossary } = getIndex();
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${inter.variable} ${serif.variable} ${tiro.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <GlossaryProvider terms={glossary}>
          <DrawerProvider>
            <TopNav />
            <main className="min-h-[70vh]">{children}</main>
            <Footer />
            <PlayerBar />
            <Overlays />
          </DrawerProvider>
        </GlossaryProvider>
        <Analytics />
      </body>
    </html>
  );
}
