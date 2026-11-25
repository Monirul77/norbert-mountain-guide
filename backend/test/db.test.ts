import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { openDatabase, redactUrl, resolveDatabaseUrl, type DatabaseHandle } from "../src/db/client.js";
import { runMigrations } from "../src/db/migrate.js";
import { TEST_DATABASE_URL } from "./helpers/testDatabase.js";
import {
  auditLog,
  feedbackSubmissions,
  registrations,
  skillAssessments,
  waivers,
} from "../src/db/schema.js";

let handle: DatabaseHandle;
let schemaName: string;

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

async function insertWaiver(): Promise<string> {
  const row = waiverRow();
  await handle.db.insert(waivers).values(row);
  return row.id;
}

/** Raw SQL against this test's own schema, for the constraints Drizzle would not let us violate. */
async function raw(sql: string, params: unknown[] = []): Promise<void> {
  await handle.pool.query(sql, params);
}

beforeEach(async () => {
  schemaName = `test_${randomUUID().replace(/-/g, "")}`;
  handle = openDatabase(TEST_DATABASE_URL, { schema: schemaName });
  await handle.pool.query(`create schema "${schemaName}"`);
  await runMigrations(handle.db, { migrationsSchema: schemaName });
});

afterEach(async () => {
  try {
    await handle.pool.query(`drop schema if exists "${schemaName}" cascade`);
  } finally {
    await handle.close();
  }
});

describe("resolveDatabaseUrl", () => {
  it("accepts a postgres:// URL unchanged", () => {
    const url = "postgres://user:pw@db.example.at:5432/norbert";
    expect(resolveDatabaseUrl(url)).toBe(url);
    expect(resolveDatabaseUrl("postgresql://localhost/norbert")).toBe(
      "postgresql://localhost/norbert",
    );
  });

  it("rejects a leftover SQLite path with a message that says what to use instead", () => {
    // The single most likely misconfiguration after this migration: a stale
    // DATABASE_URL in someone's .env.
    expect(() => resolveDatabaseUrl("file:./data/norbert.sqlite")).toThrow(/PostgreSQL/);
    expect(() => resolveDatabaseUrl(":memory:")).toThrow(/PostgreSQL/);
  });

  it("rejects anything that is not a postgres URL", () => {
    expect(() => resolveDatabaseUrl("mysql://localhost/norbert")).toThrow(/postgres/);
    expect(() => resolveDatabaseUrl("   ")).toThrow(/empty/);
  });
});

describe("redactUrl", () => {
  it("removes the password so a URL is safe to log or report", () => {
    expect(redactUrl("postgres://norbert:s3cret@localhost:5432/norbert")).toBe(
      "postgres://norbert:***@localhost:5432/norbert",
    );
  });

  it("leaves a passwordless URL alone", () => {
    expect(redactUrl("postgres://localhost:5432/norbert")).toBe("postgres://localhost:5432/norbert");
  });
});

describe("initialisation", () => {
  it("creates all five tables", async () => {
    const { rows } = await handle.pool.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = $1 order by table_name",
      [schemaName],
    );
    const names = rows.map((r) => r.table_name);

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

  it("is idempotent — migrating twice is a no-op", async () => {
    await expect(runMigrations(handle.db, { migrationsSchema: schemaName })).resolves.not.toThrow();
  });

  it("enforces the declared foreign keys", async () => {
    // Postgres enforces these always; SQLite needed `pragma foreign_keys = ON`,
    // which is what this test used to assert.
    await expect(
      raw(
        `insert into stories (id, title_en, title_de, related_journey_id)
           values ($1, 'T', 'T', 'no-such-expedition')`,
        [randomUUID()],
      ),
    ).rejects.toThrow(/foreign key/i);
  });
});

describe("schema constraints", () => {
  it("rejects a registration without the required name", async () => {
    await expect(
      raw("insert into registrations (id, email) values ($1, $2)", [randomUUID(), "a@b.at"]),
    ).rejects.toThrow(/not.null/i);
  });

  it("defaults timestamps and boolean flags on insert", async () => {
    const [row] = await handle.db
      .insert(registrations)
      .values({ id: randomUUID(), name: "Anna", email: "anna@example.at" })
      .returning();

    expect(row?.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(row?.contactConsent).toBe(false);
    expect(row?.notificationSentAt).toBeNull();
  });

  it("defaults a timestamp to the same ISO-8601 shape JavaScript produces", async () => {
    // The admin endpoints filter these columns with lexicographic `>=`/`<=`
    // against `YYYY-MM-DDT…Z` bounds, so the SQL default has to agree with
    // `new Date().toISOString()` to the millisecond, not merely be a date.
    const [row] = await handle.db
      .insert(registrations)
      .values({ id: randomUUID(), name: "Anna", email: "anna@example.at" })
      .returning();

    expect(row?.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it("round-trips testimonial consent on feedback", async () => {
    const [row] = await handle.db
      .insert(feedbackSubmissions)
      .values({ id: randomUUID(), rating: "Excellent", testimonialConsent: true })
      .returning();

    expect(row?.testimonialConsent).toBe(true);
    expect(row?.published).toBe(false);
  });

  it("round-trips the skill-label snapshot as JSON", async () => {
    const labels = ["Crampons", "Ice axe", "Rope work", "Crevasse rescue", "Navigation"];
    const [row] = await handle.db
      .insert(skillAssessments)
      .values({
        id: randomUUID(),
        name: "Anna",
        email: "anna@example.at",
        skills: [true, false, true, false, true],
        skillsLabels: labels,
      })
      .returning();

    expect(row?.skills).toEqual([true, false, true, false, true]);
    expect(row?.skillsLabels).toEqual(labels);
  });

  it("requires a submission IP on a waiver", async () => {
    await expect(
      raw(
        `insert into waivers
           (id, user_agent, participant_name, emergency_contact_name,
            emergency_contact_phone, acknowledgements, acknowledgement_texts,
            signature_typed, signed_on, document_version, record_hash,
            pdf_sha256, retention_until)
         values ($1, 'ua', 'A', 'B', '+43', '[]', '[]', 'A', '2026-01-01', 'v1', 'h', 'p', '2033-01-01')`,
        [randomUUID()],
      ),
    ).rejects.toThrow(/not.null/i);
  });

  it("stores a waiver with its acknowledgement text snapshot", async () => {
    const [row] = await handle.db.insert(waivers).values(waiverRow()).returning();

    expect(row?.acknowledgements).toEqual([true, true, true, true, true]);
    expect(row?.acknowledgementTexts).toHaveLength(4);
    expect(row?.medicalPresent).toBe(false);
    expect(row?.signedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("round-trips a binary blob through bytea", async () => {
    // The waiver PDF and the encrypted medical columns are Buffers; bytea has
    // to hand back exactly what went in, byte for byte.
    const pdfBytes = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x00, 0xff, 0x80]);
    const [row] = await handle.db
      .insert(waivers)
      .values(waiverRow({ pdfBytes, medicalCiphertext: pdfBytes, medicalPresent: true }))
      .returning();

    expect(Buffer.isBuffer(row?.pdfBytes)).toBe(true);
    expect(row?.pdfBytes?.equals(pdfBytes)).toBe(true);
    expect(row?.medicalCiphertext?.equals(pdfBytes)).toBe(true);
  });
});

describe("waiver immutability", () => {
  it("refuses to delete a waiver", async () => {
    const id = await insertWaiver();
    await expect(raw("delete from waivers where id = $1", [id])).rejects.toThrow(/append-only/);
  });

  it("refuses to change a legally material field", async () => {
    const id = await insertWaiver();
    await expect(
      raw("update waivers set participant_name = $1 where id = $2", ["Someone Else", id]),
    ).rejects.toThrow(/immutable/);
  });

  it("refuses to change the signature, hash or signing timestamp", async () => {
    const id = await insertWaiver();
    for (const column of ["signature_typed", "record_hash", "signed_at"]) {
      await expect(
        raw(`update waivers set ${column} = 'tampered' where id = $1`, [id]),
      ).rejects.toThrow(/immutable/);
    }
  });

  it("catches a protected column being nulled out", async () => {
    const id = await insertWaiver();
    // With `<>` this comparison would evaluate to NULL and silently permit the
    // change. The trigger uses `IS DISTINCT FROM`, which is why this is caught.
    await expect(raw("update waivers set date_of_birth = null where id = $1", [id])).rejects.toThrow(
      /immutable/,
    );
  });

  it("allows the email-status columns to be updated", async () => {
    const id = await insertWaiver();
    await expect(
      raw("update waivers set notification_sent_at = $1, email_error = $2 where id = $3", [
        new Date().toISOString(),
        null,
        id,
      ]),
    ).resolves.not.toThrow();
  });

  it("allows a GDPR erasure to crypto-shred the medical columns", async () => {
    const id = await insertWaiver();
    await raw("update waivers set medical_ciphertext = $1, medical_present = true where id = $2", [
      Buffer.from("ciphertext"),
      id,
    ]);

    await expect(
      raw(
        `update waivers
           set medical_ciphertext = null, medical_iv = null, medical_tag = null,
               medical_present = false, erased_at = $1, erasure_requested_at = $2
         where id = $3`,
        [new Date().toISOString(), new Date().toISOString(), id],
      ),
    ).resolves.not.toThrow();

    const { rows } = await handle.pool.query<{
      medical_ciphertext: unknown;
      erased_at: string;
      participant_name: string;
    }>("select * from waivers where id = $1", [id]);

    expect(rows[0]?.medical_ciphertext).toBeNull();
    expect(rows[0]?.erased_at).toBeTruthy();
    // The legally material record survives the erasure.
    expect(rows[0]?.participant_name).toBe("Anna Berger");
  });
});

describe("audit log immutability", () => {
  async function insertEntry(): Promise<string> {
    const id = randomUUID();
    await handle.db.insert(auditLog).values({
      id,
      tableName: "waivers",
      recordId: randomUUID(),
      action: "decrypt_medical",
      actor: "operator-cli",
      reason: "insurance query",
    });
    return id;
  }

  it("records an entry with a timestamp", async () => {
    const id = await insertEntry();
    const { rows } = await handle.pool.query<{ at: string; action: string }>(
      "select * from audit_log where id = $1",
      [id],
    );
    expect(rows[0]?.at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(rows[0]?.action).toBe("decrypt_medical");
  });

  it("refuses updates and deletes", async () => {
    const id = await insertEntry();
    await expect(raw("update audit_log set action = 'x' where id = $1", [id])).rejects.toThrow(
      /append-only/,
    );
    await expect(raw("delete from audit_log where id = $1", [id])).rejects.toThrow(/append-only/);
  });
});
