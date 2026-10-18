import { Suspense } from "react";

import FeedbackView from "@/components/admin/views/FeedbackView";

/*
 * The Suspense boundary is required, not stylistic. These pages are
 * prerendered by `output: "export"`, and a client component that calls
 * `useSearchParams` — which is how the selected record is addressed — must
 * sit under one or the production build fails with "Missing Suspense
 * boundary with useSearchParams".
 */
export default function AdminFeedbackPage() {
  return (
    <Suspense fallback={<Loading />}>
      <FeedbackView />
    </Suspense>
  );
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-t-bg">
      <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-t-muted">
        Loading feedback…
      </p>
    </div>
  );
}
