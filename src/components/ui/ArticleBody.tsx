import type { ArticleSection } from "@/types";

interface ArticleBodyProps {
  lead?: string;
  sections: ArticleSection[];
  takeaway?: string;
}

/** Shared prose block for a journal story and a journey report. */
export default function ArticleBody({ lead, sections, takeaway }: ArticleBodyProps) {
  return (
    <div className="flex flex-col">
      {lead && (
        <p className="font-serif text-t-text text-[20px] leading-[1.55] mb-10">
          {lead}
        </p>
      )}

      <div className="flex flex-col gap-10">
        {sections.map((section, index) => (
          <section key={section.heading ?? index}>
            {section.heading && (
              <h2 className="font-serif text-t-text text-[22px] font-medium leading-snug mb-4">
                {section.heading}
              </h2>
            )}
            <div className="flex flex-col gap-4">
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph.slice(0, 48)}
                  className="font-sans text-t-text/85 text-[14px] leading-[1.9]"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>

      {takeaway && (
        <p className="font-display italic text-t-accent text-[18px] leading-[1.5] mt-10 border-l-2 border-t-accent/40 pl-5">
          {takeaway}
        </p>
      )}
    </div>
  );
}
