"use client";
/**
 * PhoneInput — حقل رقم هاتف بسيط.
 * المستخدم يكتب رقمه كما يريد (بمفتاح دولي أو بدونه).
 * الرقم يُرسَل للسيرفر كما هو بعد trim فقط.
 */
import { useState } from "react";

interface Props {
  name: string;
  required?: boolean;
  autoComplete?: string;
  onChange?: (value: string) => void;
  className?: string;
  showValidation?: boolean; // kept for API compat, ignored
}

export function PhoneInput({ name, required, autoComplete = "tel", onChange, className = "" }: Props) {
  const [value, setValue] = useState("");

  function handle(raw: string) {
    // only allow digits, +, spaces, dashes, parentheses
    const cleaned = raw.replace(/[^\d+\s\-()]/g, "");
    setValue(cleaned);
    onChange?.(cleaned.trim());
  }

  return (
    <div className={`grid gap-1 ${className}`}>
      <input
        type="tel"
        inputMode="numeric"
        dir="ltr"
        autoComplete={autoComplete}
        required={required}
        placeholder="249912345678"
        value={value}
        onChange={(e) => handle(e.target.value)}
        minLength={8}
        maxLength={15}
        className="min-h-12 w-full rounded-xl border border-line bg-surface px-4 text-lg"
      />
      {/* Hidden input for native form submission */}
      <input type="hidden" name={name} value={value.trim()} />
      <p className="text-xs text-muted">مثال: 249912345678 أو +249912345678</p>
    </div>
  );
}
