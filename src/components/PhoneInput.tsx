"use client";
/**
 * PhoneInput — country selector + local number field.
 *
 * Produces a full E.164 value via onChange and a hidden <input> for form
 * submission. Validates completeness using libphonenumber-js so the user
 * gets immediate feedback before hitting the server.
 *
 * Example: Sudan 091-234-5678  →  "+24991234567"
 */
import { useRef, useState } from "react";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { PHONE_COUNTRIES, type PhoneCountry } from "@/i18n/ui";

interface Props {
  name: string;
  required?: boolean;
  autoComplete?: string;
  onChange?: (e164: string) => void;
  /** Show inline error when the user has typed something invalid */
  showValidation?: boolean;
  className?: string;
  defaultCountryCode?: string; // ISO code e.g. "SD"
}

/** Strip leading zeros — E.164 never includes them after the dial code. */
function toE164(dial: string, raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "");
  return digits ? `${dial}${digits}` : "";
}

/** Returns true when the full number is valid according to libphonenumber. */
function isValidE164(e164: string): boolean {
  if (!e164.startsWith("+")) return false;
  const p = parsePhoneNumberFromString(e164);
  return p?.isValid() ?? false;
}

/** Light formatting: insert a space every 3–4 digits for readability.
 *  Keeps only digits and spaces — no dashes or parentheses (simpler on mobile). */
function formatLocal(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export function PhoneInput({
  name,
  required,
  autoComplete = "tel",
  onChange,
  showValidation = true,
  className = "",
  defaultCountryCode,
}: Props) {
  const defaultCountry =
    PHONE_COUNTRIES.find((c) => c.code === defaultCountryCode) ?? PHONE_COUNTRIES[0];

  const [country, setCountry] = useState<PhoneCountry>(defaultCountry);
  const [local,   setLocal]   = useState("");
  const [open,    setOpen]    = useState(false);
  const [touched, setTouched] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);

  const e164    = toE164(country.dial, local);
  const isValid = e164 ? isValidE164(e164) : false;
  const isEmpty = local.replace(/\D/g, "").length === 0;

  // Show error only after user has interacted and blurred
  const showError = showValidation && touched && !isEmpty && !isValid;

  function handleLocal(raw: string) {
    // allow digits, spaces, dashes only
    const cleaned  = raw.replace(/[^\d\s\-]/g, "");
    const formatted = formatLocal(cleaned);
    setLocal(formatted);
    onChange?.(toE164(country.dial, cleaned));
  }

  function handleCountry(c: PhoneCountry) {
    setCountry(c);
    setOpen(false);
    onChange?.(toE164(c.dial, local));
  }

  return (
    <div className={`grid gap-1 ${className}`}>
      {/* Hidden input for native form submission */}
      <input type="hidden" name={name} value={e164} />

      <div className="flex gap-2">
        {/* ── Country selector ───────────────────────────────────────── */}
        <div className="relative shrink-0" ref={selectRef}>
          <button
            type="button"
            aria-label="اختر الدولة"
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={`flex min-h-12 items-center gap-1.5 rounded-xl border bg-surface px-3 text-lg ripple-parent transition-colors
              ${showError ? "border-danger" : "border-line"}`}
          >
            <span>{country.flag}</span>
            <span className="text-sm font-semibold text-muted" dir="ltr">{country.dial}</span>
            <span className={`text-xs text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}>▾</span>
          </button>

          {open && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
              <ul
                role="listbox"
                aria-label="قائمة الدول"
                className="absolute start-0 top-full z-20 mt-1 max-h-64 w-60 overflow-y-auto rounded-2xl border border-line bg-surface shadow-lg"
              >
                {PHONE_COUNTRIES.map((c) => (
                  <li key={c.code} role="option" aria-selected={c.code === country.code}>
                    <button
                      type="button"
                      onClick={() => handleCountry(c)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm transition-colors hover:bg-line ripple-parent
                        ${c.code === country.code ? "bg-primary/10 font-semibold text-primary" : ""}`}
                    >
                      <span className="text-xl">{c.flag}</span>
                      <span className="flex-1 truncate">{c.name}</span>
                      <span className="shrink-0 text-muted" dir="ltr">{c.dial}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* ── Local number field ──────────────────────────────────────── */}
        <div className="relative flex-1">
          <input
            type="tel"
            inputMode="numeric"
            dir="ltr"
            autoComplete={autoComplete}
            placeholder={country.placeholder}
            value={local}
            onChange={(e) => handleLocal(e.target.value)}
            onBlur={() => setTouched(true)}
            required={required}
            aria-invalid={showError}
            aria-describedby={showError ? `${name}-error` : undefined}
            className={`min-h-12 w-full rounded-xl border bg-surface px-4 text-lg transition-colors
              ${showError
                ? "border-danger focus:outline-none focus:ring-2 focus:ring-danger/40"
                : isValid && touched
                  ? "border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                  : "border-line"}`}
          />
          {/* Valid checkmark */}
          {isValid && touched && (
            <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-primary text-sm">
              ✓
            </span>
          )}
        </div>
      </div>

      {/* E.164 preview */}
      {e164 && !showError && (
        <p className="text-xs text-muted" dir="ltr">{e164}</p>
      )}

      {/* Inline error */}
      {showError && (
        <p id={`${name}-error`} role="alert" className="text-xs text-danger">
          الرقم غير مكتمل أو غير صحيح
        </p>
      )}
    </div>
  );
}
