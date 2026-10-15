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
import { expeditionOptionValues } from "@/data/expeditions";
import { getDictionary, type SelectOption } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function RegisterPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.forms.register;

  // The expedition names are the same in both languages, so value and label
  // match; only the trailing "undecided" entry is translated.
  const expeditionOptions: SelectOption[] = [
    ...expeditionOptionValues().map((value) => ({ value, label: value })),
    { value: "Undecided / need advice", label: t.expeditionUndecided },
  ];

  const { status, message, isSubmitting, handleSubmit, fieldError } = useFormSubmit(
    "/api/v1/registrations",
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

        <FormField label={t.phone} htmlFor="phone" error={fieldError("phone")}>
          <TextInput id="phone" type="tel" placeholder={t.phonePlaceholder} error={fieldError("phone")} />
        </FormField>

        <FormField label={t.expedition} htmlFor="expedition" error={fieldError("expedition")}>
          <SelectField
            id="expedition"
            options={expeditionOptions}
            placeholder={t.expeditionPlaceholder}
            error={fieldError("expedition")}
          />
        </FormField>

        <FormField label={t.dates} htmlFor="dates" hint={t.datesHint} error={fieldError("dates")}>
          <TextInput id="dates" placeholder={t.datesPlaceholder} error={fieldError("dates")} />
        </FormField>

        <FormField label={t.group} htmlFor="group" error={fieldError("group")}>
          <SelectField
            id="group"
            options={t.groupOptions}
            placeholder={t.groupPlaceholder}
            error={fieldError("group")}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label={t.experience} htmlFor="experience" error={fieldError("experience")}>
            <SelectField
              id="experience"
              options={t.experienceOptions}
              placeholder={t.experiencePlaceholder}
              error={fieldError("experience")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField
            label={t.message}
            htmlFor="message"
            hint={t.messageHint}
            error={fieldError("message")}
          >
            <TextArea id="message" placeholder={t.messagePlaceholder} error={fieldError("message")} />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <CheckboxField id="consent" label={t.consent} />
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
