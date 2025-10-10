# Anomaly Detection System

## Overview

The NemotronAuth system now includes comprehensive anomaly detection that analyzes both keystroke dynamics and device fingerprints to flag suspicious login attempts.

## Features Implemented

### 1. Enhanced Keystroke Data in Embedding String

**File:** `lib/fingerprintFormatter.ts`

The fingerprint string now includes detailed keystroke timing information:

```
=== KEYSTROKE DYNAMICS ===
Total Keystrokes: 42
Average Dwell Time: 85.23ms
Average Flight Time: 120.45ms
Typing Speed: 245.67 keys/min

--- Individual Keystroke Transitions ---
e -> x : 120.5ms, x -> a : 95.2ms, a -> m : 110.8ms, m -> p : 125.3ms, ...

--- Individual Keystroke Dwell Times ---
e:85.2ms, x:92.1ms, a:78.5ms, m:88.9ms, p:95.7ms, ...
```

**Format:** `character1 -> character2 : Time` for transitions, `character:Time` for dwell times

This granular data ensures the embedding model captures unique typing patterns.

### 2. Text Box Clearing on Login

**File:** `components/auth/LoginSignupComponent.tsx`

- Email input is now cleared after successful login verification
- Allows fresh keystroke data collection for each attempt
- Signup mode preserves email for retry attempts

### 3. Keystroke Anomaly Detection

**File:** `lib/anomalyDetection.ts`

Function: `detectKeystrokeAnomaly(baseline, current)`

**Analyzes:**
- **Dwell Time Deviation:** Compares average time keys are held down
- **Flight Time Deviation:** Compares average time between keypresses
- **Typing Speed Change:** Detects significant speed variations
- **Consistency Metrics:** Standard deviation analysis for pattern stability

**Thresholds:**
- Average deviation > 40% = Anomaly
- Any single metric > 70% = Critical anomaly

**Example Output:**
```typescript
{
  anomaly: true,
  deviation: 0.52,  // 52% average deviation
  reasons: [
    "Dwell time changed by 58.3%",
    "Typing speed changed by 45.7%",
    "Keystroke consistency changed significantly (65.2%)"
  ]
}
```

### 4. Device Change Detection

**File:** `lib/anomalyDetection.ts`

Function: `detectDeviceChange(baseline, current)`

**Checks 15 Device Characteristics:**
1. User Agent (browser/OS)
2. Platform (operating system)
3. Screen Resolution
4. Color Depth
5. Pixel Ratio
6. CPU Cores (heavily weighted)
7. RAM Amount
8. Touch Support
9. Timezone
10. System Language
11. Canvas Fingerprint (heavily weighted)
12. WebGL Vendor (heavily weighted)
13. WebGL Renderer (heavily weighted)
14. Font Similarity (70% threshold)
15. Browser Plugins

**Scoring:**
- Each change contributes to total score (0-1)
- Some changes weighted more heavily (CPU, GPU, canvas)
- Device changed if score > 20% (3+ changes)

**Example Output:**
```typescript
{
  changed: true,
  changeScore: 0.35,  // 35% different
  reasons: [
    "Platform changed (different OS)",
    "CPU configuration changed",
    "Graphics hardware changed",
    "Only 65% font similarity"
  ]
}
```

### 5. Combined Anomaly Analysis

**File:** `lib/anomalyDetection.ts`

Function: `detectAnomalies(baseline, current)`

**Severity Levels:**

| Level | Conditions | Action |
|-------|-----------|---------|
| **Critical** | Keystroke >70% deviation OR Device >60% change | Force DENY |
| **High** | Keystroke >50% deviation AND Device >20% change | Force OTP (even if similarity matches) |
| **Medium** | Keystroke anomaly OR Device change | Flag for review |
| **Low** | Slight deviations (>20% keystroke OR >10% device) | Log only |

**Example Report:**
```
=== ANOMALY DETECTION REPORT ===
Severity: HIGH
Keystroke Anomaly: YES
Device Change: YES
Keystroke Deviation: 55.3%
Device Change Score: 26.7%

Reasons:
  - [Keystroke] Dwell time changed by 58.3%
  - [Keystroke] Typing speed changed by 52.1%
  - [Device] Platform changed (different OS)
  - [Device] Graphics hardware changed
  - [Device] Only 65% font similarity
```

### 6. Integration with Verify Route

**File:** `app/api/v0/fingerprint/verify/route.ts`

**Process:**
1. Load baseline fingerprint data
2. Perform anomaly detection
3. Generate and log anomaly report
4. Calculate cosine similarity
5. **Override decision based on anomaly severity:**
   - Critical anomaly → Force DENY (ignores similarity)
   - High severity + Match → Downgrade to UNCERTAIN (require OTP)

**Console Output:**
```bash
[VERIFY] Verifying user user@example.com from IP 192.168.1.100...

[VERIFY] === ANOMALY DETECTION REPORT ===
Severity: HIGH
Keystroke Anomaly: YES
Device Change: YES
...

[VERIFY] 🚨 HIGH severity anomaly detected!
[VERIFY] Cosine similarity: 0.9234 (92.34%)
[VERIFY] Decision downgraded to UNCERTAIN due to high severity anomaly
```

### 7. Enhanced API Response

**Example Response:**
```json
{
  "status": "uncertain",
  "score": 0.9234,
  "action": "otp",
  "similarity_percent": "92.34",
  "anomaly_detection": {
    "keystroke_anomaly": true,
    "device_change": true,
    "severity": "high",
    "flags": [
      "[Keystroke] Dwell time changed by 58.3%",
      "[Keystroke] Typing speed changed by 52.1%",
      "[Device] Platform changed (different OS)",
      "[Device] Graphics hardware changed"
    ]
  }
}
```

### 8. UI Anomaly Display

**File:** `components/auth/LoginSignupComponent.tsx`

**Features:**
- Color-coded severity badges (Critical=Red, High=Orange, Medium=Yellow, Low=Blue)
- Expandable details section
- Separate indicators for keystroke vs device anomalies
- Displays top 5 reasons with "view more" option

**Screenshot Example:**
```
┌─────────────────────────────────────┐
│ 🔍 Anomaly Detection          HIGH  │
├─────────────────────────────────────┤
│ ⚠ Keystroke Pattern:               │
│   Different typing behavior detected│
│                                     │
│ ⚠ Device Change:                   │
│   Hardware or browser differences  │
│   detected                          │
│                                     │
│ ▶ View Details (4 flags)           │
└─────────────────────────────────────┘
```

## Data Storage

**File:** `lib/localStorage.ts`

Fingerprint records now include anomaly flags:

```typescript
{
  "fingerprint_id": "fp_1234567890_xyz",
  "user_id": "user@example.com",
  "event_type": "login",
  "verification_score": 0.9234,
  "anomaly_flags": {
    "keystrokeAnomaly": true,
    "deviceChange": true,
    "severityLevel": "high",
    "reasons": [
      "[Keystroke] Dwell time changed by 58.3%",
      "[Device] Graphics hardware changed"
    ]
  }
}
```

## Use Cases

### Scenario 1: Legitimate User, Same Device

```
Keystroke: 5% deviation (normal variation)
Device: 0% change
Severity: LOW
Decision: MATCH → Allow
```

### Scenario 2: Legitimate User, Different Browser

```
Keystroke: 15% deviation (slight difference)
Device: 15% change (browser switch)
Severity: MEDIUM
Decision: Based on similarity (likely MATCH if >90%)
```

### Scenario 3: Attacker with Stolen Credentials

```
Keystroke: 65% deviation (completely different typing)
Device: 45% change (different computer)
Severity: CRITICAL
Decision: DENY (overrides similarity score)
```

### Scenario 4: User on New Device

```
Keystroke: 25% deviation (typing on unfamiliar keyboard)
Device: 55% change (new hardware)
Severity: HIGH
Decision: Downgraded to UNCERTAIN → Require OTP
```

## Configuration

### Adjust Detection Sensitivity

**File:** `lib/anomalyDetection.ts`

```typescript
// Keystroke thresholds
const KEYSTROKE_ANOMALY_THRESHOLD = 0.40;  // 40%
const KEYSTROKE_CRITICAL_THRESHOLD = 0.70;  // 70%

// Device change thresholds
const DEVICE_CHANGE_THRESHOLD = 0.20;  // 20%
const DEVICE_CRITICAL_THRESHOLD = 0.60;  // 60%

// Severity level calculations
if (keystrokeDeviation > 0.70 || deviceScore > 0.60) {
  severity = "critical";
} else if (keystrokeDeviation > 0.50 && deviceScore > 0.20) {
  severity = "high";
}
```

### Adjust Feature Weights

Some device features are weighted more heavily:

```typescript
// High-impact changes (weight = 2)
- Platform change (OS)
- CPU cores
- Canvas fingerprint
- WebGL vendor/renderer

// Medium-impact changes (weight = 1)
- Screen resolution
- Browser version
- Fonts
```

## Testing

### Test Critical Anomaly
1. Sign up on one browser
2. Login from completely different OS/browser
3. Type with very different speed/rhythm
4. Expected: CRITICAL severity, forced DENY

### Test High Anomaly
1. Sign up normally
2. Login from same device but type much faster/slower
3. Expected: HIGH severity, downgraded to OTP

### Test Normal Login
1. Sign up
2. Login immediately with same typing
3. Expected: LOW/no anomaly, MATCH if similarity >90%

## Benefits

1. **Defense Against Credential Theft**: Even with correct password, attacker's typing pattern differs
2. **Device Tracking**: Detects hardware/browser switches
3. **Adaptive Security**: High similarity but anomalous behavior still triggers MFA
4. **User Transparency**: UI shows exactly what was flagged
5. **Audit Trail**: All anomaly data stored for analysis

## Future Enhancements

- Machine learning to adapt thresholds per user
- Time-based patterns (unusual login hours)
- Velocity checks (multiple failed attempts)
- Behavioral baseline updates over time
- Risk scoring combining multiple factors
