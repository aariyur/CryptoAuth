import { FingerprintData } from "./fingerprint";

/**
 * Formats fingerprint data into a structured string suitable for embedding models
 * This creates a human-readable representation that captures all the unique characteristics
 */
export function formatFingerprintForEmbedding(fingerprint: FingerprintData, ip?: string): string {
  const sections: string[] = [];

  // System Information Section
  sections.push("=== SYSTEM INFORMATION ===");
  sections.push(`User Agent: ${fingerprint.system.userAgent}`);
  sections.push(`Platform: ${fingerprint.system.platform}`);
  sections.push(`Language: ${fingerprint.system.language} (Available: ${fingerprint.system.languages.join(", ")})`);
  sections.push(`Timezone: ${fingerprint.system.timezone} (Offset: ${fingerprint.system.timezoneOffset})`);
  sections.push(`Screen: ${fingerprint.system.screenResolution} @ ${fingerprint.system.colorDepth}-bit, Pixel Ratio: ${fingerprint.system.pixelRatio}`);
  sections.push(`Hardware: ${fingerprint.system.hardwareConcurrency} cores${fingerprint.system.memory ? `, ${fingerprint.system.memory}GB RAM` : ""}`);
  sections.push(`Features: Cookie ${fingerprint.system.cookieEnabled ? "enabled" : "disabled"}, Touch ${fingerprint.system.touchSupport ? "supported" : "not supported"}, DNT: ${fingerprint.system.doNotTrack || "not set"}`);
  if (fingerprint.system.plugins.length > 0) {
    sections.push(`Plugins: ${fingerprint.system.plugins.join(", ")}`);
  }

  // Network Information Section
  if (ip || fingerprint.network.connectionType || fingerprint.network.effectiveType) {
    sections.push("\n=== NETWORK INFORMATION ===");
    if (ip) sections.push(`IP Address: ${ip}`);
    if (fingerprint.network.connectionType) sections.push(`Connection Type: ${fingerprint.network.connectionType}`);
    if (fingerprint.network.effectiveType) sections.push(`Effective Type: ${fingerprint.network.effectiveType}`);
    if (fingerprint.network.downlink) sections.push(`Downlink: ${fingerprint.network.downlink} Mbps`);
    if (fingerprint.network.rtt) sections.push(`RTT: ${fingerprint.network.rtt}ms`);
  }

  // Keystroke Dynamics Section
  sections.push("\n=== KEYSTROKE DYNAMICS ===");
  const kd = fingerprint.keystrokeDynamics;
  sections.push(`Total Keystrokes: ${kd.keystrokes.length}`);
  sections.push(`Average Dwell Time: ${kd.avgDuration.toFixed(2)}ms`);
  sections.push(`Average Flight Time: ${kd.avgInterval.toFixed(2)}ms`);
  sections.push(`Typing Speed: ${kd.typingSpeed.toFixed(2)} keys/min`);

  // Individual keystroke pairs with timing (CRITICAL for authentication)
  if (kd.keystrokePairs.length > 0) {
    sections.push("\n--- Individual Keystroke Transitions ---");
    // Include up to 50 most recent pairs for detailed pattern matching
    const recentPairs = kd.keystrokePairs.slice(-50);
    const pairStrings = recentPairs.map(pair =>
      `${sanitizeKey(pair.from)} -> ${sanitizeKey(pair.to)} : ${pair.interval.toFixed(1)}ms`
    );
    sections.push(pairStrings.join(", "));
  }

  // Individual keystrokes with dwell times
  if (kd.keystrokes.length > 0) {
    sections.push("\n--- Individual Keystroke Dwell Times ---");
    const recentKeys = kd.keystrokes.slice(-30);
    const keystrokeStrings = recentKeys.map(ks =>
      `${sanitizeKey(ks.key)}:${ks.duration.toFixed(1)}ms`
    );
    sections.push(keystrokeStrings.join(", "));
  }

  if (kd.dwellTimes.length > 0) {
    const dwellStats = calculateStats(kd.dwellTimes);
    sections.push(`Dwell Time Stats: min=${dwellStats.min.toFixed(2)}ms, max=${dwellStats.max.toFixed(2)}ms, median=${dwellStats.median.toFixed(2)}ms, stddev=${dwellStats.stddev.toFixed(2)}ms`);
  }

  if (kd.flightTimes.length > 0) {
    const flightStats = calculateStats(kd.flightTimes);
    sections.push(`Flight Time Stats: min=${flightStats.min.toFixed(2)}ms, max=${flightStats.max.toFixed(2)}ms, median=${flightStats.median.toFixed(2)}ms, stddev=${flightStats.stddev.toFixed(2)}ms`);
  }

  // Digraph patterns (top 10 most frequent)
  const digraphEntries = Object.entries(kd.digraphs);
  if (digraphEntries.length > 0) {
    const topDigraphs = digraphEntries
      .map(([pair, times]) => ({
        pair,
        avgTime: times.reduce((a, b) => a + b, 0) / times.length,
        count: times.length
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    sections.push(`Top Digraphs: ${topDigraphs.map(d => `"${d.pair}"(${d.avgTime.toFixed(0)}ms×${d.count})`).join(", ")}`);
  }

  // Trigraph patterns (top 10 most frequent)
  const trigraphEntries = Object.entries(kd.trigraphs);
  if (trigraphEntries.length > 0) {
    const topTrigraphs = trigraphEntries
      .map(([trio, times]) => ({
        trio,
        avgTime: times.reduce((a, b) => a + b, 0) / times.length,
        count: times.length
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    sections.push(`Top Trigraphs: ${topTrigraphs.map(t => `"${t.trio}"(${t.avgTime.toFixed(0)}ms×${t.count})`).join(", ")}`);
  }

  // Keystroke sequences (common words)
  if (kd.sequences.length > 0) {
    const sequenceSummary = kd.sequences.slice(0, 5).map(seq =>
      `"${seq.sequence}"(${seq.totalTime.toFixed(0)}ms)`
    ).join(", ");
    sections.push(`Word Sequences: ${sequenceSummary}`);
  }

  // Behavioral Patterns Section
  sections.push("\n=== BEHAVIORAL PATTERNS ===");
  const behavior = fingerprint.behavioral;
  sections.push(`Mouse Movements: ${behavior.mouseMovements.length} samples`);

  if (behavior.mouseMovements.length > 1) {
    const mouseStats = analyzeMouseMovements(behavior.mouseMovements);
    sections.push(`Mouse Speed: avg=${mouseStats.avgSpeed.toFixed(2)}px/ms, max=${mouseStats.maxSpeed.toFixed(2)}px/ms`);
    sections.push(`Mouse Pattern: ${mouseStats.pattern}`);
  }

  sections.push(`Scroll Events: ${behavior.scrollPatterns.length}`);
  sections.push(`Focus/Blur Events: ${behavior.focusBlurEvents.length}`);
  sections.push(`Copy/Paste Count: ${behavior.copyPasteEvents}`);

  // Canvas/WebGL/Audio Fingerprints Section
  sections.push("\n=== RENDERING FINGERPRINTS ===");
  if (fingerprint.canvas.fingerprint) {
    sections.push(`Canvas Hash: ${hashString(fingerprint.canvas.fingerprint)}`);
  }
  if (fingerprint.webgl.vendor || fingerprint.webgl.renderer) {
    sections.push(`WebGL: ${fingerprint.webgl.vendor || "unknown"} - ${fingerprint.webgl.renderer || "unknown"}`);
  }
  if (fingerprint.audio.fingerprint) {
    sections.push(`Audio Hash: ${hashString(fingerprint.audio.fingerprint)}`);
  }

  // Fonts Section
  if (fingerprint.fonts.length > 0) {
    sections.push(`\n=== INSTALLED FONTS ===`);
    sections.push(`Fonts (${fingerprint.fonts.length}): ${fingerprint.fonts.join(", ")}`);
  }

  // Session Metadata
  sections.push("\n=== SESSION METADATA ===");
  sections.push(`Timestamp: ${new Date(fingerprint.timestamp).toISOString()}`);
  sections.push(`Session ID: ${fingerprint.sessionId}`);

  return sections.join("\n");
}

/**
 * Calculate statistical metrics for a numeric array
 */
function calculateStats(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const median = sorted[Math.floor(sorted.length / 2)];
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  const stddev = Math.sqrt(variance);

  return { min, max, median, mean, stddev };
}

/**
 * Analyze mouse movement patterns
 */
function analyzeMouseMovements(movements: { x: number; y: number; timestamp: number }[]) {
  let totalSpeed = 0;
  let maxSpeed = 0;
  let straightMoves = 0;
  let diagonalMoves = 0;

  for (let i = 1; i < movements.length; i++) {
    const dx = movements[i].x - movements[i - 1].x;
    const dy = movements[i].y - movements[i - 1].y;
    const dt = movements[i].timestamp - movements[i - 1].timestamp;

    if (dt > 0) {
      const distance = Math.sqrt(dx * dx + dy * dy);
      const speed = distance / dt;
      totalSpeed += speed;
      maxSpeed = Math.max(maxSpeed, speed);

      // Classify movement direction
      if (Math.abs(dx) > Math.abs(dy) * 2 || Math.abs(dy) > Math.abs(dx) * 2) {
        straightMoves++;
      } else {
        diagonalMoves++;
      }
    }
  }

  const avgSpeed = totalSpeed / (movements.length - 1);
  const pattern = straightMoves > diagonalMoves ? "mostly straight" : "mostly diagonal";

  return { avgSpeed, maxSpeed, pattern };
}

/**
 * Sanitize key names for better readability
 */
function sanitizeKey(key: string): string {
  // Map special keys to readable names
  const specialKeys: { [key: string]: string } = {
    ' ': '[SPACE]',
    'Enter': '[ENTER]',
    'Backspace': '[BACK]',
    'Delete': '[DEL]',
    'Tab': '[TAB]',
    'Shift': '[SHIFT]',
    'Control': '[CTRL]',
    'Alt': '[ALT]',
    'Meta': '[META]',
    'Escape': '[ESC]',
    'ArrowLeft': '[LEFT]',
    'ArrowRight': '[RIGHT]',
    'ArrowUp': '[UP]',
    'ArrowDown': '[DOWN]'
  };

  return specialKeys[key] || key;
}

/**
 * Simple string hash function (djb2 algorithm)
 */
function hashString(str: string): string {
  let hash = 5381;
  for (let i = 0; i < Math.min(str.length, 1000); i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Extract a concise summary of the fingerprint (useful for logging/debugging)
 */
export function getFingerprintSummary(fingerprint: FingerprintData): string {
  return [
    `Platform: ${fingerprint.system.platform}`,
    `Resolution: ${fingerprint.system.screenResolution}`,
    `Timezone: ${fingerprint.system.timezone}`,
    `Keystrokes: ${fingerprint.keystrokeDynamics.keystrokes.length}`,
    `Typing Speed: ${fingerprint.keystrokeDynamics.typingSpeed.toFixed(1)} keys/min`,
    `Session: ${fingerprint.sessionId}`
  ].join(" | ");
}
