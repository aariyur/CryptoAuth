"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import ConsentModal from "@/components/ui/ConsentModal";
import AnomalyExplanationModal from "@/components/ui/AnomalyExplanationModal";
import KeystrokeInput from "./KeystrokeInput";
import { FingerprintCollector } from "@/lib/fingerprint";

type AuthMode = "login" | "signup";

interface LoginSignupComponentProps {
  initialMode?: AuthMode;
}

export default function LoginSignupComponent({ initialMode = "login" }: LoginSignupComponentProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [consented, setConsented] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState<string>("");
  const [score, setScore] = useState<number | null>(null);
  const [anomalyData, setAnomalyData] = useState<any>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [showExplanationModal, setShowExplanationModal] = useState(false);

  // Create fingerprint collector instance
  const fingerprintCollector = useMemo(() => new FingerprintCollector(), []);
  const router = useRouter();

  const tenantId = "org_demo";

  useEffect(() => {
    // Check if user previously consented
    if (typeof window !== "undefined") {
      const flag = window.localStorage.getItem("nemotronauth_consent");
      if (flag) setConsented(true);
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;

    // Check consent for signup
    if (mode === "signup" && !consented) {
      alert("Please accept the consent to continue with signup");
      return;
    }

    setBusy(true);
    try {
      // Collect complete fingerprint data
      const fingerprintData = await fingerprintCollector.collectFingerprint();

      console.log("Collected fingerprint data:", {
        keystrokes: fingerprintData.keystrokeDynamics.keystrokes.length,
        typingSpeed: fingerprintData.keystrokeDynamics.typingSpeed,
        platform: fingerprintData.system.platform,
        sessionId: fingerprintData.sessionId
      });

      const endpoint = mode === "signup" ? "/api/v0/fingerprint/create" : "/api/v0/fingerprint/verify";

      const body = mode === "signup"
        ? {
            tenant_id: tenantId,
            user_id: email,
            email: email,
            fingerprint: fingerprintData,
            consent: {
              accepted: true,
              version: "1.0",
              timestamp: new Date().toISOString()
            }
          }
        : {
            tenant_id: tenantId,
            user_id: email,
            fingerprint: fingerprintData
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });

      const json = await res.json();

      if (res.ok) {
        setDecision(json.status);
        if (json.score !== undefined) {
          setScore(typeof json.score === "number" ? json.score : null);
        }

        // Store anomaly data if present
        if (json.anomaly_detection) {
          setAnomalyData(json.anomaly_detection);

          // Show explanation modal for medium, high, or critical anomalies
          if (["medium", "high", "critical"].includes(json.anomaly_detection.severity)) {
            setShowExplanationModal(true);
          }
        }

        // Show success message
        if (mode === "signup") {
          console.log(`Signup successful! Fingerprint ID: ${json.fingerprint_id}`);

          // Redirect to login page after successful signup
          setRedirecting(true);
          setTimeout(() => {
            router.push("/login");
          }, 2000); // 2 second delay to show success message
        } else {
          console.log(`Login attempt: ${json.status} (score: ${json.score})`);
          if (json.anomaly_detection) {
            console.log(`Anomaly Detection:`, json.anomaly_detection);
          }

          // Clear email input on login
          setEmail("");
        }

        // Reset fingerprint collector for next interaction
        fingerprintCollector.reset();
      } else {
        alert(`Error: ${json.error || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Authentication error:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleModeSwitch(newMode: AuthMode) {
    // Navigate to the appropriate page instead of changing state
    if (newMode === "login") {
      router.push("/login");
    } else {
      router.push("/signup");
    }
  }

  return (
    <>
      <ConsentModal
        open={!consented && mode === "signup"}
        onAccept={() => {
          setConsented(true);
          if (typeof window !== "undefined") {
            localStorage.setItem("nemotronauth_consent", "1");
          }
        }}
        onDecline={() => {
          setConsented(false);
          alert("Consent required to enable familiarity signal. You can continue with standard MFA.");
        }}
      />

      {/* AI-Generated Anomaly Explanation Modal */}
      {anomalyData && score !== null && (
        <AnomalyExplanationModal
          open={showExplanationModal}
          anomalyData={anomalyData}
          score={score}
          onClose={() => setShowExplanationModal(false)}
        />
      )}

      <div className="w-full max-w-sm mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight mb-2">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {mode === "login"
              ? "Login with your device fingerprint"
              : "Sign up using NemotronAuth"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-2">
              Email Address
            </label>
            <KeystrokeInput
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              fingerprintCollector={fingerprintCollector}
              className="w-full px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-black text-sm focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent transition-all"
            />
            <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              Your typing pattern is being analyzed for authentication
            </p>
          </div>

          <button
            type="submit"
            disabled={busy || !email}
            className="w-full px-4 py-2.5 rounded-lg bg-black dark:bg-white text-white dark:text-black text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 ease-in-out flex items-center justify-center group"
          >
            {busy ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Processing...</span>
              </span>
            ) : (
              <>
                <span>{mode === "login" ? "Continue with Login" : "Continue with Signup"}</span>
                <ChevronRight className="ml-1 w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        {decision && (
          <div className={`mt-6 p-4 rounded-lg border transition-all duration-300 ease-in-out animate-in fade-in slide-in-from-bottom-4 ${
            redirecting
              ? "border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950"
              : "border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900"
          }`}>
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-500 dark:text-neutral-400">Status:</span>
              <span className={`font-medium ${
                decision === "match" ? "text-green-600 dark:text-green-400" :
                decision === "created" ? "text-blue-600 dark:text-blue-400" :
                "text-yellow-600 dark:text-yellow-400"
              }`}>
                {decision === "match" ? "✓ Verified" :
                 decision === "created" ? "✓ Account Created" :
                 decision === "uncertain" ? "⚠ Additional Verification Needed" :
                 decision}
              </span>
            </div>
            {score !== null && (
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-neutral-500 dark:text-neutral-400">Confidence:</span>
                <span className="font-mono">{(score * 100).toFixed(1)}%</span>
              </div>
            )}
            {redirecting && (
              <p className="mt-3 text-sm text-blue-700 dark:text-blue-300 font-medium animate-pulse">
                Redirecting to login page...
              </p>
            )}
            {decision === "uncertain" && !redirecting && (
              <p className="mt-3 text-xs text-neutral-600 dark:text-neutral-400">
                Your device fingerprint doesn't fully match. Please check your email for a one-time password.
              </p>
            )}
          </div>
        )}

        {/* Anomaly Detection Display */}
        {anomalyData && (
          <div className="mt-4 p-4 rounded-lg border-2 border-orange-300 dark:border-orange-700 bg-orange-50 dark:bg-orange-950 transition-all duration-300 ease-in-out animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-orange-900 dark:text-orange-100">
                🔍 Anomaly Detection
              </h3>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium px-2 py-1 rounded ${
                  anomalyData.severity === "critical" ? "bg-red-200 dark:bg-red-900 text-red-900 dark:text-red-100" :
                  anomalyData.severity === "high" ? "bg-orange-200 dark:bg-orange-900 text-orange-900 dark:text-orange-100" :
                  anomalyData.severity === "medium" ? "bg-yellow-200 dark:bg-yellow-900 text-yellow-900 dark:text-yellow-100" :
                  "bg-blue-200 dark:bg-blue-900 text-blue-900 dark:text-blue-100"
                }`}>
                  {anomalyData.severity.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              {anomalyData.keystroke_anomaly && (
                <div className="flex items-start gap-2">
                  <span className="text-orange-700 dark:text-orange-300">⚠</span>
                  <span className="text-orange-800 dark:text-orange-200">
                    <strong>Keystroke Pattern:</strong> Different typing behavior detected
                  </span>
                </div>
              )}

              {anomalyData.device_change && (
                <div className="flex items-start gap-2">
                  <span className="text-orange-700 dark:text-orange-300">⚠</span>
                  <span className="text-orange-800 dark:text-orange-200">
                    <strong>Device Change:</strong> Hardware or browser differences detected
                  </span>
                </div>
              )}

              {anomalyData.flags && anomalyData.flags.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-orange-700 dark:text-orange-300 font-medium">
                    View Details ({anomalyData.flags.length} flags)
                  </summary>
                  <ul className="mt-2 ml-4 space-y-1 text-orange-700 dark:text-orange-300">
                    {anomalyData.flags.slice(0, 5).map((flag: string, idx: number) => (
                      <li key={idx} className="text-xs">• {flag}</li>
                    ))}
                    {anomalyData.flags.length > 5 && (
                      <li className="text-xs italic">+ {anomalyData.flags.length - 5} more...</li>
                    )}
                  </ul>
                </details>
              )}
            </div>

            {/* AI Explanation Button */}
            <button
              onClick={() => setShowExplanationModal(true)}
              className="mt-3 w-full px-3 py-2 text-xs font-medium text-orange-900 dark:text-orange-100 bg-white/50 dark:bg-black/30 border border-orange-300 dark:border-orange-700 rounded-lg hover:bg-white/80 dark:hover:bg-black/50 transition-all duration-200 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Why was this flagged? (AI Explanation)</span>
            </button>
          </div>
        )}

        <div className="mt-6 text-center">
          <button
            onClick={() => handleModeSwitch(mode === "login" ? "signup" : "login")}
            className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors duration-200 ease-in-out"
          >
            {mode === "login"
              ? "Don't have an account? Sign up"
              : "Already have an account? Log in"}
          </button>
        </div>

        <div className="mt-8 p-3 rounded-lg bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-900">
          <p className="text-xs text-blue-900 dark:text-blue-100">
            <strong>How it works:</strong> As you type, we analyze your keystroke dynamics, mouse movements,
            browser fingerprint, and device characteristics to create a unique authentication signature.
          </p>
        </div>
      </div>
    </>
  );
}
