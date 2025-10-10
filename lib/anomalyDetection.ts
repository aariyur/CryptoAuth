import { FingerprintData } from "./fingerprint";

export interface AnomalyFlags {
  keystrokeAnomaly: boolean;
  deviceChange: boolean;
  severityLevel: "low" | "medium" | "high" | "critical";
  reasons: string[];
  details: {
    keystrokeDeviation?: number;
    deviceChangeScore?: number;
    suspiciousPatterns?: string[];
  };
}

/**
 * Compare keystroke dynamics between baseline and current fingerprints
 */
export function detectKeystrokeAnomaly(
  baseline: FingerprintData,
  current: FingerprintData
): {
  anomaly: boolean;
  deviation: number;
  reasons: string[];
} {
  const reasons: string[] = [];
  let totalDeviation = 0;
  let deviationCount = 0;

  const baseKD = baseline.keystrokeDynamics;
  const currKD = current.keystrokeDynamics;

  // Check if there are enough keystrokes to compare
  if (baseKD.keystrokes.length < 5 || currKD.keystrokes.length < 5) {
    return { anomaly: false, deviation: 0, reasons: ["Insufficient keystroke data"] };
  }

  // 1. Average dwell time deviation
  const dwellDeviation = Math.abs(baseKD.avgDuration - currKD.avgDuration) / baseKD.avgDuration;
  totalDeviation += dwellDeviation;
  deviationCount++;

  if (dwellDeviation > 0.5) { // 50% deviation
    reasons.push(`Dwell time changed by ${(dwellDeviation * 100).toFixed(1)}%`);
  }

  // 2. Average flight time deviation
  const flightDeviation = Math.abs(baseKD.avgInterval - currKD.avgInterval) / baseKD.avgInterval;
  totalDeviation += flightDeviation;
  deviationCount++;

  if (flightDeviation > 0.5) {
    reasons.push(`Flight time changed by ${(flightDeviation * 100).toFixed(1)}%`);
  }

  // 3. Typing speed deviation
  const speedDeviation = Math.abs(baseKD.typingSpeed - currKD.typingSpeed) / (baseKD.typingSpeed || 1);
  totalDeviation += speedDeviation;
  deviationCount++;

  if (speedDeviation > 0.4) { // 40% deviation
    reasons.push(`Typing speed changed by ${(speedDeviation * 100).toFixed(1)}%`);
  }

  // 4. Dwell time standard deviation comparison
  if (baseKD.dwellTimes.length > 0 && currKD.dwellTimes.length > 0) {
    const baseStdDev = calculateStdDev(baseKD.dwellTimes);
    const currStdDev = calculateStdDev(currKD.dwellTimes);
    const stdDevRatio = Math.abs(baseStdDev - currStdDev) / (baseStdDev || 1);

    totalDeviation += stdDevRatio;
    deviationCount++;

    if (stdDevRatio > 0.6) { // 60% deviation
      reasons.push(`Keystroke consistency changed significantly (${(stdDevRatio * 100).toFixed(1)}%)`);
    }
  }

  // 5. Flight time standard deviation comparison
  if (baseKD.flightTimes.length > 0 && currKD.flightTimes.length > 0) {
    const baseStdDev = calculateStdDev(baseKD.flightTimes);
    const currStdDev = calculateStdDev(currKD.flightTimes);
    const stdDevRatio = Math.abs(baseStdDev - currStdDev) / (baseStdDev || 1);

    totalDeviation += stdDevRatio;
    deviationCount++;

    if (stdDevRatio > 0.6) {
      reasons.push(`Keystroke rhythm changed significantly (${(stdDevRatio * 100).toFixed(1)}%)`);
    }
  }

  // Calculate average deviation
  const avgDeviation = deviationCount > 0 ? totalDeviation / deviationCount : 0;

  // Anomaly if average deviation > 40% OR any single metric > 70%
  const isAnomaly = avgDeviation > 0.40 || dwellDeviation > 0.70 || flightDeviation > 0.70 || speedDeviation > 0.70;

  return {
    anomaly: isAnomaly,
    deviation: avgDeviation,
    reasons
  };
}

/**
 * Detect device/system changes between baseline and current fingerprints
 */
export function detectDeviceChange(
  baseline: FingerprintData,
  current: FingerprintData
): {
  changed: boolean;
  changeScore: number;
  reasons: string[];
} {
  const reasons: string[] = [];
  let changeCount = 0;
  const maxChanges = 15; // Total checks

  // 1. User Agent
  if (baseline.system.userAgent !== current.system.userAgent) {
    changeCount++;
    reasons.push("Browser or OS version changed");
  }

  // 2. Platform
  if (baseline.system.platform !== current.system.platform) {
    changeCount += 2; // More significant
    reasons.push("Platform changed (different OS)");
  }

  // 3. Screen Resolution
  if (baseline.system.screenResolution !== current.system.screenResolution) {
    changeCount++;
    reasons.push("Screen resolution changed");
  }

  // 4. Color Depth
  if (baseline.system.colorDepth !== current.system.colorDepth) {
    changeCount++;
    reasons.push("Display color depth changed");
  }

  // 5. Pixel Ratio
  if (Math.abs(baseline.system.pixelRatio - current.system.pixelRatio) > 0.1) {
    changeCount++;
    reasons.push("Device pixel ratio changed");
  }

  // 6. Hardware Concurrency (CPU cores)
  if (baseline.system.hardwareConcurrency !== current.system.hardwareConcurrency) {
    changeCount += 2; // Very significant
    reasons.push("CPU configuration changed");
  }

  // 7. Memory
  if (baseline.system.memory && current.system.memory &&
      baseline.system.memory !== current.system.memory) {
    changeCount++;
    reasons.push("RAM amount changed");
  }

  // 8. Touch Support
  if (baseline.system.touchSupport !== current.system.touchSupport) {
    changeCount++;
    reasons.push("Touch capability changed");
  }

  // 9. Timezone
  if (baseline.system.timezone !== current.system.timezone) {
    changeCount++;
    reasons.push("Timezone changed");
  }

  // 10. Language
  if (baseline.system.language !== current.system.language) {
    changeCount++;
    reasons.push("System language changed");
  }

  // 11. Canvas Fingerprint
  if (baseline.canvas.fingerprint && current.canvas.fingerprint &&
      baseline.canvas.fingerprint !== current.canvas.fingerprint) {
    changeCount += 2; // Significant
    reasons.push("Canvas fingerprint changed");
  }

  // 12. WebGL Vendor
  if (baseline.webgl.vendor && current.webgl.vendor &&
      baseline.webgl.vendor !== current.webgl.vendor) {
    changeCount += 2; // Very significant
    reasons.push("Graphics hardware changed");
  }

  // 13. WebGL Renderer
  if (baseline.webgl.renderer && current.webgl.renderer &&
      baseline.webgl.renderer !== current.webgl.renderer) {
    changeCount += 2; // Very significant
    reasons.push("Graphics driver/renderer changed");
  }

  // 14. Fonts - check significant differences
  const baselineFonts = new Set(baseline.fonts);
  const currentFonts = new Set(current.fonts);
  const commonFonts = baseline.fonts.filter(f => currentFonts.has(f)).length;
  const fontSimilarity = commonFonts / Math.max(baselineFonts.size, currentFonts.size);

  if (fontSimilarity < 0.7) { // Less than 70% similarity
    changeCount++;
    reasons.push(`Only ${(fontSimilarity * 100).toFixed(0)}% font similarity`);
  }

  // Calculate change score (0-1)
  const changeScore = changeCount / maxChanges;

  // Device changed if score > 20% (3+ changes out of 15)
  const hasChanged = changeScore > 0.20;

  return {
    changed: hasChanged,
    changeScore,
    reasons
  };
}

/**
 * Main anomaly detection function that combines keystroke and device analysis
 */
export function detectAnomalies(
  baseline: FingerprintData,
  current: FingerprintData
): AnomalyFlags {
  const keystrokeAnalysis = detectKeystrokeAnomaly(baseline, current);
  const deviceAnalysis = detectDeviceChange(baseline, current);

  const allReasons: string[] = [];

  // Combine reasons
  if (keystrokeAnalysis.anomaly) {
    allReasons.push(...keystrokeAnalysis.reasons.map(r => `[Keystroke] ${r}`));
  }

  if (deviceAnalysis.changed) {
    allReasons.push(...deviceAnalysis.reasons.map(r => `[Device] ${r}`));
  }

  // Determine severity level
  let severityLevel: "low" | "medium" | "high" | "critical" = "low";

  // Critical: Keystroke completely different (>70% deviation) OR major device changes (>60% score)
  if (keystrokeAnalysis.deviation > 0.70 || deviceAnalysis.changeScore > 0.60) {
    severityLevel = "critical";
  }
  // High: Keystroke very different (>50%) AND device changed (>20%)
  else if (keystrokeAnalysis.deviation > 0.50 && deviceAnalysis.changeScore > 0.20) {
    severityLevel = "high";
  }
  // Medium: Keystroke anomaly OR device change alone
  else if (keystrokeAnalysis.anomaly || deviceAnalysis.changed) {
    severityLevel = "medium";
  }
  // Low: Slight deviations but within acceptable range
  else if (keystrokeAnalysis.deviation > 0.20 || deviceAnalysis.changeScore > 0.10) {
    severityLevel = "low";
  }

  return {
    keystrokeAnomaly: keystrokeAnalysis.anomaly,
    deviceChange: deviceAnalysis.changed,
    severityLevel,
    reasons: allReasons,
    details: {
      keystrokeDeviation: keystrokeAnalysis.deviation,
      deviceChangeScore: deviceAnalysis.changeScore,
      suspiciousPatterns: allReasons.length > 3 ? ["Multiple anomalies detected"] : undefined
    }
  };
}

/**
 * Calculate standard deviation of an array
 */
function calculateStdDev(values: number[]): number {
  if (values.length === 0) return 0;

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Generate a human-readable anomaly report
 */
export function generateAnomalyReport(flags: AnomalyFlags): string {
  const lines: string[] = [];

  lines.push(`=== ANOMALY DETECTION REPORT ===`);
  lines.push(`Severity: ${flags.severityLevel.toUpperCase()}`);
  lines.push(`Keystroke Anomaly: ${flags.keystrokeAnomaly ? "YES" : "NO"}`);
  lines.push(`Device Change: ${flags.deviceChange ? "YES" : "NO"}`);

  if (flags.details.keystrokeDeviation !== undefined) {
    lines.push(`Keystroke Deviation: ${(flags.details.keystrokeDeviation * 100).toFixed(1)}%`);
  }

  if (flags.details.deviceChangeScore !== undefined) {
    lines.push(`Device Change Score: ${(flags.details.deviceChangeScore * 100).toFixed(1)}%`);
  }

  if (flags.reasons.length > 0) {
    lines.push(`\nReasons:`);
    flags.reasons.forEach(reason => {
      lines.push(`  - ${reason}`);
    });
  }

  return lines.join("\n");
}
