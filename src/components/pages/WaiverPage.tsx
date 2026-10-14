"use client";

import FormPageShell from "@/components/forms/FormPageShell";
import { FormField, TextInput, TextArea, CheckboxField, AntiSpamFields } from "@/components/forms/Fields";
import FormStatus from "@/components/forms/FormStatus";
import Button from "@/components/ui/Button";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function WaiverPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.forms.waiver;

  const { status, message, isSubmitting, handleSubmit, fieldError } = useFormSubmit(
    "/api/v1/waivers",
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

        <FormField label={t.dob} htmlFor="dob" error={fieldError("dob")}>
          <TextInput id="dob" type="date" error={fieldError("dob")} />
        </FormField>

        <FormField label={t.emergencyName} htmlFor="ec-name" required error={fieldError("ec-name")}>
          <TextInput id="ec-name" placeholder={t.emergencyNamePlaceholder} error={fieldError("ec-name")} />
        </FormField>

        <FormField
          label={t.emergencyPhone}
          htmlFor="ec-phone"
          required
          error={fieldError("ec-phone")}
        >
          <TextInput id="ec-phone" type="tel" placeholder={t.emergencyPhonePlaceholder} error={fieldError("ec-phone")} />
        </FormField>

        <div className="sm:col-span-2">
          <FormField
            label={t.medical}
            htmlFor="medical"
            hint={t.medicalHint}
            error={fieldError("medical")}
          >
            <TextArea
              id="medical"
              placeholder={t.medicalPlaceholder}
              rows={4}
              error={fieldError("medical")}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          {/* A checkbox group has no single control to label, so this FormField
              intentionally has no htmlFor — each box carries its own label.
              All four are required: the backend rejects the waiver unless every
              acknowledgement is ticked (validateWaiverBusinessRules). The ids
              stay `ack-0`…`ack-3` in every language, so the payload does not
              change with the visitor's locale. */}
          <FormField
            label={t.acknowledgements}
            required
            hint={t.acknowledgementsHint}
          >
            <div className="flex flex-col gap-3 pt-1">
              {t.acknowledgementItems.map((text, i) => (
                <CheckboxField
                  key={i}
                  id={`ack-${i}`}
                  label={text}
                  error={fieldError(`ack-${i}`)}
                />
              ))}
            </div>
          </FormField>
        </div>

        {/* The backend requires this to match `name` (case- and
            whitespace-insensitive) — stated up front so a signer isn't told
            only after a rejected submission. */}
        <FormField
          label={t.signature}
          htmlFor="signature"
          required
          hint={t.signatureHint}
          error={fieldError("signature")}
        >
          <TextInput id="signature" placeholder={t.signaturePlaceholder} error={fieldError("signature")} />
        </FormField>

        <FormField label={t.date} htmlFor="date" error={fieldError("date")}>
          <TextInput id="date" type="date" error={fieldError("date")} />
        </FormField>

        <div className="sm:col-span-2 pt-2 flex flex-col gap-4">
          <FormStatus status={status} message={message} />
          <Button variant="gold" size="lg" type="submit" disabled={isSubmitting}>
            {isSubmitting ? t.signing : t.submit}
          </Button>
        </div>
      </form>
    </FormPageShell>
  );
}
