"use client";

import { Field, Section } from "@/components/admin/DetailPanel";
import { formatDateTime } from "@/lib/admin/formatDate";
import type { EmailStatus, Origin } from "@/lib/admin/adminApi";

interface EmailStatusFieldProps {
  status: EmailStatus;
  /**
   * The submitter's IP and user agent. Personal data, which is why the
   * backend returns it on detail endpoints only and never across the rows of
   * a list — so it is rendered here, once, rather than in a column.
   */
  origin?: Origin;
}

/**
 * The delivery outcome every submission carries, shown identically on all
 * four record types. An email failure never fails a submission (the record is
 * written first), so this is the only place the failure is visible at all.
 */
export default function EmailStatusField({ status, origin }: EmailStatusFieldProps) {
  return (
    <>
      <Section title="Email">
        <Field label="Guide notified">{formatDateTime(status.notificationSentAt)}</Field>
        <Field label="Autoresponse">{formatDateTime(status.autoresponseSentAt)}</Field>
        <Field label="Error">
          {status.emailError ? (
            <span className="text-red-400">{status.emailError}</span>
          ) : null}
        </Field>
      </Section>

      {origin && (
        <Section title="Origin">
          <Field label="IP address">{origin.submissionIp}</Field>
          <Field label="User agent">
            {origin.userAgent && (
              <span className="break-all font-mono text-[11px]">{origin.userAgent}</span>
            )}
          </Field>
        </Section>
      )}
    </>
  );
}
