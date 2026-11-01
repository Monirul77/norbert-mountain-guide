"use client";

import ContactAside from "@/components/forms/ContactAside";
import ContactIntentSwitcher from "@/components/forms/ContactIntentSwitcher";
import EnquiryForm from "@/components/forms/EnquiryForm";
import FormPageShell from "@/components/forms/FormPageShell";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function RegisterPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.forms.register;

  return (
    <FormPageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
      before={<ContactIntentSwitcher locale={locale} dict={dict} intent="enquiry" />}
      aside={<ContactAside locale={locale} dict={dict} />}
    >
      <EnquiryForm locale={locale} />
    </FormPageShell>
  );
}
