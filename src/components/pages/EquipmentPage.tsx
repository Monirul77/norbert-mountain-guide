import PageShell from "@/components/layout/PageShell";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { getEquipmentList, getEquipmentTableRows, type EquipmentTableRow } from "@/data/equipment";

/** A single ●/x/— cell in the comparison table. */
function MarkerCell({ value }: { value: EquipmentTableRow["skiTour"] }) {
  if (value === "mandatory") {
    return <span className="text-t-accent font-medium" aria-label="mandatory">●</span>;
  }
  if (value === "recommended") {
    return <span className="text-t-muted font-medium" aria-label="recommended">×</span>;
  }
  return <span className="text-t-muted/40" aria-hidden="true">—</span>;
}

export default function EquipmentPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.pages.equipment;
  const list = getEquipmentList(locale);
  const rows = getEquipmentTableRows(locale);

  return (
    <PageShell
      locale={locale}
      dict={dict}
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
      containerClass="max-w-[820px]"
    >
      <div className="flex flex-col gap-10 font-sans text-t-text/80 text-[13.5px] leading-[1.85]">
        <div>
          <h2 className="font-serif text-t-text text-[20px] font-medium mb-1">{list.title}</h2>
          <p className="text-t-muted text-[12.5px] mb-6">{list.subtitle}</p>

          {/* Comparison table — horizontally scrollable on narrow screens so the
              four columns never force the page itself to scroll sideways. */}
          <div className="overflow-x-auto border border-t-border">
            <table className="w-full min-w-[520px] border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-t-card text-left">
                  <th className="p-3 font-sans font-medium text-t-text">{list.columns.item}</th>
                  <th className="p-3 font-sans font-medium text-t-text text-center">
                    {list.columns.skiTour}
                  </th>
                  <th className="p-3 font-sans font-medium text-t-text text-center">
                    {list.columns.skiMountaineeringTour}
                  </th>
                  <th className="p-3 font-sans font-medium text-t-text">{list.columns.note}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.item} className="border-t border-t-border">
                    <td className="p-3 text-t-text/80">{row.item}</td>
                    <td className="p-3 text-center">
                      <MarkerCell value={row.skiTour} />
                    </td>
                    <td className="p-3 text-center">
                      <MarkerCell value={row.skiMountaineeringTour} />
                    </td>
                    <td className="p-3 text-t-muted">{row.note ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Legend */}
          <p className="text-t-muted text-[11.5px] mt-3 flex flex-wrap gap-x-6 gap-y-1">
            <span>
              <span className="text-t-accent font-medium">●</span> {list.legend.mandatory}
            </span>
            <span>
              <span className="text-t-muted font-medium">×</span> {list.legend.recommended}
            </span>
          </p>

          <p className="mt-5">{list.protectiveEquipmentNote}</p>
        </div>

        {list.categories.map((category) => (
          <section key={category.id}>
            <h3 className="font-serif text-t-text text-[15px] font-medium mb-2">
              {category.heading}
            </h3>
            <ul className="list-disc pl-5 flex flex-col gap-1">
              {category.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        ))}

        <p className="text-t-muted text-[11px] italic pt-4 border-t border-t-border">
          {list.attribution}
        </p>
      </div>
    </PageShell>
  );
}
