import PageShell from "@/components/layout/PageShell";
import ExpeditionCard from "@/components/ui/ExpeditionCard";
import { expeditions } from "@/data/expeditions";

export const metadata = {
  title: "Expeditions — Norbert Mountain Guide",
  description: "Guided ski touring and mountaineering expeditions across the Alps, Norway and beyond.",
};

export default function ExpeditionsPage() {
  return (
    <PageShell
      eyebrow="Expeditions"
      title="Journeys with purpose."
      subtitle="A growing collection of guided journeys. More expeditions and full trip details will be added here — for now, these are a taste of where we go."
      containerClass="max-w-[1100px]"
    >
      <div className="flex flex-wrap gap-4">
        {expeditions.map((expedition) => (
          <ExpeditionCard key={expedition.id} expedition={expedition} />
        ))}
      </div>
    </PageShell>
  );
}
