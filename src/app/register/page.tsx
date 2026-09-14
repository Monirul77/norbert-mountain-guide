"use client";

import FormPageShell from "@/components/forms/FormPageShell";
import { FormField, TextInput, SelectField, TextArea, CheckboxField } from "@/components/forms/Fields";
import Button from "@/components/ui/Button";
import { expeditions } from "@/data/expeditions";

const expeditionOptions = [...expeditions.map((e) => e.title), "Undecided / need advice"];
const groupSizeOptions = ["Just me", "2 people", "3–4 people", "5 or more"];
const experienceOptions = ["New to the mountains", "Some experience", "Experienced", "Very experienced"];

export default function RegisterPage() {
  return (
    <FormPageShell
      eyebrow="Registration"
      title="Reserve your place."
      subtitle="Tell me a little about you and the journey you have in mind. I read every enquiry personally and reply within a few days."
    >
      <form onSubmit={(e) => e.preventDefault()} className="grid sm:grid-cols-2 gap-6">
        <FormField label="Full name" htmlFor="name" required>
          <TextInput id="name" placeholder="Your name" />
        </FormField>

        <FormField label="Email" htmlFor="email" required>
          <TextInput id="email" type="email" placeholder="you@example.com" />
        </FormField>

        <FormField label="Phone" htmlFor="phone">
          <TextInput id="phone" type="tel" placeholder="Optional" />
        </FormField>

        <FormField label="Preferred expedition" htmlFor="expedition">
          <SelectField id="expedition" options={expeditionOptions} placeholder="Choose an expedition" />
        </FormField>

        <FormField label="Preferred dates" htmlFor="dates" hint="Approximate is fine.">
          <TextInput id="dates" placeholder="e.g. Late February 2026" />
        </FormField>

        <FormField label="Group size" htmlFor="group">
          <SelectField id="group" options={groupSizeOptions} placeholder="Select group size" />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label="Experience level" htmlFor="experience">
            <SelectField id="experience" options={experienceOptions} placeholder="Select your level" />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label="Anything else?" htmlFor="message" hint="Goals, questions, or anything I should know.">
            <TextArea id="message" placeholder="Tell me about what you're hoping for…" />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <CheckboxField
            id="consent"
            label="I'd like Norbert to contact me about this enquiry."
          />
        </div>

        <div className="sm:col-span-2 pt-2">
          <Button variant="gold" size="lg" type="submit">
            Submit Registration
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
