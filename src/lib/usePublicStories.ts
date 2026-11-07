"use client";

import { useEffect, useState } from "react";
import type { JournalPost } from "@/types";
import type { Locale } from "@/i18n/config";
import { getPublicStories } from "@/lib/content";

export function usePublicStories(locale: Locale, fallback: JournalPost[]) {
  const [posts, setPosts] = useState(fallback);

  useEffect(() => {
    let active = true;
    getPublicStories(locale)
      .then((publishedStories) => {
        if (active) setPosts(publishedStories);
      })
      .catch((error: unknown) => {
        console.error("Could not load published stories from the content API.", error);
      });

    return () => {
      active = false;
    };
  }, [locale]);

  return posts;
}
