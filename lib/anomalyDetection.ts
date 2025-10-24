import { FingerprintData } from "./fingerprint";

export interface AnomalyFlags {
  keystrokeAnomaly: boolean;
  mouseMovementAnomaly: boolean;
  deviceChange: boolean;
  severityLevel: "low" | "medium" | "high" | "critical";
  reasons: string[];
  details: {
    keystrokeDeviation?: number;
    mouseMovementDeviation?: number;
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
 * Detect mouse movement pattern anomalies between baseline and current fingerprints
 */
export function detectMouseMovementAnomaly(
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

  const baseMouse = baseline.behavioral.mouseMovements;
  const currMouse = current.behavioral.mouseMovements;

  // Check if there are enough mouse movements to compare
  if (baseMouse.length < 3 || currMouse.length < 3) {
    return { anomaly: false, deviation: 0, reasons: ["Insufficient mouse movement data"] };
  }

  // 1. Calculate average speed (distance/time) for baseline
  const baseSpeed = calculateAverageMouseSpeed(baseMouse);
  const currSpeed = calculateAverageMouseSpeed(currMouse);

  if (baseSpeed > 0) {
    const speedDeviation = Math.abs(baseSpeed - currSpeed) / baseSpeed;
    totalDeviation += speedDeviation;
    deviationCount++;

    if (speedDeviation > 0.5) {
      reasons.push(`Mouse speed changed by ${(speedDeviation * 100).toFixed(1)}%`);
    }
  }

  // 2. Calculate average acceleration (change in speed) for baseline
  const baseAcceleration = calculateAverageMouseAcceleration(baseMouse);
  const currAcceleration = calculateAverageMouseAcceleration(currMouse);

  if (baseAcceleration > 0) {
    const accelDeviation = Math.abs(baseAcceleration - currAcceleration) / baseAcceleration;
    totalDeviation += accelDeviation;
    deviationCount++;

    if (accelDeviation > 0.5) {
      reasons.push(`Mouse acceleration changed by ${(accelDeviation * 100).toFixed(1)}%`);
    }
  }

  // 3. Calculate movement smoothness (path straightness)
  const baseSmoothness = calculateMouseSmoothness(baseMouse);
  const currSmoothness = calculateMouseSmoothness(currMouse);

  if (baseSmoothness > 0) {
    const smoothnessDeviation = Math.abs(baseSmoothness - currSmoothness) / baseSmoothness;
    totalDeviation += smoothnessDeviation;
    deviationCount++;

    if (smoothnessDeviation > 0.5) {
      reasons.push(`Mouse movement smoothness changed by ${(smoothnessDeviation * 100).toFixed(1)}%`);
    }
  }

  // 4. Calculate pause/dwell patterns (frequency of stationary periods)
  const basePauseFrequency = calculateMousePauseFrequency(baseMouse);
  const currPauseFrequency = calculateMousePauseFrequency(currMouse);

  if (basePauseFrequency > 0) {
    const pauseDeviation = Math.abs(basePauseFrequency - currPauseFrequency) / basePauseFrequency;
    totalDeviation += pauseDeviation;
    deviationCount++;

    if (pauseDeviation > 0.5) {
      reasons.push(`Mouse pause patterns changed by ${(pauseDeviation * 100).toFixed(1)}%`);
    }
  }

  // 5. Calculate directional changes (how often direction changes)
  const baseDirectionChanges = calculateDirectionChanges(baseMouse);
  const currDirectionChanges = calculateDirectionChanges(currMouse);

  if (baseDirectionChanges > 0) {
    const directionDeviation = Math.abs(baseDirectionChanges - currDirectionChanges) / baseDirectionChanges;
    totalDeviation += directionDeviation;
    deviationCount++;

    if (directionDeviation > 0.5) {
      reasons.push(`Mouse direction changes by ${(directionDeviation * 100).toFixed(1)}%`);
    }
  }

  // Calculate average deviation
  const avgDeviation = deviationCount > 0 ? totalDeviation / deviationCount : 0;

  // Anomaly if average deviation > 50%
  const isAnomaly = avgDeviation > 0.50;

  return {
    anomaly: isAnomaly,
    deviation: avgDeviation,
    reasons
  };
}

/**
 * Calculate average mouse movement speed
 */
function calculateAverageMouseSpeed(movements: { x: number; y: number; timestamp: number }[]): number {
  if (movements.length < 2) return 0;

  let totalSpeed = 0;
  let speedCount = 0;

  for (let i = 1; i < movements.length; i++) {
    const dx = movements[i].x - movements[i - 1].x;
    const dy = movements[i].y - movements[i - 1].y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const time = movements[i].timestamp - movements[i - 1].timestamp;

    if (time > 0) {
      totalSpeed += distance / time;
      speedCount++;
    }
  }

  return speedCount > 0 ? totalSpeed / speedCount : 0;
}

/**
 * Calculate average mouse acceleration
 */
function calculateAverageMouseAcceleration(movements: { x: number; y: number; timestamp: number }[]): number {
  if (movements.length < 3) return 0;

  let totalAcceleration = 0;
  let accelCount = 0;

  for (let i = 2; i < movements.length; i++) {
    const dx1 = movements[i - 1].x - movements[i - 2].x;
    const dy1 = movements[i - 1].y - movements[i - 2].y;
    const time1 = movements[i - 1].timestamp - movements[i - 2].timestamp;
    const speed1 = time1 > 0 ? Math.sqrt(dx1 * dx1 + dy1 * dy1) / time1 : 0;

    const dx2 = movements[i].x - movements[i - 1].x;
    const dy2 = movements[i].y - movements[i - 1].y;
    const time2 = movements[i].timestamp - movements[i - 1].timestamp;
    const speed2 = time2 > 0 ? Math.sqrt(dx2 * dx2 + dy2 * dy2) / time2 : 0;

    if (time2 > 0) {
      totalAcceleration += Math.abs(speed2 - speed1) / time2;
      accelCount++;
    }
  }

  return accelCount > 0 ? totalAcceleration / accelCount : 0;
}

/**
 * Calculate mouse movement smoothness (ratio of direct distance to path distance)
 */
function calculateMouseSmoothness(movements: { x: number; y: number; timestamp: number }[]): number {
  if (movements.length < 2) return 0;

  // Calculate total path distance
  let pathDistance = 0;
  for (let i = 1; i < movements.length; i++) {
    const dx = movements[i].x - movements[i - 1].x;
    const dy = movements[i].y - movements[i - 1].y;
    pathDistance += Math.sqrt(dx * dx + dy * dy);
  }

  // Calculate direct distance from start to end
  const startX = movements[0].x;
  const startY = movements[0].y;
  const endX = movements[movements.length - 1].x;
  const endY = movements[movements.length - 1].y;
  const directDistance = Math.sqrt((endX - startX) ** 2 + (endY - startY) ** 2);

  // Smoothness is the ratio (higher is smoother/straighter)
  return pathDistance > 0 ? directDistance / pathDistance : 0;
}

/**
 * Calculate frequency of mouse pauses (stationary periods)
 */
function calculateMousePauseFrequency(movements: { x: number; y: number; timestamp: number }[]): number {
  if (movements.length < 2) return 0;

  let pauseCount = 0;
  const pauseThreshold = 5; // pixels

  for (let i = 1; i < movements.length; i++) {
    const dx = movements[i].x - movements[i - 1].x;
    const dy = movements[i].y - movements[i - 1].y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < pauseThreshold) {
      pauseCount++;
    }
  }

  return pauseCount / movements.length;
}

/**
 * Calculate number of significant direction changes
 */
function calculateDirectionChanges(movements: { x: number; y: number; timestamp: number }[]): number {
  if (movements.length < 3) return 0;

  let directionChanges = 0;
  const angleThreshold = 45; // degrees

  for (let i = 2; i < movements.length; i++) {
    const dx1 = movements[i - 1].x - movements[i - 2].x;
    const dy1 = movements[i - 1].y - movements[i - 2].y;
    const angle1 = Math.atan2(dy1, dx1);

    const dx2 = movements[i].x - movements[i - 1].x;
    const dy2 = movements[i].y - movements[i - 1].y;
    const angle2 = Math.atan2(dy2, dx2);

    // Calculate angle difference
    let angleDiff = Math.abs(angle2 - angle1) * (180 / Math.PI);
    if (angleDiff > 180) angleDiff = 360 - angleDiff;

    if (angleDiff > angleThreshold) {
      directionChanges++;
    }
  }

  return directionChanges / movements.length;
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
 * Main anomaly detection function that combines keystroke, mouse movement, and device analysis
 */
export function detectAnomalies(
  baseline: FingerprintData,
  current: FingerprintData
): AnomalyFlags {
  const keystrokeAnalysis = detectKeystrokeAnomaly(baseline, current);
  const mouseAnalysis = detectMouseMovementAnomaly(baseline, current);
  const deviceAnalysis = detectDeviceChange(baseline, current);

  const allReasons: string[] = [];

  // Combine reasons
  if (keystrokeAnalysis.anomaly) {
    allReasons.push(...keystrokeAnalysis.reasons.map(r => `[Keystroke] ${r}`));
  }

  if (mouseAnalysis.anomaly) {
    allReasons.push(...mouseAnalysis.reasons.map(r => `[Mouse] ${r}`));
  }

  if (deviceAnalysis.changed) {
    allReasons.push(...deviceAnalysis.reasons.map(r => `[Device] ${r}`));
  }

  // Determine severity level
  let severityLevel: "low" | "medium" | "high" | "critical" = "low";

  // Critical: Multiple high deviations OR keystroke/mouse completely different (>70% deviation) OR major device changes (>60% score)
  if (keystrokeAnalysis.deviation > 0.70 || mouseAnalysis.deviation > 0.70 || deviceAnalysis.changeScore > 0.60) {
    severityLevel = "critical";
  }
  // High: Multiple anomalies detected OR keystroke/mouse very different (>50%) AND device changed (>20%)
  else if ((keystrokeAnalysis.anomaly && mouseAnalysis.anomaly) ||
           ((keystrokeAnalysis.deviation > 0.50 || mouseAnalysis.deviation > 0.50) && deviceAnalysis.changeScore > 0.20)) {
    severityLevel = "high";
  }
  // Medium: Any single anomaly detected
  else if (keystrokeAnalysis.anomaly || mouseAnalysis.anomaly || deviceAnalysis.changed) {
    severityLevel = "medium";
  }
  // Low: Slight deviations but within acceptable range
  else if (keystrokeAnalysis.deviation > 0.20 || mouseAnalysis.deviation > 0.20 || deviceAnalysis.changeScore > 0.10) {
    severityLevel = "low";
  }

  return {
    keystrokeAnomaly: keystrokeAnalysis.anomaly,
    mouseMovementAnomaly: mouseAnalysis.anomaly,
    deviceChange: deviceAnalysis.changed,
    severityLevel,
    reasons: allReasons,
    details: {
      keystrokeDeviation: keystrokeAnalysis.deviation,
      mouseMovementDeviation: mouseAnalysis.deviation,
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
  lines.push(`Mouse Movement Anomaly: ${flags.mouseMovementAnomaly ? "YES" : "NO"}`);
  lines.push(`Device Change: ${flags.deviceChange ? "YES" : "NO"}`);

  if (flags.details.keystrokeDeviation !== undefined) {
    lines.push(`Keystroke Deviation: ${(flags.details.keystrokeDeviation * 100).toFixed(1)}%`);
  }

  if (flags.details.mouseMovementDeviation !== undefined) {
    lines.push(`Mouse Movement Deviation: ${(flags.details.mouseMovementDeviation * 100).toFixed(1)}%`);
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
