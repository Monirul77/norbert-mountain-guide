import Image from "next/image";
import Link from "next/link";
import type { JournalPost } from "@/types";
import { format, type Dictionary } from "@/i18n";

interface JournalCardProps {
  post: JournalPost;
  dict: Dictionary;
  href: string;
}

export default function JournalCard({ post, dict, href }: JournalCardProps) {
  return (
    <Link href={href} className="journal-card flex-shrink-0 w-[248px] bg-t-card overflow-hidden cursor-pointer group shadow-sm">
      {/* Cover image, or gradient placeholder until one is supplied */}
      <div
        className={`relative h-[162px] overflow-hidden ${post.image ? "" : `bg-gradient-to-br ${post.gradient}`} transition-transform duration-500 ease-out group-hover:scale-[1.04]`}
      >
        {post.image && (
          <Image
            src={post.image}
            alt={post.alt ?? ""}
            fill
            loading="lazy"
            className="object-cover object-center"
            sizes="248px"
          />
        )}
        {/* Vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

        {/* Tag */}
        <div className="absolute bottom-3 left-4 z-10">
          <span className="bg-black/60 text-t-accent text-[8px] tracking-[0.16em] uppercase font-sans px-2.5 py-1">
            {post.tag}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <h3 className="font-serif text-[18px] font-medium text-t-text leading-snug mb-2.5 group-hover:text-t-accent transition-colors duration-300">
          {post.title}
        </h3>
        <p className="text-t-muted text-[12.5px] font-sans leading-relaxed mb-4">
          {post.excerpt}
        </p>
        <p className="text-t-muted text-[10.5px] font-sans tracking-wide">
          {post.date} &bull; {format(dict.journal.readTime, { minutes: post.readTime })}
        </p>
      </div>
    </Link>
  );
}
