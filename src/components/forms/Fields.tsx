/*
 * Reusable, presentational form controls shared by every form page.
 * Frontend-only: no state, no validation library, no submission logic.
 * All controls inherit the site theme tokens so they follow Snow / Night mode.
 */
import type { ReactNode } from "react";

const controlBase =
  "w-full bg-t-card border border-t-border text-t-text font-sans text-[13.5px] px-4 py-3 outline-none transition-colors duration-200 focus:border-t-accent placeholder:text-t-muted/60";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}

export function FormField({ label, htmlFor, required, hint, children }: FormFieldProps) {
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
      {hint && <p className="font-sans text-[11px] text-t-muted/70 leading-relaxed">{hint}</p>}
    </div>
  );
}

interface TextInputProps {
  id: string;
  name?: string;
  type?: "text" | "email" | "tel" | "date" | "number";
  placeholder?: string;
}

export function TextInput({ id, name, type = "text", placeholder }: TextInputProps) {
  return (
    <input id={id} name={name ?? id} type={type} placeholder={placeholder} className={controlBase} />
  );
}

interface TextAreaProps {
  id: string;
  name?: string;
  placeholder?: string;
  rows?: number;
}

export function TextArea({ id, name, placeholder, rows = 5 }: TextAreaProps) {
  return (
    <textarea
      id={id}
      name={name ?? id}
      placeholder={placeholder}
      rows={rows}
      className={`${controlBase} resize-y`}
    />
  );
}

interface SelectFieldProps {
  id: string;
  name?: string;
  options: string[];
  placeholder?: string;
}

export function SelectField({ id, name, options, placeholder = "Select an option" }: SelectFieldProps) {
  return (
    <select id={id} name={name ?? id} defaultValue="" className={`${controlBase} cursor-pointer`}>
      <option value="" disabled>
        {placeholder}
      </option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

interface CheckboxFieldProps {
  id: string;
  name?: string;
  label: ReactNode;
}

export function CheckboxField({ id, name, label }: CheckboxFieldProps) {
  return (
    <label htmlFor={id} className="flex items-start gap-3 cursor-pointer">
      <input
        id={id}
        name={name ?? id}
        type="checkbox"
        className="mt-0.5 h-4 w-4 flex-shrink-0 accent-t-accent cursor-pointer"
      />
      <span className="font-sans text-[13px] text-t-muted leading-relaxed">{label}</span>
    </label>
  );
}
