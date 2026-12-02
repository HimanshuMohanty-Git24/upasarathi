// The Cloudflare Pages build: `npm run build` with STATIC_EXPORT=1 (see next.config.ts), into out/.
// NEXT_PUBLIC_SITE_URL is the public origin baked into share cards; set it to deploy somewhere else.
import { spawnSync } from "node:child_process";

const env = { ...process.env, STATIC_EXPORT: "1", NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "https://upasarathi.pages.dev" };
console.log(`Static build for ${env.NEXT_PUBLIC_SITE_URL}`);
const r = spawnSync("npm", ["run", "build"], { stdio: "inherit", shell: true, env });
process.exit(r.status ?? 1);
