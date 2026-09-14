"use client";

import FormPageShell from "@/components/forms/FormPageShell";
import { FormField, TextInput, SelectField, TextArea, CheckboxField } from "@/components/forms/Fields";
import Button from "@/components/ui/Button";
import { expeditions } from "@/data/expeditions";

const expeditionOptions = [...expeditions.map((e) => e.title), "General feedback"];
const ratingOptions = ["Excellent", "Very good", "Good", "Fair", "Poor"];
const recommendOptions = ["Yes, definitely", "Probably", "Not sure", "No"];

export default function FeedbackPage() {
  return (
    <FormPageShell
      eyebrow="Feedback"
      title="Share your experience."
      subtitle="Your reflections help me keep improving every journey. Thank you for taking a moment to share them."
    >
      <form onSubmit={(e) => e.preventDefault()} className="grid sm:grid-cols-2 gap-6">
        <FormField label="Name" htmlFor="name">
          <TextInput id="name" placeholder="Your name (optional)" />
        </FormField>

        <FormField label="Email" htmlFor="email">
          <TextInput id="email" type="email" placeholder="Optional" />
        </FormField>

        <FormField label="Which expedition?" htmlFor="expedition">
          <SelectField id="expedition" options={expeditionOptions} placeholder="Select an expedition" />
        </FormField>

        <FormField label="Overall experience" htmlFor="rating">
          <SelectField id="rating" options={ratingOptions} placeholder="Select a rating" />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label="What went well?" htmlFor="positives">
            <TextArea id="positives" placeholder="The moments that stayed with you…" />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label="What could be better?" htmlFor="improvements">
            <TextArea id="improvements" placeholder="Anything I could improve…" />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label="Would you recommend a trip with Norbert?" htmlFor="recommend">
            <SelectField id="recommend" options={recommendOptions} placeholder="Select an answer" />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <CheckboxField
            id="testimonial"
            label="You may share my feedback as an anonymous testimonial."
          />
        </div>

        <div className="sm:col-span-2 pt-2">
          <Button variant="gold" size="lg" type="submit">
            Send Feedback
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
