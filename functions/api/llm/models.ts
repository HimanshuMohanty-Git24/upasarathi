// Cloudflare Pages Function for POST /api/llm/models: lists the models a visitor's key can use.
import { POST } from "../../../src/app/api/llm/models/route.server.ts";

export const onRequestPost = ({ request }: { request: Request }) => POST(request);
