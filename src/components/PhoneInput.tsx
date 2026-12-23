"use client";
/**
 * PhoneInput — country selector + local number field.
 *
 * The user picks a country (flag + dial code) and types their local number
 * without the country prefix. The combined E.164 value is returned via
 * onChange and also written to a hidden <input name={name}> so it works
 * inside a plain HTML form.
 *
 * Example output for Sudan 091-234-5678: "+24991234567"
 */
import { useRef, useState } from "react";
import { PHONE_COUNTRIES, type PhoneCountry } from "@/i18n/ui";

interface Props {
  /** Name of the hidden <input> that receives the full E.164 value. */
  name: string;
  required?: boolean;
  autoComplete?: string;
  /** Called whenever the composed phone value changes. */
  onChange?: (e164: string) => void;
  className?: string;
}

export function PhoneInput({ name, required, autoComplete = "tel", onChange, className = "" }: Props) {
  const [country, setCountry]   = useState<PhoneCountry>(PHONE_COUNTRIES[0]); // Sudan default
  const [local, setLocal]       = useState("");
  const [open, setOpen]         = useState(false);
  const selectRef               = useRef<HTMLDivElement>(null);

  /** Strip leading zeros from the local part — most carriers include them
   *  locally but E.164 never has them after the dial code. */
  function toE164(dial: string, raw: string): string {
    const digits = raw.replace(/\D/g, "").replace(/^0+/, "");
    return digits ? `${dial}${digits}` : "";
  }

  function handleLocal(raw: string) {
    // allow digits, spaces, dashes — strip everything else
    const cleaned = raw.replace(/[^\d\s\-]/g, "");
    setLocal(cleaned);
    onChange?.(toE164(country.dial, cleaned));
  }

  function handleCountry(c: PhoneCountry) {
    setCountry(c);
    setOpen(false);
    onChange?.(toE164(c.dial, local));
  }

  const e164 = toE164(country.dial, local);

  return (
    <div className={`relative ${className}`}>
      {/* Hidden input that standard form submission reads */}
      <input type="hidden" name={name} value={e164} required={required} />

      <div className="flex gap-2">
        {/* ── Country selector ── */}
        <div className="relative shrink-0" ref={selectRef}>
          <button
            type="button"
            aria-label="اختر الدولة"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-12 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-lg ripple-parent"
          >
            <span>{country.flag}</span>
            <span className="text-sm font-semibold text-muted" dir="ltr">{country.dial}</span>
            <span className="text-xs text-muted">▾</span>
          </button>

          {open && (
            <>
              {/* Click-outside overlay */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setOpen(false)}
              />
              {/* Dropdown */}
              <div
                className="absolute start-0 top-full z-20 mt-1 max-h-64 w-56 overflow-y-auto rounded-2xl border border-line bg-surface shadow-lg"
                role="listbox"
                aria-label="قائمة الدول"
              >
                {PHONE_COUNTRIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    role="option"
                    aria-selected={c.code === country.code}
                    onClick={() => handleCountry(c)}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm transition-colors hover:bg-line ripple-parent
                      ${c.code === country.code ? "bg-primary/10 font-semibold text-primary" : ""}`}
                  >
                    <span className="text-xl">{c.flag}</span>
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="text-muted" dir="ltr">{c.dial}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* ── Local number field ── */}
        <input
          type="tel"
          inputMode="numeric"
          dir="ltr"
          autoComplete={autoComplete}
          placeholder={country.placeholder}
          value={local}
          onChange={(e) => handleLocal(e.target.value)}
          className="min-h-12 flex-1 rounded-xl border border-line bg-surface px-4 text-lg"
        />
      </div>

      {/* Live preview of the full number */}
      {e164 && (
        <p className="mt-1 text-xs text-muted" dir="ltr">
          {e164}
        </p>
      )}
    </div>
  );
}
