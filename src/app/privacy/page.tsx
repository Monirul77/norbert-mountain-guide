import PageShell from "@/components/layout/PageShell";

export const metadata = {
  title: "Privacy Policy — Norbert Mountain Guide",
};

export default function PrivacyPage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Privacy Policy"
      subtitle="How your information is handled."
    >
      <div className="flex flex-col gap-4 font-sans text-t-text/85 text-[14px] leading-[1.9]">
        <p className="text-t-muted text-[12px] italic">
          Placeholder content — the final privacy policy will be provided by the
          client and published here.
        </p>
        <p>
          Any details you share through the forms on this site are used solely to
          respond to your enquiry and to plan your trip. They are never sold or
          shared with third parties.
        </p>
        <p>
          The full policy — covering data storage, retention, cookies and your
          rights — will be added to this page before launch.
        </p>
      </div>
    </PageShell>
  );
}
