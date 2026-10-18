"use client";

import ListView from "@/components/admin/ListView";
import { Flag, Truncated, type Column } from "@/components/admin/DataTable";
import { Field, Prose, Section } from "@/components/admin/DetailPanel";
import EmailStatusField from "@/components/admin/EmailStatusField";
import { formatDateTime } from "@/lib/admin/formatDate";
import type { RegistrationDetail, RegistrationListItem } from "@/lib/admin/adminApi";

const columns: Column<RegistrationListItem>[] = [
  {
    key: "createdAt",
    header: "Received",
    width: "11rem",
    render: (row) => formatDateTime(row.createdAt),
  },
  { key: "name", header: "Name", render: (row) => <Truncated value={row.name} /> },
  { key: "email", header: "Email", render: (row) => <Truncated value={row.email} /> },
  {
    key: "expedition",
    header: "Expedition",
    render: (row) => <Truncated value={row.expedition} />,
  },
  {
    key: "consent",
    header: "Contact consent",
    width: "9rem",
    render: (row) => <Flag on={row.contactConsent} />,
  },
];

export default function RegistrationsView() {
  return (
    <ListView<RegistrationListItem, RegistrationDetail>
      resource="registrations"
      title="Registrations"
      blurb="Expedition enquiries from the registration form."
      columns={columns}
      defaultSort="createdAt"
      sorts={[
        { value: "createdAt", label: "Received" },
        { value: "name", label: "Name" },
        { value: "email", label: "Email" },
        { value: "expedition", label: "Expedition" },
      ]}
      searchHint="Name, email or expedition"
      filters={[
        {
          key: "consent",
          label: "Contact consent",
          options: [
            { value: "true", label: "Given" },
            { value: "false", label: "Not given" },
          ],
        },
      ]}
      emptyTitle="No registrations match this view."
      emptyHint="Clear the filters, or widen the date range."
      detailTitle={(detail) => detail.name ?? "Registration"}
      renderDetail={(detail) => (
        <>
          <Section title="Enquiry">
            <Field label="Received">{formatDateTime(detail.createdAt)}</Field>
            <Field label="Name">{detail.name}</Field>
            <Field label="Email">
              {detail.email && <a href={`mailto:${detail.email}`}>{detail.email}</a>}
            </Field>
            <Field label="Phone">{detail.phone}</Field>
            <Field label="Expedition">{detail.expedition}</Field>
            <Field label="Preferred dates">{detail.preferredDates}</Field>
            <Field label="Group size">{detail.groupSize}</Field>
            <Field label="Experience">{detail.experienceLevel}</Field>
            <Field label="Contact consent">
              <Flag on={detail.contactConsent} />
            </Field>
          </Section>

          <Section title="Message">
            <Prose value={detail.message} />
          </Section>

          <EmailStatusField status={detail.emailStatus} origin={detail.origin} />
        </>
      )}
    />
  );
}
