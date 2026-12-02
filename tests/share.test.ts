// Every shared link has a preview: each section, each of the thirteen texts and each guided path has its image in
// public/og (drawn by `npm run og`), small enough for every network to show (WhatsApp drops previews over ~300 KB),
// and the passages point at their own image, drawn at build time by src/app/og/v (a plain file on static hosting).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { index, read } from "./helpers.ts";

const ROOT = join(import.meta.dirname, "..");
const PUB = join(ROOT, "public");
const jpegSize = (f: string) => {
  // the SOF0/SOF2 marker carries the height and width
  const b = readFileSync(f);
  for (let i = 2; i < b.length; ) {
    const m = b[i + 1];
    if (m === 0xc0 || m === 0xc2) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
};

test("every section, text and guided path has a share image of the right size and weight", () => {
  const { paths } = read<{ paths: { id: string }[] }>("paths.json");
  const files = [
    ...["home", "read", "map", "paths", "harness", "about"].map((n) => `og/${n}.jpg`),
    ...index.texts.map((t) => `og/u/${t.id}.jpg`),
    ...paths.map((p) => `og/paths/${p.id}.jpg`),
  ];
  for (const f of files) {
    const file = join(PUB, f);
    assert.ok(existsSync(file), `${f} is missing: run npm run og`);
    assert.deepEqual(jpegSize(file), { w: 1200, h: 630 }, f);
    assert.ok(statSync(file).size < 300 * 1024, `${f} is over 300 KB`);
  }
});

test("the icons and the manifest's images exist", () => {
  for (const f of ["favicon.svg", "favicon.ico", "icons/icon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"]) assert.ok(existsSync(join(PUB, f)), f);
  const manifest = readFileSync(join(ROOT, "src", "app", "manifest.ts"), "utf8");
  for (const [, src] of manifest.matchAll(/src: "([^"]+)"/g)) assert.ok(existsSync(join(PUB, src)), src);
});

test("pages share their own image: sections and texts a file in public/og, passages their build-time /og/v image", () => {
  const page = (p: string) => readFileSync(join(ROOT, "src", "app", p), "utf8");
  assert.match(page("u/[up]/page.tsx"), /image: `\/og\/u\/\$\{t\.id\}\.jpg`/);
  assert.match(page("paths/[id]/page.tsx"), /image: `\/og\/paths\/\$\{p\.id\}\.jpg`/);
  assert.ok(page("u/[up]/[ref]/page.tsx").includes("`/og/v/${up}/${ref}.png`"));
  for (const [p, img] of [["u/page.tsx", "read"], ["paths/page.tsx", "paths"], ["map/page.tsx", "map"], ["harness/page.tsx", "harness"], ["about/page.tsx", "about"], ["layout.tsx", "home"]]) assert.ok(page(p).includes(`/og/${img}.jpg`), p);
});
