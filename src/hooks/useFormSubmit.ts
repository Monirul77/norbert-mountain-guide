"use client";

import { useCallback, useState, type FormEvent } from "react";
import { ApiError, postForm, type ApiSuccessData, type FieldErrors } from "@/lib/api";
import { formToJson } from "@/lib/formData";
import type { Dictionary } from "@/i18n";

export type SubmitStatus = "idle" | "submitting" | "success" | "error";

interface SubmitState {
  status: SubmitStatus;
  message?: string;
  fieldErrors?: FieldErrors;
}

/**
 * Drives a form's submission against one backend endpoint: serializes the
 * form, posts it, and tracks the result as render-friendly state. A
 * successful submission resets the (uncontrolled) form so a second visit to
 * the page starts blank again.
 *
 * `messages` carries the locale's wording for the failures this hook and the
 * API client raise themselves. A message inside an error envelope is the
 * backend's own and is shown exactly as it arrives.
 */
export function useFormSubmit(
  endpoint: string,
  messages: Dictionary["forms"]["shared"],
) {
  const [state, setState] = useState<SubmitState>({ status: "idle" });

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;

      setState({ status: "submitting" });
      try {
        const payload = formToJson(form);
        const data: ApiSuccessData = await postForm(endpoint, payload, {
          networkError: messages.networkError,
          invalidResponse: messages.invalidResponse,
        });
        setState({ status: "success", message: data.message });
        form.reset();
      } catch (error) {
        if (error instanceof ApiError) {
          setState({ status: "error", message: error.message, fieldErrors: error.fieldErrors });
        } else {
          setState({
            status: "error",
            message: messages.unknownError,
          });
        }
      }
    },
    [endpoint, messages],
  );

  const fieldError = useCallback(
    (name: string): string | undefined => state.fieldErrors?.[name]?.[0],
    [state.fieldErrors],
  );

  return {
    status: state.status,
    message: state.message,
    isSubmitting: state.status === "submitting",
    handleSubmit,
    fieldError,
  };
}
