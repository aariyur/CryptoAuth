"use client";

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { clsx } from "clsx";
import { FingerprintCollector, FingerprintData } from "@/lib/fingerprint";

interface ChatInputProps {
  onSendMessage: (message: string, fingerprint: FingerprintData) => void;
  isLoading: boolean;
  fingerprintCollector: FingerprintCollector | null;
}

export default function ChatInput({ onSendMessage, isLoading, fingerprintCollector }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
      )}px`;
    }
  }, [message]);

  const handleSubmit = async () => {
    console.log("Submit clicked, message:", message, "isLoading:", isLoading);
    if (message.trim() && !isLoading) {
      try {
        if (fingerprintCollector) {
          console.log("Using existing collector");
          const fingerprint = await fingerprintCollector.collectFingerprint();
          onSendMessage(message.trim(), fingerprint);
          fingerprintCollector.reset();
        } else {
          // Fallback: create temporary collector if none exists
          console.log("Creating temporary collector");
          const tempCollector = new FingerprintCollector();
          const fingerprint = await tempCollector.collectFingerprint();
          onSendMessage(message.trim(), fingerprint);
        }
        setMessage("");
      } catch (error) {
        console.error("Error in handleSubmit:", error);
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    console.log("Key down:", e.key, "Shift:", e.shiftKey);
    if (fingerprintCollector) {
      fingerprintCollector.recordKeyDown(e.key);
    }
    
    if (e.key === "Enter" && !e.shiftKey) {
      console.log("Enter pressed, preventing default and submitting");
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (fingerprintCollector) {
      fingerprintCollector.recordKeyUp(e.key);
    }
  };

  const handleFocus = () => {
    if (fingerprintCollector) {
      fingerprintCollector.recordFocusBlur('focus');
    }
  };

  const handleBlur = () => {
    if (fingerprintCollector) {
      fingerprintCollector.recordFocusBlur('blur');
    }
  };

  return (
    <div className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-black">
      <div className="max-w-4xl mx-auto px-4 py-4">
        <div className="relative flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder="Type a message to generate your fingerprint..."
              disabled={isLoading}
              className={clsx(
                "w-full resize-none rounded-xl border border-gray-200 dark:border-gray-800",
                "bg-white dark:bg-gray-950 px-4 py-3",
                "text-gray-900 dark:text-gray-100",
                "placeholder-gray-500 dark:placeholder-gray-400",
                "focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                "transition-all duration-200"
              )}
              rows={1}
              style={{ minHeight: "48px", maxHeight: "200px" }}
            />
            <div className="absolute right-2 bottom-2 text-xs text-gray-400 dark:text-gray-500">
              {message.length > 0 && `${message.length} characters`}
            </div>
          </div>
          <button
            onClick={handleSubmit}
            type="button"
            disabled={!message.trim() || isLoading}
            className={clsx(
              "px-4 py-3 rounded-xl font-medium transition-all duration-200",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              message.trim() && !isLoading
                ? "bg-black text-white dark:bg-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200"
                : "bg-gray-100 text-gray-400 dark:bg-gray-900 dark:text-gray-600"
            )}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Generating...
              </span>
            ) : (
              "Send"
            )}
          </button>
        </div>
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
          Press Enter to send, Shift+Enter for new line
        </div>
      </div>
    </div>
  );
}