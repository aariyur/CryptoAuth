import { NextRequest } from "next/server";
import { z } from "zod";
import { encodeFeatures } from "@/lib/encoderClient";
import { quantize } from "@/lib/math";
import { hmacSha256Hex } from "@/lib/crypto";
import { storeUser, storeFingerprint } from "@/lib/localStorage";
import { formatFingerprintForEmbedding } from "@/lib/fingerprintFormatter";
import { FingerprintData } from "@/lib/fingerprint";

// Changed from edge to nodejs runtime for filesystem access
export const runtime = "nodejs";

const Schema = z.object({
  tenant_id: z.string().min(1),
  user_id: z.string().min(1),
  email: z.string().email().optional(),
  fingerprint: z.record(z.any()), // Full fingerprint data from FingerprintCollector
  consent: z.object({ accepted: z.boolean(), version: z.string(), timestamp: z.string() })
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tenant_id, user_id, email, fingerprint, consent } = Schema.parse(body);

    if (!consent.accepted) {
      return new Response(JSON.stringify({ error: "consent_required" }), { status: 400 });
    }

    // Get IP address from request headers
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ||
               req.headers.get("x-real-ip") ||
               "unknown";

    // Cast fingerprint data to FingerprintData type
    const fingerprintData = fingerprint as unknown as FingerprintData;

    // Format fingerprint data as embedding-ready string
    const fingerprintString = formatFingerprintForEmbedding(fingerprintData, ip);

    console.log(`[CREATE] Generating embedding for user ${user_id}...`);
    console.log(`[CREATE] Fingerprint string length: ${fingerprintString.length} characters`);

    // Generate embedding from the fingerprint string using NVIDIA API
    const embedding = await encodeFeatures(fingerprintString);

    console.log(`[CREATE] Generated embedding vector of length ${embedding.length}`);

    // Also generate hash for backwards compatibility
    const q = quantize(embedding, 3);
    const secret = process.env.TENANT_SALT || "default-salt-change-in-production";
    const template_hash = await hmacSha256Hex(secret, JSON.stringify(q));

    const fingerprint_id = `fp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const created_at = new Date().toISOString();

    // Store user record with baseline embedding
    await storeUser({
      user_id,
      tenant_id,
      email,
      template_hash,
      fingerprint_id,
      baseline_embedding: embedding, // Store the baseline for future comparisons
      created_at,
      version: "1.0"
    });

    // Store complete fingerprint data
    await storeFingerprint({
      fingerprint_id,
      user_id,
      tenant_id,
      fingerprint_data: fingerprintData,
      fingerprint_string: fingerprintString,
      ip_address: ip,
      created_at,
      event_type: "signup"
    });

    console.log(`[CREATE] User ${user_id} registered successfully from IP ${ip}`);
    console.log(`[CREATE] Fingerprint string preview:\n${fingerprintString.substring(0, 500)}...`);

    return new Response(
      JSON.stringify({
        status: "created",
        fingerprint_id,
        template_hash,
        embedding_size: embedding.length,
        score: null
      }),
      { status: 200 }
    );
  } catch (e: any) {
    console.error("[CREATE ERROR]", e);
    return new Response(
      JSON.stringify({ error: e.message ?? "bad_request" }),
      { status: 400 }
    );
  }
}
