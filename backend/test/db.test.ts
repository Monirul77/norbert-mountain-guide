import { randomUUID } from "node:crypto";
import { existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { openDatabase, resolveDatabasePath, type DatabaseHandle } from "../src/db/client.js";
import { runMigrations } from "../src/db/migrate.js";
import {
  auditLog,
  feedbackSubmissions,
  registrations,
  skillAssessments,
  waivers,
} from "../src/db/schema.js";

let handle: DatabaseHandle;

/** Minimal valid waiver row — every NOT NULL column, nothing more. */
function waiverRow(overrides: Record<string, unknown> = {}) {
  return {
    id: randomUUID(),
    submissionIp: "203.0.113.9",
    userAgent: "vitest",
    participantName: "Anna Berger",
    dateOfBirth: "1991-04-02",
    emergencyContactName: "Felix Berger",
    emergencyContactPhone: "+43 660 1234567",
    acknowledgements: [true, true, true, true, true],
    acknowledgementTexts: ["a", "b", "c", "d"],
    signatureTyped: "Anna Berger",
    signedOn: "2026-10-09",
    documentVersion: "waiver-2026-01",
    recordHash: "sha256:abc",
    pdfSha256: "sha256:def",
    retentionUntil: "2033-10-09",
    ...overrides,
  };
}

function insertWaiver(): string {
  const row = waiverRow();
  handle.db.insert(waivers).values(row).run();
  return row.id;
}

beforeEach(() => {
  handle = openDatabase(":memory:");
  runMigrations(handle.db);
});

afterEach(() => {
  handle.close();
});

describe("resolveDatabasePath", () => {
  it("unwraps a file: URL to an absolute path", () => {
    const resolved = resolveDatabasePath("file:./data/norbert.sqlite");
    expect(resolved.endsWith(join("data", "norbert.sqlite"))).toBe(true);
    expect(resolved).not.toContain("file:");
  });

  it("recognises in-memory databases in every spelling", () => {
    expect(resolveDatabasePath(":memory:")).toBe(":memory:");
    expect(resolveDatabasePath("file::memory:")).toBe(":memory:");
  });
});

describe("initialisation", () => {
  it("creates the data directory when it does not exist", () => {
    const dir = join(tmpdir(), `norbert-db-${randomUUID()}`);
    const file = join(dir, "nested", "norbert.sqlite");
    expect(existsSync(dir)).toBe(false);

    const fileHandle = openDatabase(`file:${file}`);
    try {
      runMigrations(fileHandle.db);
      expect(existsSync(file)).toBe(true);
    } finally {
      fileHandle.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("creates all five tables", () => {
    const names = handle.sqlite
      .prepare("select name from sqlite_master where type = 'table' order by name")
      .all()
      .map((r) => (r as { name: string }).name);

    for (const table of [
      "registrations",
      "feedback_submissions",
      "skill_assessments",
      "waivers",
      "audit_log",
    ]) {
      expect(names).toContain(table);
    }
  });

  it("is idempotent — migrating twice is a no-op", () => {
    expect(() => runMigrations(handle.db)).not.toThrow();
  });

  it("enables foreign key enforcement", () => {
    expect(handle.sqlite.pragma("foreign_keys", { simple: true })).toBe(1);
  });
});

describe("schema constraints", () => {
  it("rejects a registration without the required name", () => {
    expect(() =>
      handle.sqlite
        .prepare("insert into registrations (id, email) values (?, ?)")
        .run(randomUUID(), "a@b.at"),
    ).toThrow(/NOT NULL/i);
  });

  it("defaults timestamps and boolean flags on insert", () => {
    const row = handle.db
      .insert(registrations)
      .values({ id: randomUUID(), name: "Anna", email: "anna@example.at" })
      .returning()
      .get();

    expect(row.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(row.contactConsent).toBe(false);
    expect(row.notificationSentAt).toBeNull();
  });

  it("round-trips testimonial consent on feedback", () => {
    const row = handle.db
      .insert(feedbackSubmissions)
      .values({ id: randomUUID(), rating: "Excellent", testimonialConsent: true })
      .returning()
      .get();

    expect(row.testimonialConsent).toBe(true);
    expect(row.published).toBe(false);
  });

  it("round-trips the skill-label snapshot as JSON", () => {
    const labels = ["Crampons", "Ice axe", "Rope work", "Crevasse rescue", "Navigation"];
    const row = handle.db
      .insert(skillAssessments)
      .values({
        id: randomUUID(),
        name: "Anna",
        email: "anna@example.at",
        skills: [true, false, true, false, true],
        skillsLabels: labels,
      })
      .returning()
      .get();

    expect(row.skills).toEqual([true, false, true, false, true]);
    expect(row.skillsLabels).toEqual(labels);
  });

  it("requires a submission IP on a waiver", () => {
    expect(() =>
      handle.sqlite
        .prepare(
          `insert into waivers
             (id, user_agent, participant_name, emergency_contact_name,
              emergency_contact_phone, acknowledgements, acknowledgement_texts,
              signature_typed, signed_on, document_version, record_hash,
              pdf_sha256, retention_until)
           values (?, 'ua', 'A', 'B', '+43', '[]', '[]', 'A', '2026-01-01', 'v1', 'h', 'p', '2033-01-01')`,
        )
        .run(randomUUID()),
    ).toThrow(/NOT NULL/i);
  });

  it("stores a waiver with its acknowledgement text snapshot", () => {
    const row = handle.db.insert(waivers).values(waiverRow()).returning().get();

    expect(row.acknowledgements).toEqual([true, true, true, true, true]);
    expect(row.acknowledgementTexts).toHaveLength(4);
    expect(row.medicalPresent).toBe(false);
    expect(row.signedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe("waiver immutability", () => {
  it("refuses to delete a waiver", () => {
    const id = insertWaiver();
    expect(() => handle.sqlite.prepare("delete from waivers where id = ?").run(id)).toThrow(
      /append-only/,
    );
  });

  it("refuses to change a legally material field", () => {
    const id = insertWaiver();
    expect(() =>
      handle.sqlite
        .prepare("update waivers set participant_name = ? where id = ?")
        .run("Someone Else", id),
    ).toThrow(/immutable/);
  });

  it("refuses to change the signature, hash or signing timestamp", () => {
    const id = insertWaiver();
    for (const column of ["signature_typed", "record_hash", "signed_at"]) {
      expect(() =>
        handle.sqlite.prepare(`update waivers set ${column} = 'tampered' where id = ?`).run(id),
      ).toThrow(/immutable/);
    }
  });

  it("catches a protected column being nulled out", () => {
    const id = insertWaiver();
    // With `<>` this comparison would evaluate to NULL and silently permit the
    // change. The trigger uses `IS NOT`, which is why this is caught.
    expect(() =>
      handle.sqlite.prepare("update waivers set date_of_birth = null where id = ?").run(id),
    ).toThrow(/immutable/);
  });

  it("allows the email-status columns to be updated", () => {
    const id = insertWaiver();
    expect(() =>
      handle.sqlite
        .prepare("update waivers set notification_sent_at = ?, email_error = ? where id = ?")
        .run(new Date().toISOString(), null, id),
    ).not.toThrow();
  });

  it("allows a GDPR erasure to crypto-shred the medical columns", () => {
    const id = insertWaiver();
    handle.sqlite
      .prepare("update waivers set medical_ciphertext = ?, medical_present = 1 where id = ?")
      .run(Buffer.from("ciphertext"), id);

    expect(() =>
      handle.sqlite
        .prepare(
          `update waivers
             set medical_ciphertext = null, medical_iv = null, medical_tag = null,
                 medical_present = 0, erased_at = ?, erasure_requested_at = ?
           where id = ?`,
        )
        .run(new Date().toISOString(), new Date().toISOString(), id),
    ).not.toThrow();

    const row = handle.sqlite.prepare("select * from waivers where id = ?").get(id) as {
      medical_ciphertext: unknown;
      erased_at: string;
      participant_name: string;
    };
    expect(row.medical_ciphertext).toBeNull();
    expect(row.erased_at).toBeTruthy();
    // The legally material record survives the erasure.
    expect(row.participant_name).toBe("Anna Berger");
  });
});

describe("audit log immutability", () => {
  function insertEntry(): string {
    const id = randomUUID();
    handle.db
      .insert(auditLog)
      .values({
        id,
        tableName: "waivers",
        recordId: randomUUID(),
        action: "decrypt_medical",
        actor: "operator-cli",
        reason: "insurance query",
      })
      .run();
    return id;
  }

  it("records an entry with a timestamp", () => {
    const id = insertEntry();
    const row = handle.sqlite.prepare("select * from audit_log where id = ?").get(id) as {
      at: string;
      action: string;
    };
    expect(row.at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(row.action).toBe("decrypt_medical");
  });

  it("refuses updates and deletes", () => {
    const id = insertEntry();
    expect(() =>
      handle.sqlite.prepare("update audit_log set action = 'x' where id = ?").run(id),
    ).toThrow(/append-only/);
    expect(() => handle.sqlite.prepare("delete from audit_log where id = ?").run(id)).toThrow(
      /append-only/,
    );
  });
});
