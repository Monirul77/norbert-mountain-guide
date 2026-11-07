import { Suspense } from "react";
import LiveJournalArticle from "@/components/pages/LiveJournalArticle";

export default function Page() {
  return (
    <Suspense fallback={<div />}>
      <LiveJournalArticle locale="en" />
    </Suspense>
  );
}
