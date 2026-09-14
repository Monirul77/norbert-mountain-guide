"use client";

import FormPageShell from "@/components/forms/FormPageShell";
import { FormField, TextInput, SelectField, TextArea, CheckboxField } from "@/components/forms/Fields";
import Button from "@/components/ui/Button";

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
  return (
    <FormPageShell
      eyebrow="Skill Assessment"
      title="Find the right trip."
      subtitle="A short self-assessment helps me match you to the right expedition and prepare properly. There are no wrong answers — honesty keeps everyone safe."
    >
      <form onSubmit={(e) => e.preventDefault()} className="grid sm:grid-cols-2 gap-6">
        <FormField label="Full name" htmlFor="name" required>
          <TextInput id="name" placeholder="Your name" />
        </FormField>

        <FormField label="Email" htmlFor="email" required>
          <TextInput id="email" type="email" placeholder="you@example.com" />
        </FormField>

        <FormField label="Skiing / mountaineering ability" htmlFor="ability">
          <SelectField id="ability" options={abilityOptions} placeholder="Select your ability" />
        </FormField>

        <FormField label="Years of experience" htmlFor="years">
          <SelectField id="years" options={yearsOptions} placeholder="Select experience" />
        </FormField>

        <FormField label="Avalanche training" htmlFor="avalanche">
          <SelectField id="avalanche" options={avalancheOptions} placeholder="Select level" />
        </FormField>

        <FormField label="Comfortable daily elevation gain" htmlFor="elevation">
          <SelectField id="elevation" options={elevationOptions} placeholder="Select range" />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label="Current fitness" htmlFor="fitness">
            <SelectField id="fitness" options={fitnessOptions} placeholder="Select your fitness" />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label="Technical skills" htmlFor="skills" hint="Tick everything you're comfortable with.">
            <div className="flex flex-col gap-3 pt-1">
              {technicalSkills.map((skill, i) => (
                <CheckboxField key={skill} id={`skill-${i}`} label={skill} />
              ))}
            </div>
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label="Anything else about your experience?" htmlFor="notes">
            <TextArea id="notes" placeholder="Recent trips, injuries, goals…" />
          </FormField>
        </div>

        <div className="sm:col-span-2 pt-2">
          <Button variant="gold" size="lg" type="submit">
            Submit Assessment
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
