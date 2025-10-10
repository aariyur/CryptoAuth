"use client";
import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import { FingerprintCollector } from "@/lib/fingerprint";

interface KeystrokeInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  fingerprintCollector: FingerprintCollector;
}

export interface KeystrokeInputRef {
  focus: () => void;
  blur: () => void;
}

const KeystrokeInput = forwardRef<KeystrokeInputRef, KeystrokeInputProps>(
  ({ fingerprintCollector, ...props }, ref) => {
    const inputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => ({
      focus: () => inputRef.current?.focus(),
      blur: () => inputRef.current?.blur()
    }));

    useEffect(() => {
      const input = inputRef.current;
      if (!input) return;

      const handleKeyDown = (e: KeyboardEvent) => {
        fingerprintCollector.recordKeyDown(e.key);
      };

      const handleKeyUp = (e: KeyboardEvent) => {
        fingerprintCollector.recordKeyUp(e.key);
      };

      const handleFocus = () => {
        fingerprintCollector.recordFocusBlur('focus');
      };

      const handleBlur = () => {
        fingerprintCollector.recordFocusBlur('blur');
      };

      input.addEventListener('keydown', handleKeyDown);
      input.addEventListener('keyup', handleKeyUp);
      input.addEventListener('focus', handleFocus);
      input.addEventListener('blur', handleBlur);

      return () => {
        input.removeEventListener('keydown', handleKeyDown);
        input.removeEventListener('keyup', handleKeyUp);
        input.removeEventListener('focus', handleFocus);
        input.removeEventListener('blur', handleBlur);
      };
    }, [fingerprintCollector]);

    return <input ref={inputRef} {...props} />;
  }
);

KeystrokeInput.displayName = "KeystrokeInput";

export default KeystrokeInput;
