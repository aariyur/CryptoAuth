import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { message, fingerprint } = await request.json();

    // Get IP address from request headers
    const ip = request.headers.get("x-forwarded-for") || 
               request.headers.get("x-real-ip") || 
               "Unknown";

    // Add IP to fingerprint data
    if (fingerprint.network) {
      fingerprint.network.ip = ip;
    }

    // Analyze the fingerprint data
    const analysis = analyzeFingerprint(fingerprint);

    return NextResponse.json({
      success: true,
      fingerprint: {
        ...fingerprint,
        network: {
          ...fingerprint.network,
          ip
        }
      },
      analysis,
      message: `Received message: "${message}"`
    });
  } catch (error) {
    console.error("Fingerprint API error:", error);
    return NextResponse.json(
      { error: "Failed to process fingerprint" },
      { status: 500 }
    );
  }
}

function analyzeFingerprint(fingerprint: any): string {
  return JSON.stringify({
    user_message: fingerprint.message || '',
    fingerprint_data: {
      keystroke_dynamics: {
        total_keystrokes: fingerprint.keystrokeDynamics?.keystrokes?.length || 0,
        avg_key_hold_time_ms: fingerprint.keystrokeDynamics?.avgDuration || 0,
        avg_interval_between_keys_ms: fingerprint.keystrokeDynamics?.avgInterval || 0,
        typing_speed_keys_per_min: fingerprint.keystrokeDynamics?.typingSpeed || 0,
        keystroke_pairs: fingerprint.keystrokeDynamics?.keystrokePairs || [],
        digraph_patterns: fingerprint.keystrokeDynamics?.digraphs || {},
        trigraph_patterns: fingerprint.keystrokeDynamics?.trigraphs || {},
        word_sequences: fingerprint.keystrokeDynamics?.sequences || []
      },
      system_info: {
        platform: fingerprint.system?.platform || '',
        user_agent: fingerprint.system?.userAgent || '',
        screen_resolution: fingerprint.system?.screenResolution || '',
        pixel_ratio: fingerprint.system?.pixelRatio || 1,
        language: fingerprint.system?.language || '',
        timezone: fingerprint.system?.timezone || '',
        timezone_offset: fingerprint.system?.timezoneOffset || 0,
        cpu_cores: fingerprint.system?.hardwareConcurrency || 0,
        touch_support: fingerprint.system?.touchSupport || false,
        cookie_enabled: fingerprint.system?.cookieEnabled || false,
        plugins: fingerprint.system?.plugins || [],
        fonts: fingerprint.fonts || []
      },
      behavioral_patterns: {
        mouse_movements: fingerprint.behavioral?.mouseMovements?.length || 0,
        scroll_events: fingerprint.behavioral?.scrollPatterns?.length || 0,
        copy_paste_actions: fingerprint.behavioral?.copyPasteEvents || 0,
        focus_blur_events: fingerprint.behavioral?.focusBlurEvents?.length || 0
      },
      network: {
        ip_address: fingerprint.network?.ip || '',
        connection_type: fingerprint.network?.connectionType || '',
        effective_type: fingerprint.network?.effectiveType || '',
        downlink_mbps: fingerprint.network?.downlink || 0,
        rtt_ms: fingerprint.network?.rtt || 0
      },
      hardware_fingerprints: {
        canvas_hash: fingerprint.canvas?.fingerprint ? fingerprint.canvas.fingerprint.substring(0, 32) : '',
        webgl_vendor: fingerprint.webgl?.vendor || '',
        webgl_renderer: fingerprint.webgl?.renderer || '',
        audio_hash: fingerprint.audio?.fingerprint || ''
      },
      timestamp: fingerprint.timestamp || Date.now(),
      session_id: fingerprint.sessionId || ''
    }
  }, null, 2);
}

function calculatePrivacyScore(fingerprint: any) {
  // Simplified scoring algorithm
  let deviceScore = 0;
  let behavioralScore = 0;

  // Device uniqueness factors
  if (fingerprint.canvas.fingerprint) deviceScore += 20;
  if (fingerprint.webgl.vendor) deviceScore += 15;
  if (fingerprint.audio.fingerprint) deviceScore += 15;
  if (fingerprint.fonts && fingerprint.fonts.length > 5) deviceScore += 10;
  if (fingerprint.system.hardwareConcurrency > 4) deviceScore += 10;
  if (fingerprint.system.screenResolution) deviceScore += 10;
  if (fingerprint.system.timezone) deviceScore += 10;
  if (fingerprint.system.platform) deviceScore += 10;

  // Behavioral uniqueness factors
  if (fingerprint.keystrokeDynamics && fingerprint.keystrokeDynamics.keystrokes.length > 10) {
    behavioralScore += 30;
    if (fingerprint.keystrokeDynamics.typingSpeed) behavioralScore += 20;
  }
  if (fingerprint.behavioral.mouseMovements.length > 10) behavioralScore += 20;
  if (fingerprint.behavioral.copyPasteEvents > 0) behavioralScore += 15;
  if (fingerprint.behavioral.focusBlurEvents.length > 2) behavioralScore += 15;

  const overallScore = (deviceScore + behavioralScore) / 2;

  return {
    device: Math.min(deviceScore, 100),
    behavioral: Math.min(behavioralScore, 100),
    overall: Math.min(overallScore, 100)
  };
}