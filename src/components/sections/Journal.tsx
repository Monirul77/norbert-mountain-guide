import Link from "next/link";
import { ArrowRight } from "lucide-react";
import JournalCard from "@/components/ui/JournalCard";
import CardScroller from "@/components/ui/CardScroller";
import type { JournalPost } from "@/types";

interface JournalProps {
  posts: JournalPost[];
}

export default function Journal({ posts }: JournalProps) {
  return (
    <section id="journal" className="bg-t-bg py-14 lg:py-20 overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-20">
          {/* Left */}
          <div className="lg:w-[260px] flex-shrink-0 flex flex-col justify-between anim-fade-left">
            <div>
              <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-5">
                Journal
              </p>
              <h2 className="font-serif font-medium text-t-text leading-[1.1] mb-5"
                  style={{ fontSize: "clamp(32px, 3vw, 46px)" }}>
                Stories from
                <br />the mountains.
              </h2>
              <p className="font-sans text-[13px] text-t-muted leading-relaxed mb-8">
                Reflections, lessons and moments that stay with me — and may
                inspire your own path.
              </p>
            </div>

            <Link
              href="/journal"
              className="inline-flex items-center gap-2 font-sans text-[11px] tracking-[0.16em] uppercase text-t-text hover:text-t-accent transition-colors duration-200 group"
            >
              Read Journal
              <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform duration-200" />
            </Link>
          </div>

          {/* Cards */}
          <CardScroller ariaLabel="Next posts" gapClassName="gap-4">
            {posts.map((post) => (
              <JournalCard key={post.id} post={post} />
            ))}
          </CardScroller>
        </div>
      </div>
    </section>
  );
}
