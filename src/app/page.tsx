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

import { expeditions }  from "@/data/expeditions";
import { journalPosts } from "@/data/journal";
import { values }       from "@/data/values";
import { conditionSites } from "@/data/conditions";
import { resources }    from "@/data/resources";
import { partners }     from "@/data/partners";
import { credentials }  from "@/data/credentials";
import { guideInfoItems, difficultyLevels } from "@/data/guideInfo";
import { faqItems }     from "@/data/faq";

export default function Home() {
  return (
    <main>
      <Navbar />
      <Hero />
      <QuoteBanner />
      <Expeditions expeditions={expeditions} />
      <Philosophy values={values} />
      <GuideCredentials credentials={credentials} />
      <GuideInformation items={guideInfoItems} difficulty={difficultyLevels} />
      <Journal posts={journalPosts} />
      <MountainConditions sites={conditionSites} />
      <UsefulResources resources={resources} />
      <TrustedPartners partners={partners} />
      <FAQ items={faqItems} />
      <CTA />
      <Footer />
    </main>
  );
}
