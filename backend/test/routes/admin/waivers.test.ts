/*
 * The waiver endpoints, which carry the two invariants this portal was built
 * around:
 *
 *   1. ENCRYPTED MEDICAL DATA NEVER LEAVES THE DATABASE. The portal reports
 *      that notes exist and nothing more; decryption stays in the audited
 *      operator CLI. The sweep at the end of this file checks every admin
 *      response, not just the waiver ones.
 *   2. PRIVILEGED READS ARE AUDITED, AND BOUNDED. `audit_log` forbids both
 *      DELETE and UPDATE, so a row written per interaction would grow the
 *      database permanently. Detail and PDF each write one row per waiver,
 *      per session, per day.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { auditLog } from "../../../src/db/schema.js";
import { FORBIDDEN_RESPONSE_KEYS } from "../../../src/modules/admin/admin.serializers.js";
import {
  adminEnv,
  buildTestApp,
  loginAsAdmin,
  type TestApp,
} from "../../helpers/buildTestApp.js";
import {
  dayIso,
  FAKE_PDF,
  seedFeedback,
  seedRegistration,
  seedSkillAssessment,
  seedWaiver,
} from "./seed.js";

let harness: TestApp;
let cookie: string;

beforeEach(async () => {
  harness = await buildTestApp(await adminEnv());
  cookie = await loginAsAdmin(harness.app);
});

afterEach(async () => {
  await harness.close();
});

function get(url: string) {
  return harness.app.inject({ method: "GET", url, headers: { cookie } });
}

async function body(url: string) {
  const response = await get(url);
  expect(response.statusCode, `${url} -> ${response.body}`).toBe(200);
  return response.json().data;
}

async function auditRows(action?: string) {
  const query = harness.database.db.select().from(auditLog);
  return action ? await query.where(eq(auditLog.action, action)) : await query;
}

describe("GET /waivers", () => {
  it("returns metadata and the medical flag, never the notes", async () => {
    await seedWaiver(harness, { participantName: "Anna Berger", medicalPresent: true });

    const data = await body("/api/v1/admin/waivers");
    const [item] = data.items;

    expect(item.participantName).toBe("Anna Berger");
    expect(item.medicalPresent).toBe(true);
    expect(item.documentVersion).toBe("waiver-2026-01");
    expect(typeof item.medicalPresent).toBe("boolean");
  });

  it("omits the signer's IP and user agent from list rows", async () => {
    await seedWaiver(harness);

    const raw = (await get("/api/v1/admin/waivers")).body;

    expect(raw).not.toContain("203.0.113.12");
    expect(raw).not.toContain("vitest/waiver");
  });

  it("filters, searches and sorts like the other lists", async () => {
    await seedWaiver(harness, { participantName: "Anna Berger", signedAt: dayIso(0), medicalPresent: true });
    await seedWaiver(harness, {
      participantName: "Felix Huber",
      signedAt: dayIso(5),
      medicalPresent: false,
      medicalCiphertext: null,
      medicalIv: null,
      medicalTag: null,
    });

    expect((await body("/api/v1/admin/waivers?q=huber")).total).toBe(1);
    expect((await body("/api/v1/admin/waivers?medicalPresent=true")).total).toBe(1);
    expect((await body("/api/v1/admin/waivers?from=2026-10-04")).total).toBe(1);

    const sorted = await body("/api/v1/admin/waivers?sort=participantName&dir=asc");
    expect(sorted.items.map((i: { participantName: string }) => i.participantName)).toEqual([
      "Anna Berger",
      "Felix Huber",
    ]);
  });

  it("refuses a sort by a column it does not publish", async () => {
    const response = await get("/api/v1/admin/waivers?sort=medicalCiphertext");
    expect(response.statusCode).toBe(400);
  });

  /*
   * Browsing the index is not the same act as opening a file. If a list ever
   * started auditing, a few re-sorts of a hundred-row table would write
   * hundreds of permanent rows.
   */
  it("writes no audit row", async () => {
    await seedWaiver(harness);
    await body("/api/v1/admin/waivers");
    expect((await auditRows()).map((r) => r.action)).toEqual(["admin_login"]);
  });
});

describe("GET /waivers/:id", () => {
  it("returns the full record except the encrypted notes", async () => {
    const seeded = await seedWaiver(harness);

    const detail = await body(`/api/v1/admin/waivers/${seeded.id}`);

    expect(detail.id).toBe(seeded.id);
    expect(detail.emergencyContact).toEqual({
      name: "Felix Berger",
      phone: "+43 660 7654321",
    });
    expect(detail.recordHash).toBe("sha256:record");
    expect(detail.medicalPresent).toBe(true);
    expect(detail.origin.submissionIp).toBe("203.0.113.12");
  });

  it("pairs each acknowledgement with the wording that was consented to", async () => {
    const seeded = await seedWaiver(harness, {
      acknowledgements: [true, false],
      acknowledgementTexts: ["I understand the risks.", "I am medically fit."],
    });

    const detail = await body(`/api/v1/admin/waivers/${seeded.id}`);

    expect(detail.acknowledgements).toEqual([
      { text: "I understand the risks.", accepted: true },
      { text: "I am medically fit.", accepted: false },
    ]);
  });

  it("writes exactly one view_waiver row, and does not write it again", async () => {
    const seeded = await seedWaiver(harness);

    await body(`/api/v1/admin/waivers/${seeded.id}`);
    await body(`/api/v1/admin/waivers/${seeded.id}`);
    await body(`/api/v1/admin/waivers/${seeded.id}`);

    const views = await auditRows("view_waiver");
    expect(views).toHaveLength(1);
    expect(views[0]?.recordId).toBe(seeded.id);
    expect(views[0]?.tableName).toBe("waivers");
    expect(views[0]?.reason).toMatch(/^admin portal, session /);
  });

  it("audits each waiver separately", async () => {
    const first = await seedWaiver(harness, { participantName: "Anna" });
    const second = await seedWaiver(harness, { participantName: "Felix" });

    await body(`/api/v1/admin/waivers/${first.id}`);
    await body(`/api/v1/admin/waivers/${second.id}`);

    expect((await auditRows("view_waiver")).map((r) => r.recordId).sort()).toEqual(
      [first.id, second.id].sort(),
    );
  });

  /*
   * The dedupe key is (waiver, session, day), not (waiver, day): signing in
   * again is a genuinely separate access and worth its own record.
   */
  it("audits again under a new session", async () => {
    const seeded = await seedWaiver(harness);

    await body(`/api/v1/admin/waivers/${seeded.id}`);
    cookie = await loginAsAdmin(harness.app);
    await body(`/api/v1/admin/waivers/${seeded.id}`);

    expect(await auditRows("view_waiver")).toHaveLength(2);
  });

  it("answers 404 for an unknown waiver without auditing anything", async () => {
    const response = await get("/api/v1/admin/waivers/00000000-0000-4000-8000-000000000000");

    expect(response.statusCode).toBe(404);
    expect(await auditRows("view_waiver")).toHaveLength(0);
  });
});

describe("GET /waivers/:id/pdf", () => {
  it("serves the stored bytes with the right headers", async () => {
    const seeded = await seedWaiver(harness);

    const response = await get(`/api/v1/admin/waivers/${seeded.id}/pdf`);

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toBe("application/pdf");
    expect(response.headers["content-length"]).toBe(String(FAKE_PDF.length));
    expect(response.rawPayload.equals(FAKE_PDF)).toBe(true);
  });

  /*
   * The filename is the UUID, never the participant's name: a name in a
   * header is both a header-injection vector and a privacy leak into
   * whatever the browser writes the download into.
   */
  it("names the download after the waiver id, not the participant", async () => {
    const seeded = await seedWaiver(harness, { participantName: "Anna Berger" });

    const disposition = (await get(`/api/v1/admin/waivers/${seeded.id}/pdf`)).headers[
      "content-disposition"
    ] as string;

    expect(disposition).toBe(`attachment; filename="waiver-${seeded.id}.pdf"`);
    expect(disposition).not.toContain("Anna");
    expect(disposition).not.toContain("Berger");
  });

  // An intermediary caching a signed waiver is the worst outcome here.
  it("forbids caching", async () => {
    const seeded = await seedWaiver(harness);
    const response = await get(`/api/v1/admin/waivers/${seeded.id}/pdf`);
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("writes exactly one download_waiver_pdf row, deduped on repeat", async () => {
    const seeded = await seedWaiver(harness);

    await get(`/api/v1/admin/waivers/${seeded.id}/pdf`);
    await get(`/api/v1/admin/waivers/${seeded.id}/pdf`);

    expect(await auditRows("download_waiver_pdf")).toHaveLength(1);
  });

  it("audits a view and a download separately", async () => {
    const seeded = await seedWaiver(harness);

    await body(`/api/v1/admin/waivers/${seeded.id}`);
    await get(`/api/v1/admin/waivers/${seeded.id}/pdf`);

    expect((await auditRows()).map((r) => r.action).sort()).toEqual(
      ["admin_login", "download_waiver_pdf", "view_waiver"].sort(),
    );
  });

  it("answers 404 when the row carries no PDF", async () => {
    const seeded = await seedWaiver(harness, { pdfBytes: null });

    const response = await get(`/api/v1/admin/waivers/${seeded.id}/pdf`);

    expect(response.statusCode).toBe(404);
    expect(await auditRows("download_waiver_pdf")).toHaveLength(0);
  });

  it("still serves the signed record after a medical erasure", async () => {
    const seeded = await seedWaiver(harness, {
      medicalPresent: false,
      medicalCiphertext: null,
      medicalIv: null,
      medicalTag: null,
      medicalKeyId: null,
      erasedAt: dayIso(3),
    });

    expect((await get(`/api/v1/admin/waivers/${seeded.id}/pdf`)).statusCode).toBe(200);
    const detail = await body(`/api/v1/admin/waivers/${seeded.id}`);
    expect(detail.medicalPresent).toBe(false);
    expect(detail.erasedAt).toBe(dayIso(3));
  });
});

/*
 * The sweep. Every read endpoint, with data seeded in every table, checked
 * for any mention of the columns that must never be serialized — by key name
 * and by the content of the fixture blobs themselves.
 */
describe("no admin response ever carries encrypted or binary columns", () => {
  it("holds across every read endpoint", async () => {
    const registration = await seedRegistration(harness);
    const feedback = await seedFeedback(harness);
    const skills = await seedSkillAssessment(harness);
    const waiver = await seedWaiver(harness);

    const urls = [
      "/api/v1/admin/stats",
      "/api/v1/admin/registrations",
      `/api/v1/admin/registrations/${registration.id}`,
      "/api/v1/admin/feedback",
      `/api/v1/admin/feedback/${feedback.id}`,
      "/api/v1/admin/skill-assessments",
      `/api/v1/admin/skill-assessments/${skills.id}`,
      "/api/v1/admin/waivers",
      `/api/v1/admin/waivers/${waiver.id}`,
      "/api/v1/admin/audit",
    ];

    for (const url of urls) {
      const raw = (await get(url)).body;

      for (const key of FORBIDDEN_RESPONSE_KEYS) {
        expect(raw, `${url} leaked ${key}`).not.toContain(key);
      }
      expect(raw, `${url} leaked ciphertext`).not.toContain("ciphertext-must-never-be-returned");
      expect(raw, `${url} leaked the IV`).not.toContain("iv-must-never-be-returned");
      expect(raw, `${url} leaked the auth tag`).not.toContain("tag-must-never-be-returned");
      expect(raw, `${url} leaked PDF bytes`).not.toContain("%PDF-1.7");
    }
  });
});
