import { Suspense } from "react";

import SkillAssessmentsView from "@/components/admin/views/SkillAssessmentsView";

/*
 * The Suspense boundary is required, not stylistic. These pages are
 * prerendered by `output: "export"`, and a client component that calls
 * `useSearchParams` — which is how the selected record is addressed — must
 * sit under one or the production build fails with "Missing Suspense
 * boundary with useSearchParams".
 */
export default function AdminSkillAssessmentsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SkillAssessmentsView />
    </Suspense>
  );
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-t-bg">
      <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-t-muted">
        Loading skill assessments…
      </p>
    </div>
  );
}
