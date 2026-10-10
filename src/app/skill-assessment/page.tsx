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

const abilityOptions = ["Beginner", "Intermediate", "Advanced", "Expert"];
const yearsOptions = ["Less than 1 year", "1–3 years", "3–5 years", "5–10 years", "10+ years"];
const avalancheOptions = ["None", "AST 1 / equivalent", "AST 2 / equivalent", "Professional"];
const elevationOptions = ["Up to 500 m", "500–1000 m", "1000–1500 m", "1500 m or more"];
const fitnessOptions = ["Building up", "Moderate", "Good", "Very good"];

const technicalSkills = [
  "Comfortable using crampons",
  "Ice axe self-arrest",
  "Roped glacier travel",
  "Ski touring / skinning uphill",
  "Reading avalanche terrain",
];

export default function SkillAssessmentPage() {
  const { status, message, isSubmitting, handleSubmit, fieldError } = useFormSubmit(
    "/api/v1/skill-assessments",
  );

  return (
    <FormPageShell
      eyebrow="Skill Assessment"
      title="Find the right trip."
      subtitle="A short self-assessment helps me match you to the right expedition and prepare properly. There are no wrong answers — honesty keeps everyone safe."
    >
      <form onSubmit={handleSubmit} noValidate className="grid sm:grid-cols-2 gap-6">
        <AntiSpamFields />

        <FormField label="Full name" htmlFor="name" required error={fieldError("name")}>
          <TextInput id="name" placeholder="Your name" error={fieldError("name")} />
        </FormField>

        <FormField label="Email" htmlFor="email" required error={fieldError("email")}>
          <TextInput id="email" type="email" placeholder="you@example.com" error={fieldError("email")} />
        </FormField>

        <FormField label="Skiing / mountaineering ability" htmlFor="ability" error={fieldError("ability")}>
          <SelectField
            id="ability"
            options={abilityOptions}
            placeholder="Select your ability"
            error={fieldError("ability")}
          />
        </FormField>

        <FormField label="Years of experience" htmlFor="years" error={fieldError("years")}>
          <SelectField
            id="years"
            options={yearsOptions}
            placeholder="Select experience"
            error={fieldError("years")}
          />
        </FormField>

        <FormField label="Avalanche training" htmlFor="avalanche" error={fieldError("avalanche")}>
          <SelectField
            id="avalanche"
            options={avalancheOptions}
            placeholder="Select level"
            error={fieldError("avalanche")}
          />
        </FormField>

        <FormField
          label="Comfortable daily elevation gain"
          htmlFor="elevation"
          error={fieldError("elevation")}
        >
          <SelectField
            id="elevation"
            options={elevationOptions}
            placeholder="Select range"
            error={fieldError("elevation")}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label="Current fitness" htmlFor="fitness" error={fieldError("fitness")}>
            <SelectField
              id="fitness"
              options={fitnessOptions}
              placeholder="Select your fitness"
              error={fieldError("fitness")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          {/* A checkbox group has no single control to label, so this FormField
              intentionally has no htmlFor — each box carries its own label. */}
          <FormField label="Technical skills" hint="Tick everything you're comfortable with.">
            <div className="flex flex-col gap-3 pt-1">
              {technicalSkills.map((skill, i) => (
                <CheckboxField key={skill} id={`skill-${i}`} label={skill} />
              ))}
            </div>
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label="Anything else about your experience?" htmlFor="notes" error={fieldError("notes")}>
            <TextArea id="notes" placeholder="Recent trips, injuries, goals…" error={fieldError("notes")} />
          </FormField>
        </div>

        <div className="sm:col-span-2 pt-2 flex flex-col gap-4">
          <FormStatus status={status} message={message} />
          <Button variant="gold" size="lg" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending…" : "Submit Assessment"}
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
