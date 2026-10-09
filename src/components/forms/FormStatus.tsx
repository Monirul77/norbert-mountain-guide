"use client";

import { CheckCircle2, AlertCircle } from "lucide-react";
import type { SubmitStatus } from "@/hooks/useFormSubmit";

interface FormStatusProps {
  status: SubmitStatus;
  message?: string;
}

/** Renders the outcome of a form submission. Renders nothing while idle or submitting. */
export default function FormStatus({ status, message }: FormStatusProps) {
  if (status === "idle" || status === "submitting") return null;

  const isSuccess = status === "success";

  return (
    <div
      role="status"
      className={`flex items-start gap-3 border px-4 py-3 font-sans text-[13px] leading-relaxed ${
        isSuccess
          ? "border-t-accent/50 text-t-accent bg-t-accent/5"
          : "border-red-400/50 text-red-400 bg-red-400/5"
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" />
      ) : (
        <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
}
