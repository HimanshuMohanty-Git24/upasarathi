// Renders the share images and app icons into public/ from the HTML in ./templates.mjs, with a real browser
// (Edge or Chrome through playwright-core), so the paintings, the site's fonts and Devanagari render exactly:
//   public/og/{home,read,map,paths,harness,about}.jpg   one per section            1200 × 630
//   public/og/u/<text>.jpg                              one per Upanishad (13)     1200 × 630
//   public/og/paths/<path>.jpg                          one per guided path (8)    1200 × 630
//   public/icons/*.png, public/favicon.svg, public/favicon.ico
// Passages (1,706 of them) are drawn at build time by src/app/og/v/[up]/[file]/route.tsx instead.
//
//   npm run og                       everything
//   npm run og -- --only home,u      just those (by file name or folder)
//   npm run og -- --cosmos http://localhost:3000   first re-capture the 3D map behind map.jpg (needs a running site)
//
// Needs Microsoft Edge or Google Chrome installed (or CHROME_PATH), and the network for Google Fonts.
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { C, H, W, feature, icon, mark, text } from "./templates.mjs";
import { TEXT_HEX } from "../../src/components/explore/palette.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const PUB = join(ROOT, "public");
const TMP = join(ROOT, ".cache", "og");
const COSMOS = join(ROOT, "scripts", "og", "cosmos.jpg");
const arg = (k) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const only = arg("only")?.split(",");
const host = (process.env.NEXT_PUBLIC_SITE_URL || "https://upasarathi.pages.dev").replace(/^https?:\/\//, "").replace(/\/$/, "");
const art = (name) => pathToFileURL(join(PUB, "images", `${name}.webp`)).href;
const fmt = (n) => n.toLocaleString("en-US");

// ── data ──────────────────────────────────────────────────────────────────────────────────────────────────
const read = async (f) => JSON.parse(await readFile(join(PUB, "data", f), "utf8"));
const [ix, facts, { paths }] = await Promise.all([read("index.json"), read("facts.json"), read("paths.json")]);
const verses = Object.fromEntries(await Promise.all(ix.texts.map(async (t) => [t.id, await read(`verses/${t.id}.json`)])));
const textOfVerse = new Map(Object.values(verses).flat().map((v) => [v.id, v.up]));
const textName = new Map(ix.texts.map((t) => [t.id, t.iast]));

// The emblems are drawn by the site's own module (TSX), bundled here so the geometry is never duplicated.
await mkdir(TMP, { recursive: true });
const emblemModule = join(TMP, "emblem.mjs");
await build({ entryPoints: [join(ROOT, "src", "components", "art", "UpanishadEmblem.tsx")], outfile: emblemModule, bundle: true, platform: "node", format: "esm", jsx: "automatic", logLevel: "warning" });
const { emblemDataUrl } = await import(pathToFileURL(emblemModule).href);

// ── what to draw ──────────────────────────────────────────────────────────────────────────────────────────
const PATH_ART = { "wake-up": ["hero-wide", "72% 60%"], "shreyas-preyas": ["chariot", "62% 50%", true], chariot: ["chariot", "62% 50%", true], virocana: ["virocana", "64% 50%"], "not-knowing": ["ashram", "52% 62%", true], satya: ["two-birds", "50% 44%"], sheaths: ["ashram", "52% 62%", true], "four-states": ["hero-wide", "72% 60%"] };
const jobs = [
  {
    out: "og/home.jpg",
    html: feature({
      art: art("two-birds"), pos: "44% 46%", width: 56,
      deva: "उप · नि · षद्", eyebrow: "", title: "Sit near the Upanishads.", size: 80,
      sub: "Read them, hear them chanted, and ask them anything.",
      items: ["All 13 Upanishads", "Free, no sign-up"], host, col: 548,
    }),
  },
  {
    out: "og/read.jpg",
    html: feature({
      art: art("hero-wide"), pos: "72% 62%", width: 70,
      eyebrow: `Read · ${fmt(facts.mantras.total)} passages`, title: "Every passage of the 13 Upanishads.", size: 70,
      sub: "Devanagari, IAST and English side by side, with the chant and Śaṅkara’s commentary.",
      items: [`${facts.audioVerses} chanted`, `${fmt(facts.bhashyaVerses)} with Śaṅkara`, "every word looked up"], host,
    }),
  },
  {
    out: "og/map.jpg", needs: COSMOS,
    html: feature({
      art: pathToFileURL(COSMOS).href, pos: "80% 62%", width: 70,
      eyebrow: "The map · Veda → Upanishad → mantra", title: "Every idea, every verse, one map.", size: 70,
      sub: `Four Vedas, thirteen Upanishads and ${fmt(facts.semanticEdges)} meaningful links between them, in 3D.`,
      items: [`${facts.concepts} ideas`, `${facts.stories} stories`, `${facts.persons} teachers and seekers`], host,
    }),
  },
  {
    out: "og/paths.jpg",
    html: feature({
      art: art("ashram"), pos: "52% 62%", width: 70, light: true,
      eyebrow: `Guided paths · ${paths.length} walks`, title: "Five minutes with the Upanishads.", size: 72,
      sub: "Short guided walks through the texts: the two roads, the chariot of the mind, the four states.",
      items: ["5 to 12 minutes", "a reflection at every step"], host,
    }),
  },
  {
    out: "og/harness.jpg",
    html: feature({
      art: art("virocana"), pos: "64% 50%", width: 66,
      eyebrow: "Test an AI", title: "Does your AI tell you what you want to hear?", size: 64,
      sub: "The same model answers three ways. A blind judge scores them against the thirteen Upanishads.",
      items: [`${facts.runs} recorded runs`, "bring your own key", "open source"], host,
    }),
  },
  {
    out: "og/about.jpg",
    html: feature({
      art: art("chariot"), pos: "62% 50%", width: 66, light: true,
      eyebrow: "About UpaSārathi", title: "The charioteer who sits near.", size: 74,
      sub: "Where every passage comes from, how each link is checked, and what is covered.",
      items: ["Sources and translators", "method", "MIT licence"], host,
    }),
  },
  ...ix.texts.map((t) => {
    const hue = TEXT_HEX.dark[t.id] ?? C.gold;
    const chanted = verses[t.id].filter((v) => v.audio).length;
    const section = t.lineage?.sectionLabel?.split(" ")[0];
    return {
      out: `og/u/${t.id}.jpg`,
      html: text({
        emblem: emblemDataUrl(t.id, { stroke: "rgba(236,230,218,0.9)", accent: C.gold, size: 290, weight: 1.5 }), hue,
        deva: t.sa, name: `${t.iast} Upaniṣad`, tagline: t.tagline,
        eyebrow: `Rooted in the ${t.lineage?.vedaLabel ?? t.veda}${section ? ` · ${section} section` : ""}`,
        items: [`${fmt(t.count)} passages`, t.commented ? `${fmt(t.commented)} with Śaṅkara` : "Sanskrit & English", chanted >= verses[t.id].length ? "chanted in full" : chanted >= 10 ? `${chanted} chanted` : "every word explained"], host,
      }),
    };
  }),
  ...paths.map((p) => {
    const [name, pos, light] = PATH_ART[p.id] ?? ["ashram", "52% 62%", true];
    const drawn = [...new Set(p.steps.map((s) => textName.get(textOfVerse.get(s.node))).filter(Boolean))].slice(0, 4);
    return {
      out: `og/paths/${p.id}.jpg`,
      html: feature({
        art: art(name), pos, width: 66, light,
        eyebrow: `Guided path · ${p.minutes} minutes · ${p.steps.length} steps`, title: p.title, size: p.title.length > 24 ? 66 : 76,
        sub: p.subtitle, items: [drawn.length ? `From the ${drawn.join(", ")}` : "A reflection at every step"], host,
      }),
    };
  }),
  { out: "icons/icon-192.png", size: 192, html: icon(192) },
  { out: "icons/icon-512.png", size: 512, html: icon(512) },
  { out: "icons/maskable-512.png", size: 512, html: icon(512, { pad: 0.24, radius: 0 }) },
  { out: "icons/apple-touch-icon.png", size: 180, html: icon(180, { pad: 0.15, radius: 0 }) },
  { out: "icons/icon-32.png", size: 32, html: icon(32, { pad: 0.06, radius: 0.22 }) },
].filter((j) => !only || only.some((o) => j.out.includes(o)));

// ── the browser ───────────────────────────────────────────────────────────────────────────────────────────
async function launch(args = []) {
  const tries = [process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }, { channel: "msedge" }, { channel: "chrome" }, {}].filter(Boolean);
  for (const t of tries) {
    try {
      return await chromium.launch({ ...t, args });
    } catch {
      /* try the next browser */
    }
  }
  throw new Error("No browser found: install Microsoft Edge or Google Chrome, or set CHROME_PATH.");
}

if (arg("cosmos")) {
  // The 3D map with every panel hidden, held still (reduced motion), saved as the source for map.jpg.
  const b = await launch(["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.5, reducedMotion: "reduce" });
  await p.goto(`${arg("cosmos").replace(/\/$/, "")}/map?view=3d&capture=1`, { waitUntil: "load", timeout: 300_000 });
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 300_000 });
  await p.waitForTimeout(3500);
  await p.locator("canvas").first().screenshot({ path: COSMOS, type: "jpeg", quality: 88 });
  await b.close();
  console.log("cosmos → scripts/og/cosmos.jpg");
}

const browser = await launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const j of jobs) {
  if (j.needs && !existsSync(j.needs)) {
    console.warn(`skip ${j.out}: ${j.needs} is missing (run with --cosmos <site url>)`);
    continue;
  }
  const file = join(TMP, j.out.replace(/[/\\]/g, "_").replace(/\.\w+$/, ".html"));
  await writeFile(file, j.html);
  if (j.size) await page.setViewportSize({ width: j.size, height: j.size });
  else await page.setViewportSize({ width: W, height: H });
  await page.goto(pathToFileURL(file).href, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.complete || new Promise((r) => (i.onload = i.onerror = r))));
  });
  if (!j.size) await page.waitForSelector("body[data-fitted]", { timeout: 15_000 });
  const out = join(PUB, j.out);
  await mkdir(dirname(out), { recursive: true });
  if (j.out.endsWith(".png")) await page.screenshot({ path: out, type: "png", omitBackground: true });
  else await page.screenshot({ path: out, type: "jpeg", quality: 84 });
  console.log(`${j.out}`);
}
await browser.close();

// The SVG favicon (sharp at any size) and a classic favicon.ico (a 32 px PNG inside an ICO wrapper) for older clients.
if (!only || only.includes("icons")) {
  await writeFile(join(PUB, "favicon.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${C.ground}"/><g transform="translate(5 5) scale(1.6875)">${mark(32).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></svg>`);
  const png = await readFile(join(PUB, "icons", "icon-32.png"));
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); // reserved
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(1, 4); // one image
  head.writeUInt8(32, 6); // width
  head.writeUInt8(32, 7); // height
  head.writeUInt16LE(1, 10); // colour planes
  head.writeUInt16LE(32, 12); // bits per pixel
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18); // offset of the image data
  await writeFile(join(PUB, "favicon.ico"), Buffer.concat([head, png]));
  console.log("favicon.svg, favicon.ico");
}
