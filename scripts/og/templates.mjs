// HTML for the share images (1200 × 630) and the app icons, drawn by a real browser so the paintings, the site's
// type and Devanagari (which needs proper shaping) all render exactly as on the site. See scripts/og/render.mjs.
//
// One visual language: obsidian ground, a painting or the cosmos on the right fading into it, a single gold hairline
// frame, Source Serif for what is said and Inter for labels. Text sizes are chosen for a feed, where the image is
// shown about 500 px wide: nothing important is smaller than 26 px here, and the lower-left corner (where X lays its
// domain label) carries only secondary text.

export const W = 1200;
export const H = 630;
export const C = { ground: "#0d0c0a", ink: "#ece6da", ink2: "#cfc7b8", ink3: "#a69e90", gold: "#d6ab5c", goldText: "#e9c47e", accent: "#93bba3" };

const FONTS =
  "https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,500;0,8..60,600;1,8..60,400&family=Tiro+Devanagari+Sanskrit&display=block";

const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** The brand mark (the Kaṭha's chariot wheel with the self at its hub), as in src/components/ui/Icons.tsx. */
export function mark(size, { gold = C.gold, accent = C.accent } = {}) {
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const p = (r) => (16 + Math.cos(a) * r).toFixed(2) + "," + (16 + Math.sin(a) * r).toFixed(2);
    const [x1, y1] = p(3.2).split(",");
    const [x2, y2] = p(12.4).split(",");
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${gold}" stroke-width="1" opacity=".75"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="none" stroke="${gold}" stroke-width="1.6"/><circle cx="16" cy="16" r="9" fill="none" stroke="${accent}" stroke-width="1" opacity=".6"/>${spokes}<circle cx="16" cy="16" r="2.6" fill="${accent}"/></svg>`;
}

const BASE_CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.ground}; }
body { position: relative; color: ${C.ink}; font-family: Inter, system-ui, sans-serif; -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }
.serif { font-family: "Source Serif 4", Georgia, serif; }
.deva { font-family: "Tiro Devanagari Sanskrit", serif; }
.art { position: absolute; top: 0; right: 0; bottom: 0; background-size: cover; background-repeat: no-repeat;
  /* the painting fades in from its own left edge, so even a bright one never shows a seam */
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,.28) 14%, rgba(0,0,0,.8) 32%, #000 48%); mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,.28) 14%, rgba(0,0,0,.8) 32%, #000 48%); }
.shade { position: absolute; inset: 0; }
.frame { position: absolute; inset: 18px; border: 1px solid rgba(214, 171, 92, 0.42); border-radius: 3px; pointer-events: none; }
.col { position: absolute; left: 66px; top: 56px; bottom: 58px; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 12px; font-weight: 600; font-size: 25px; letter-spacing: -0.01em; }
.brand .deva { font-size: 23px; line-height: 1.3; color: rgba(236, 230, 218, 0.6); margin-left: 2px; }
.url { position: absolute; right: 56px; top: 58px; display: flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 999px; background: rgba(13, 12, 10, 0.62); border: 1px solid rgba(236, 230, 218, 0.18); font-weight: 600; font-size: 17px; letter-spacing: 0.01em; color: rgba(236, 230, 218, 0.92); }
.eyebrow { font-weight: 700; font-size: 16px; letter-spacing: 0.17em; text-transform: uppercase; color: ${C.gold}; }
h1 { font-family: "Source Serif 4", Georgia, serif; font-weight: 500; letter-spacing: -0.02em; line-height: 1.02; font-variation-settings: "opsz" 60; }
.sub { font-family: "Source Serif 4", Georgia, serif; font-size: 30px; line-height: 1.3; color: ${C.goldText}; font-variation-settings: "opsz" 30; }
.facts { display: flex; flex-wrap: nowrap; overflow: hidden; white-space: nowrap; font-weight: 600; font-size: 16.5px; letter-spacing: 0.1em; text-transform: uppercase; color: ${C.ink3}; }
.facts span + span::before { content: "·"; margin: 0 12px; color: ${C.gold}; }
.rule { width: 56px; height: 1px; background: ${C.gold}; opacity: 0.8; }
`;

// The facts line stays on one line: once the fonts are in, items that do not fit are dropped from the end.
const FIT = `<script>document.fonts.ready.then(()=>{for(const f of document.querySelectorAll(".facts"))while(f.scrollWidth>f.clientWidth+1&&f.children.length>1)f.lastElementChild.remove();document.body.dataset.fitted="1"})</script>`;

function page(body, css = "") {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${FONTS}"><style>${BASE_CSS}${css}</style></head><body>${body}${FIT}</body></html>`;
}

const brand = (deva = true) => `<div class="brand">${mark(40)}<span>UpaSārathi</span>${deva ? `<span class="deva">उपसारथि</span>` : ""}</div>`;
const url = (host) => `<div class="url">${esc(host)}</div>`;
const facts = (items) => `<div class="facts">${items.map((f) => `<span>${esc(f)}</span>`).join("")}</div>`;

/**
 * A section page: a painting (or the cosmos) on the right, fading into the ground; the words on the left.
 * `art` is a file URL, `pos` its CSS background-position, `width` how much of the frame the art covers.
 */
export function feature({ art, pos = "center", width = 66, eyebrow, title, size = 76, sub, items = [], host, deva, light = false, col = 600 }) {
  // the words sit on solid ground; a bright painting is also dimmed a little so it never outshines them
  const fade = light
    ? "linear-gradient(90deg, rgba(13,12,10,.92) 0%, rgba(13,12,10,.75) 40%, rgba(13,12,10,.3) 60%, rgba(13,12,10,.12) 100%)"
    : "linear-gradient(90deg, rgba(13,12,10,.85) 0%, rgba(13,12,10,.6) 40%, rgba(13,12,10,0) 62%)";
  return page(
    `<div class="art" style="width:${width}%;background-image:url('${art}');background-position:${pos}${light ? ";filter:brightness(.82) saturate(.95)" : ""}"></div>
     <div class="shade" style="background:${fade}, linear-gradient(0deg, rgba(13,12,10,.6), rgba(13,12,10,0) 32%), linear-gradient(180deg, rgba(13,12,10,.5), rgba(13,12,10,0) 26%)"></div>
     <div class="frame"></div>
     ${url(host)}
     <div class="col" style="width:${col}px">
       ${brand()}
       <div style="flex:1"></div>
       ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ""}
       ${deva ? `<p class="deva" style="margin-top:14px;font-size:30px;line-height:1.35;color:${C.goldText}">${esc(deva)}</p>` : ""}
       <h1 style="font-size:${size}px;margin-top:${deva ? 4 : 14}px">${esc(title)}</h1>
       <p class="sub" style="margin-top:20px">${esc(sub)}</p>
       <div style="flex:1;min-height:20px;max-height:46px"></div>
       ${items.length ? facts(items) : ""}
     </div>`,
  );
}

/** One of the thirteen: its emblem large on the right, its Devanagari and IAST names, its tagline and lineage. */
export function text({ emblem, hue, deva, name, tagline, eyebrow, items, host }) {
  return page(
    `<div class="shade" style="background:radial-gradient(ellipse 46% 70% at 79% 52%, ${hue}26, rgba(13,12,10,0) 70%), radial-gradient(ellipse 70% 90% at 80% 50%, rgba(214,171,92,.07), rgba(13,12,10,0) 70%)"></div>
     <div style="position:absolute;right:92px;top:50%;transform:translateY(-50%);width:400px;height:400px;display:grid;place-items:center">
       <div style="position:absolute;inset:0;border-radius:50%;border:1px solid rgba(214,171,92,.34)"></div>
       <div style="position:absolute;inset:22px;border-radius:50%;border:1px solid rgba(236,230,218,.09)"></div>
       <img src="${emblem}" width="290" height="290" alt="">
     </div>
     <div class="frame"></div>
     <div class="col" style="width:640px">
       ${brand()}
       <div style="flex:1"></div>
       <p class="eyebrow" style="color:${hue}">${esc(eyebrow)}</p>
       <p class="deva" style="margin-top:16px;font-size:40px;line-height:1.3;color:${C.goldText}">${esc(deva)}</p>
       <h1 style="font-size:${name.length > 18 ? 66 : 78}px;margin-top:2px">${esc(name)}</h1>
       <p class="sub" style="margin-top:18px;font-size:27px;color:${C.ink2};display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(tagline)}</p>
       <div style="flex:1;min-height:18px;max-height:40px"></div>
       ${facts(items)}
     </div>
     <div style="position:absolute;right:56px;bottom:52px;font-weight:600;font-size:17px;color:rgba(236,230,218,.78)">${esc(host)}</div>`,
  );
}

/** An app icon: the mark on obsidian. `pad` is the share of the side left around the mark (more for a maskable icon). */
export function icon(size, { pad = 0.16, radius = 0.22 } = {}) {
  const inner = Math.round(size * (1 - pad * 2));
  return `<!doctype html><html><head><style>*{margin:0}html,body{width:${size}px;height:${size}px;background:transparent;overflow:hidden}
    div{width:${size}px;height:${size}px;border-radius:${Math.round(size * radius)}px;background:radial-gradient(circle at 50% 42%, #1e1c18, ${C.ground} 70%);display:grid;place-items:center}</style></head>
    <body><div>${mark(inner)}</div></body></html>`;
}
