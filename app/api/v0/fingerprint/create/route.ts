import { NextRequest } from "next/server";
import { z } from "zod";
import { encodeFeatures } from "@/lib/encoderClient";
import { quantize } from "@/lib/math";
import { hmacSha256Hex } from "@/lib/crypto";
import { storeTemplate } from "@/lib/kv";

export const runtime = "edge";

const Schema = z.object({
  tenant_id: z.string().min(1),
  user_id: z.string().min(1),
  telemetry: z.record(z.any()),
  consent: z.object({ accepted: z.boolean(), version: z.string(), timestamp: z.string() })
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tenant_id, user_id, telemetry, consent } = Schema.parse(body);
    if (!consent.accepted) return new Response(JSON.stringify({ error: "consent_required" }), { status: 400 });

    const embedding = await encodeFeatures(telemetry);
    const q = quantize(embedding, 3);
    const secret = process.env.TENANT_SALT;
    if (!secret) throw new Error("TENANT_SALT missing");

    const template_hash = await hmacSha256Hex(secret, JSON.stringify(q));
    await storeTemplate({ tenant_id, user_id, template_hash, created_at: new Date().toISOString(), version: "1.0" });

    return new Response(JSON.stringify({ status: "created", fingerprint_id: template_hash, score: null }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message ?? "bad_request" }), { status: 400 });
  }
}