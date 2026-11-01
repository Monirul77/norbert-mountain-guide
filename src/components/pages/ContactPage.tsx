"use client";

import { useState } from "react";
import ContactAside from "@/components/forms/ContactAside";
import ContactIntentSwitcher, {
  type ContactIntent,
} from "@/components/forms/ContactIntentSwitcher";
import EnquiryForm from "@/components/forms/EnquiryForm";
import FeedbackForm from "@/components/forms/FeedbackForm";
import FormPageShell from "@/components/forms/FormPageShell";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function ContactPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.forms.contact;
  const [intent, setIntent] = useState<ContactIntent>("enquiry");

  return (
    <FormPageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
      before={
        <ContactIntentSwitcher
          locale={locale}
          dict={dict}
          intent={intent}
          onIntentChange={setIntent}
        />
      }
      aside={<ContactAside locale={locale} dict={dict} showQuotes={intent === "enquiry"} />}
    >
      {intent === "enquiry" ? (
        <EnquiryForm key="enquiry" locale={locale} />
      ) : (
        <FeedbackForm key="feedback" locale={locale} />
      )}
    </FormPageShell>
  );
}
