// Cloudflare Pages Function for POST /api/llm: the same stateless BYOK relay that serves `npm run dev`.
import { POST } from "../../../src/app/api/llm/route.server.ts";

export const onRequestPost = ({ request }: { request: Request }) => POST(request);
