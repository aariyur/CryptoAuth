"use client";
import { useEffect, useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import ConsentModal from "@/components/ui/ConsentModal";
import { collectTelemetry } from "@/lib/telemetry";

export default function AuthComponent() {
  const [consented, setConsented] = useState(false);
  const [decision, setDecision] = useState<string>("");
  const [score, setScore] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"create" | "verify">("create");

  const tenantId = useMemo(() => "org_demo", []);
  const userId = useMemo(() => "user_demo", []);

  useEffect(() => {
    // show consent modal on first load or if not previously accepted
    if (!consented && typeof window !== "undefined") {
      const flag = window.localStorage.getItem("nemotronauth_consent");
      if (!flag) return; else setConsented(true);
    }
  }, [consented]);

  async function handleCreate() {
    setBusy(true);
    try {
      const telemetry = await collectTelemetry();
      const res = await fetch("/api/v0/fingerprint/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tenant_id: tenantId, user_id: userId, telemetry, consent: { accepted: true, version: "1.0", timestamp: new Date().toISOString() } })
      });
      const json = await res.json();
      setDecision(json.status);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify() {
    setBusy(true);
    try {
      const telemetry = await collectTelemetry();
      const res = await fetch("/api/v0/fingerprint/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tenant_id: tenantId, user_id: userId, telemetry })
      });
      const json = await res.json();
      setDecision(json.status);
      setScore(typeof json.score === "number" ? json.score : null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ConsentModal
        open={!consented}
        onAccept={() => { setConsented(true); localStorage.setItem("nemotronauth_consent", "1"); }}
        onDecline={() => { setConsented(false); alert("Consent required to enable familiarity signal. You can continue with standard MFA."); }}
      />

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Signup / Login Demo</h2>
            <p className="text-sm text-neutral-500">Create a template, then verify to see match decisions.</p>
          </div>
          <div className="flex gap-2">
            <button className={`px-3 py-1.5 rounded-lg border text-sm ${mode === "create" ? "bg-black text-white" : ""}`} onClick={() => setMode("create")}>Create</button>
            <button className={`px-3 py-1.5 rounded-lg border text-sm ${mode === "verify" ? "bg-black text-white" : ""}`} onClick={() => setMode("verify")}>Verify</button>
          </div>
        </div>

        <div className="mt-4 flex gap-3">
          {mode === "create" ? (
            <button disabled={busy} onClick={handleCreate} className="px-4 py-2 rounded-lg bg-black text-white text-sm disabled:opacity-50">Create Template</button>
          ) : (
            <button disabled={busy} onClick={handleVerify} className="px-4 py-2 rounded-lg bg-black text-white text-sm disabled:opacity-50">Verify Login</button>
          )}
        </div>

        <div className="mt-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-neutral-500">Decision:</span>
            <span className="font-medium">{decision || "—"}</span>
            {score !== null && (
              <span className="ml-2 text-neutral-500">score {score.toFixed(3)}</span>
            )}
          </div>
        </div>
      </Card>
    </>
  );
}