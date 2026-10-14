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

export default function FeedbackPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.forms.feedback;

  const expeditionOptions: SelectOption[] = [
    ...expeditionOptionValues().map((value) => ({ value, label: value })),
    { value: "General feedback", label: t.expeditionGeneral },
  ];

  const { status, message, isSubmitting, handleSubmit, fieldError } = useFormSubmit(
    "/api/v1/feedback",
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

        <FormField label={t.name} htmlFor="name" error={fieldError("name")}>
          <TextInput id="name" placeholder={t.namePlaceholder} error={fieldError("name")} />
        </FormField>

        <FormField label={t.email} htmlFor="email" error={fieldError("email")}>
          <TextInput id="email" type="email" placeholder={t.emailPlaceholder} error={fieldError("email")} />
        </FormField>

        <FormField label={t.expedition} htmlFor="expedition" error={fieldError("expedition")}>
          <SelectField
            id="expedition"
            options={expeditionOptions}
            placeholder={t.expeditionPlaceholder}
            error={fieldError("expedition")}
          />
        </FormField>

        <FormField label={t.rating} htmlFor="rating" error={fieldError("rating")}>
          <SelectField
            id="rating"
            options={t.ratingOptions}
            placeholder={t.ratingPlaceholder}
            error={fieldError("rating")}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label={t.positives} htmlFor="positives" error={fieldError("positives")}>
            <TextArea id="positives" placeholder={t.positivesPlaceholder} error={fieldError("positives")} />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField label={t.improvements} htmlFor="improvements" error={fieldError("improvements")}>
            <TextArea
              id="improvements"
              placeholder={t.improvementsPlaceholder}
              error={fieldError("improvements")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField
            label={t.recommend}
            htmlFor="recommend"
            error={fieldError("recommend")}
          >
            <SelectField
              id="recommend"
              options={t.recommendOptions}
              placeholder={t.recommendPlaceholder}
              error={fieldError("recommend")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <CheckboxField id="testimonial" label={t.testimonial} />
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
