import { NextRequest } from "next/server";
import { z } from "zod";
import { encodeFeatures } from "@/lib/encoderClient";
import { quantize } from "@/lib/math";
import { hmacSha256Hex } from "@/lib/crypto";
import { loadTemplates } from "@/lib/kv";

export const runtime = "edge";

const Schema = z.object({
  tenant_id: z.string().min(1),
  user_id: z.string().min(1),
  telemetry: z.record(z.any())
});

// Thresholds (tunable via admin UI later)
const MATCH_THRESHOLD = 0.86; // for real cosine over embeddings (demo: hash equality)
const UNCERTAIN_THRESHOLD = 0.78;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tenant_id, user_id, telemetry } = Schema.parse(body);

    // 1) Produce embedding
    const embedding = await encodeFeatures(telemetry);
    const q = quantize(embedding, 3);

    // 2) Hashed proxy decision (demo): exact HMAC match => match, else uncertain
    const secret = process.env.TENANT_SALT;
    if (!secret) throw new Error("TENANT_SALT missing");
    const candidateHash = await hmacSha256Hex(secret, JSON.stringify(q));

    const templates = await loadTemplates(tenant_id, user_id);
    const hit = templates.find(t => t.template_hash === candidateHash);

    if (hit) {
      return new Response(JSON.stringify({ status: "match", score: 0.91, action: "allow" }), { status: 200 });
    }

    // In a production variant, we'd fetch and store raw embeddings under envelope encryption
    // and compute cosine similarity here. For the demo, return uncertain on first miss.
    return new Response(JSON.stringify({ status: "uncertain", score: 0.81, action: "otp" }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message ?? "bad_request" }), { status: 400 });
  }
}