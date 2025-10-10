export async function collectTelemetry() {
  const nav = navigator as any;
  const ua = nav.userAgent || "";
  const screenDims = { w: window.screen.width, h: window.screen.height };
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const lang = navigator.language || "en-US";

  // Canvas hash (simple)
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "top";
  ctx.font = "14px 'Arial'";
  ctx.fillText(ua.slice(0, 64), 2, 2);
  const canvasHash = await digestHex(await canvasToArrayBuffer(canvas));

  // Optional lightweight behavior summary (demo):
  const behavior_summary = { avg_key_delay_ms: 120 };

  return {
    ua: await digestHex(new TextEncoder().encode(ua)),
    screen: screenDims,
    timezone: tz,
    canvas_hash: canvasHash,
    lang,
    behavior_summary
  };
}

async function canvasToArrayBuffer(canvas: HTMLCanvasElement) {
  return new Promise<ArrayBuffer>((resolve) => canvas.toBlob(async (blob) => {
    const buf = await blob!.arrayBuffer();
    resolve(buf);
  }, "image/webp", 0.7));
}

async function digestHex(data: ArrayBuffer | Uint8Array) {
  const buf = data instanceof Uint8Array ? data : new Uint8Array(data);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}