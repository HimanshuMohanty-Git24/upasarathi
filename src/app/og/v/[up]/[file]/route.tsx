// The share image of each of the 1,706 passages, /og/v/<upanishad id>/<ref>.png, drawn at build time into a plain
// file (no server, so it works on static hosting): its title, its first line in IAST and its translation as a quote.
// The look matches the ready-made images in public/og (scripts/og/render.mjs): obsidian ground, one gold hairline
// frame, the Upanishad's emblem in its own hue, Source Serif for what is said. Latin script only: this renderer
// cannot shape Devanagari conjuncts, so a passage shows its first line in IAST instead.
import { ImageResponse } from "next/og";
import { EMBLEM_IDS, emblemDataUrl } from "@/components/art/UpanishadEmblem";
import { TEXT_HEX } from "@/components/explore/palette";
import { getCorpus, getIndex, getText } from "@/lib/server/data";
import { SITE_URL } from "@/lib/config";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return getIndex().verseIds.map(([, up, ref]) => ({ up, file: `${ref}.png` }));
}

const W = 1200;
const H = 630;
const C = { ground: "#0d0c0a", ink: "#ece6da", ink2: "#cfc7b8", ink3: "#a69e90", gold: "#d6ab5c", goldText: "#e9c47e", accent: "#93bba3", frame: "rgba(214,171,92,0.42)" };
const refLabel = (ref: string) => (ref === "0" ? "śānti" : ref);

/** What a passage's card says, before clipping: its title, its first IAST line and its translation. */
function card(up: string, ref: string) {
  const t = getText(up);
  const v = getCorpus(up).find((x) => x.ref === ref);
  if (!t || !v) return null;
  return { t: `${t.iast} Upaniṣad · ${refLabel(ref)}`, i: (v.iast[0] ?? "").replace(/\s*[|।॥]+.*$/, ""), s: (v.tr?.text ?? v.iast.join(" ")).slice(0, 240) };
}

async function font(family: string, weight: number, text: string, italic = false): Promise<ArrayBuffer> {
  const axis = italic ? `ital,wght@1,${weight}` : `wght@${weight}`;
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:${axis}&text=${encodeURIComponent(text)}`)).text();
  const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!url) throw new Error(`Google Fonts returned no ${family} ${weight}${italic ? " italic" : ""} for the share images`);
  return (await fetch(url)).arrayBuffer();
}
/** The four faces, fetched once per build worker, subset to every character any passage card can use. */
let faces: Promise<ArrayBuffer[]> | null = null;
function allFaces(host: string) {
  return (faces ??= (() => {
    const chars = new Set(`${host}UpaSārathi“”…·→ Read it with the Sanskrit, the chant and Śaṅkara’s commentary`);
    for (const [, up, ref] of getIndex().verseIds) for (const ch of Object.values(card(up, ref) ?? {}).map(tidy).join("")) chars.add(ch);
    const text = [...chars].join("");
    return Promise.all([font("Source Serif 4", 400, text), font("Source Serif 4", 500, text), font("Source Serif 4", 400, text, true), font("Inter", 600, text)]);
  })());
}
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/[\s,;:.—–-]*\S*$/, "")}…` : s);
/** Composed characters only (the renderer draws a bare combining mark as a box); m̐ (candrabindu) is written ṁ. */
const tidy = (s: string) => s.normalize("NFC").replace(/m̐/g, "ṁ").replace(/̐/g, "");
/** A quotation: no quote marks of its own at the ends, and cut at a sentence end when one falls near the limit. */
function quoteOf(s: string, n: number) {
  let t = tidy(s).trim().replace(/^[‘“"']+/, "");
  if (t.length > n) {
    const ends = [...t.slice(0, n).matchAll(/[.!?](?=[’”'"]?\s)/g)].map((m) => m.index! + 1);
    const at = ends.filter((i) => i > n * 0.55).pop();
    t = at ? t.slice(0, at) : clip(t, n);
  }
  return t.replace(/[’”'"]+$/, "").replace(/^(.*)‘([^’]*)$/, "$1$2");
}

/** The brand mark (src/components/ui/Icons.tsx) as a data URL. */
function markUrl(size: number) {
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const p = (r: number) => [(16 + Math.cos(a) * r).toFixed(2), (16 + Math.sin(a) * r).toFixed(2)];
    const [x1, y1] = p(3.2);
    const [x2, y2] = p(12.4);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.gold}" stroke-width="1" opacity=".75"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="none" stroke="${C.gold}" stroke-width="1.6"/><circle cx="16" cy="16" r="9" fill="none" stroke="${C.accent}" stroke-width="1" opacity=".6"/>${spokes}<circle cx="16" cy="16" r="2.6" fill="${C.accent}"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function GET(req: Request, { params }: { params: Promise<{ up: string; file: string }> }) {
  const { up, file } = await params;
  const c = card(up, file.replace(/\.png$/, ""));
  if (!c) return new Response("Not found", { status: 404 });
  const known = EMBLEM_IDS.includes(up);
  const hue = (known && TEXT_HEX.dark[up]) || C.gold;
  // the Upanishad's emblem, or the brand mark when it has none
  const emblem = known ? emblemDataUrl(up, { stroke: "rgba(236,230,218,0.9)", accent: C.gold, size: 230, weight: 1.5 }) : markUrl(200);
  const title = clip(tidy(c.t), 60);
  const iast = clip(tidy(c.i), 64);
  const quote = quoteOf(c.s, known ? 175 : 150);
  const host = new URL(SITE_URL || req.url).host.replace(/^www\./, "");
  const cta = known ? "Read it with the Sanskrit, the chant and Śaṅkara’s commentary" : "All 13 Principal Upanishads · Sanskrit & English · Free";
  const [serif, serifMedium, serifItalic, sans] = await allFaces(host);
  const fonts = [
    ...(serif ? [{ name: "Serif", data: serif, weight: 400 as const, style: "normal" as const }] : []),
    ...(serifMedium ? [{ name: "Serif", data: serifMedium, weight: 500 as const, style: "normal" as const }] : []),
    ...(serifItalic ? [{ name: "Serif", data: serifItalic, weight: 400 as const, style: "italic" as const }] : []),
    ...(sans ? [{ name: "Sans", data: sans, weight: 600 as const, style: "normal" as const }] : []),
  ];
  const sansFace = sans ? "Sans" : undefined;
  // the quote is the hook: as large as its length allows within four lines
  const qSize = known ? (quote.length <= 80 ? 46 : quote.length <= 125 ? 40 : 35) : 44;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", background: C.ground, color: C.ink, fontFamily: serif ? "Serif" : undefined }}>
        {/* a warm light behind the emblem, in the text's own hue */}
        <div style={{ position: "absolute", top: 0, left: 0, width: W, height: H, display: "flex", backgroundImage: `radial-gradient(ellipse 40% 62% at 82% 52%, ${hue}24, rgba(13,12,10,0) 70%)` }} />
        <div style={{ position: "absolute", top: 18, left: 18, width: W - 36, height: H - 36, border: `1px solid ${C.frame}`, borderRadius: 3, display: "flex" }} />
        {emblem && (
          <div style={{ position: "absolute", right: 96, top: 155, width: 320, height: 320, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 999, border: "1px solid rgba(214,171,92,0.34)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={emblem} width={known ? 230 : 200} height={known ? 230 : 200} alt="" />
          </div>
        )}
        <div style={{ position: "absolute", top: 56, left: 66, right: 56, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={markUrl(40)} width={40} height={40} alt="" />
            <div style={{ fontFamily: sansFace, fontWeight: 600, fontSize: 25, color: C.ink }}>UpaSārathi</div>
          </div>
          <div style={{ display: "flex", padding: "7px 14px", borderRadius: 999, border: "1px solid rgba(236,230,218,0.18)", fontFamily: sansFace, fontWeight: 600, fontSize: 17, color: "rgba(236,230,218,0.92)" }}>{host}</div>
        </div>
        <div style={{ position: "absolute", left: 66, top: 132, bottom: 58, width: 640, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ display: "flex", fontFamily: sansFace, fontWeight: 600, fontSize: 16, letterSpacing: "0.17em", textTransform: "uppercase", color: known ? hue : C.gold }}>{title}</div>
          {iast && <div style={{ display: "flex", marginTop: 16, fontStyle: "italic", fontSize: 25, lineHeight: 1.3, color: C.goldText }}>{iast}</div>}
          <div style={{ display: "flex", marginTop: iast ? 14 : 18, fontWeight: known ? 400 : 500, fontSize: qSize, lineHeight: 1.22, letterSpacing: "-0.01em", color: C.ink }}>{known ? `“${quote}”` : quote}</div>
          <div style={{ display: "flex", marginTop: 26, fontFamily: sansFace, fontWeight: 600, fontSize: 17, letterSpacing: "0.06em", color: C.ink3 }}>{`${cta} →`}</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: fonts.length ? fonts : undefined },
  );
}
