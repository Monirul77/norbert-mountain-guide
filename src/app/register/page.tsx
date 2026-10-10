"use client";

import FormPageShell from "@/components/forms/FormPageShell";
import {
  FormField,
  TextInput,
  SelectField,
  TextArea,
  CheckboxField,
  AntiSpamFields,
} from "@/components/forms/Fields";
import FormStatus from "@/components/forms/FormStatus";
import Button from "@/components/ui/Button";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { expeditions, expeditionOptionLabel } from "@/data/expeditions";

const expeditionOptions = [...expeditions.map(expeditionOptionLabel), "Undecided / need advice"];
const groupSizeOptions = ["Just me", "2 people", "3–4 people", "5 or more"];
const experienceOptions = ["New to the mountains", "Some experience", "Experienced", "Very experienced"];

export default function RegisterPage() {
  const { status, message, isSubmitting, handleSubmit, fieldError } = useFormSubmit(
    "/api/v1/registrations",
  );

  return (
    <FormPageShell
      eyebrow="Registration"
      title="Reserve your place."
      subtitle="Tell me a little about you and the journey you have in mind. I read every enquiry personally and reply within a few days."
    >
      <form onSubmit={handleSubmit} noValidate className="grid sm:grid-cols-2 gap-6">
        <AntiSpamFields />

        <FormField label="Full name" htmlFor="name" required error={fieldError("name")}>
          <TextInput id="name" placeholder="Your name" error={fieldError("name")} />
        </FormField>

        <FormField label="Email" htmlFor="email" required error={fieldError("email")}>
          <TextInput id="email" type="email" placeholder="you@example.com" error={fieldError("email")} />
        </FormField>

        <FormField label="Phone" htmlFor="phone" error={fieldError("phone")}>
          <TextInput id="phone" type="tel" placeholder="Optional" error={fieldError("phone")} />
        </FormField>

        <FormField label="Preferred expedition" htmlFor="expedition" error={fieldError("expedition")}>
          <SelectField
            id="expedition"
            options={expeditionOptions}
            placeholder="Choose an expedition"
            error={fieldError("expedition")}
          />
        </FormField>

        <FormField label="Preferred dates" htmlFor="dates" hint="Approximate is fine." error={fieldError("dates")}>
          <TextInput id="dates" placeholder="e.g. Late February 2026" error={fieldError("dates")} />
        </FormField>

        <FormField label="Group size" htmlFor="group" error={fieldError("group")}>
          <SelectField
            id="group"
            options={groupSizeOptions}
            placeholder="Select group size"
            error={fieldError("group")}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label="Experience level" htmlFor="experience" error={fieldError("experience")}>
            <SelectField
              id="experience"
              options={experienceOptions}
              placeholder="Select your level"
              error={fieldError("experience")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField
            label="Anything else?"
            htmlFor="message"
            hint="Goals, questions, or anything I should know."
            error={fieldError("message")}
          >
            <TextArea id="message" placeholder="Tell me about what you're hoping for…" error={fieldError("message")} />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <CheckboxField
            id="consent"
            label="I'd like Norbert to contact me about this enquiry."
          />
        </div>

        <div className="sm:col-span-2 pt-2 flex flex-col gap-4">
          <FormStatus status={status} message={message} />
          <Button variant="gold" size="lg" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending…" : "Submit Registration"}
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
