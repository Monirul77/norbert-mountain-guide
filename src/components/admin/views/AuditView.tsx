"use client";

import ListView from "@/components/admin/ListView";
import { Truncated, type Column } from "@/components/admin/DataTable";
import { formatDateTime } from "@/lib/admin/formatDate";
import type { AuditListItem } from "@/lib/admin/adminApi";

/**
 * Every action the backend records. The vocabulary is fixed in
 * backend/src/lib/auditLog.ts, and it is fixed permanently: `audit_log`
 * forbids UPDATE as well as DELETE, so a misspelled action name could never
 * be corrected.
 */
const ACTIONS = [
  "admin_login",
  "admin_logout",
  "admin_login_locked_out",
  "view_waiver",
  "download_waiver_pdf",
  "publish_testimonial",
  "unpublish_testimonial",
  "decrypt_medical",
  "erase_medical",
];

const columns: Column<AuditListItem>[] = [
  { key: "at", header: "When", width: "11rem", render: (row) => formatDateTime(row.at) },
  {
    key: "action",
    header: "Action",
    width: "13rem",
    render: (row) => <span className="font-mono text-[11.5px]">{row.action}</span>,
  },
  {
    key: "tableName",
    header: "Table",
    width: "11rem",
    render: (row) => <span className="font-mono text-[11.5px]">{row.tableName}</span>,
  },
  { key: "actor", header: "Actor", render: (row) => <Truncated value={row.actor} /> },
  {
    key: "recordId",
    header: "Record",
    render: (row) => (
      <span className="block max-w-[22ch] truncate font-mono text-[11px]" title={row.recordId}>
        {row.recordId}
      </span>
    ),
  },
  { key: "reason", header: "Reason", render: (row) => <Truncated value={row.reason} /> },
];

export default function AuditView() {
  return (
    <ListView<AuditListItem, AuditListItem>
      resource="audit"
      title="Audit log"
      blurb="Append-only. The database forbids updating or deleting a row here, so this is the one record nothing in the application can revise."
      columns={columns}
      defaultSort="at"
      sorts={[
        { value: "at", label: "When" },
        { value: "action", label: "Action" },
        { value: "tableName", label: "Table" },
      ]}
      searchHint="Record id, actor or reason"
      filters={[
        {
          key: "action",
          label: "Action",
          options: ACTIONS.map((value) => ({ value, label: value })),
        },
      ]}
      emptyTitle="No audit entries match this view."
      emptyHint="Clear the filters, or widen the date range."
      /*
       * No detail panel, and no row selection. An audit row is already the
       * whole record, there is no `/audit/:id` endpoint, and a portal that
       * let you click into audit entries would invite the idea that they can
       * be acted on. They cannot.
       */
    />
  );
}
