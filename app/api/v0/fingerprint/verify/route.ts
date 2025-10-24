import { NextRequest } from "next/server";
import { z } from "zod";
import { encodeFeatures, cosineSimilarity, getAuthDecision } from "@/lib/encoderClient";
import { getUser, storeFingerprint, updateLastLogin, getBaselineFingerprint } from "@/lib/localStorage";
import { formatFingerprintForEmbedding } from "@/lib/fingerprintFormatter";
import { FingerprintData } from "@/lib/fingerprint";
import { detectAnomalies, generateAnomalyReport } from "@/lib/anomalyDetection";

// Changed from edge to nodejs runtime for filesystem access
export const runtime = "nodejs";

const Schema = z.object({
  tenant_id: z.string().min(1),
  user_id: z.string().min(1),
  fingerprint: z.record(z.any()) // Full fingerprint data from FingerprintCollector
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tenant_id, user_id, fingerprint } = Schema.parse(body);

    // Get IP address from request headers
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ||
               req.headers.get("x-real-ip") ||
               "unknown";

    // Cast fingerprint data to FingerprintData type
    const fingerprintData = fingerprint as unknown as FingerprintData;

    // Format fingerprint data as embedding-ready string
    const fingerprintString = formatFingerprintForEmbedding(fingerprintData, ip);

    console.log(`[VERIFY] Verifying user ${user_id} from IP ${ip}...`);
    console.log(`[VERIFY] Fingerprint string length: ${fingerprintString.length} characters`);

    // Get user's baseline embedding
    const user = await getUser(tenant_id, user_id);

    if (!user) {
      console.log(`[VERIFY] User ${user_id} not found`);
      return new Response(
        JSON.stringify({ status: "no_match", score: 0, action: "deny" }),
        { status: 200 }
      );
    }

    if (!user.baseline_embedding || user.baseline_embedding.length === 0) {
      console.log(`[VERIFY] User ${user_id} has no baseline embedding`);
      return new Response(
        JSON.stringify({ status: "no_match", score: 0, action: "deny", error: "No baseline fingerprint found" }),
        { status: 200 }
      );
    }

    // Generate embedding for current login attempt using NVIDIA API
    const currentEmbedding = await encodeFeatures(fingerprintString);

    console.log(`[VERIFY] Generated embedding vector of length ${currentEmbedding.length}`);
    console.log(`[VERIFY] Baseline embedding length: ${user.baseline_embedding.length}`);

    // Get baseline fingerprint data for anomaly detection
    const baselineFingerprint = await getBaselineFingerprint(tenant_id, user_id);

    // Perform anomaly detection
    let anomalyFlags;
    if (baselineFingerprint && baselineFingerprint.fingerprint_data) {
      anomalyFlags = detectAnomalies(baselineFingerprint.fingerprint_data, fingerprintData);

      const anomalyReport = generateAnomalyReport(anomalyFlags);
      console.log(`\n[VERIFY] ${anomalyReport}\n`);

      // Flag critical anomalies
      if (anomalyFlags.severityLevel === "critical" || anomalyFlags.severityLevel === "high") {
        console.log(`[VERIFY] 🚨 ${anomalyFlags.severityLevel.toUpperCase()} severity anomaly detected!`);
      }
    }

    // Calculate cosine similarity between baseline and current embeddings
    const similarity = cosineSimilarity(user.baseline_embedding, currentEmbedding);

    console.log(`[VERIFY] Cosine similarity: ${similarity.toFixed(4)} (${(similarity * 100).toFixed(2)}%)`);

    // Determine authentication decision based on similarity
    let decision = getAuthDecision(similarity);

    // Override decision if critical anomaly detected
    if (anomalyFlags) {
      if (anomalyFlags.severityLevel === "critical") {
        // Force deny on critical anomalies
        decision = { status: "no_match", action: "deny" };
        console.log(`[VERIFY] Decision overridden to DENY due to critical anomaly`);
      } else if (anomalyFlags.severityLevel === "high" && decision.status === "match") {
        // Force OTP on high severity even if similarity matches
        decision = { status: "uncertain", action: "otp" };
        console.log(`[VERIFY] Decision downgraded to UNCERTAIN due to high severity anomaly`);
      }
    }

    const fingerprint_id = `fp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const created_at = new Date().toISOString();

    // Update last login time if authentication successful
    if (decision.status === "match") {
      await updateLastLogin(tenant_id, user_id);
      console.log(`[VERIFY] ✓ User ${user_id} authenticated successfully (similarity: ${(similarity * 100).toFixed(2)}%)`);
    } else if (decision.status === "uncertain") {
      console.log(`[VERIFY] ⚠ User ${user_id} requires additional verification (similarity: ${(similarity * 100).toFixed(2)}%)`);
    } else {
      console.log(`[VERIFY] ✗ User ${user_id} authentication failed (similarity: ${(similarity * 100).toFixed(2)}%)`);
    }

    // Store login attempt fingerprint with similarity score and anomaly flags
    await storeFingerprint({
      fingerprint_id,
      user_id,
      tenant_id,
      fingerprint_data: fingerprintData,
      fingerprint_string: fingerprintString,
      ip_address: ip,
      created_at,
      event_type: "login",
      verification_score: similarity,
      anomaly_flags: anomalyFlags ? {
        keystrokeAnomaly: anomalyFlags.keystrokeAnomaly,
        mouseMovementAnomaly: anomalyFlags.mouseMovementAnomaly,
        deviceChange: anomalyFlags.deviceChange,
        severityLevel: anomalyFlags.severityLevel,
        reasons: anomalyFlags.reasons
      } : undefined
    });

    console.log(`[VERIFY] Fingerprint string preview:\n${fingerprintString.substring(0, 500)}...`);

    return new Response(
      JSON.stringify({
        status: decision.status,
        score: similarity,
        action: decision.action,
        similarity_percent: (similarity * 100).toFixed(2),
        anomaly_detection: anomalyFlags ? {
          keystroke_anomaly: anomalyFlags.keystrokeAnomaly,
          mouse_movement_anomaly: anomalyFlags.mouseMovementAnomaly,
          device_change: anomalyFlags.deviceChange,
          severity: anomalyFlags.severityLevel,
          flags: anomalyFlags.reasons
        } : null
      }),
      { status: 200 }
    );
  } catch (e: any) {
    console.error("[VERIFY ERROR]", e);
    return new Response(
      JSON.stringify({ error: e.message ?? "bad_request" }),
      { status: 400 }
    );
  }
}
