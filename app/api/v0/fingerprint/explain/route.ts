import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const Schema = z.object({
  anomaly_detection: z.object({
    keystroke_anomaly: z.boolean(),
    device_change: z.boolean(),
    severity: z.string(),
    flags: z.array(z.string())
  }),
  score: z.number()
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { anomaly_detection, score } = Schema.parse(body);

    // Construct prompt for Nemotron to explain the anomaly
    const prompt = `You are a security assistant explaining authentication issues to users in a friendly, non-technical way.

An anomaly was detected during login:
- Severity: ${anomaly_detection.severity.toUpperCase()}
- Confidence Score: ${(score * 100).toFixed(1)}%
- Keystroke Pattern Anomaly: ${anomaly_detection.keystroke_anomaly ? "Yes" : "No"}
- Device Change Detected: ${anomaly_detection.device_change ? "Yes" : "No"}

Specific issues detected:
${anomaly_detection.flags.map(flag => `- ${flag}`).join("\n")}

Write a brief, friendly message (2-3 sentences) explaining why the login was flagged and what the user should do next. Be reassuring but clear about security.`;

    console.log(`[EXPLAIN] Generating explanation for ${anomaly_detection.severity} severity anomaly...`);

    // Call Nemotron Nano API
    const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer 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`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "nvidia/llama-3.1-nemotron-nano-9b-v2",
        messages: [
          {
            role: "system",
            content: "You are a helpful security assistant. Explain authentication issues in simple, friendly terms without technical jargon. Be concise and reassuring."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 200,
        stream: false
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[EXPLAIN] Nemotron API error:`, errorText);
      throw new Error(`Nemotron API error: ${response.statusText}`);
    }

    const data = await response.json();
    const explanation = data.choices?.[0]?.message?.content || "We detected unusual activity during your login attempt. Please verify your identity.";

    console.log(`[EXPLAIN] Generated explanation: ${explanation}`);

    return NextResponse.json({
      explanation,
      severity: anomaly_detection.severity
    });

  } catch (e: any) {
    console.error("[EXPLAIN ERROR]", e);

    // Fallback explanation if API fails
    return NextResponse.json({
      explanation: "We detected unusual activity that doesn't match your usual login pattern. For your security, additional verification is required.",
      severity: "medium"
    }, { status: 200 });
  }
}
