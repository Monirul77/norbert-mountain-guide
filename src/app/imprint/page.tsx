import PageShell from "@/components/layout/PageShell";

export const metadata = {
  title: "Imprint — Norbert Mountain Guide",
};

export default function ImprintPage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Imprint"
      subtitle="Legal information and contact details."
    >
      <div className="flex flex-col gap-4 font-sans text-t-text/85 text-[14px] leading-[1.9]">
        <p className="text-t-muted text-[12px] italic">
          Placeholder content — the final imprint details will be provided by the
          client and published here.
        </p>
        <p>
          Norbert — IFMGA Mountain Guide
          <br />
          Based in the Alps. Guiding worldwide.
        </p>
        <p>
          Full business name, registered address, VAT identification and
          professional supervisory authority will be listed here before launch.
        </p>
      </div>
    </PageShell>
  );
}
