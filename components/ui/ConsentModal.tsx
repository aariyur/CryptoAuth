"use client";
import { useEffect } from "react";

export default function ConsentModal({ open, onAccept, onDecline }: { open: boolean; onAccept: () => void; onDecline: () => void; }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden"; else document.body.style.overflow = "";
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-card">
        <div className="p-6 space-y-3">
          <h3 className="text-lg font-medium">Privacy & Consent</h3>
          <p className="text-sm text-neutral-500">
            We'll collect a minimal, non-PII telemetry snapshot (browser, screen, timezone, canvas hash, and optional behavior summary) to create a privacy-preserving template. This helps reduce unnecessary 2FA. You can opt out anytime.
          </p>
          <div className="flex gap-2 pt-2">
            <button onClick={onAccept} className="px-4 py-2 rounded-lg bg-black text-white text-sm">I agree</button>
            <button onClick={onDecline} className="px-4 py-2 rounded-lg border text-sm">No thanks</button>
          </div>
        </div>
      </div>
    </div>
  );
}