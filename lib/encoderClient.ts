// Server-side client for Nemotron (or placeholder) returning an embedding vector
export async function encodeFeatures(features: Record<string, any>): Promise<number[]> {
  const url = process.env.NEMOTRON_URL;
  const key = process.env.NEMOTRON_API_KEY;

  // Demo fallback: deterministic pseudo-embedding from JSON string
  if (!url || !key) {
    const seed = JSON.stringify(features).length;
    const vec = new Array(64).fill(0).map((_, i) => Math.sin(seed * (i + 1)));
    return vec;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "authorization": `Bearer ${key}` },
    body: JSON.stringify({ inputs: features })
  });
  if (!res.ok) throw new Error(`Encoder error: ${res.status}`);
  const json = await res.json();
  // Expect { embedding: number[] }
  return json.embedding as number[];
}