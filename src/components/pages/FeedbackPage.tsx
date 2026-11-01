"use client";

import ContactAside from "@/components/forms/ContactAside";
import ContactIntentSwitcher from "@/components/forms/ContactIntentSwitcher";
import FeedbackForm from "@/components/forms/FeedbackForm";
import FormPageShell from "@/components/forms/FormPageShell";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function FeedbackPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.forms.feedback;

  return (
    <FormPageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
      before={<ContactIntentSwitcher locale={locale} dict={dict} intent="feedback" />}
      aside={<ContactAside locale={locale} dict={dict} showQuotes={false} />}
    >
      <FeedbackForm locale={locale} />
    </FormPageShell>
  );
}
