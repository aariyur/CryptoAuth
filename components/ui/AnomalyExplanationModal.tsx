"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Shield, X } from "lucide-react";

interface AnomalyExplanationModalProps {
  open: boolean;
  anomalyData: {
    keystroke_anomaly: boolean;
    device_change: boolean;
    severity: string;
    flags: string[];
  };
  score: number;
  onClose: () => void;
}

export default function AnomalyExplanationModal({
  open,
  anomalyData,
  score,
  onClose
}: AnomalyExplanationModalProps) {
  const [explanation, setExplanation] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      fetchExplanation();
    }
  }, [open]);

  async function fetchExplanation() {
    setLoading(true);
    try {
      const response = await fetch("/api/v0/fingerprint/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          anomaly_detection: anomalyData,
          score
        })
      });

      const data = await response.json();
      setExplanation(data.explanation);
    } catch (error) {
      console.error("Failed to fetch explanation:", error);
      setExplanation("We detected unusual activity during your login. For your security, additional verification may be required.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  const severityColors = {
    critical: {
      bg: "bg-red-50 dark:bg-red-950",
      border: "border-red-300 dark:border-red-700",
      text: "text-red-900 dark:text-red-100",
      icon: "text-red-600 dark:text-red-400"
    },
    high: {
      bg: "bg-orange-50 dark:bg-orange-950",
      border: "border-orange-300 dark:border-orange-700",
      text: "text-orange-900 dark:text-orange-100",
      icon: "text-orange-600 dark:text-orange-400"
    },
    medium: {
      bg: "bg-yellow-50 dark:bg-yellow-950",
      border: "border-yellow-300 dark:border-yellow-700",
      text: "text-yellow-900 dark:text-yellow-100",
      icon: "text-yellow-600 dark:text-yellow-400"
    },
    low: {
      bg: "bg-blue-50 dark:bg-blue-950",
      border: "border-blue-300 dark:border-blue-700",
      text: "text-blue-900 dark:text-blue-100",
      icon: "text-blue-600 dark:text-blue-400"
    }
  };

  const colors = severityColors[anomalyData.severity as keyof typeof severityColors] || severityColors.medium;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md mx-4">
        <div className={`rounded-lg border-2 ${colors.border} ${colors.bg} p-6 shadow-2xl animate-in slide-in-from-bottom-4 duration-300`}>
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${colors.bg} border ${colors.border}`}>
                {anomalyData.severity === "critical" || anomalyData.severity === "high" ? (
                  <AlertTriangle className={`w-6 h-6 ${colors.icon}`} />
                ) : (
                  <Shield className={`w-6 h-6 ${colors.icon}`} />
                )}
              </div>
              <div>
                <h2 className={`text-lg font-semibold ${colors.text}`}>
                  Security Alert
                </h2>
                <span className={`text-xs font-medium uppercase tracking-wider ${colors.text} opacity-70`}>
                  {anomalyData.severity} severity
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors ${colors.text}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* AI-Generated Explanation */}
          <div className="mb-4">
            {loading ? (
              <div className="flex items-center gap-3 py-4">
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className={`text-sm ${colors.text} opacity-70`}>Analyzing security flags...</span>
              </div>
            ) : (
              <p className={`text-sm leading-relaxed ${colors.text}`}>
                {explanation}
              </p>
            )}
          </div>

          {/* Details */}
          <div className={`p-3 rounded-lg border ${colors.border} bg-white/50 dark:bg-black/30`}>
            <div className="text-xs space-y-2">
              <div className="flex justify-between">
                <span className={`${colors.text} opacity-70`}>Confidence Score:</span>
                <span className={`font-mono font-medium ${colors.text}`}>{(score * 100).toFixed(1)}%</span>
              </div>
              {anomalyData.keystroke_anomaly && (
                <div className="flex items-start gap-2">
                  <span className={colors.icon}>⚠</span>
                  <span className={colors.text}>Typing pattern differs from baseline</span>
                </div>
              )}
              {anomalyData.device_change && (
                <div className="flex items-start gap-2">
                  <span className={colors.icon}>⚠</span>
                  <span className={colors.text}>Device characteristics changed</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Button */}
          <button
            onClick={onClose}
            className={`mt-4 w-full px-4 py-2.5 rounded-lg ${colors.text} border-2 ${colors.border} font-medium hover:bg-black/10 dark:hover:bg-white/10 transition-all duration-200`}
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
}
