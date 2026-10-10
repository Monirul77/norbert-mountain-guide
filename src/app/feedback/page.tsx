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

const expeditionOptions = [...expeditions.map(expeditionOptionLabel), "General feedback"];
const ratingOptions = ["Excellent", "Very good", "Good", "Fair", "Poor"];
const recommendOptions = ["Yes, definitely", "Probably", "Not sure", "No"];

export default function FeedbackPage() {
  const { status, message, isSubmitting, handleSubmit, fieldError } = useFormSubmit("/api/v1/feedback");

  return (
    <FormPageShell
      eyebrow="Feedback"
      title="Share your experience."
      subtitle="Your reflections help me keep improving every journey. Thank you for taking a moment to share them."
    >
      <form onSubmit={handleSubmit} noValidate className="grid sm:grid-cols-2 gap-6">
        <AntiSpamFields />

        <FormField label="Name" htmlFor="name" error={fieldError("name")}>
          <TextInput id="name" placeholder="Your name (optional)" error={fieldError("name")} />
        </FormField>

        <FormField label="Email" htmlFor="email" error={fieldError("email")}>
          <TextInput id="email" type="email" placeholder="Optional" error={fieldError("email")} />
        </FormField>

        <FormField label="Which expedition?" htmlFor="expedition" error={fieldError("expedition")}>
          <SelectField
            id="expedition"
            options={expeditionOptions}
            placeholder="Select an expedition"
            error={fieldError("expedition")}
          />
        </FormField>

        <FormField label="Overall experience" htmlFor="rating" error={fieldError("rating")}>
          <SelectField
            id="rating"
            options={ratingOptions}
            placeholder="Select a rating"
            error={fieldError("rating")}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label="What went well?" htmlFor="positives" error={fieldError("positives")}>
            <TextArea id="positives" placeholder="The moments that stayed with you…" error={fieldError("positives")} />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label="What could be better?" htmlFor="improvements" error={fieldError("improvements")}>
            <TextArea
              id="improvements"
              placeholder="Anything I could improve…"
              error={fieldError("improvements")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField
            label="Would you recommend a trip with Norbert?"
            htmlFor="recommend"
            error={fieldError("recommend")}
          >
            <SelectField
              id="recommend"
              options={recommendOptions}
              placeholder="Select an answer"
              error={fieldError("recommend")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <CheckboxField
            id="testimonial"
            label="You may share my feedback as an anonymous testimonial."
          />
        </div>

        <div className="sm:col-span-2 pt-2 flex flex-col gap-4">
          <FormStatus status={status} message={message} />
          <Button variant="gold" size="lg" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending…" : "Send Feedback"}
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
