// Server-side client for NVIDIA Nemotron embedding model
export async function encodeFeatures(fingerprintString: string): Promise<number[]> {
  const apiKey = process.env.NVIDIA_API_KEY || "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";
  const baseUrl = process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1";

  try {
    const response = await fetch(`${baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        input: [fingerprintString],
        model: "nvidia/llama-3.2-nemoretriever-300m-embed-v2",
        encoding_format: "float",
        input_type: "passage", // Use "passage" for storing, "query" for searching
        truncate: "NONE"
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`NVIDIA API error: ${response.status} - ${errorText}`);
      throw new Error(`NVIDIA embedding API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.data || !data.data[0] || !data.data[0].embedding) {
      throw new Error("Invalid response format from NVIDIA API");
    }

    return data.data[0].embedding as number[];
  } catch (error) {
    console.error("Error calling NVIDIA embedding API:", error);

    // Fallback to deterministic pseudo-embedding for development
    console.warn("Falling back to pseudo-embedding. Set NVIDIA_API_KEY for production use.");
    const seed = fingerprintString.length;
    const vec = new Array(300).fill(0).map((_, i) => Math.sin(seed * (i + 1) / 100));
    return vec;
  }
}

/**
 * Calculate cosine similarity between two embedding vectors
 * Returns a value between -1 and 1, where 1 means identical
 */
export function cosineSimilarity(vec1: number[], vec2: number[]): number {
  if (vec1.length !== vec2.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let mag1 = 0;
  let mag2 = 0;

  for (let i = 0; i < vec1.length; i++) {
    dotProduct += vec1[i] * vec2[i];
    mag1 += vec1[i] * vec1[i];
    mag2 += vec2[i] * vec2[i];
  }

  mag1 = Math.sqrt(mag1);
  mag2 = Math.sqrt(mag2);

  if (mag1 === 0 || mag2 === 0) {
    return 0;
  }

  return dotProduct / (mag1 * mag2);
}

/**
 * Euclidean distance between two vectors (alternative metric)
 */
export function euclideanDistance(vec1: number[], vec2: number[]): number {
  if (vec1.length !== vec2.length) {
    throw new Error("Vectors must have the same length");
  }

  let sum = 0;
  for (let i = 0; i < vec1.length; i++) {
    const diff = vec1[i] - vec2[i];
    sum += diff * diff;
  }

  return Math.sqrt(sum);
}

/**
 * Determine authentication decision based on similarity score
 */
export function getAuthDecision(similarity: number): {
  status: "match" | "uncertain" | "no_match";
  action: "allow" | "otp" | "deny";
} {
  // Thresholds (can be tuned based on your security requirements)
  const MATCH_THRESHOLD = 0.90;      // >90% similarity = match
  const UNCERTAIN_THRESHOLD = 0.75;  // 75-90% = uncertain, require OTP

  if (similarity >= MATCH_THRESHOLD) {
    return { status: "match", action: "allow" };
  } else if (similarity >= UNCERTAIN_THRESHOLD) {
    return { status: "uncertain", action: "otp" };
  } else {
    return { status: "no_match", action: "deny" };
  }
}
