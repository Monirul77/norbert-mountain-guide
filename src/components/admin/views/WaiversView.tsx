"use client";

import { Download } from "lucide-react";

import ListView from "@/components/admin/ListView";
import { Flag, Truncated, type Column } from "@/components/admin/DataTable";
import { Field, Section } from "@/components/admin/DetailPanel";
import EmailStatusField from "@/components/admin/EmailStatusField";
import { formatDateTime, formatDay } from "@/lib/admin/formatDate";
import { waiverPdfUrl, type WaiverDetail, type WaiverListItem } from "@/lib/admin/adminApi";

const columns: Column<WaiverListItem>[] = [
  {
    key: "signedAt",
    header: "Signed",
    width: "11rem",
    render: (row) => formatDateTime(row.signedAt),
  },
  {
    key: "participantName",
    header: "Participant",
    render: (row) => <Truncated value={row.participantName} />,
  },
  {
    key: "documentVersion",
    header: "Document",
    width: "10rem",
    render: (row) => <span className="font-mono text-[11.5px]">{row.documentVersion}</span>,
  },
  {
    key: "medicalPresent",
    header: "Medical notes",
    width: "9rem",
    render: (row) => <Flag on={row.medicalPresent} label={row.medicalPresent ? "On file" : "None"} />,
  },
  {
    key: "retentionUntil",
    header: "Retain until",
    width: "9rem",
    render: (row) => formatDay(row.retentionUntil),
  },
  {
    key: "erasedAt",
    header: "Erased",
    width: "9rem",
    render: (row) =>
      row.erasedAt ? formatDay(row.erasedAt.slice(0, 10)) : <span className="text-t-muted">—</span>,
  },
];

export default function WaiversView() {
  return (
    <ListView<WaiverListItem, WaiverDetail>
      resource="waivers"
      title="Waivers"
      blurb="Signed liability waivers. Opening one or downloading its PDF is recorded in the audit log."
      columns={columns}
      defaultSort="signedAt"
      sorts={[
        { value: "signedAt", label: "Signed" },
        { value: "participantName", label: "Participant" },
        { value: "retentionUntil", label: "Retain until" },
      ]}
      searchHint="Participant name"
      filters={[
        {
          key: "medicalPresent",
          label: "Medical notes",
          options: [
            { value: "true", label: "On file" },
            { value: "false", label: "None" },
          ],
        },
      ]}
      emptyTitle="No waivers match this view."
      emptyHint="Clear the filters, or widen the date range."
      detailTitle={(detail) => detail.participantName}
      renderDetail={(detail) => (
        <>
          <a
            href={waiverPdfUrl(detail.id)}
            download
            className="mb-6 inline-flex items-center gap-2 border border-t-accent px-5 py-2.5 font-sans text-[11px] tracking-widest uppercase text-t-accent transition-all duration-300 hover:bg-t-accent hover:text-white"
          >
            <Download size={14} />
            Download signed PDF
          </a>

          <Section title="Signature">
            <Field label="Participant">{detail.participantName}</Field>
            <Field label="Signed at">{formatDateTime(detail.signedAt)}</Field>
            <Field label="Signed on">{formatDay(detail.signedOn)}</Field>
            <Field label="Typed signature">
              <span className="font-display text-[15px]">{detail.signatureTyped}</span>
            </Field>
            <Field label="Document">
              <span className="font-mono text-[11.5px]">{detail.documentVersion}</span>
            </Field>
            <Field label="Date of birth">{formatDay(detail.dateOfBirth)}</Field>
          </Section>

          <Section title="Emergency contact">
            <Field label="Name">{detail.emergencyContact.name}</Field>
            <Field label="Phone">{detail.emergencyContact.phone}</Field>
          </Section>

          <Section title="Acknowledgements">
            {/* Consent was to this exact wording, so the stored text is shown
                rather than today's copy of the waiver. */}
            {detail.acknowledgements.map((item) => (
              <Field key={item.text} label="">
                <span className="flex items-start gap-3">
                  <Flag on={item.accepted} />
                  <span>{item.text}</span>
                </span>
              </Field>
            ))}
          </Section>

          <Section title="Medical notes">
            <Field label="On file">
              <Flag on={detail.medicalPresent} label={detail.medicalPresent ? "Yes" : "No"} />
            </Field>
            {/*
              This portal cannot show the notes and is not meant to acquire the
              ability. They are AES-256-GCM at rest and decryptable only by
              `npm run waiver:read-medical`, which writes its own audit row for
              every read.
            */}
            <Field label="Reading them">
              <span className="text-t-muted">
                Only through the operator CLI, which records each read.
              </span>
            </Field>
            <Field label="Erasure requested">{formatDateTime(detail.erasureRequestedAt)}</Field>
            <Field label="Erased">{formatDateTime(detail.erasedAt)}</Field>
            <Field label="Retain until">{formatDay(detail.retentionUntil)}</Field>
          </Section>

          <Section title="Integrity">
            <Field label="Record hash">
              <span className="break-all font-mono text-[11px]">{detail.recordHash}</span>
            </Field>
            <Field label="PDF SHA-256">
              <span className="break-all font-mono text-[11px]">{detail.pdfSha256}</span>
            </Field>
          </Section>

          <EmailStatusField status={detail.emailStatus} origin={detail.origin} />
        </>
      )}
    />
  );
}
