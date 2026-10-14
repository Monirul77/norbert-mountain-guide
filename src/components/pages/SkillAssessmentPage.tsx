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
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function SkillAssessmentPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.forms.skill;

  const { status, message, isSubmitting, handleSubmit, fieldError } = useFormSubmit(
    "/api/v1/skill-assessments",
    dict.forms.shared,
  );

  return (
    <FormPageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
    >
      <form onSubmit={handleSubmit} noValidate className="grid sm:grid-cols-2 gap-6">
        <AntiSpamFields label={dict.forms.shared.honeypotLabel} />

        <FormField label={t.name} htmlFor="name" required error={fieldError("name")}>
          <TextInput id="name" placeholder={t.namePlaceholder} error={fieldError("name")} />
        </FormField>

        <FormField label={t.email} htmlFor="email" required error={fieldError("email")}>
          <TextInput id="email" type="email" placeholder={t.emailPlaceholder} error={fieldError("email")} />
        </FormField>

        <FormField label={t.ability} htmlFor="ability" error={fieldError("ability")}>
          <SelectField
            id="ability"
            options={t.abilityOptions}
            placeholder={t.abilityPlaceholder}
            error={fieldError("ability")}
          />
        </FormField>

        <FormField label={t.years} htmlFor="years" error={fieldError("years")}>
          <SelectField
            id="years"
            options={t.yearsOptions}
            placeholder={t.yearsPlaceholder}
            error={fieldError("years")}
          />
        </FormField>

        <FormField label={t.avalanche} htmlFor="avalanche" error={fieldError("avalanche")}>
          <SelectField
            id="avalanche"
            options={t.avalancheOptions}
            placeholder={t.avalanchePlaceholder}
            error={fieldError("avalanche")}
          />
        </FormField>

        <FormField
          label={t.elevation}
          htmlFor="elevation"
          error={fieldError("elevation")}
        >
          <SelectField
            id="elevation"
            options={t.elevationOptions}
            placeholder={t.elevationPlaceholder}
            error={fieldError("elevation")}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label={t.fitness} htmlFor="fitness" error={fieldError("fitness")}>
            <SelectField
              id="fitness"
              options={t.fitnessOptions}
              placeholder={t.fitnessPlaceholder}
              error={fieldError("fitness")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          {/* A checkbox group has no single control to label, so this FormField
              intentionally has no htmlFor — each box carries its own label.
              The ids stay `skill-0`…`skill-4` in every language. */}
          <FormField label={t.technicalSkills} hint={t.technicalSkillsHint}>
            <div className="flex flex-col gap-3 pt-1">
              {t.technicalSkillItems.map((skill, i) => (
                <CheckboxField key={skill} id={`skill-${i}`} label={skill} />
              ))}
            </div>
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label={t.notes} htmlFor="notes" error={fieldError("notes")}>
            <TextArea id="notes" placeholder={t.notesPlaceholder} error={fieldError("notes")} />
          </FormField>
        </div>

        <div className="sm:col-span-2 pt-2 flex flex-col gap-4">
          <FormStatus status={status} message={message} />
          <Button variant="gold" size="lg" type="submit" disabled={isSubmitting}>
            {isSubmitting ? dict.forms.shared.sending : t.submit}
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
