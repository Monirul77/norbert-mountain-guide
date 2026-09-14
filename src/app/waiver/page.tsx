"use client";

import FormPageShell from "@/components/forms/FormPageShell";
import { FormField, TextInput, TextArea, CheckboxField } from "@/components/forms/Fields";
import Button from "@/components/ui/Button";

const acknowledgements = [
  "I understand that mountaineering and ski touring carry inherent risks, including injury.",
  "I agree to follow the guide's instructions and decisions at all times.",
  "I confirm I hold valid travel and mountain-rescue insurance for the trip.",
  "I have declared any relevant medical conditions above.",
];

export default function WaiverPage() {
  return (
    <FormPageShell
      eyebrow="Waiver"
      title="Acknowledgement of risk."
      subtitle="A clear understanding of risk keeps everyone safe in the mountains. Please read and complete the acknowledgement below before your trip."
    >
      <form onSubmit={(e) => e.preventDefault()} className="grid sm:grid-cols-2 gap-6">
        <FormField label="Participant full name" htmlFor="name" required>
          <TextInput id="name" placeholder="Full legal name" />
        </FormField>

        <FormField label="Date of birth" htmlFor="dob">
          <TextInput id="dob" type="date" />
        </FormField>

        <FormField label="Emergency contact name" htmlFor="ec-name" required>
          <TextInput id="ec-name" placeholder="Contact name" />
        </FormField>

        <FormField label="Emergency contact phone" htmlFor="ec-phone" required>
          <TextInput id="ec-phone" type="tel" placeholder="Contact phone" />
        </FormField>

        <div className="sm:col-span-2">
          <FormField
            label="Medical conditions"
            htmlFor="medical"
            hint="Allergies, medication, injuries — anything relevant to your safety."
          >
            <TextArea id="medical" placeholder="Leave blank if none apply." rows={4} />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label="Acknowledgements" htmlFor="acknowledgements">
            <div className="flex flex-col gap-3 pt-1">
              {acknowledgements.map((text, i) => (
                <CheckboxField key={i} id={`ack-${i}`} label={text} />
              ))}
            </div>
          </FormField>
        </div>

        <FormField label="Signature (type full name)" htmlFor="signature" required>
          <TextInput id="signature" placeholder="Type your full name" />
        </FormField>

        <FormField label="Date" htmlFor="date">
          <TextInput id="date" type="date" />
        </FormField>

        <div className="sm:col-span-2 pt-2">
          <Button variant="gold" size="lg" type="submit">
            Sign Waiver
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
