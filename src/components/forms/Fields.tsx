/*
 * Reusable, presentational form controls shared by every form page.
 * Frontend-only: no state, no validation library — controls stay
 * uncontrolled, and submission logic lives in useFormSubmit. The one piece
 * of state in this file is the honeypot/timing pair's render timestamp.
 * All controls inherit the site theme tokens so they follow Snow / Night mode.
 */
"use client";

import { useState, type ReactNode } from "react";
import type { SelectOption } from "@/i18n";

const controlBase =
  "w-full bg-t-card border border-t-border text-t-text font-sans text-[13.5px] px-4 py-3 outline-none transition-colors duration-200 focus:border-t-accent placeholder:text-t-muted/60";
const controlError = "border-red-400/70 focus:border-red-400";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function FormField({ label, htmlFor, required, hint, error, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={htmlFor}
        className="font-sans text-[11px] tracking-[0.14em] uppercase text-t-muted"
      >
        {label}
        {required && <span className="text-t-accent"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="font-sans text-[11px] text-red-400 leading-relaxed">{error}</p>
      ) : (
        hint && <p className="font-sans text-[11px] text-t-muted/70 leading-relaxed">{hint}</p>
      )}
    </div>
  );
}

interface TextInputProps {
  id: string;
  name?: string;
  type?: "text" | "email" | "tel" | "date" | "number";
  placeholder?: string;
  error?: string;
}

export function TextInput({ id, name, type = "text", placeholder, error }: TextInputProps) {
  return (
    <input
      id={id}
      name={name ?? id}
      type={type}
      placeholder={placeholder}
      aria-invalid={error ? true : undefined}
      className={`${controlBase} ${error ? controlError : ""}`}
    />
  );
}

interface TextAreaProps {
  id: string;
  name?: string;
  placeholder?: string;
  rows?: number;
  error?: string;
}

export function TextArea({ id, name, placeholder, rows = 5, error }: TextAreaProps) {
  return (
    <textarea
      id={id}
      name={name ?? id}
      placeholder={placeholder}
      rows={rows}
      aria-invalid={error ? true : undefined}
      className={`${controlBase} resize-y ${error ? controlError : ""}`}
    />
  );
}

interface SelectFieldProps {
  id: string;
  name?: string;
  /**
   * Each option carries a translated `label` and the `value` that is actually
   * submitted. The value is identical in every language, so the payload the
   * backend receives never depends on the visitor's language.
   */
  options: SelectOption[];
  placeholder: string;
  error?: string;
}

export function SelectField({
  id,
  name,
  options,
  placeholder,
  error,
}: SelectFieldProps) {
  return (
    <select
      id={id}
      name={name ?? id}
      defaultValue=""
      aria-invalid={error ? true : undefined}
      className={`${controlBase} cursor-pointer ${error ? controlError : ""}`}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

interface CheckboxFieldProps {
  id: string;
  name?: string;
  label: ReactNode;
  error?: string;
}

export function CheckboxField({ id, name, label, error }: CheckboxFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="flex items-start gap-3 cursor-pointer">
        <input
          id={id}
          name={name ?? id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          className="mt-0.5 h-4 w-4 flex-shrink-0 accent-t-accent cursor-pointer"
        />
        <span className="font-sans text-[13px] text-t-muted leading-relaxed">{label}</span>
      </label>
      {error && <p className="font-sans text-[11px] text-red-400 leading-relaxed pl-7 pt-1">{error}</p>}
    </div>
  );
}

/**
 * The two anti-spam fields every form submits: a honeypot a real visitor
 * never sees or fills in, and a render timestamp a real visitor can't
 * fill in too quickly. Hidden with off-screen CSS rather than
 * `display:none` or `type="hidden"`, since some bots skip fields a page
 * never renders at all but still fill in anything visually present in the
 * DOM. See backend/src/lib/honeypot.ts for how these are evaluated.
 */
export function AntiSpamFields({ label }: { label: string }) {
  const [renderedAt] = useState(() => Date.now());
  return (
    <>
      <div className="absolute w-px h-px overflow-hidden -z-10" aria-hidden="true">
        <label htmlFor="website">{label}</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="_t" value={renderedAt} readOnly />
    </>
  );
}
