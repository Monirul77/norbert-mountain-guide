"use client";

import { useState } from "react";

import ListView from "@/components/admin/ListView";
import { Flag, Truncated, type Column } from "@/components/admin/DataTable";
import { Field, Prose, Section } from "@/components/admin/DetailPanel";
import EmailStatusField from "@/components/admin/EmailStatusField";
import { formatDateTime } from "@/lib/admin/formatDate";
import { ApiError } from "@/lib/api";
import {
  setTestimonialPublished,
  type FeedbackDetail,
  type FeedbackListItem,
} from "@/lib/admin/adminApi";

const RATINGS = ["Excellent", "Very good", "Good", "Fair", "Poor"];

const columns: Column<FeedbackListItem>[] = [
  {
    key: "createdAt",
    header: "Received",
    width: "11rem",
    render: (row) => formatDateTime(row.createdAt),
  },
  { key: "name", header: "Name", render: (row) => <Truncated value={row.name} /> },
  { key: "rating", header: "Rating", render: (row) => <Truncated value={row.rating} /> },
  {
    key: "recommend",
    header: "Recommends",
    render: (row) => <Truncated value={row.recommend} />,
  },
  {
    key: "consent",
    header: "Consent",
    width: "7rem",
    render: (row) => <Flag on={row.testimonialConsent} />,
  },
  {
    key: "published",
    header: "Published",
    width: "8rem",
    render: (row) => <Flag on={row.published} label={row.published ? "Live" : "Not live"} />,
  },
];

/**
 * The portal's only write.
 *
 * The consent rule is enforced in the backend, which answers 422 for a
 * testimonial that was never offered for publication; the button is disabled
 * here as a courtesy, not as the control. Unpublishing is always allowed —
 * a record that somehow went live without consent has to be removable.
 */
function PublishControl({ detail, onChanged }: { detail: FeedbackDetail; onChanged: () => void }) {
  const [published, setPublished] = useState(detail.published);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const blocked = !published && !detail.testimonialConsent;

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      const result = await setTestimonialPublished(detail.id, !published);
      setPublished(result.published);
      onChanged();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "That change did not go through.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6 border border-t-border bg-t-bg-alt px-4 py-4">
      <p className="font-sans text-[10px] tracking-[0.2em] uppercase text-t-accent">
        Testimonial
      </p>
      <p className="mt-2 font-sans text-[12.5px] leading-relaxed text-t-muted">
        {blocked
          ? "This feedback was not submitted with permission to publish it as a testimonial."
          : published
            ? "This testimonial is live on the public site."
            : "Consented, and not yet live."}
      </p>

      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy || blocked}
        className="mt-3 inline-flex items-center gap-2 border border-t-accent px-5 py-2.5 font-sans text-[11px] tracking-widest uppercase text-t-accent transition-all duration-300 hover:bg-t-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? "Saving…" : published ? "Unpublish" : "Publish"}
      </button>

      {error && <p className="mt-3 font-sans text-[12px] text-red-400">{error}</p>}
    </div>
  );
}

export default function FeedbackView() {
  return (
    <ListView<FeedbackListItem, FeedbackDetail>
      resource="feedback"
      title="Feedback"
      blurb="Post-expedition feedback, and the queue of consented testimonials waiting to go live."
      columns={columns}
      defaultSort="createdAt"
      sorts={[
        { value: "createdAt", label: "Received" },
        { value: "name", label: "Name" },
        { value: "rating", label: "Rating" },
        { value: "published", label: "Published" },
      ]}
      searchHint="Name, email or expedition"
      filters={[
        {
          key: "rating",
          label: "Rating",
          options: RATINGS.map((value) => ({ value, label: value })),
        },
        {
          key: "testimonialConsent",
          label: "Consent",
          options: [
            { value: "true", label: "Given" },
            { value: "false", label: "Not given" },
          ],
        },
        {
          key: "published",
          label: "Published",
          options: [
            { value: "true", label: "Live" },
            { value: "false", label: "Not live" },
          ],
        },
      ]}
      emptyTitle="No feedback matches this view."
      emptyHint="Clear the filters, or widen the date range."
      detailTitle={(detail) => detail.name ?? "Feedback"}
      renderDetail={(detail, reloadList) => (
        <>
          <PublishControl detail={detail} onChanged={reloadList} />

          <Section title="Submission">
            <Field label="Received">{formatDateTime(detail.createdAt)}</Field>
            <Field label="Name">{detail.name}</Field>
            <Field label="Email">
              {detail.email && <a href={`mailto:${detail.email}`}>{detail.email}</a>}
            </Field>
            <Field label="Expedition">{detail.expedition}</Field>
            <Field label="Rating">{detail.rating}</Field>
            <Field label="Recommends">{detail.recommend}</Field>
            <Field label="Consent">
              <Flag on={detail.testimonialConsent} />
            </Field>
          </Section>

          <Section title="What went well">
            <Prose value={detail.positives} />
          </Section>

          <Section title="What could be better">
            <Prose value={detail.improvements} />
          </Section>

          <EmailStatusField status={detail.emailStatus} origin={detail.origin} />
        </>
      )}
    />
  );
}
