"use client";

import FormPageShell from "@/components/forms/FormPageShell";
import { FormField, TextInput, TextArea, CheckboxField, AntiSpamFields } from "@/components/forms/Fields";
import FormStatus from "@/components/forms/FormStatus";
import Button from "@/components/ui/Button";
import { useFormSubmit } from "@/hooks/useFormSubmit";

const acknowledgements = [
  "I understand that mountaineering and ski touring carry inherent risks, including injury.",
  "I agree to follow the guide's instructions and decisions at all times.",
  "I confirm I hold valid travel and mountain-rescue insurance for the trip.",
  "I have declared any relevant medical conditions above.",
];

export default function WaiverPage() {
  const { status, message, isSubmitting, handleSubmit, fieldError } = useFormSubmit("/api/v1/waivers");

  return (
    <FormPageShell
      eyebrow="Waiver"
      title="Acknowledgement of risk."
      subtitle="A clear understanding of risk keeps everyone safe in the mountains. Please read and complete the acknowledgement below before your trip."
    >
      <form onSubmit={handleSubmit} noValidate className="grid sm:grid-cols-2 gap-6">
        <AntiSpamFields />

        <FormField label="Participant full name" htmlFor="name" required error={fieldError("name")}>
          <TextInput id="name" placeholder="Full legal name" error={fieldError("name")} />
        </FormField>

        <FormField label="Date of birth" htmlFor="dob" error={fieldError("dob")}>
          <TextInput id="dob" type="date" error={fieldError("dob")} />
        </FormField>

        <FormField label="Emergency contact name" htmlFor="ec-name" required error={fieldError("ec-name")}>
          <TextInput id="ec-name" placeholder="Contact name" error={fieldError("ec-name")} />
        </FormField>

        <FormField
          label="Emergency contact phone"
          htmlFor="ec-phone"
          required
          error={fieldError("ec-phone")}
        >
          <TextInput id="ec-phone" type="tel" placeholder="Contact phone" error={fieldError("ec-phone")} />
        </FormField>

        <div className="sm:col-span-2">
          <FormField
            label="Medical conditions"
            htmlFor="medical"
            hint="Allergies, medication, injuries — anything relevant to your safety."
            error={fieldError("medical")}
          >
            <TextArea
              id="medical"
              placeholder="Leave blank if none apply."
              rows={4}
              error={fieldError("medical")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          {/* A checkbox group has no single control to label, so this FormField
              intentionally has no htmlFor — each box carries its own label.
              All four are required: the backend rejects the waiver unless every
              acknowledgement is ticked (validateWaiverBusinessRules). */}
          <FormField
            label="Acknowledgements"
            required
            hint="Each statement must be accepted before the waiver can be signed."
          >
            <div className="flex flex-col gap-3 pt-1">
              {acknowledgements.map((text, i) => (
                <CheckboxField
                  key={i}
                  id={`ack-${i}`}
                  label={text}
                  error={fieldError(`ack-${i}`)}
                />
              ))}
            </div>
          </FormField>
        </div>

        {/* The backend requires this to match `name` (case- and
            whitespace-insensitive) — stated up front so a signer isn't told
            only after a rejected submission. */}
        <FormField
          label="Signature (type full name)"
          htmlFor="signature"
          required
          hint="Type your full name exactly as entered above."
          error={fieldError("signature")}
        >
          <TextInput id="signature" placeholder="Type your full name" error={fieldError("signature")} />
        </FormField>

        <FormField label="Date" htmlFor="date" error={fieldError("date")}>
          <TextInput id="date" type="date" error={fieldError("date")} />
        </FormField>

        <div className="sm:col-span-2 pt-2 flex flex-col gap-4">
          <FormStatus status={status} message={message} />
          <Button variant="gold" size="lg" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing…" : "Sign Waiver"}
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
