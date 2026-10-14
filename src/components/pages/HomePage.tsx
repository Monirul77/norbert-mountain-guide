import Navbar              from "@/components/layout/Navbar";
import Footer              from "@/components/layout/Footer";
import Hero                from "@/components/sections/Hero";
import QuoteBanner         from "@/components/sections/QuoteBanner";
import Expeditions         from "@/components/sections/Expeditions";
import Philosophy          from "@/components/sections/Philosophy";
import GuideCredentials    from "@/components/sections/GuideCredentials";
import GuideInformation    from "@/components/sections/GuideInformation";
import Journal             from "@/components/sections/Journal";
import MountainConditions  from "@/components/sections/MountainConditions";
import UsefulResources     from "@/components/sections/UsefulResources";
import TrustedPartners     from "@/components/sections/TrustedPartners";
import FAQ                 from "@/components/sections/FAQ";
import CTA                 from "@/components/sections/CTA";

import { getExpeditions }    from "@/data/expeditions";
import { getJournalPosts }   from "@/data/journal";
import { getValues }         from "@/data/values";
import { getConditionSites } from "@/data/conditions";
import { getResources }      from "@/data/resources";
import { getPartners }       from "@/data/partners";
import { getCredentials }    from "@/data/credentials";
import { getGuideInfoItems, getDifficultyLevels } from "@/data/guideInfo";
import { getFaqItems }       from "@/data/faq";

import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

/**
 * The homepage, in one language.
 *
 * Both `app/(en)/page.tsx` and `app/(de)/de/page.tsx` render this with their
 * own locale, so the two languages can never drift apart structurally — only
 * the strings differ.
 */
export default function HomePage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);

  return (
    <main>
      <Navbar locale={locale} dict={dict} />
      <Hero dict={dict} />
      <QuoteBanner dict={dict} />
      <Expeditions expeditions={getExpeditions(locale)} locale={locale} dict={dict} />
      <Philosophy values={getValues(locale)} dict={dict} />
      <GuideCredentials credentials={getCredentials(locale)} dict={dict} />
      <GuideInformation
        items={getGuideInfoItems(locale)}
        difficulty={getDifficultyLevels(locale)}
        locale={locale}
        dict={dict}
      />
      <Journal posts={getJournalPosts(locale)} locale={locale} dict={dict} />
      <MountainConditions
        sites={getConditionSites(locale)}
        locale={locale}
        t={dict.conditions}
        mapText={dict.map}
      />
      <UsefulResources resources={getResources(locale)} dict={dict} />
      <TrustedPartners partners={getPartners(locale)} dict={dict} />
      <FAQ items={getFaqItems(locale)} t={dict.faq} />
      <CTA locale={locale} dict={dict} />
      <Footer locale={locale} dict={dict} />
    </main>
  );
}
